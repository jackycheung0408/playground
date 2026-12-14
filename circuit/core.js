// 電路連線：格子、旋轉、通電判定（含紅藍雙色短路、邏輯閘）、程式出題（每關都用判定器驗證有解）
// 方向位元 N=1 E=2 S=4 W=8；格子種類 e 空 / w 電線 / s 電源 / b 燈泡 / x 跨線橋 / g 邏輯閘
(function (root) {
  'use strict';
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], BIT = [1, 2, 4, 8], OPP = [2, 3, 0, 1];
  const rot = m => ((m << 1) | (m >> 3)) & 15;
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
  function hashStr(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }
  function twDate(t) { return new Date((t == null ? Date.now() : t) + 8 * 3600e3).toISOString().slice(0, 10) }
  const COL = { R: 1, B: 2 };
  // 從 a 轉到 b 要點幾下（順時針），轉不到回 -1
  function taps(a, b) { let m = a; for (let k = 0; k < 4; k++) { if (m === b) return k; m = rot(m) } return -1 }
  const canRot = t => (t.t === 'w' || t.t === 's' || t.t === 'b') && rot(t.m) !== t.m;

  // ---------- 判定 ----------
  function evaluate(L) {
    const { w, h, cells } = L, n = w * h;
    const node = (i, s) => {
      const t = cells[i];
      if (t.t === 'w' || t.t === 's' || t.t === 'b') return t.m & BIT[s] ? i * 4 : -1;
      if (t.t === 'x') return i * 4 + (s & 1);
      if (t.t === 'g') return (t.out === s || t.ins.includes(s)) ? i * 4 + s : -1;
      return -1;
    };
    const P = new Int32Array(n * 4).map((_, k) => k);
    const f = k => { while (P[k] !== k) k = P[k] = P[P[k]]; return k };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      for (const s of [1, 2]) {
        const nx = x + DX[s], ny = y + DY[s]; if (nx >= w || ny >= h) continue;
        const a = node(i, s), b = node(ny * w + nx, OPP[s]);
        if (a >= 0 && b >= 0) P[f(a)] = f(b);
      }
    }
    const gates = []; cells.forEach((t, i) => { if (t.t === 'g') gates.push(i) });
    let on = gates.map(() => false), col, stable = false;
    for (let it = 0; it < gates.length * 2 + 3; it++) {
      col = new Uint8Array(n * 4);
      cells.forEach((t, i) => { if (t.t === 's') col[f(i * 4)] |= COL[t.c] });
      gates.forEach((gi, k) => { if (on[k]) { const t = cells[gi]; col[f(gi * 4 + t.out)] |= COL[t.c] } });
      const nx = gates.map(gi => {
        const t = cells[gi], p = t.ins.map(s => col[f(gi * 4 + s)] > 0);
        return t.op === 'NOT' ? !p[0] : t.op === 'AND' ? p[0] && p[1] : p[0] || p[1];
      });
      if (nx.every((v, k) => v === on[k])) { stable = true; break }
      on = nx;
    }
    const C = k => col[f(k)];
    let short = false; for (let k = 0; k < n * 4; k++) if (col[k] === 3) short = true;
    const bulbs = []; let ok = 0;
    cells.forEach((t, i) => {
      if (t.t !== 'b') return; const c = C(i * 4);
      const st = c === 0 ? 'off' : c === 3 ? 'short' : c === COL[t.c] ? 'ok' : 'wrong';
      bulbs.push({ i, st }); if (st === 'ok') ok++;
    });
    return { C, on, gates, stable, short, bulbs, ok, win: stable && !short && ok === bulbs.length && bulbs.length > 0 };
  }

  // ---------- 出題 ----------
  function gen(spec, seed) {
    for (let tryN = 0; tryN < 400; tryN++) { const L = attempt(spec, rng(seed * 7919 + tryN * 104729 + 1)); if (L) { L.seed = seed; return L } }
    throw new Error('gen failed ' + JSON.stringify(spec));
  }
  function attempt(sp, R) {
    const w = sp.w, h = sp.h, n = w * h, ri = k => Math.floor(R() * k);
    const cells = Array.from({ length: n }, () => ({ t: 'e', m: 0 }));
    const own = new Int16Array(n).fill(-1);
    const free = new Set();
    const xy = i => [i % w, (i / w) | 0], at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? -1 : y * w + x;
    const nb = (i, s) => { const [x, y] = xy(i); return at(x + DX[s], y + DY[s]) };
    const empties = () => cells.map((t, i) => t.t === 'e' ? i : -1).filter(i => i >= 0);
    const pick = (ok) => { const e = empties().filter(ok); return e.length ? e[ri(e.length)] : -1 };
    const wt = Array.from({ length: n }, () => 1 + R() * 3);
    // 網路：0 紅電源、1 藍電源、2+k 第 k 個閘的輸出
    const netCol = [];
    function place(i, t, net) { cells[i] = t; own[i] = net }
    // 從 start 走到 net 的樹（Dijkstra，隨機權重讓路線彎）
    function route(start, net, noDir) {
      const inTree = i => own[i] === net && (cells[i].t === 'w' || cells[i].t === 's') && i !== start;
      const key = (i, d) => i * 5 + d, dist = new Map(), prev = new Map();
      const Q = [[0, start, 4]]; dist.set(key(start, 4), 0);
      let goal = null;
      while (Q.length) {
        let bi = 0; for (let k = 1; k < Q.length; k++) if (Q[k][0] < Q[bi][0]) bi = k;
        const [dc, i, d] = Q.splice(bi, 1)[0];
        if (dc > dist.get(key(i, d))) continue;
        if (i !== start && inTree(i)) { goal = key(i, d); break }
        const crossing = i !== start && cells[i].t === 'w' && own[i] !== net;
        for (let s = 0; s < 4; s++) {
          if (crossing && s !== d) continue;
          if (i === start && s === noDir) continue;
          const j = nb(i, s); if (j < 0) continue; const t = cells[j];
          let okk = false;
          if (inTree(j)) okk = true;
          else if (t.t === 'e' && !free.has(j)) okk = true;
          else if (sp.cross && t.t === 'w' && own[j] !== net && own[j] >= 0 && (t.m === (s & 1 ? 5 : 10))) okk = true;
          if (!okk) continue;
          const nd = dc + wt[j], k2 = key(j, s);
          if (nd < (dist.get(k2) ?? 1e9)) { dist.set(k2, nd); prev.set(k2, key(i, d)); Q.push([nd, j, s]) }
        }
      }
      if (goal == null) return false;
      const path = []; for (let k = goal; k != null; k = prev.get(k)) path.unshift(k);
      const ids = path.map(k => (k / 5) | 0);
      if (new Set(ids).size !== ids.length) return false;
      for (let k = 0; k + 1 < path.length; k++) {
        const a = ids[k], b = ids[k + 1], s = path[k + 1] % 5;
        cells[a].m |= BIT[s];
        const t = cells[b];
        if (k + 1 < path.length - 1 && t.t === 'w' && own[b] !== net) { cells[b] = { t: 'x', m: 15 }; own[b] = -2; continue }
        if (t.t === 'e') { cells[b] = { t: 'w', m: 0 }; own[b] = net }
        cells[b].m |= BIT[OPP[s]];
      }
      // 跨線橋那格在路線中段（不是終點）時已經換成 x，還要把前一格的開口留著
      return true;
    }
    const far = (i, net, d) => { const [x, y] = xy(i); for (let j = 0; j < n; j++) if (own[j] === net) { const [a, b] = xy(j); if (Math.abs(a - x) + Math.abs(b - y) < d) return false } return true };
    const hasEmptyNb = i => [0, 1, 2, 3].some(s => { const j = nb(i, s); return j >= 0 && cells[j].t === 'e' });
    // 電源
    const srcs = [['R', sp.R != null], ['B', !!sp.B]];
    for (let k = 0; k < 2; k++) {
      netCol[k] = srcs[k][0]; if (!srcs[k][1] && !(sp.gates || []).some(g => g.from && g.from.includes(srcs[k][0]))) continue;
      const i = pick(j => hasEmptyNb(j) && (k === 0 || far(j, 0, 3))); if (i < 0) return null;
      place(i, { t: 's', m: 0, c: srcs[k][0] }, k);
    }
    // 邏輯閘
    const stubs = [];
    for (const [gk, g] of (sp.gates || []).entries()) {
      const net = 2 + gk; netCol[net] = g.c;
      const i = pick(j => { const [x, y] = xy(j); return x > 0 && y > 0 && x < w - 1 && y < h - 1 && [0, 1, 2, 3].every(s => cells[nb(j, s)].t === 'e') });
      if (i < 0) return null;
      const out = ri(4), rest = [0, 1, 2, 3].filter(s => s !== out);
      const ins = g.op === 'NOT' ? [OPP[out]] : (() => { const r = rest.slice(); r.splice(ri(3), 1); return r })();
      place(i, { t: 'g', m: 0, op: g.op, c: g.c, ins, out }, -3);
      const o = nb(i, out); place(o, { t: 'w', m: BIT[OPP[out]] }, net);
      ins.forEach((s, q) => { const j = nb(i, s); stubs.push({ j, s, g, q, net: g.op === 'NOT' ? 0 : (g.from[q] === 'R' ? 0 : 1) }); place(j, { t: 'w', m: BIT[OPP[s]] }, -4) });
    }
    // 閘的輸入先接
    for (const st of stubs) {
      own[st.j] = st.net;
      if (st.g.op === 'NOT') {
        // NOT 的輸入：先接一條通往紅電源的線，之後整條變「自由格」，解答要把它轉斷
        const before = new Set(); cells.forEach((t, i) => { if (t.t !== 'e') before.add(i) });
        if (!route(st.j, 0, OPP[st.s])) return null;
        cells.forEach((t, i) => { if (!before.has(i) && t.t === 'w') free.add(i) }); free.add(st.j);
        // 終點（紅網上的那格）多了一個開口，收回
        continue;
      }
      if (!route(st.j, st.net, OPP[st.s])) return null;
    }
    // 燈泡
    const plan = [];
    (sp.gates || []).forEach((g, k) => { for (let q = 0; q < g.bulbs; q++) plan.push(2 + k) });
    for (let q = 0; q < (sp.R || 0); q++) plan.push(0);
    for (let q = 0; q < (sp.B || 0); q++) plan.push(1);
    for (const net of plan) {
      const i = pick(j => hasEmptyNb(j) && far(j, net, 2) && !free.has(j)); if (i < 0) return null;
      place(i, { t: 'b', m: 0, c: netCol[net] }, net + 100);
      own[i] = net + 100;
      // 燈泡是起點：暫時用 net 身分走
      own[i] = -5; const ok = route(i, net, -1); if (!ok) return null; own[i] = net + 100;
    }
    // 自由格（NOT 的誘餌線）先拿掉，修正被多開口的格子
    const freeM = new Map(), notPath = new Set(free); for (const i of free) { freeM.set(i, cells[i].m); }
    for (const i of free) { cells[i] = { t: 'e', m: 0 } }
    // 所有非自由格的開口要對上（自由格拿掉後，鄰居可能開口朝空格：收回）
    for (let i = 0; i < n; i++) { const t = cells[i]; if (t.t !== 'w' && t.t !== 's') continue; for (let s = 0; s < 4; s++) if (t.m & BIT[s]) { const j = nb(i, s); if (j >= 0 && free.has(j)) t.m &= ~BIT[s] } }
    for (let i = 0; i < n; i++) { const t = cells[i]; if ((t.t === 'w' || t.t === 's') && t.m === 0) return null }
    const L = { w, h, cells };
    if (!evaluate(L).win) return null;
    // 誘餌
    for (const i of empties()) if (R() < (sp.decoy || 0)) { free.add(i); freeM.set(i, [1, 3, 5, 7, 3, 5][ri(6)]) }
    // 自由格一格一格放回，挑讓解答仍成立的方向（NOT 的線優先保持原方向）
    const order = [...free]; for (let k = order.length - 1; k > 0; k--) { const j = ri(k + 1);[order[k], order[j]] = [order[j], order[k]] }
    for (const i of order) {
      let m = freeM.get(i); const r0 = ri(4); for (let k = 0; k < r0 && !notPath.has(i); k++) m = rot(m);
      cells[i] = { t: 'w', m: 0 }; let put = false;
      for (let k = 0; k < 4; k++, m = rot(m)) { cells[i].m = m; if (evaluate(L).win) { put = true; break } }
      if (!put) cells[i] = { t: 'e', m: 0 };
    }
    if (!evaluate(L).win) return null;
    // 記解答、打亂
    let rotN = 0;
    for (const t of cells) { t.sm = t.m; if (canRot(t)) { rotN++; const k = ri(4); for (let q = 0; q < k; q++) t.m = rot(t.m) } }
    if (rotN < 3) return null;
    if (evaluate(L).win) return null;
    // 誘餌：維持打亂後方向也成立就把解答改成那個（par 更準）
    for (const i of order) { const t = cells[i]; if (t.t !== 'w' || t.m === t.sm) continue; const keep = t.sm; const cur = t.m; cells.forEach(c => { c._m = c.m; c.m = c.sm }); t.m = cur; const ok = evaluate(L).win; cells.forEach(c => { c.m = c._m; delete c._m }); if (ok) t.sm = cur; else t.sm = keep }
    L.par = cells.reduce((a, t) => a + (canRot(t) ? taps(t.m, t.sm) : 0), 0);
    if (L.par < 3) return null;
    return L;
  }
  function solve(L) { const C = clone(L); C.cells.forEach(t => t.m = t.sm); return C }
  function clone(L) { return { ...L, cells: L.cells.map(t => ({ ...t, ins: t.ins && t.ins.slice() })) } }

  // ---------- 關卡表（32 關，越後面越難；tip 是教學） ----------
  const SPECS = [
    { w: 3, h: 3, R: 1, tip: '點格子把電線轉 90°，讓電從電池流到燈泡' },
    { w: 4, h: 4, R: 1, tip: '每個燈泡都要亮才過關' },
    { w: 4, h: 4, R: 2, tip: 'T 字線可以把電分成兩路' },
    { w: 4, h: 5, R: 2 },
    { w: 5, h: 5, R: 3, tip: '點越少下越好：三星要在標準步數內' },
    { w: 5, h: 5, R: 3, decoy: .3, tip: '沒用到的雜線可以不管它' },
    { w: 5, h: 6, R: 4, decoy: .3 },
    { w: 6, h: 6, R: 4, decoy: .4 },
    { w: 4, h: 5, R: 1, B: 1, tip: '藍電只能點亮藍燈。紅藍碰在一起會短路！' },
    { w: 5, h: 5, R: 1, B: 2, decoy: .2 },
    { w: 5, h: 5, R: 2, B: 2, decoy: .3 },
    { w: 5, h: 6, R: 2, B: 2, cross: 1, tip: '跨線橋：兩條線交叉經過，各走各的不會碰到' },
    { w: 6, h: 6, R: 2, B: 2, cross: 1, decoy: .3 },
    { w: 6, h: 6, R: 3, B: 3, cross: 1, decoy: .3 },
    { w: 5, h: 5, R: 1, gates: [{ op: 'NOT', c: 'B', bulbs: 1 }], tip: 'NOT 閘：輸入「沒電」時才輸出。別讓紅電流進去' },
    { w: 5, h: 6, R: 1, gates: [{ op: 'NOT', c: 'R', bulbs: 2 }], decoy: .2 },
    { w: 6, h: 6, R: 2, gates: [{ op: 'NOT', c: 'B', bulbs: 2 }], decoy: .3 },
    { w: 5, h: 5, gates: [{ op: 'AND', c: 'R', from: 'RB', bulbs: 1 }], tip: 'AND 閘：兩個輸入都有電才輸出（顏色看閘）' },
    { w: 5, h: 6, B: 1, gates: [{ op: 'AND', c: 'R', from: 'RB', bulbs: 2 }], decoy: .2 },
    { w: 6, h: 6, R: 1, B: 1, gates: [{ op: 'AND', c: 'B', from: 'RR', bulbs: 2 }], decoy: .3 },
    { w: 5, h: 6, B: 1, gates: [{ op: 'OR', c: 'R', from: 'RB', bulbs: 1 }], tip: 'OR 閘：任一個輸入有電就輸出' },
    { w: 6, h: 6, R: 1, gates: [{ op: 'OR', c: 'B', from: 'RR', bulbs: 2 }], cross: 1, decoy: .3 },
    { w: 6, h: 6, R: 2, B: 2, cross: 1, decoy: .4 },
    { w: 6, h: 7, R: 3, B: 2, cross: 1, decoy: .4 },
    { w: 6, h: 7, R: 1, B: 1, gates: [{ op: 'NOT', c: 'B', bulbs: 1 }, { op: 'AND', c: 'R', from: 'RB', bulbs: 1 }], cross: 1, decoy: .3, tip: '兩個閘一起出現了' },
    { w: 6, h: 7, R: 2, gates: [{ op: 'OR', c: 'B', from: 'RR', bulbs: 2 }], cross: 1, decoy: .4 },
    { w: 7, h: 7, R: 3, B: 3, cross: 1, decoy: .4 },
    { w: 7, h: 7, R: 1, B: 1, gates: [{ op: 'AND', c: 'B', from: 'RB', bulbs: 2 }, { op: 'NOT', c: 'R', bulbs: 1 }], cross: 1, decoy: .3 },
    { w: 7, h: 7, R: 2, B: 1, gates: [{ op: 'OR', c: 'R', from: 'BB', bulbs: 1 }, { op: 'AND', c: 'B', from: 'RR', bulbs: 1 }], cross: 1, decoy: .3 },
    { w: 7, h: 8, R: 3, B: 3, cross: 1, decoy: .5 },
    { w: 7, h: 8, R: 2, B: 2, gates: [{ op: 'NOT', c: 'B', bulbs: 1 }, { op: 'OR', c: 'R', from: 'RB', bulbs: 1 }], cross: 1, decoy: .4 },
    { w: 7, h: 8, R: 2, B: 2, gates: [{ op: 'AND', c: 'R', from: 'RB', bulbs: 1 }, { op: 'AND', c: 'B', from: 'RB', bulbs: 1 }], cross: 1, decoy: .4, tip: '最後一關，加油！' },
  ];
  const CC_LAST = SPECS.length - 1;
  const DAILY = [
    { w: 6, h: 7, R: 3, B: 3, cross: 1, decoy: .4 },
    { w: 6, h: 7, R: 2, B: 1, gates: [{ op: 'AND', c: 'R', from: 'RB', bulbs: 2 }], cross: 1, decoy: .4 },
    { w: 6, h: 7, R: 2, B: 2, gates: [{ op: 'NOT', c: 'B', bulbs: 1 }], cross: 1, decoy: .4 },
    { w: 6, h: 7, R: 1, B: 2, gates: [{ op: 'OR', c: 'R', from: 'BB', bulbs: 2 }], cross: 1, decoy: .4 },
  ];
  const cache = {};
  function level(i) { return cache[i] || (cache[i] = gen(SPECS[i], 1000 + i * 37)) }
  function daily(day) { const hs = hashStr('cc' + day); return gen(DAILY[hs % DAILY.length], hs % 1000003) }
  // 限時連解：第 k 題從關卡表的難度帶裡隨機挑配方（每解一題往後推 1.5 關，20 題後封頂在最後幾關）
  function runSpec(k, R) { const lo = Math.min(CC_LAST - 3, Math.floor(k * 1.5)), hi = Math.min(CC_LAST, lo + 3); return lo + Math.floor(R() * (hi - lo + 1)) }
  // 生成後用判定器驗：解答全亮、無短路、打亂後沒過；不過就換種子重生
  function runLevel(k, seed) { const R = rng(hashStr('run' + seed + '#' + k));
    for (;;) { const si = runSpec(k, R), L = gen(SPECS[si], Math.floor(R() * 1e9)), E = evaluate(solve(L));
      if (E.win && E.stable && !E.short && !evaluate(L).win) return Object.assign(L, { spec: si, k }) } }
  const tip = i => SPECS[i] && SPECS[i].tip || '';
  function stars(par, n) { return n <= par ? 3 : n <= Math.ceil(par * 1.5) ? 2 : 1 }
  const validScore = s => Number.isInteger(s) && s >= 1 && s <= 999;
  const API = { DX, DY, BIT, OPP, rot, taps, canRot, rng, hashStr, twDate, evaluate, gen, level, daily, runLevel, tip, stars, validScore, solve, clone, N: SPECS.length, SPECS, DAILY };
  if (typeof module !== 'undefined') module.exports = API; else root.CC = API;
})(this);
