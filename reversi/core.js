// 黑白棋：規則＋AI（Node／Web Worker／瀏覽器共用）
// 外部用 64 格（s = row*8+col，0 空、1 黑、2 白）；引擎內部用 10×10 加框（3＝框）。
(function (root) {
  'use strict';
  const DIRS = [-11, -10, -9, -1, 1, 9, 10, 11];
  const toI = s => ((s >> 3) + 1) * 10 + (s & 7) + 1;
  const toS = i => ((i / 10 | 0) - 1) * 8 + (i % 10) - 1;
  const SQ = []; for (let s = 0; s < 64; s++) SQ.push(toI(s));

  // ===== 規則（64 格）=====
  function flipsOf(b, s, c) {
    if (b[s]) return [];
    const o = 3 - c, r0 = s >> 3, c0 = s & 7, out = [];
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      let r = r0 + dr, cc = c0 + dc; const run = [];
      while (r >= 0 && r < 8 && cc >= 0 && cc < 8 && b[r * 8 + cc] == o) { run.push(r * 8 + cc); r += dr; cc += dc }
      if (run.length && r >= 0 && r < 8 && cc >= 0 && cc < 8 && b[r * 8 + cc] == c) out.push(...run);
    }
    return out;
  }
  function legal(b, c) { const m = []; for (let s = 0; s < 64; s++) if (!b[s] && flipsOf(b, s, c).length) m.push(s); return m }
  function play(b, s, c) { const f = flipsOf(b, s, c); if (!f.length) return null; const nb = Array.from(b); nb[s] = c; for (const x of f) nb[x] = c; return { b: nb, flips: f } }
  function count(b) { let k = 0, w = 0, e = 0; for (let s = 0; s < 64; s++) b[s] == 1 ? k++ : b[s] == 2 ? w++ : e++; return { b: k, w, e } }
  function initial() { const b = new Array(64).fill(0); b[27] = b[36] = 2; b[28] = b[35] = 1; return b }
  // 終局：空格歸贏家（世界黑白棋聯盟算法）。回傳 c 方子數差
  function finalDiff(b, c) { const n = count(b), my = c == 1 ? n.b : n.w, op = c == 1 ? n.w : n.b; return my > op ? my - op + n.e : my < op ? my - op - n.e : 0 }
  // 下一個輪到誰：c 下完後，對手有步就對手，否則自己（對手跳過），都沒有回 0（終局）
  function nextSide(b, c) { if (legal(b, 3 - c).length) return 3 - c; if (legal(b, c).length) return c; return 0 }

  // ===== 位置權重（角落最大、X 位／C 位危險）=====
  const W64 = [
    120, -25, 20, 6, 6, 20, -25, 120,
    -25, -45, -4, -3, -3, -4, -45, -25,
    20, -4, 3, 1, 1, 3, -4, 20,
    6, -3, 1, 0, 0, 1, -3, 6,
    6, -3, 1, 0, 0, 1, -3, 6,
    20, -4, 3, 1, 1, 3, -4, 20,
    -25, -45, -4, -3, -3, -4, -45, -25,
    120, -25, 20, 6, 6, 20, -25, 120];
  const W = new Int16Array(100); for (let s = 0; s < 64; s++) W[SQ[s]] = W64[s];
  // 每個角 → 旁邊的 X、C 位
  const CORN = [[0, [9, 1, 8]], [7, [14, 6, 15]], [56, [49, 57, 48]], [63, [54, 62, 55]]].map(([c, a]) => [toI(c), a.map(toI)]);
  const ORDER = SQ.slice().sort((a, b) => W[b] - W[a]);

  // Zobrist（兩組 32 位元）
  let zs = 0x2545F491; const zr = () => { zs ^= zs << 13; zs ^= zs >>> 17; zs ^= zs << 5; return zs | 0 };
  const ZA = [new Int32Array(100), new Int32Array(100), new Int32Array(100)], ZB = [new Int32Array(100), new Int32Array(100), new Int32Array(100)];
  for (const i of SQ) for (const c of [1, 2]) { ZA[c][i] = zr(); ZB[c][i] = zr() }
  const ZSA = zr(), ZSB = zr();
  const TTN = 1 << 18, TTM = TTN - 1;

  function Engine(b64) {
    const b = this.b = new Int8Array(100).fill(3);
    let ha = 0, hb = 0;
    for (let s = 0; s < 64; s++) { const i = SQ[s]; b[i] = b64[s]; if (b64[s]) { ha ^= ZA[b64[s]][i]; hb ^= ZB[b64[s]][i] } }
    this.ha = ha; this.hb = hb;
    this.st = new Int16Array(4096); this.sp = 0;
    // 空格雙向串列（依權重排序）；0 當頭
    this.nx = new Int16Array(101); this.pv = new Int16Array(101);
    let last = 0, e = 0;
    for (const i of ORDER) if (!b[i]) { this.nx[last] = i; this.pv[i] = last; last = i; e++ }
    this.nx[last] = 0; this.pv[0] = last; this.empty = e;
    this.tk = new Int32Array(TTN); this.tc = new Int32Array(TTN); this.tv = new Int32Array(TTN);
    this.td = new Int8Array(TTN); this.tf = new Int8Array(TTN); this.tm = new Int8Array(TTN);
    this.nodes = 0; this.deadline = Infinity; this.lv = 3;
  }
  const P = Engine.prototype;
  const ABORT = { abort: 1 };
  P.can = function (i, c) {
    const b = this.b, o = 3 - c;
    for (let k = 0; k < 8; k++) { const d = DIRS[k]; let j = i + d; if (b[j] != o) continue; j += d; while (b[j] == o) j += d; if (b[j] == c) return true }
    return false;
  };
  P.move = function (i, c) {
    const b = this.b, o = 3 - c, st = this.st; let n = 0, ha = this.ha, hb = this.hb;
    for (let k = 0; k < 8; k++) {
      const d = DIRS[k]; let j = i + d; if (b[j] != o) continue; j += d; while (b[j] == o) j += d;
      if (b[j] != c) continue;
      for (j -= d; j != i; j -= d) { b[j] = c; st[this.sp++] = j; n++; ha ^= ZA[o][j] ^ ZA[c][j]; hb ^= ZB[o][j] ^ ZB[c][j] }
    }
    if (!n) return 0;
    b[i] = c; st[this.sp++] = n; this.ha = ha ^ ZA[c][i]; this.hb = hb ^ ZB[c][i];
    const p = this.pv[i], x = this.nx[i]; this.nx[p] = x; this.pv[x] = p; this.empty--;
    return n;
  };
  P.undo = function (i, c) {
    const b = this.b, o = 3 - c, st = this.st; let n = st[--this.sp], ha = this.ha ^ ZA[c][i], hb = this.hb ^ ZB[c][i];
    while (n--) { const j = st[--this.sp]; b[j] = o; ha ^= ZA[o][j] ^ ZA[c][j]; hb ^= ZB[o][j] ^ ZB[c][j] }
    b[i] = 0; this.ha = ha; this.hb = hb;
    const p = this.pv[i], x = this.nx[i]; this.nx[p] = i; this.pv[x] = i; this.empty++;
  };
  P.moves = function (c, out) { let n = 0; for (let i = this.nx[0]; i; i = this.nx[i]) if (this.can(i, c)) out[n++] = i; return n };
  P.mob = function (c) { let n = 0; for (let i = this.nx[0]; i; i = this.nx[i]) if (this.can(i, c)) n++; return n };
  P.diff = function (c) { // 終局子數差（空格歸贏家）
    const b = this.b; let d = 0; for (let k = 0; k < 64; k++) { const v = b[SQ[k]]; if (v == c) d++; else if (v) d-- }
    return d > 0 ? d + this.empty : d < 0 ? d - this.empty : 0;
  };

  // ===== 評估（c 方觀點）=====
  P.evaluate = function (c) {
    const b = this.b, o = 3 - c; let pos = 0, my = 0, op = 0, fm = 0, fo = 0;
    for (let k = 0; k < 64; k++) {
      const i = SQ[k], v = b[i]; if (!v) continue;
      if (v == c) { pos += W[i]; my++ } else { pos -= W[i]; op++ }
      if (this.lv > 0 && (!b[i - 11] || !b[i - 10] || !b[i - 9] || !b[i - 1] || !b[i + 1] || !b[i + 9] || !b[i + 10] || !b[i + 11])) { if (v == c) fm++; else fo++ }
    }
    // 角落已被佔：旁邊 X/C 位不再危險（佔角方的邊子算穩定）
    for (let k = 0; k < 4; k++) {
      const cr = CORN[k], cv = b[cr[0]]; if (!cv) continue;
      for (const a of cr[1]) { const v = b[a]; if (!v) continue; const adj = -W[a] + (v == cv ? 12 : 0); pos += v == c ? adj : -adj }
    }
    if (this.lv == 0) return pos;
    const e = this.empty;
    const mm = this.mob(c), mo = this.mob(o);
    let sc = pos;
    sc += Math.round((e > 20 ? 260 : 180) * (mm - mo) / (mm + mo + 2));
    sc += Math.round(120 * (fo - fm) / (fm + fo + 1));
    if (e < 18) sc += Math.round((18 - e) * 8 * (my - op) / (my + op));
    if (!mm && mo) sc -= 60; // 被迫跳過
    return sc;
  };

  // ===== 中盤搜尋：negamax α-β＋PVS＋置換表 =====
  const BIG = 100000;
  P.search = function (d, a, bt, c, passed) {
    if ((++this.nodes & 2047) == 0 && Date.now() > this.deadline) throw ABORT;
    if (d <= 0) return this.evaluate(c);
    const ka = this.ha ^ (c == 2 ? ZSA : 0), kb = this.hb ^ (c == 2 ? ZSB : 0), h = ka & TTM;
    let ttm = 0;
    if (this.tk[h] == ka && this.tc[h] == kb) {
      ttm = this.tm[h];
      if (this.td[h] >= d) { const v = this.tv[h], f = this.tf[h]; if (f == 0) return v; if (f == 1 && v >= bt) return v; if (f == 2 && v <= a) return v }
    }
    const ms = new Int16Array(32); let n = this.moves(c, ms);
    if (!n) {
      if (passed || !this.mob(3 - c)) return this.diff(c) * 1000 + (this.diff(c) > 0 ? BIG / 10 : this.diff(c) < 0 ? -BIG / 10 : 0);
      return -this.search(d - 1, -bt, -a, 3 - c, true);
    }
    // 排序：置換表好步 → 深度夠時用「對手行動力最少」
    if (d >= 3 && n > 1) {
      const key = new Int32Array(n);
      for (let k = 0; k < n; k++) { const i = ms[k]; this.move(i, c); key[k] = this.mob(3 - c) * 100 - W[i] - (i == ttm ? 1e6 : 0); this.undo(i, c) }
      const idx = Array.from({ length: n }, (_, k) => k).sort((x, y) => key[x] - key[y]); const cp = ms.slice(0, n); for (let k = 0; k < n; k++) ms[k] = cp[idx[k]];
    } else if (ttm) { for (let k = 1; k < n; k++) if (ms[k] == ttm) { ms[k] = ms[0]; ms[0] = ttm; break } }
    const a0 = a; let best = -Infinity, bm = ms[0];
    for (let k = 0; k < n; k++) {
      const i = ms[k]; this.move(i, c); let v;
      try {
        if (k == 0) v = -this.search(d - 1, -bt, -a, 3 - c, false);
        else { v = -this.search(d - 1, -a - 1, -a, 3 - c, false); if (v > a && v < bt) v = -this.search(d - 1, -bt, -v, 3 - c, false) }
      } finally { this.undo(i, c) }
      if (v > best) { best = v; bm = i }
      if (v > a) a = v;
      if (a >= bt) break;
    }
    this.tk[h] = ka; this.tc[h] = kb; this.tv[h] = best; this.td[h] = d; this.tm[h] = bm;
    this.tf[h] = best <= a0 ? 2 : best >= bt ? 1 : 0;
    return best;
  };

  // ===== 殘局完全解（子數差）=====
  P.solve = function (a, bt, c, passed) {
    if ((++this.nodes & 4095) == 0 && Date.now() > this.deadline) throw ABORT;
    const e = this.empty;
    if (!e) return this.diff(c);
    let best = -99, any = false;
    if (e > 6) {
      const ms = new Int16Array(e), key = new Int16Array(e); let n = 0;
      for (let i = this.nx[0]; i; i = this.nx[i]) if (this.move(i, c)) { key[n] = this.mob(3 - c) * 16 - (W[i] > 50 ? 8 : 0); ms[n++] = i; this.undo(i, c) }
      if (n) {
        any = true;
        for (let k = 0; k < n; k++) { // 選擇排序（n 小）
          let bk = k; for (let j = k + 1; j < n; j++) if (key[j] < key[bk]) bk = j;
          const i = ms[bk]; ms[bk] = ms[k]; key[bk] = key[k]; ms[k] = i;
          this.move(i, c); let v;
          try { v = -this.solve(-bt, -a, 3 - c, false) } finally { this.undo(i, c) }
          if (v > best) { best = v; if (v > a) { a = v; if (a >= bt) return a } }
        }
      }
    } else {
      for (let i = this.nx[0]; i; i = this.nx[i]) {
        if (!this.move(i, c)) continue; any = true; let v;
        try { v = -this.solve(-bt, -a, 3 - c, false) } finally { this.undo(i, c) }
        if (v > best) { best = v; if (v > a) { a = v; if (a >= bt) return a } }
      }
    }
    if (!any) { if (passed) return this.diff(c); return -this.solve(-bt, -a, 3 - c, true) }
    return best;
  };

  // ===== 對外：AI 想一步 =====
  // level 0 簡單、1 普通、2 困難、3 大師
  const LV = [
    { depth: 1, time: 0, end: 0, rand: .3 },
    { depth: 3, time: 0, end: 8, rand: .08 },
    { depth: 8, time: 600, end: 12, rand: 0 },
    { depth: 30, time: 1500, end: 14, rand: 0 }];
  function think(b64, c, opt) {
    opt = opt || {}; const L = LV[opt.level == null ? 3 : opt.level], rng = opt.rng || Math.random;
    const E = new Engine(b64); E.lv = opt.level == null ? 3 : opt.level;
    const ms = new Int16Array(32), n = E.moves(c, ms);
    if (!n) return { move: -1, info: '跳過' };
    if (n == 1) return { move: toS(ms[0]), info: '只有一步' };
    const t0 = Date.now(), time = opt.time != null ? opt.time : L.time;
    // 殘局完全讀
    const endN = opt.end != null ? opt.end : L.end;
    if (E.empty <= endN) {
      E.deadline = t0 + Math.max(1500, time * 3);
      try {
        const r = rootSolve(E, c, ms, n);
        return { move: toS(r.move), info: '算到底：' + (r.v > 0 ? '贏 ' + r.v : r.v < 0 ? '輸 ' + -r.v : '和'), exact: r.v, nodes: E.nodes };
      } catch (e) { if (e !== ABORT) throw e; E.deadline = Infinity }
    }
    // 中盤：迭代加深
    const sc = new Array(n).fill(0); let bestI = ms[0], depthDone = 0;
    E.deadline = time ? t0 + time : Infinity;
    const order = Array.from(ms.slice(0, n));
    for (let d = 1; d <= L.depth; d++) {
      try {
        let a = -Infinity, bm = order[0]; const vals = [];
        for (let k = 0; k < order.length; k++) {
          const i = order[k]; E.move(i, c); let v;
          try {
            if (L.rand > 0 || k == 0) v = -E.search(d - 1, -Infinity, -a + (L.rand > 0 ? 1e9 : 0), 3 - c, false);
            else { v = -E.search(d - 1, -a - 1, -a, 3 - c, false); if (v > a) v = -E.search(d - 1, -Infinity, -v, 3 - c, false) }
          } finally { E.undo(i, c) }
          vals.push([i, v]); if (v > a) { a = v; bm = i }
        }
        bestI = bm; depthDone = d;
        vals.sort((x, y) => y[1] - x[1]); order.length = 0; for (const [i, v] of vals) order.push(i);
        for (let k = 0; k < n; k++) sc[k] = (vals.find(x => x[0] == ms[k]) || [0, -1e9])[1];
        if (time && Date.now() - t0 > time * .45) break;
      } catch (e) { if (e !== ABORT) throw e; break }
    }
    // 低難度：偶爾挑次佳
    if (L.rand > 0 && rng() < L.rand) {
      const cand = Array.from(ms.slice(0, n)).map((i, k) => [i, sc[k]]).sort((x, y) => y[1] - x[1]);
      const pick = cand.slice(0, Math.min(cand.length, opt.level == 0 ? 4 : 2));
      bestI = pick[Math.floor(rng() * pick.length)][0];
    }
    return { move: toS(bestI), info: '深度 ' + depthDone, depth: depthDone, nodes: E.nodes };
  }
  function rootSolve(E, c, ms, n) {
    const order = Array.from(ms.slice(0, n)).map(i => { E.move(i, c); const k = E.mob(3 - c); E.undo(i, c); return [i, k] }).sort((x, y) => x[1] - y[1]).map(x => x[0]);
    let a = -65, bm = order[0];
    for (const i of order) {
      E.move(i, c); let v;
      try { v = -E.solve(-64, -a, 3 - c, false) } finally { E.undo(i, c) }
      if (v > a) { a = v; bm = i }
    }
    return { move: bm, v: a };
  }
  // 每一步的精確結果（殘局題、提示用）：回 [{s, v}]，v＝c 方最後子數差
  function solveAll(b64, c, deadline) {
    const E = new Engine(b64); E.deadline = deadline || Infinity;
    const ms = new Int16Array(32), n = E.moves(c, ms), out = [];
    for (let k = 0; k < n; k++) { const i = ms[k]; E.move(i, c); out.push({ s: toS(i), v: -E.solve(-64, 64, 3 - c, false) }); E.undo(i, c) }
    return out.sort((x, y) => y.v - x.v || x.s - y.s);
  }
  function solveVal(b64, c) { // 輪到 c 時的精確值（c 沒步會自動跳過）
    const E = new Engine(b64); return E.solve(-64, 64, c, false);
  }

  // ===== 每日殘局題 =====
  function hashStr(str) { let h = 2166136261 >>> 0; for (let k = 0; k < str.length; k++) { h ^= str.charCodeAt(k); h = Math.imul(h, 16777619) >>> 0 } return h }
  function mkRng(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return (s >>> 8) / 16777216 } }
  // type 'win'：N 手內贏棋（只有少數步能贏）；type 'max'：贏最多子（目標＝最佳子數差）
  function genDaily(dateStr) {
    const seed = hashStr('reversi-' + dateStr), type = seed % 2 ? 'win' : 'max';
    const rng = mkRng(seed);
    for (let att = 0; att < 600; att++) {
      const E = type == 'win' ? 9 + Math.floor(rng() * 2) : 10 + Math.floor(rng() * 3);
      let b = initial(), c = 1, ok = true;
      while (count(b).e > E) {
        const ms = legal(b, c);
        if (!ms.length) { c = 3 - c; if (!legal(b, c).length) { ok = false; break } continue }
        let s;
        if (rng() < .55) { // 粗略好步（位置權重＋少翻）
          let bv = -1e9; for (const m of ms) { const v = W64[m] * 4 - flipsOf(b, m, c).length + rng() * 6; if (v > bv) { bv = v; s = m } }
        } else s = ms[Math.floor(rng() * ms.length)];
        b = play(b, s, c).b; c = 3 - c;
      }
      if (!ok) continue;
      if (!legal(b, c).length) continue; // 題目開頭要輪到玩家有步
      const cnt = count(b); if (cnt.b < 6 || cnt.w < 6) continue;
      const all = solveAll(b, c), nm = all.length, best = all[0].v;
      if (nm < 3) continue;
      if (type == 'win') {
        const wins = all.filter(x => x.v > 0).length;
        if (best <= 0 || wins > (nm >= 6 ? 2 : 1)) continue;
        // 翻最多的那步不能是贏法（避免貪心就解）
        let greedy = -1, gf = -1; for (const x of all) { const f = flipsOf(b, x.s, c).length; if (f > gf) { gf = f; greedy = x.s } }
        if (all.find(x => x.s == greedy).v > 0) continue;
        return { date: dateStr, type, b, side: c, empties: E, best, ans: all.filter(x => x.v > 0).map(x => x.s), n: pvLen(b, c), moves: nm };
      } else {
        if (best <= 0 || nm < 4) continue;
        if (all[1].v >= best) continue; // 最佳解唯一
        if (best - all[nm - 1].v < 12) continue; // 好壞要拉得開
        return { date: dateStr, type, b, side: c, empties: E, best, second: all[1].v, ans: [all[0].s], n: pvLen(b, c), moves: nm };
      }
    }
    return null;
  }
  // 雙方都下最佳時，玩家要下幾手
  function pvLen(b, c) {
    let side = c, k = 0;
    for (let g = 0; g < 70; g++) {
      const ms = legal(b, side);
      if (!ms.length) { if (!legal(b, 3 - side).length) break; side = 3 - side; continue }
      const all = solveAll(b, side); const s = all[0].s; // v 是 side 觀點，取最大
      if (side == c) k++;
      b = play(b, s, side).b; side = 3 - side;
    }
    return k;
  }
  // 殘局題的對手：讓玩家結果最差（同分取格號最小）
  function puzzleReply(b64, side) { const all = solveAll(b64, side); return all.length ? all[0].s : -1 }

  const API = { initial, legal, flipsOf, play, count, finalDiff, nextSide, think, solveAll, solveVal, genDaily, puzzleReply, pvLen, Engine, toI, toS, W64, mkRng, hashStr };
  if (typeof module != 'undefined' && module.exports) module.exports = API;
  root.Reversi = API;
})(typeof self != 'undefined' ? self : this);
