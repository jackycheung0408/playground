/* 五子棋核心：規則（自由／禁手）、棋型表、AI（α-β＋VCF）。Node 與 Worker 共用。 */
(function (root) {
  'use strict';
  const N = 15, NN = 225, DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
  const P3 = [1, 3, 9, 27, 81, 243, 729, 2187];
  // 棋型：0 無 1 眠二 2 活二 3 眠三 4 活三 5 衝四 6 活四 7 五連
  const SHAPE = new Uint8Array(6561);
  (function () {
    const memo = new Int8Array(6561).fill(-1);
    const enc = L => { let c = 0, j = 0; for (let i = 0; i < 9; i++) if (i != 4) c += L[i] * P3[j++]; return c };
    const run = L => { let a = 4, b = 4; while (a > 0 && L[a - 1] == 1) a--; while (b < 8 && L[b + 1] == 1) b++; return b - a + 1 };
    const fp = L => { let n = 0; for (let i = 0; i < 9; i++) if (L[i] == 0) { L[i] = 1; if (run(L) >= 5) n++; L[i] = 0 } return n };
    function sh(L) {
      const c = enc(L); if (memo[c] >= 0) return memo[c];
      let r = 0;
      if (run(L) >= 5) r = 7;
      else { const f = fp(L); if (f >= 2) r = 6; else if (f == 1) r = 5; else {
        for (let i = 0; i < 9; i++) if (L[i] == 0) { L[i] = 1; const s = sh(L); L[i] = 0;
          if (s == 6) { r = 4; break } if (s == 5 && r < 3) r = 3; else if (s == 4 && r < 2) r = 2; else if (s == 3 && r < 1) r = 1 }
      } }
      return memo[c] = r;
    }
    const L = new Array(9);
    for (let c = 0; c < 6561; c++) { let v = c, j = 0; for (let i = 0; i < 9; i++) { if (i == 4) { L[i] = 1; continue } L[i] = v % 3; v = (v / 3) | 0; j++ } SHAPE[c] = sh(L) }
  })();

  const inb = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
  function lineCode(b, p, dx, dy, c) {
    const x = p % N, y = (p / N) | 0; let code = 0, j = 0;
    for (let k = -4; k <= 4; k++) { if (!k) continue; const nx = x + k * dx, ny = y + k * dy;
      const v = !inb(nx, ny) ? 2 : (b[ny * N + nx] == 0 ? 0 : b[ny * N + nx] == c ? 1 : 2); code += v * P3[j++] }
    return code;
  }
  const shapes = (b, p, c) => DIRS.map(([dx, dy]) => SHAPE[lineCode(b, p, dx, dy, c)]);
  const PV = [0, 4, 40, 60, 600, 1500, 0, 0];
  function ptScore(b, p, c) {
    let n7 = 0, n6 = 0, n5 = 0, n4 = 0, s = 0;
    for (let d = 0; d < 4; d++) { const h = SHAPE[lineCode(b, p, DIRS[d][0], DIRS[d][1], c)];
      if (h == 7) n7++; else if (h == 6) n6++; else if (h == 5) n5++; else if (h == 4) n4++; s += PV[h] }
    if (n7) return 1e7; if (n6 || n5 >= 2) return 1e6; if (n5 && n4) return 2e5; if (n4 >= 2) return 5e4; return s;
  }
  function runLen(b, p, dx, dy, c) {
    const x = p % N, y = (p / N) | 0; let n = 1;
    for (let k = 1; inb(x + k * dx, y + k * dy) && b[(y + k * dy) * N + x + k * dx] == c; k++) n++;
    for (let k = 1; inb(x - k * dx, y - k * dy) && b[(y - k * dy) * N + x - k * dx] == c; k++) n++;
    return n;
  }
  // 在 p 剛落子 c 後：五連的那條線（renju 時黑長連不算）
  function winLine(b, p, renju) {
    const c = b[p]; if (!c) return null; const x = p % N, y = (p / N) | 0;
    for (const [dx, dy] of DIRS) { const n = runLen(b, p, dx, dy, c);
      if (n == 5 || (n > 5 && !(renju && c == 1))) { const out = [p];
        for (let k = 1; inb(x + k * dx, y + k * dy) && b[(y + k * dy) * N + x + k * dx] == c; k++) out.push((y + k * dy) * N + x + k * dx);
        for (let k = 1; inb(x - k * dx, y - k * dy) && b[(y - k * dy) * N + x - k * dx] == c; k++) out.push((y - k * dy) * N + x - k * dx);
        return out } }
    return null;
  }
  // 禁手（黑）：在線上 d 放哪些點會形成剛好五連（經過 p）
  function fivePts(b, p, dx, dy) {
    const x = p % N, y = (p / N) | 0, out = [];
    for (let k = -5; k <= 5; k++) { if (!k) continue; const nx = x + k * dx, ny = y + k * dy; if (!inb(nx, ny)) continue;
      const q = ny * N + nx; if (b[q]) continue; b[q] = 1; if (runLen(b, p, dx, dy, 1) == 5 && runLen(b, q, dx, dy, 1) == 5) out.push(k); b[q] = 0 }
    return out;
  }
  function forbidKind(b, p, depth) {
    if (b[p]) return null; depth = depth || 0;
    b[p] = 1; let r = null;
    try {
      let five = false, over = false;
      for (const [dx, dy] of DIRS) { const n = runLen(b, p, dx, dy, 1); if (n == 5) five = true; else if (n > 5) over = true }
      if (five) return null; if (over) return '長連';
      let fours = 0, threes = 0; const x = p % N, y = (p / N) | 0;
      for (const [dx, dy] of DIRS) {
        const f = fivePts(b, p, dx, dy);
        if (f.length) { fours += (f.length == 2 && f[1] - f[0] == 5) ? 1 : Math.min(2, f.length); continue }
        if (depth >= 2) continue;
        for (let k = -4; k <= 4; k++) { if (!k) continue; const nx = x + k * dx, ny = y + k * dy; if (!inb(nx, ny)) continue;
          const q = ny * N + nx; if (b[q]) continue;
          b[q] = 1; const g = fivePts(b, p, dx, dy); b[q] = 0;
          if (g.length == 2 && g[1] - g[0] == 5 && !forbidKind(b, q, depth + 1)) { threes++; break } }
      }
      if (fours >= 2) r = '四四'; else if (threes >= 2) r = '三三';
    } finally { b[p] = 0 }
    return r;
  }
  const isForbidden = (b, p) => !!forbidKind(b, p, 0);

  // ===== AI =====
  const ZA = new Int32Array(NN * 3), ZB = new Int32Array(NN * 3);
  (function () { let s = 0x9e3779b9; const r = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return s | 0 }; for (let i = 0; i < NN * 3; i++) { ZA[i] = r(); ZB[i] = r() } })();
  const SV = [0, 1, 8, 10, 60, 80, 1000, 100000];
  const WIN = 1e9, TIMEOUT = {};

  function Engine(board, renju) {
    this.b = Int8Array.from(board); this.renju = !!renju; this.nb = new Int16Array(NN); this.h1 = 0; this.h2 = 0; this.n = 0;
    for (let p = 0; p < NN; p++) if (this.b[p]) { const c = this.b[p]; this.b[p] = 0; this.put(p, c) }
  }
  Engine.prototype.put = function (p, c) {
    this.b[p] = c; this.h1 ^= ZA[p * 3 + c]; this.h2 ^= ZB[p * 3 + c]; this.n++;
    const x = p % N, y = (p / N) | 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (inb(x + dx, y + dy)) this.nb[(y + dy) * N + x + dx]++;
  };
  Engine.prototype.take = function (p) {
    const c = this.b[p]; this.b[p] = 0; this.h1 ^= ZA[p * 3 + c]; this.h2 ^= ZB[p * 3 + c]; this.n--;
    const x = p % N, y = (p / N) | 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (inb(x + dx, y + dy)) this.nb[(y + dy) * N + x + dx]--;
  };
  Engine.prototype.gen = function (side) {
    const b = this.b, o = 3 - side, out = [];
    for (let p = 0; p < NN; p++) {
      if (b[p] || !this.nb[p]) continue;
      let my = ptScore(b, p, side), op = ptScore(b, p, o);
      if (this.renju) {
        if (side == 1 && my >= 5e4 && isForbidden(b, p)) continue;
        if (o == 1 && op >= 5e4 && isForbidden(b, p)) op = 0;
      }
      out.push({ p, my, op, ord: my + op * 0.85 });
    }
    return out;
  };
  Engine.prototype.evalB = function (side) {
    const b = this.b; let s1 = 0, s2 = 0;
    for (let p = 0; p < NN; p++) { const c = b[p]; if (!c) continue; let s = 0;
      for (let d = 0; d < 4; d++) s += SV[SHAPE[lineCode(b, p, DIRS[d][0], DIRS[d][1], c)]];
      if (c == 1) s1 += s; else s2 += s }
    const me = side == 1 ? s1 : s2, op = side == 1 ? s2 : s1;
    return me * 1.15 - op;
  };
  // 連續衝四勝（VCF）
  Engine.prototype.vcf = function (side, depth, budget) {
    const o = 3 - side, b = this.b;
    if (budget.n-- <= 0 || depth <= 0) return 0;
    const c = this.gen(side);
    for (const m of c) if (m.my >= 1e7) return m.p;
    if (c.some(m => m.op >= 1e7)) return 0;
    const fours = c.filter(m => m.my >= 1e6 || shapes(b, m.p, side).some(h => h == 5 || h == 6)).sort((a, z) => z.my - a.my);
    for (const m of fours) {
      if (m.my >= 1e6) return m.p;
      this.put(m.p, side);
      // 守方唯一的擋點
      let q = -1, cnt = 0; const x = m.p % N, y = (m.p / N) | 0;
      for (const [dx, dy] of DIRS) for (let k = -4; k <= 4; k++) { if (!k) continue; const nx = x + k * dx, ny = y + k * dy;
        if (!inb(nx, ny)) continue; const pp = ny * N + nx; if (b[pp]) continue;
        if (ptScore(b, pp, side) >= 1e7 && !(this.renju && side == 1 && isForbidden(b, pp))) { if (pp != q) { q = pp; cnt++ } } }
      let ok = false;
      if (cnt == 1) {
        // 守方不能先成五
        let defFive = false; for (const d of this.gen(o)) if (d.my >= 1e7) { defFive = true; break }
        if (!defFive) { this.put(q, o); ok = !!this.vcf(side, depth - 1, budget); this.take(q) }
      } else if (cnt >= 2) ok = true;
      this.take(m.p);
      if (ok) return m.p;
      if (budget.n <= 0) return 0;
    }
    return 0;
  };
  Engine.prototype.search = function (depth, a, bt, side, ply) {
    if ((++this.nodes & 511) == 0 && Date.now() > this.deadline) throw TIMEOUT;
    const tt = this.tt.get(this.h1);
    if (tt && tt.h2 == this.h2 && tt.d >= depth) {
      if (tt.f == 0) return tt.v; if (tt.f == 1 && tt.v >= bt) return tt.v; if (tt.f == -1 && tt.v <= a) return tt.v;
    }
    const c = this.gen(side);
    if (!c.length) return 0;
    let maxMy = 0; for (const m of c) if (m.my > maxMy) maxMy = m.my;
    if (maxMy >= 1e7) return WIN - ply;
    const fiveO = c.filter(m => m.op >= 1e7);
    let moves;
    if (fiveO.length) { if (fiveO.length >= 2) return -(WIN - ply - 1); moves = fiveO }
    else if (maxMy >= 1e6) return WIN - ply - 2;
    else if (depth <= 0) return this.evalB(side);
    else {
      c.sort((x, z) => z.ord - x.ord);
      const maxOp = c[0] && Math.max(...c.map(m => m.op));
      if (maxOp >= 1e6) { // 對方下一手成活四：只考慮擋與自己衝四
        moves = c.filter(m => m.op >= 600 || m.my >= 1500); if (!moves.length) moves = c;
        moves = moves.slice(0, this.K + 4);
      } else moves = c.slice(0, this.K);
      if (tt && tt.m >= 0) { const i = moves.findIndex(m => m.p == tt.m); if (i > 0) moves.unshift(moves.splice(i, 1)[0]) }
    }
    const a0 = a; let best = -Infinity, bm = -1;
    for (const m of moves) {
      this.put(m.p, side);
      let v;
      try { v = -this.search(depth - 1, -bt, -a, 3 - side, ply + 1) } finally { this.take(m.p) }
      if (v > best) { best = v; bm = m.p } if (v > a) a = v; if (a >= bt) break;
    }
    this.tt.set(this.h1, { h2: this.h2, d: depth, v: best, f: best <= a0 ? -1 : best >= bt ? 1 : 0, m: bm });
    return best;
  };

  const LV = [
    { depth: 1, K: 6, time: 300, vcf: 0, noise: 0.45 },
    { depth: 4, K: 8, time: 900, vcf: 6, noise: 0.06 },
    { depth: 12, K: 10, time: 2000, vcf: 16, noise: 0 },
  ];
  // 回傳 { move, info }
  function think(board, side, opt) {
    opt = opt || {}; const L = Object.assign({}, LV[opt.level == null ? 2 : opt.level]); if (opt.time) L.time = opt.time;
    const rnd = opt.rng || Math.random;
    const E = new Engine(board, opt.renju), b = E.b;
    if (E.n == 0) return { move: 7 * N + 7, info: '開局天元' };
    if (E.n == 1) { const p = b.findIndex(v => v); const x = p % N, y = (p / N) | 0;
      const opts = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && inb(x + dx, y + dy)) opts.push((y + dy) * N + x + dx);
      opts.sort((u, v) => Math.hypot(u % N - 7, ((u / N) | 0) - 7) - Math.hypot(v % N - 7, ((v / N) | 0) - 7));
      return { move: opts[Math.floor(rnd() * Math.min(3, opts.length))], info: '開局' } }
    const c = E.gen(side); if (!c.length) return { move: -1, info: '無處可下' };
    c.sort((x, z) => z.ord - x.ord);
    const win = c.find(m => m.my >= 1e7); if (win) return { move: win.p, info: '成五' };
    const blk = c.filter(m => m.op >= 1e7);
    if (blk.length) return { move: blk.sort((x, z) => z.my - x.my)[0].p, info: '擋五' };
    const l4 = c.find(m => m.my >= 1e6); if (l4) return { move: l4.p, info: '活四' };
    if (L.vcf) { const v = E.vcf(side, L.vcf, { n: opt.level == 2 ? 30000 : 3000 }); if (v) return { move: v, info: '連續衝四' } }
    if (L.noise > 0 && rnd() < L.noise) { // 失誤：從前幾名隨機挑
      const pool = c.slice(0, opt.level == 0 ? 5 : 3); return { move: pool[Math.floor(rnd() * pool.length)].p, info: '隨手' } }
    E.tt = new Map(); E.K = L.K; E.nodes = 0; E.deadline = Date.now() + L.time;
    let bestMove = c[0].p, bestV = 0, reached = 0;
    const rootK = Math.min(c.length, L.K + 6), maxOp = Math.max(...c.map(m => m.op));
    let root = maxOp >= 1e6 ? c.filter(m => m.op >= 600 || m.my >= 1500) : c.slice(0, rootK);
    if (!root.length) root = c.slice(0, rootK);
    try {
      for (let d = 1; d <= L.depth; d++) {
        let a = -Infinity, bm = root[0].p, bv = -Infinity;
        for (const m of root) {
          E.put(m.p, side); let v;
          try { v = -E.search(d - 1, -Infinity, -a, 3 - side, 1) } finally { E.take(m.p) }
          m.v = v; if (v > bv) { bv = v; bm = m.p } if (v > a) a = v;
        }
        bestMove = bm; bestV = bv; reached = d;
        root.sort((x, z) => z.v - x.v);
        if (bv >= WIN - 100 || bv <= -WIN + 100) break;
      }
    } catch (e) { if (e !== TIMEOUT) throw e }
    return { move: bestMove, info: '深度 ' + reached + '・' + E.nodes + ' 節點・' + (bestV >= WIN - 100 ? '必勝' : bestV <= -WIN + 100 ? '危' : Math.round(bestV)) };
  }

  const api = { N, NN, SHAPE, shapes, ptScore, winLine, forbidKind, isForbidden, think, Engine };
  if (typeof module != 'undefined' && module.exports) module.exports = api; else root.Gomoku = api;
})(typeof self != 'undefined' ? self : this);
