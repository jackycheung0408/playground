// 戰艦對決：規則與 AI（瀏覽器 window.BS／node require 共用）
// 8×8、艦隊 4/3/3/2；命中可再開一砲；命中累積能量（上限 5）：十字彈 3 點（中心＋上下左右）、雷達 2 點（3×3 回報還沒打到的船格數，不算回合）
(function (root, f) { const m = f(); if (typeof module === 'object' && module.exports) module.exports = m; else root.BS = m })(this, function () {
  'use strict';
  const N = 8, SHIPS = [4, 3, 3, 2], NAMES = ['航艦', '巡洋艦', '驅逐艦', '巡邏艇'];
  const COST = { x: 3, r: 2, t: 4 }, EMAX = 5;
  const inB = (r, c) => r >= 0 && c >= 0 && r < N && c < N;
  const cellsOf = s => { const o = []; for (let i = 0; i < s.len; i++) o.push(s.v ? [s.r + i, s.c] : [s.r, s.c + i]); return o };
  // 放得下：在盤內、不跟別艘重疊（ignore＝要忽略的那艘索引）
  function fits(ships, s, ignore) {
    const occ = new Set();
    ships.forEach((o, i) => { if (o && i !== ignore) cellsOf(o).forEach(([r, c]) => occ.add(r * N + c)) });
    return cellsOf(s).every(([r, c]) => inB(r, c) && !occ.has(r * N + c));
  }
  function randomFleet(rnd = Math.random) {
    for (;;) {
      const ships = [];
      let ok = true;
      for (const len of SHIPS) {
        let placed = false;
        for (let t = 0; t < 200 && !placed; t++) {
          const v = rnd() < .5, s = { len, v, r: Math.floor(rnd() * (v ? N - len + 1 : N)), c: Math.floor(rnd() * (v ? N : N - len + 1)) };
          if (fits(ships, s)) { ships.push(s); placed = true }
        }
        if (!placed) { ok = false; break }
      }
      if (ok) return ships;
    }
  }
  const validFleet = ships => Array.isArray(ships) && ships.length === SHIPS.length &&
    ships.every((s, i) => s && s.len === SHIPS[i] && fits(ships, s, i));
  // 防守方的盤：shots 0 沒打 1 打空 2 打中
  function newBoard(ships) { return { ships: ships.map(s => ({ len: s.len, v: !!s.v, r: s.r, c: s.c, hits: 0 })), shots: Array(N * N).fill(0) } }
  function shipAt(b, r, c) { return b.ships.findIndex(s => cellsOf(s).some(([y, x]) => y === r && x === c)) }
  // 打一格 → {r,c,hit,sunk(艘索引或 -1),cells(沉的話船的格子)}；打過或出界回 null
  function fire1(b, r, c) {
    if (!inB(r, c) || b.shots[r * N + c]) return null;
    const i = shipAt(b, r, c);
    if (i < 0) { b.shots[r * N + c] = 1; return { r, c, hit: false, sunk: -1 } }
    b.shots[r * N + c] = 2; const s = b.ships[i]; s.hits++;
    return s.hits === s.len ? { r, c, hit: true, sunk: i, len: s.len, cells: cellsOf(s) } : { r, c, hit: true, sunk: -1 };
  }
  const shape = (kind, r, c) => kind === 'x' ? [[r, c], [r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]] : [[r, c]];
  // 魚雷 t：從第 r 列左端往右跑，經過的格子都揭開，撞到第一艘船（沒打過的船格）就爆、停下
  function fire(b, kind, r, c) {
    if (kind === 't') { const o = []; if (!inB(r, 0)) return o;
      for (let x = 0; x < N; x++) { const res = fire1(b, r, x); if (!res) continue; o.push(res); if (res.hit) break }
      return o }
    return shape(kind, r, c).map(([y, x]) => fire1(b, y, x)).filter(Boolean) }
  function radar(b, r, c) {
    let n = 0;
    for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) if (inB(y, x) && b.shots[y * N + x] !== 2 && shipAt(b, y, x) >= 0) n++;
    return n;
  }
  const allSunk = b => b.ships.every(s => s.hits === s.len);

  // 進攻方看到的敵盤：k 0 未知 1 空 2 中（沒沉）3 沉；left＝還沒沉的船長；radar＝[{r,c,n}]
  function newView() { return { k: Array(N * N).fill(0), left: SHIPS.slice(), radar: [] } }
  function applyResults(v, res) {
    for (const o of res) {
      v.k[o.r * N + o.c] = o.hit ? 2 : 1;
      if (o.sunk >= 0) { o.cells.forEach(([y, x]) => v.k[y * N + x] = 3); const j = v.left.indexOf(o.len); if (j >= 0) v.left.splice(j, 1) }
    }
  }
  // 一次攻擊後：有沒有打中（能不能再開）、能量加多少
  const anyHit = res => res.some(o => o.hit);
  const gain = res => res.filter(o => o.hit).length;
  // 一個格子還能不能當打擊目標（十字彈中心要至少有一格沒打過）
  function canTarget(v, kind, r, c) { if (kind === 't') return inB(r, 0) && v.k.slice(r * N, r * N + N).some(k => !k); return shape(kind, r, c).some(([y, x]) => inB(y, x) && !v.k[y * N + x]) }

  // 機率熱圖：所有剩下的船在所有合法位置的擺法，蓋到未知格就加權；蓋到沒沉的命中格權重大增；符合雷達數字
  function heat(v) {
    const h = Array(N * N).fill(0);
    const hits = v.k.reduce((a, k, i) => (k === 2 && a.push(i), a), []);
    for (const len of new Set(v.left)) {
      const mult = v.left.filter(x => x === len).length;
      for (let vert = 0; vert < 2; vert++) for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        const s = { len, v: !!vert, r, c }, cs = cellsOf(s);
        if (!cs.every(([y, x]) => inB(y, x))) continue;
        let bad = false, cover = 0;
        for (const [y, x] of cs) { const k = v.k[y * N + x]; if (k === 1 || k === 3) { bad = true; break } if (k === 2) cover++ }
        if (bad) continue;
        // 雷達讀數 0 的區域不可能有船（只用 0，因為其他讀數牽涉多艘船）
        if (v.radar.some(o => o.n === 0 && cs.some(([y, x]) => Math.abs(y - o.r) <= 1 && Math.abs(x - o.c) <= 1 && v.k[y * N + x] !== 2))) continue;
        const w = mult * (cover ? Math.pow(40, cover) : (hits.length ? .02 : 1));
        for (const [y, x] of cs) if (!v.k[y * N + x]) h[y * N + x] += w;
      }
    }
    return h;
  }
  function pickMax(scores, ok, rnd) {
    let best = -1, list = [];
    scores.forEach((s, i) => { if (!ok(i)) return; if (s > best + 1e-9) { best = s; list = [i] } else if (Math.abs(s - best) <= 1e-9) list.push(i) });
    return list.length ? list[Math.floor(rnd() * list.length)] : -1;
  }
  // AI 決定下一步 → {kind,r,c}。level 'easy'：亂打＋打中後找隔壁；'hard'：熱圖（能量夠且划算就用十字彈）
  function aiMove(v, level, energy = 0, rnd = Math.random) {
    const unk = i => !v.k[i];
    if (level === 'easy') {
      const hit = [];
      v.k.forEach((k, i) => { if (k === 2) hit.push(i) });
      const nb = new Set();
      for (const i of hit) { const r = Math.floor(i / N), c = i % N; for (const [y, x] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) if (inB(y, x) && unk(y * N + x)) nb.add(y * N + x) }
      const pool = nb.size && rnd() < .85 ? [...nb] : v.k.map((k, i) => i).filter(unk);
      const i = pool[Math.floor(rnd() * pool.length)];
      return { kind: 'n', r: Math.floor(i / N), c: i % N };
    }
    const h = heat(v), i = pickMax(h, unk, rnd);
    if (energy >= COST.x) {
      const xs = h.map((_, j) => { const r = Math.floor(j / N), c = j % N; return shape('x', r, c).reduce((t, [y, x]) => t + (inB(y, x) ? h[y * N + x] : 0), 0) });
      const j = pickMax(xs, j => canTarget(v, 'x', Math.floor(j / N), j % N), rnd);
      if (j >= 0 && xs[j] > h[i] * 2.4) return { kind: 'x', r: Math.floor(j / N), c: j % N };
    }
    return { kind: 'n', r: Math.floor(i / N), c: i % N };
  }

  // 模擬 AI 把一支艦隊打光要幾手（測試用）
  function simulate(level, rnd = Math.random, ships = randomFleet(rnd)) {
    const b = newBoard(ships), v = newView();
    let moves = 0, e = 0;
    while (!allSunk(b) && moves < 200) {
      const m = aiMove(v, level, e, rnd);
      if (m.kind === 'x') e -= COST.x;
      const res = fire(b, m.kind, m.r, m.c); applyResults(v, res); e = Math.min(EMAX, e + gain(res)); moves++;
    }
    return moves;
  }
  // 排行榜分數：勝局用的手數（普通砲、十字彈、雷達各算 1），越少越好
  const validScore = s => Number.isInteger(s) && s >= 5 && s <= 99;
  return { N, SHIPS, NAMES, COST, EMAX, inB, cellsOf, fits, randomFleet, validFleet, newBoard, shipAt, fire, fire1, shape, radar, allSunk, newView, applyResults, anyHit, gain, canTarget, heat, aiMove, simulate, validScore };
});
