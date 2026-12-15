/* 騎樓停機車：純邏輯（關卡產生、滑動、BFS 求解）。瀏覽器 window.PK，node module.exports */
(function (root) {
  'use strict';
  const W = 5, H = 7;
  function hash(s) { let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19 } return h >>> 0 }
  function rng(seed) { let a = typeof seed === 'string' ? hash(seed) : seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  // piece: {x,y,len,v,kind}  kind: 'me' 'bike' 'truck' 'pole'
  function cells(p) { const r = []; for (let i = 0; i < p.len; i++) r.push(p.v ? [p.x, p.y + i] : [p.x + i, p.y]); return r }
  function grid(ps, skip) { const g = new Int8Array(W * H).fill(-1); ps.forEach((p, i) => { if (i !== skip) for (const [x, y] of cells(p)) g[y * W + x] = i }); return g }
  // 一台車能滑到的範圍 [lo, hi]（沿車身方向的座標）
  function range(ps, i) {
    const p = ps[i]; if (p.kind === 'pole') return [p.v ? p.y : p.x, p.v ? p.y : p.x];
    const g = grid(ps, i); let lo = p.v ? p.y : p.x, hi = lo;
    const free = c => p.v ? g[c * W + p.x] < 0 : g[p.y * W + c] < 0;
    while (lo - 1 >= 0 && free(lo - 1)) lo--;
    const lim = (p.v ? H : W) - p.len; while (hi + 1 <= lim && free(hi + p.len)) hi++;
    return [lo, hi];
  }
  const key = ps => ps.map(p => p.v ? p.y : p.x).join(',');
  const won = (ps, goal) => ps[0].x === goal && ps[0].y === 0;
  // BFS：回傳最少步數與第一步 {i,to}；滑多格算一步
  function solve(ps, goal, cap = 15000) {
    if (won(ps, goal)) return { n: 0, first: null };
    const start = ps.map(p => ({ ...p })), seen = new Map([[key(start), null]]);
    let q = [[start, null]], d = 0;
    while (q.length) {
      d++; const nq = [];
      for (const [s, first] of q) for (let i = 0; i < s.length; i++) {
        if (s[i].kind === 'pole') continue;
        const [lo, hi] = range(s, i), cur = s[i].v ? s[i].y : s[i].x;
        for (let c = lo; c <= hi; c++) {
          if (c === cur) continue;
          const t = s.map(p => p); t[i] = { ...s[i], [s[i].v ? 'y' : 'x']: c };
          const k = key(t); if (seen.has(k)) continue;
          const f = first || { i, to: c }; seen.set(k, 1);
          if (won(t, goal)) return { n: d, first: f };
          if (seen.size > cap) return null;
          nq.push([t, f]);
        }
      }
      q = nq;
    }
    return null;
  }
  // 依難度產生一定有解的騎樓（BFS 驗證過）
  function gen(seed, lv) {
    const r = rng(seed), want = Math.min(3 + Math.floor(lv * 0.4), 13), nb = Math.min(5 + Math.floor(lv / 3), 11);
    let best = null;
    for (let tries = 0; tries < 90; tries++) {
      const goal = Math.floor(r() * W), ps = [{ x: goal, y: 3 + Math.floor(r() * 3), len: 2, v: true, kind: 'me' }];
      const g = () => grid(ps, -1), fits = p => { const gg = g(); return cells(p).every(([x, y]) => x >= 0 && y >= 0 && x < W && y < H && gg[y * W + x] < 0) };
      const poles = lv > 4 ? Math.floor(r() * 3) : 0;
      for (let k = 0; k < poles; k++) { const p = { x: Math.floor(r() * W), y: 1 + Math.floor(r() * (H - 2)), len: 1, v: true, kind: 'pole' }; if (p.x !== goal && fits(p)) ps.push(p) }
      for (let k = 0, guard = 0; k < nb && guard < 200; guard++) {
        const truck = lv > 6 && r() < .18, len = truck ? 3 : 2, v = r() < .5;
        const p = { x: Math.floor(r() * (v ? W : W - len + 1)), y: Math.floor(r() * (v ? H - len + 1 : H)), len, v, kind: truck ? 'truck' : 'bike' };
        if (p.v && p.x === goal && p.y < ps[0].y) continue; // 同欄擋路的直車會讓題目卡死，換別處
        if (fits(p)) { ps.push(p); k++ }
      }
      const s = solve(ps, goal); if (!s || s.n < 2) continue;
      if (!best || Math.abs(s.n - want) < Math.abs(best.n - want)) best = { ps, goal, n: s.n };
      if (s.n >= want) break;
    }
    return best;
  }
  function stars(moves, min) { return moves <= min ? 3 : moves <= min + 3 ? 2 : 1 }
  function twDate(t = Date.now()) { return new Date(t + 8 * 3600e3).toISOString().slice(0, 10) }
  const daily = (d = twDate()) => gen("parking-" + d, 22);
  const level = n => gen('parking-L' + n, n);
  // 限時連解：第 k 題（0 起）難度隨解題數往上，gen 內 BFS 驗證有解
  const RUSH_SEC = 240, SKIP_SEC = 20, PERFECT_SEC = 5, BONUS_EVERY = 5, BONUS_SEC = 10;
  // 連解結算的路人評語（依台數）
  const verdict = n => n >= 30 ? ['騎樓之神', '管委會要頒你獎牌'] : n >= 20 ? ['停車達人', '阿嬤說明天幫你留位'] : n >= 12 ? ['老練騎士', '整排停得剛剛好'] : n >= 6 ? ['還算順手', '路過的阿伯點了點頭'] : n >= 1 ? ['新手上路', '後面的人在按喇叭了'] : ['還沒停進去', '機車還在馬路上繞'];
  const rushLv = k => Math.min(2 + k * 2, 26);
  const rush = (seed, k, solved = k) => gen('parking-R' + seed + '-' + k, rushLv(solved));
  root.PK = { W, H, cells, grid, range, solve, gen, stars, daily, level, twDate, won, LEVELS: 30, RUSH_SEC, SKIP_SEC, PERFECT_SEC, BONUS_EVERY, BONUS_SEC, verdict, rushLv, rush };
  if (typeof module !== 'undefined') module.exports = root.PK;
})(typeof window !== 'undefined' ? window : globalThis);
