// 象棋：規則＋AI（瀏覽器、Web Worker、node 共用）
// 棋盤 10 列×9 行，sq = r*9+c，r=0 在上（黑方），r=9 在下（紅方）。棋子：正＝紅、負＝黑。
// 1 帥將 2 仕士 3 相象 4 馬 5 車 6 炮 7 兵卒。著法 = from<<8 | to。
(function (root) {
  'use strict';
  const K = 1, A = 2, B = 3, N = 4, R = 5, C = 6, P = 7;
  const MATE = 30000, INF = 32000;
  const NAMES = { 1: '帥仕相傌俥炮兵', '-1': '將士象馬車砲卒' };
  const rc = s => [(s / 9) | 0, s % 9];
  const on = (r, c) => r >= 0 && r < 10 && c >= 0 && c < 9;
  const inPalace = (r, c, red) => r >= 0 && r < 10 && c >= 3 && c <= 5 && (red ? r >= 7 : r <= 2);
  const ownSide = (r, red) => red ? r >= 5 : r <= 4;

  // ---------- 子力＋位置分（紅方視角，對紅子；黑子用鏡像） ----------
  const VAL = [0, 0, 200, 200, 400, 900, 450, 100];
  function pv(t, r, c) { // r 已換成「紅方座標」（自己底線 = 9）
    const cc = 4 - Math.abs(c - 4);
    switch (t) {
      case K: return (c === 4 ? 10 : 0) - (r < 9 ? 8 * (9 - r) : 0);
      case A: return 200 + (r === 8 && c === 4 ? 10 : 0);
      case B: return 200 + (r === 7 && c === 4 ? 10 : 0);
      case N: return 400 + cc * 9 + (r <= 6 ? 15 : 0) + (r <= 4 ? 15 : 0) - (r === 9 ? 15 : 0) - (c === 0 || c === 8 ? 20 : 0);
      case R: return 900 + cc * 4 + (r <= 4 ? 25 : 0) + (r === 9 ? -10 : 0);
      case C: return 450 + (c === 4 ? 25 : 0) + (r === 7 ? 8 : 0) + (r <= 2 ? 10 : 0);
      case P: if (r >= 5) return 100 + (r === 6 && (c === 2 || c === 4 || c === 6) ? 5 : 0);
        return 180 + cc * 12 + (r === 0 ? -60 : r <= 2 ? 30 : 15);
    }
    return 0;
  }
  const PST = []; // PST[p+7][sq]：紅方視角分數
  for (let p = -7; p <= 7; p++) {
    const a = new Int16Array(90);
    if (p) for (let s = 0; s < 90; s++) { const [r, c] = rc(s); a[s] = p > 0 ? pv(p, r, c) : -pv(-p, 9 - r, c) }
    PST[p + 7] = a;
  }
  // ---------- Zobrist ----------
  let seed = 0x1234567;
  const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed >>> 0 };
  const ZK = [], ZL = [];
  for (let p = 0; p < 15; p++) { const a = new Uint32Array(90), b = new Uint32Array(90); for (let s = 0; s < 90; s++) { a[s] = rnd(); b[s] = rnd() } ZK.push(a); ZL.push(b) }
  const ZSIDE = rnd(), ZSIDEL = rnd();

  // ---------- 局面 ----------
  function initBoard() {
    const b = new Int8Array(90), back = [R, N, B, A, K, A, B, N, R];
    for (let c = 0; c < 9; c++) { b[c] = -back[c]; b[81 + c] = back[c] }
    b[19] = b[25] = -C; b[64] = b[70] = C;
    for (const c of [0, 2, 4, 6, 8]) { b[27 + c] = -P; b[54 + c] = P }
    return b;
  }
  function Pos(b, side) {
    this.b = Int8Array.from(b); this.side = side; this.key = 0; this.lock = 0; this.sc = 0;
    this.kp = [0, 0]; // [紅帥, 黑將]
    for (let s = 0; s < 90; s++) { const p = this.b[s]; if (p) { this.key ^= ZK[p + 7][s]; this.lock ^= ZL[p + 7][s]; this.sc += PST[p + 7][s]; if (p === K) this.kp[0] = s; if (p === -K) this.kp[1] = s } }
    if (side < 0) { this.key ^= ZSIDE; this.lock ^= ZSIDEL }
  }
  Pos.prototype.make = function (m) {
    const f = m >> 8, t = m & 255, b = this.b, p = b[f], q = b[t];
    this.key ^= ZK[p + 7][f] ^ ZK[p + 7][t] ^ ZSIDE; this.lock ^= ZL[p + 7][f] ^ ZL[p + 7][t] ^ ZSIDEL;
    this.sc += PST[p + 7][t] - PST[p + 7][f];
    if (q) { this.key ^= ZK[q + 7][t]; this.lock ^= ZL[q + 7][t]; this.sc -= PST[q + 7][t] }
    b[t] = p; b[f] = 0; if (p === K) this.kp[0] = t; else if (p === -K) this.kp[1] = t;
    this.side = -this.side; return q;
  };
  Pos.prototype.unmake = function (m, q) {
    const f = m >> 8, t = m & 255, b = this.b, p = b[t];
    this.key ^= ZK[p + 7][f] ^ ZK[p + 7][t] ^ ZSIDE; this.lock ^= ZL[p + 7][f] ^ ZL[p + 7][t] ^ ZSIDEL;
    this.sc -= PST[p + 7][t] - PST[p + 7][f];
    if (q) { this.key ^= ZK[q + 7][t]; this.lock ^= ZL[q + 7][t]; this.sc += PST[q + 7][t] }
    b[f] = p; b[t] = q; if (p === K) this.kp[0] = f; else if (p === -K) this.kp[1] = f;
    this.side = -this.side;
  };

  // ---------- 著法產生（不檢查送將） ----------
  const D4 = [[-1, 0], [1, 0], [0, -1], [0, 1]], DX = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const NM = [[-2, -1, -1, 0], [-2, 1, -1, 0], [2, -1, 1, 0], [2, 1, 1, 0], [-1, -2, 0, -1], [1, -2, 0, -1], [-1, 2, 0, 1], [1, 2, 0, 1]];
  function gen(pos, capsOnly, out) {
    const b = pos.b, sd = pos.side, red = sd > 0; out = out || [];
    for (let s = 0; s < 90; s++) {
      const p = b[s]; if (!p || (p > 0) !== red) continue;
      const t = p > 0 ? p : -p, r = (s / 9) | 0, c = s % 9;
      const add = (r2, c2) => { const s2 = r2 * 9 + c2, q = b[s2]; if (q && (q > 0) === red) return; if (capsOnly && !q) return; out.push(s << 8 | s2) };
      switch (t) {
        case K: for (const [dr, dc] of D4) { const r2 = r + dr, c2 = c + dc; if (inPalace(r2, c2, red)) add(r2, c2) } break;
        case A: for (const [dr, dc] of DX) { const r2 = r + dr, c2 = c + dc; if (inPalace(r2, c2, red)) add(r2, c2) } break;
        case B: for (const [dr, dc] of DX) { const r2 = r + 2 * dr, c2 = c + 2 * dc; if (on(r2, c2) && ownSide(r2, red) && !b[(r + dr) * 9 + c + dc]) add(r2, c2) } break;
        case N: for (const [dr, dc, lr, lc] of NM) { const r2 = r + dr, c2 = c + dc; if (on(r2, c2) && !b[(r + lr) * 9 + c + lc]) add(r2, c2) } break;
        case R: for (const [dr, dc] of D4) { let r2 = r + dr, c2 = c + dc; while (on(r2, c2)) { const q = b[r2 * 9 + c2]; if (q) { if ((q > 0) !== red) out.push(s << 8 | (r2 * 9 + c2)); break } if (!capsOnly) out.push(s << 8 | (r2 * 9 + c2)); r2 += dr; c2 += dc } } break;
        case C: for (const [dr, dc] of D4) { let r2 = r + dr, c2 = c + dc, jumped = false; while (on(r2, c2)) { const q = b[r2 * 9 + c2]; if (!jumped) { if (q) jumped = true; else if (!capsOnly) out.push(s << 8 | (r2 * 9 + c2)) } else if (q) { if ((q > 0) !== red) out.push(s << 8 | (r2 * 9 + c2)); break } r2 += dr; c2 += dc } } break;
        case P: { const f = red ? -1 : 1; if (on(r + f, c)) add(r + f, c); if (!ownSide(r, red)) { if (c > 0) add(r, c - 1); if (c < 8) add(r, c + 1) } } break;
      }
    }
    return out;
  }
  // side 的王是否被攻擊（含將帥照面）
  function inCheck(pos, side) {
    const b = pos.b, ks = pos.kp[side > 0 ? 0 : 1], r = (ks / 9) | 0, c = ks % 9, e = -side;
    for (const [dr, dc] of D4) { // 車、炮、照面
      let r2 = r + dr, c2 = c + dc, n = 0;
      while (on(r2, c2)) { const q = b[r2 * 9 + c2]; if (q) { if (n === 0) { if (q === e * R || (q === e * K && dc === 0)) return true; n = 1 } else { if (q === e * C) return true; break } } r2 += dr; c2 += dc }
    }
    for (const [dr, dc] of DX) { // 馬：腿在王的斜角
      const lr = r + dr, lc = c + dc; if (!on(lr, lc) || b[lr * 9 + lc]) continue;
      for (const [ar, ac] of [[dr * 2, dc], [dr, dc * 2]]) { const r2 = r + ar, c2 = c + ac; if (on(r2, c2) && b[r2 * 9 + c2] === e * N) return true }
    }
    const f = e > 0 ? 1 : -1; // 敵兵從哪邊來：紅兵往上走，所以在王的下方
    if (on(r + f, c) && b[(r + f) * 9 + c] === e * P) return true;
    if (c > 0 && b[r * 9 + c - 1] === e * P) return true;
    if (c < 8 && b[r * 9 + c + 1] === e * P) return true;
    return false;
  }
  function legal(pos) { const out = []; for (const m of gen(pos, false)) { const q = pos.make(m); if (!inCheck(pos, -pos.side)) out.push(m); pos.unmake(m, q) } return out }

  // ---------- 搜尋 ----------
  const TTN = 1 << 20, TK = new Uint32Array(TTN), TL = new Uint32Array(TTN), TM = new Uint16Array(TTN), TS = new Int16Array(TTN), TD = new Int8Array(TTN), TF = new Uint8Array(TTN);
  const HIST = new Int32Array(1 << 16);
  let nodes = 0, deadline = 0, stopped = false;
  const STOP = {};
  function ev(pos) { return pos.side * pos.sc }
  function order(pos, ms, ttm, k1, k2) {
    const b = pos.b, sc = new Int32Array(ms.length);
    for (let i = 0; i < ms.length; i++) {
      const m = ms[i], q = b[m & 255];
      sc[i] = m === ttm ? 1e9 : q ? 1e7 + VAL[q > 0 ? q : -q] * 10 - VAL[Math.abs(b[m >> 8])] / 10 : m === k1 ? 9e6 : m === k2 ? 8e6 : HIST[m];
    }
    const idx = ms.map((_, i) => i).sort((x, y) => sc[y] - sc[x]);
    return idx.map(i => ms[i]);
  }
  function qs(pos, a, bt, ply) {
    if ((++nodes & 2047) === 0 && Date.now() > deadline) throw STOP;
    const sp = ev(pos); if (sp >= bt) return sp; if (sp > a) a = sp;
    if (ply > 40) return sp;
    const ms = order(pos, gen(pos, true), 0, 0, 0);
    for (const m of ms) {
      const q = pos.make(m);
      if (inCheck(pos, -pos.side)) { pos.unmake(m, q); continue }
      const v = -qs(pos, -bt, -a, ply + 1); pos.unmake(m, q);
      if (v > a) { a = v; if (a >= bt) return a }
    }
    return a;
  }
  function ab(pos, d, a, bt, ply, path, killers, nullOk) {
    if ((++nodes & 2047) === 0 && Date.now() > deadline) throw STOP;
    if (ply && path.has(pos.key)) return 0; // 重複局面在搜尋裡當和
    const chk = inCheck(pos, pos.side);
    if (chk) d++;
    if (d <= 0) return qs(pos, a, bt, ply);
    const h = pos.key & (TTN - 1); let ttm = 0;
    if (TK[h] === pos.key && TL[h] === pos.lock) {
      ttm = TM[h];
      if (ply && TD[h] >= d) { let v = TS[h]; if (v > MATE - 500) v -= ply; else if (v < -MATE + 500) v += ply; const f = TF[h]; if (f === 0 || (f === 1 && v >= bt) || (f === 2 && v <= a)) return v }
    }
    // 空著裁剪（沒被將、子力夠）
    if (nullOk && !chk && d >= 3 && bt - a === 1 && ev(pos) >= bt) {
      pos.side = -pos.side; pos.key ^= ZSIDE; pos.lock ^= ZSIDEL;
      let v; try { v = -ab(pos, d - 3, -bt, -bt + 1, ply + 1, path, killers, false) } finally { pos.side = -pos.side; pos.key ^= ZSIDE; pos.lock ^= ZSIDEL }
      if (v >= bt) return v;
    }
    const kl = killers[ply] || (killers[ply] = [0, 0]);
    const ms = order(pos, gen(pos, false), ttm, kl[0], kl[1]);
    let best = -INF, bm = 0, a0 = a, n = 0;
    path.add(pos.key);
    try {
      for (const m of ms) {
        const q = pos.make(m);
        if (inCheck(pos, -pos.side)) { pos.unmake(m, q); continue }
        n++; let v;
        if (n === 1) v = -ab(pos, d - 1, -bt, -a, ply + 1, path, killers, true);
        else {
          const red = n > 4 && d >= 3 && !q && !chk ? 1 : 0;
          v = -ab(pos, d - 1 - red, -a - 1, -a, ply + 1, path, killers, true);
          if (v > a && (red || v < bt)) v = -ab(pos, d - 1, -bt, -a, ply + 1, path, killers, true);
        }
        pos.unmake(m, q);
        if (v > best) { best = v; bm = m; if (v > a) { a = v; if (a >= bt) { if (!q) { if (kl[0] !== m) { kl[1] = kl[0]; kl[0] = m } HIST[m] += d * d } break } } }
      }
    } finally { path.delete(pos.key) }
    if (!n) return -MATE + ply; // 無子可動（被將死或困斃）都算輸
    let sv = best; if (sv > MATE - 500) sv += ply; else if (sv < -MATE + 500) sv -= ply;
    TK[h] = pos.key; TL[h] = pos.lock; TM[h] = bm; TS[h] = sv; TD[h] = d; TF[h] = best >= bt ? 1 : best <= a0 ? 2 : 0;
    return best;
  }
  // slip＝這一步「看漏」的機率：只看自己這步走完好不好，沒想到對方下一手會吃回來，像真人初學者
  const LEVELS = {
    easy: { name: '新手', depth: 1, time: 800, noise: 100, slip: .4 },
    mid: { name: '中手', depth: 2, time: 800, noise: 60, slip: .15 },
    hard: { name: '高手', depth: 3, time: 1500, noise: 25 },
    master: { name: '大師', depth: 30, time: 3000, noise: 0 },
  };
  // 回傳 {move, score, depth, nodes}；hist：之前出現過的局面 key（避免 AI 自己走重複）
  function think(b, side, opt) {
    opt = opt || {}; const pos = new Pos(b, side), maxD = opt.depth || 30, noise = opt.noise || 0, rand = opt.rand || Math.random;
    nodes = 0; deadline = Date.now() + (opt.time || 1000); HIST.fill(0);
    const path = new Set(opt.hist || []), killers = [];
    let ms = legal(pos); if (!ms.length) return { move: 0, score: -MATE, depth: 0, nodes: 0 };
    if (opt.slip && rand() < opt.slip) {
      let mv = 0, sc = -INF;
      for (const m of ms) { const q = pos.make(m), v = -ev(pos) + (rand() - .5) * 2 * noise; pos.unmake(m, q); if (v > sc) { sc = v; mv = m } }
      return { move: mv, score: Math.round(sc), depth: 0, nodes: ms.length };
    }
    let best = ms[0], bestSc = 0, depth = 0;
    const scores = new Map();
    for (let d = 1; d <= maxD; d++) {
      try {
        let a = -INF, cur = 0, curSc = -INF;
        path.add(pos.key);
        for (const m of ms) {
          const q = pos.make(m); let v;
          try {
            if (noise || cur === 0) v = -ab(pos, d - 1, -INF, INF, 1, path, killers, true);
            else { v = -ab(pos, d - 1, -a - 1, -a, 1, path, killers, true); if (v > a) v = -ab(pos, d - 1, -INF, -a, 1, path, killers, true) }
          } finally { pos.unmake(m, q) }
          const vn = v + (noise ? Math.round((rand() - .5) * 2 * noise) * (Math.abs(v) < MATE - 500 ? 1 : 0) : 0);
          scores.set(m, v);
          if (vn > curSc) { curSc = vn; cur = m; if (!noise) a = Math.max(a, v) }
        }
        path.delete(pos.key);
        best = cur; bestSc = scores.get(cur); depth = d;
        ms = [best].concat(ms.filter(m => m !== best).sort((x, y) => scores.get(y) - scores.get(x)));
        if (Math.abs(bestSc) > MATE - 500) break;
        if (Date.now() > deadline - (opt.time || 1000) * 0.45 && d >= 2) break; // 下一層多半來不及
      } catch (e) { if (e !== STOP) throw e; path.delete(pos.key); break }
    }
    return { move: best, score: bestSc, depth, nodes };
  }

  // ---------- 對局 ----------
  // g = {b, side, hist:[{key, chk}], moves:[{m,q}], quiet}  quiet = 連續未吃子的步數
  function newGame(b0) { const pos = new Pos(b0 ? Int8Array.from(b0) : initBoard(), 1); return { b: pos.b, side: 1, hist: [{ key: pos.key, chk: false }], moves: [] } }
  function posOf(g) { return new Pos(g.b, g.side) }
  function legalMoves(g) { return legal(posOf(g)) }
  function isLegal(g, m) { return legalMoves(g).includes(m) }
  function play(g, m) {
    const pos = posOf(g); const q = pos.make(m);
    g.b = pos.b; g.side = pos.side; g.moves.push({ m, q });
    g.hist.push({ key: pos.key, chk: inCheck(pos, pos.side) });
    return status(g);
  }
  function undo(g) {
    const u = g.moves.pop(); if (!u) return false;
    const pos = posOf(g); pos.unmake(u.m, u.q); g.b = pos.b; g.side = pos.side; g.hist.pop(); return true;
  }
  // 回傳 null（繼續）或 {win: 1紅/-1黑/0和, why}
  function status(g) {
    const pos = posOf(g), side = g.side;
    if (!legal(pos).length) return { win: -side, why: inCheck(pos, side) ? '將死' : '困斃' };
    const H = g.hist, n = H.length - 1, key = H[n].key;
    // 重複局面 3 次：一方每步都在將軍 → 長將判負；否則和棋
    let first = -1, cnt = 0;
    for (let i = n; i >= 0; i--) if (H[i].key === key) { cnt++; first = i }
    if (cnt >= 3) {
      let redAll = true, blackAll = true;
      for (let i = first + 1; i <= n; i++) { if (moverSide(g, i) > 0) redAll = redAll && H[i].chk; else blackAll = blackAll && H[i].chk }
      if (redAll && !blackAll) return { win: -1, why: '紅方長將' };
      if (blackAll && !redAll) return { win: 1, why: '黑方長將' };
      return { win: 0, why: '同一局面重複三次' };
    }
    // 60 回合（120 步）沒有吃子 → 和
    let quiet = 0; for (let i = g.moves.length - 1; i >= 0 && !g.moves[i].q; i--) quiet++;
    if (quiet >= 120) return { win: 0, why: '60 回合沒有吃子' };
    // 雙方都沒有能過河攻擊的子 → 和
    let att = false; for (let s = 0; s < 90; s++) { const t = Math.abs(g.b[s]); if (t === R || t === N || t === C || t === P) { att = true; break } }
    if (!att) return { win: 0, why: '雙方都無攻擊子力' };
    return null;
  }
  // 第 i 個局面（hist[i]）是誰走出來的：hist[0] 是開局；走第 i 步的人 = 開局方 × (-1)^(i-1)
  function moverSide(g, i) { const s0 = g.moves.length % 2 ? -g.side : g.side; return i % 2 ? s0 : -s0 }
  function check(g) { return inCheck(posOf(g), g.side) }
  // 著法中文記譜（例：炮二平五）
  const CN = '一二三四五六七八九', AN = '１２３４５６７８９';
  function notation(b, m) {
    const f = m >> 8, t = m & 255, p = b[f], red = p > 0, ty = Math.abs(p);
    const [r1, c1] = rc(f), [r2, c2] = rc(t);
    const file = c => red ? CN[8 - c] : AN[c];
    let pre = NAMES[red ? 1 : -1][ty - 1] + file(c1);
    const same = []; for (let r = 0; r < 10; r++) if (b[r * 9 + c1] === p) same.push(r);
    if (same.length === 2 && ty !== A && ty !== B) pre = ((red ? r1 === Math.min(...same) : r1 === Math.max(...same)) ? '前' : '後') + NAMES[red ? 1 : -1][ty - 1];
    const fwd = red ? r1 - r2 : r2 - r1;
    if (r1 === r2) return pre + '平' + file(c2);
    const act = fwd > 0 ? '進' : '退';
    if (ty === N || ty === A || ty === B) return pre + act + file(c2);
    const k = Math.abs(fwd); return pre + act + (red ? CN[k - 1] : AN[k - 1]);
  }
  const api = { K, A, B, N, R, C, P, MATE, NAMES, LEVELS, initBoard, Pos, gen, legal, inCheck, think, newGame, legalMoves, isLegal, play, undo, status, check, notation };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.XQ = api;
})(typeof self !== 'undefined' ? self : this);
