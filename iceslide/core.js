/* 滑冰撞牆：規則、BFS、關卡產生器（瀏覽器與 node 共用）
 * 格子：# 牆　. 冰　S 起點　E 出口　* 星星　_ 雪地（滑到就停）　A/B 傳送門（進 A 從 B 出、反之亦然，方向不變）　~ 薄冰（離開後碎成水，滑進水＝掉下去）
 * 模式：關卡有 E ＝滑進出口；沒有 E ＝吃完全部星星。 */
(function (root) {
  'use strict';
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // 上右下左
  function parse(rows) {
    const h = rows.length, w = rows[0].length, g = [];
    let start = -1, exit = -1; const stars = [], thin = [], portal = {};
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = rows[y][x], i = y * w + x; g.push(c);
      if (c === 'S') start = i; else if (c === 'E') exit = i; else if (c === '*') stars.push(i);
      else if (c === '~') thin.push(i); else if (c === 'A' || c === 'B') portal[c] = i;
    }
    const pair = {}; if (portal.A != null && portal.B != null) { pair[portal.A] = portal.B; pair[portal.B] = portal.A }
    const sIdx = {}, tIdx = {}; stars.forEach((s, k) => sIdx[s] = k); thin.forEach((t, k) => tIdx[t] = k);
    return { rows, w, h, g, start, exit, stars, thin, pair, sIdx, tIdx, mode: exit >= 0 ? 'exit' : 'stars', all: (1 << stars.length) - 1 };
  }
  // 一步：回傳 {p,s,b,path,res}；res: none(動不了) ok win fall loop
  function step(L, st, d) {
    let p = st.p, s = st.s, b = st.b; const path = [], [dx, dy] = DIRS[d];
    let moved = false, guard = 0;
    for (;;) {
      if (++guard > 400) return { p, s, b, path, res: 'loop' };
      const n = p + dy * L.w + dx, c = L.g[n];
      if (c === '#') break;
      if (L.tIdx[p] != null) b |= 1 << L.tIdx[p]; // 離開薄冰 → 碎
      moved = true; p = n; path.push(p);
      if (c === '~' && (b >> L.tIdx[n]) & 1) return { p, s, b, path, res: 'fall' };
      if (L.sIdx[n] != null) s |= 1 << L.sIdx[n];
      if (n === L.exit) return { p, s, b, path, res: 'win' };
      if (c === '_') break;
      if (L.pair[n] != null) {
        const q = L.pair[n], m = q + dy * L.w + dx; p = q; path.push(-1, q); // -1＝瞬移記號
        if (L.g[m] === '#') break;
      }
    }
    if (!moved) return { p, s, b, path, res: 'none' };
    return { p, s, b, path, res: L.mode === 'stars' && s === L.all ? 'win' : 'ok' };
  }
  function init(L) { return { p: L.start, s: 0, b: 0 } }
  const key = (L, st) => (st.p * (L.all + 1) + st.s) * (1 << L.thin.length) + st.b;
  // BFS 最少步數；回傳 {n, sol:[方向...], states}，無解 n=-1
  function solve(L, cap) {
    cap = cap || 300000;
    const s0 = init(L), seen = new Map([[key(L, s0), null]]), q = [s0], meta = [[-1, -1]];
    for (let h = 0; h < q.length; h++) {
      const st = q[h];
      for (let d = 0; d < 4; d++) {
        const r = step(L, st, d);
        if (r.res === 'none' || r.res === 'fall' || r.res === 'loop') continue;
        if (r.res === 'win') { const sol = [d]; for (let k = h; meta[k][0] >= 0; k = meta[k][0]) sol.unshift(meta[k][1]); return { n: sol.length, sol, states: q.length } }
        const ns = { p: r.p, s: r.s, b: r.b }, k = key(L, ns);
        if (seen.has(k)) continue; seen.set(k, 1); q.push(ns); meta.push([h, d]);
        if (q.length > cap) return { n: -1, sol: [], states: q.length };
      }
    }
    return { n: -1, sol: [], states: q.length };
  }
  // 照著解走一遍，回傳是否過關（測試用）
  function replay(L, sol) {
    let st = init(L);
    for (let i = 0; i < sol.length; i++) { const r = step(L, st, sol[i]); if (r.res === 'win') return i === sol.length - 1; if (r.res !== 'ok') return false; st = r }
    return false;
  }
  // ── 亂數與產生器 ──
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  function hashStr(s) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 }
  // o: {w,h,mode:'exit'|'stars',rock,stars,snow,portal,thin}
  function makeGrid(R, o) {
    const W = o.w, H = o.h, g = [];
    for (let y = 0; y < H; y++) { g.push([]); for (let x = 0; x < W; x++) g[y].push(x === 0 || y === 0 || x === W - 1 || y === H - 1 ? '#' : '.') }
    const free = () => { for (let t = 0; t < 200; t++) { const x = 1 + Math.floor(R() * (W - 2)), y = 1 + Math.floor(R() * (H - 2)); if (g[y][x] === '.') return [x, y] } return null };
    const put = (c, n) => { for (let i = 0; i < n; i++) { const f = free(); if (f) g[f[1]][f[0]] = c } };
    put('#', o.rock); put('S', 1);
    if (o.mode === 'exit') put('E', 1); put('*', o.stars || 0);
    put('_', o.snow || 0); put('~', o.thin || 0);
    if (o.portal) { put('A', 1); put('B', 1) }
    return g.map(r => r.join(''));
  }
  // 好關卡：步數在範圍內，而且不是只靠一條直線
  function generate(R, o, tries) {
    let best = null;
    for (let t = 0; t < (tries || 400); t++) {
      const rows = makeGrid(R, o), L = parse(rows);
      if (L.start < 0 || (o.mode === 'exit' && L.exit < 0)) continue;
      if (o.portal && Object.keys(L.pair).length < 2) continue;
      const r = solve(L, 120000);
      if (r.n < o.min || r.n > o.max) continue;
      // 特殊格要真的用得到：拿掉它（變冰）後最少步數要變或無解
      if (o.need && !needs(rows, o.need, r.n)) continue;
      const sc = r.n * 10 + Math.min(r.states, 400) / 40;
      if (!best || sc > best.sc) best = { rows, n: r.n, sol: r.sol, sc };
      if (best && t > (o.patience || 60)) break;
    }
    return best;
  }
  function needs(rows, chars, n) {
    for (const ch of chars) {
      const alt = rows.map(r => ch === 'A' ? r.replace(/[AB]/g, '.') : r.split(ch).join('.'));
      const r = solve(parse(alt), 120000);
      if (r.n === n) return false;
    }
    return true;
  }
  // 每日一題：用台灣日期當種子
  const DAILY_KINDS = [
    { w: 10, h: 12, mode: 'exit', rock: 16, snow: 3, portal: 1, min: 9, max: 16, need: 'A' },
    { w: 10, h: 12, mode: 'stars', rock: 14, stars: 5, snow: 2, min: 9, max: 16 },
    { w: 10, h: 12, mode: 'exit', rock: 15, thin: 4, stars: 0, min: 9, max: 16, need: '~' },
    { w: 10, h: 12, mode: 'stars', rock: 14, stars: 4, thin: 3, min: 9, max: 16 },
  ];
  function daily(date) {
    const R = rng(hashStr('ice' + date)), o = DAILY_KINDS[Math.floor(R() * DAILY_KINDS.length)];
    for (let k = 0; k < 6; k++) { const b = generate(R, Object.assign({}, o, { min: o.min - k, patience: 30 }), 300); if (b) return { rows: b.rows, par: b.n } }
    return { rows: ['#####', '#S.E#', '#####'], par: 1 };
  }
  // 限時連解：第 k 題（0 起算）的配方。場地、最少步數、機關隨 k 上升，10 題後封頂
  const RUN_MIX = [{ mode: 'exit' }, { mode: 'stars', stars: 3 }, { mode: 'exit', snow: 2 }, { mode: 'exit', portal: 1 }, { mode: 'exit', thin: 3 }, { mode: 'stars', stars: 4, snow: 2 }, { mode: 'stars', stars: 4, thin: 3 }, { mode: 'exit', snow: 2, portal: 1 }];
  function runSpec(k) { const t = Math.min(k, 10), w = 7 + Math.floor(t / 3), h = w + 2, min = 3 + Math.floor(t * .9);
    return Object.assign({ w, h, rock: Math.round(w * h / 8), min, max: min + 4, patience: 15 }, RUN_MIX[k < 2 ? 0 : k % RUN_MIX.length]) }
  // 生成後用 BFS 重算確認有解；生不出來就放寬下限重生（不會回傳無解題）
  function runLevel(k, seed) { const R = rng(hashStr('run' + seed + '#' + k)), o = runSpec(k);
    for (let n = 0; ; n++) { const b = generate(R, Object.assign({}, o, { min: Math.max(2, o.min - (n >> 1)) }), 150);
      if (b) { const r = solve(parse(b.rows)); if (r.n > 0) return { rows: b.rows, par: r.n, k } } } }
  function twDate(t) { return new Date((t || Date.now()) + 8 * 3600e3).toISOString().slice(0, 10) }
  function stars(par, n) { return n <= par ? 3 : n <= par + 2 ? 2 : 1 }
  const validScore = n => Number.isInteger(n) && n >= 1 && n <= 200;
  const API = { DIRS, parse, step, init, solve, replay, rng, hashStr, makeGrid, generate, needs, daily, runSpec, runLevel, twDate, stars, validScore, DAILY_KINDS };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.IS = API;
})(this);
