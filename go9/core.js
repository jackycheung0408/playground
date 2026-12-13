// 迷你圍棋 9 路：規則（提子、打劫、自殺禁手、中國數子＋貼 7 目）、MCTS AI、吃子題解題器。瀏覽器與 node 共用。
(function (root) {
  'use strict';
  const N = 9, NN = 81, KOMI = 7, PASS = -1;
  const NB = [];
  for (let p = 0; p < NN; p++) { const x = p % N, y = (p / N) | 0, a = []; if (x > 0) a.push(p - 1); if (x < N - 1) a.push(p + 1); if (y > 0) a.push(p - N); if (y < N - 1) a.push(p + N); NB.push(a) }
  const DG = [];
  for (let p = 0; p < NN; p++) { const x = p % N, y = (p / N) | 0, a = []; for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const X = x + dx, Y = y + dy; if (X >= 0 && X < N && Y >= 0 && Y < N) a.push(Y * N + X) } DG.push(a) }

  // ---- 群與氣 ----
  const mark = new Int32Array(NN), lm = new Int32Array(NN); let stamp = 1;
  const stk = new Int16Array(NN);
  // 回傳 {stones, libs}（libs = 氣數）；out 收集棋子
  function grp(b, p, out) {
    const c = b[p]; stamp++; let sp = 0, n = 0, libs = 0; stk[sp++] = p; mark[p] = stamp;
    while (sp) { const q = stk[--sp]; if (out) out.push(q); n++; for (const r of NB[q]) { if (b[r] === 0) { if (lm[r] !== stamp) { lm[r] = stamp; libs++ } } else if (b[r] === c && mark[r] !== stamp) { mark[r] = stamp; stk[sp++] = r } } }
    return libs;
  }
  function libsOf(b, p) { const s = []; const c = b[p]; const seen = new Set(), L = new Set(); const st = [p]; seen.add(p); while (st.length) { const q = st.pop(); s.push(q); for (const r of NB[q]) { if (b[r] === 0) L.add(r); else if (b[r] === c && !seen.has(r)) { seen.add(r); st.push(r) } } } return { stones: s, libs: [...L] } }

  // 就地下子；回傳被提的子數（-1 = 不合法）。ko = 禁著點。caps 收集提掉的位置
  function place(b, p, c, ko, caps) {
    if (p === PASS) return 0;
    if (b[p] !== 0 || p === ko) return -1;
    b[p] = c; const o = 3 - c; let n = 0;
    for (const r of NB[p]) if (b[r] === o) { const g = []; if (grp(b, r, g) === 0) { for (const q of g) { b[q] = 0; if (caps) caps.push(q) } n += g.length } }
    if (grp(b, p, null) === 0) { b[p] = 0; return -1 }
    return n;
  }
  // 下完之後的劫點
  function koAfter(b, p, n, caps) {
    if (n !== 1) return -1; const g = []; const L = grp(b, p, g); return (g.length === 1 && L === 1) ? caps[caps.length - 1] : -1;
  }
  function whyIllegal(b, p, c, ko) {
    if (b[p] !== 0) return '這裡有子了';
    if (p === ko) return '打劫：不能馬上提回來，先下別處';
    const t = b.slice(); if (place(t, p, c, -1, null) < 0) return '自殺禁手：下了沒有氣';
    return null;
  }

  // ---- 對局狀態 ----
  function newGame() { return { b: new Int8Array(NN), turn: 1, ko: -1, passes: 0, caps: [0, 0, 0], moves: [], hist: [], over: false } }
  function snap(g) { return { b: g.b.slice(), turn: g.turn, ko: g.ko, passes: g.passes, caps: g.caps.slice(), moves: g.moves.slice() } }
  function play(g, p) {
    if (g.over) return '對局結束';
    if (p === PASS) { g.hist.push(snap(g)); g.passes++; g.moves.push(PASS); g.ko = -1; g.turn = 3 - g.turn; if (g.passes >= 2) g.over = true; return null }
    const why = whyIllegal(g.b, p, g.turn, g.ko); if (why) return why;
    g.hist.push(snap(g)); const caps = []; const n = place(g.b, p, g.turn, g.ko, caps);
    g.caps[g.turn] += n; g.ko = koAfter(g.b, p, n, caps); g.passes = 0; g.moves.push(p); g.turn = 3 - g.turn; g.lastCaps = caps; return null;
  }
  function undo(g, k) { while (k-- > 0 && g.hist.length) { const s = g.hist.pop(); Object.assign(g, s); g.over = false } }
  function legalMoves(b, c, ko) { const a = []; for (let p = 0; p < NN; p++) if (b[p] === 0 && p !== ko) { const t = b.slice(); if (place(t, p, c, -1, null) >= 0) a.push(p) } return a }

  // ---- 數子（中國規則）：dead = 判定為死子的位置集合 ----
  function score(b, dead) {
    const t = b.slice(); if (dead) for (const p of dead) t[p] = 0;
    const own = new Int8Array(NN); let bs = 0, ws = 0; const seen = new Uint8Array(NN);
    for (let p = 0; p < NN; p++) {
      if (t[p] === 1) { bs++; own[p] = 1 } else if (t[p] === 2) { ws++; own[p] = 2 }
      else if (!seen[p]) { const reg = [], st = [p]; seen[p] = 1; let tb = 0, tw = 0; while (st.length) { const q = st.pop(); reg.push(q); for (const r of NB[q]) { if (t[r] === 0) { if (!seen[r]) { seen[r] = 1; st.push(r) } } else if (t[r] === 1) tb = 1; else tw = 1 } } const o = tb && !tw ? 1 : tw && !tb ? 2 : 0; for (const q of reg) own[q] = o; if (o === 1) bs += reg.length; else if (o === 2) ws += reg.length }
    }
    return { black: bs, white: ws + KOMI, diff: bs - ws - KOMI, own };
  }

  // ---- 快速隨機對局（MCTS 用） ----
  let seed = 12345; function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x80000000 }
  function setSeed(s) { seed = s & 0x7fffffff || 1 }
  function isEye(b, p, c) {
    for (const r of NB[p]) if (b[r] !== c) return false;
    let bad = 0; for (const r of DG[p]) if (b[r] === 3 - c) bad++;
    return DG[p].length < 4 ? bad === 0 : bad < 2;
  }
  function libOne(b, g) { for (const q of g) for (const r of NB[q]) if (b[r] === 0) return r; return -1 }
  const emp = new Int16Array(NN);
  // 從 b（會被改）由 c 先下到結束，amaf 記錄誰先下哪。回傳白棋地 - 黑棋地 以外，直接回傳 diff（黑-白-貼目）
  function playout(b, c, ko, amaf) {
    let passes = 0, moves = 0, last = -1;
    while (passes < 2 && moves < 200) {
      let ne = 0; for (let p = 0; p < NN; p++) if (b[p] === 0) emp[ne++] = p;
      let done = -1;
      // 啟發：上一手旁邊若有只剩一氣的子，先提掉它（或逃）
      if (last >= 0 && rnd() < 0.8) for (const r of NB[last]) { if (b[r] === 0 || done >= 0) continue; const g = []; if (grp(b, r, g) === 1) { const lib = libOne(b, g); if (lib >= 0 && lib !== ko) { const caps = []; const n = place(b, lib, c, ko, caps); if (n >= 0) { done = lib; ko = koAfter(b, lib, n, caps) } } } }
      while (done < 0 && ne > 0) {
        const i = (rnd() * ne) | 0, p = emp[i]; emp[i] = emp[--ne];
        if (p === ko || isEye(b, p, c)) continue;
        const caps = []; const n = place(b, p, c, ko, caps); if (n < 0) continue;
        // 避免把自己下成一氣的大塊（自打吃）
        if (n === 0) { const g = []; if (grp(b, p, g) === 1 && g.length >= 3) { b[p] = 0; continue } }
        done = p; ko = koAfter(b, p, n, caps);
      }
      last = done; if (done < 0) { passes++; ko = -1 } else { passes = 0; if (amaf && !amaf[done]) amaf[done] = c; }
      c = 3 - c; moves++;
    }
    return score(b, null).diff;
  }

  // ---- MCTS（UCT + RAVE） ----
  function Node(move, parent, c) { this.move = move; this.parent = parent; this.c = c; this.ch = null; this.n = 0; this.w = 0; this.rn = 0; this.rw = 0 }
  function expand(node, b, toMove, ko) {
    node.ch = [];
    for (let p = 0; p < NN; p++) if (b[p] === 0 && p !== ko && !isEye(b, p, toMove)) { const t = b.slice(); if (place(t, p, toMove, -1, null) >= 0) node.ch.push(new Node(p, node, toMove)) }
    node.ch.push(new Node(PASS, node, toMove));
  }
  function select(node) {
    let best = null, bv = -1e9; const ln = Math.log(node.n + 1);
    for (const k of node.ch) {
      const beta = k.rn / (k.n + k.rn + 4 * k.n * k.rn / 900 + 1e-9);
      const q = k.n ? k.w / k.n : 0.5, r = k.rn ? k.rw / k.rn : 0.5;
      let v = (1 - beta) * q + beta * r + 0.3 * Math.sqrt(ln / (k.n + 1));
      if (k.move === PASS) v -= 0.3;
      if (v > bv) { bv = v; best = k }
    }
    return best;
  }
  // 建一個搜尋器，可以分段跑（手機不卡）
  function search(g, opts) {
    const root = new Node(null, null, 3 - g.turn); expand(root, g.b, g.turn, g.ko);
    const S = { root, done: 0 };
    S.step = function (k) {
      for (let it = 0; it < k; it++) {
        const b = g.b.slice(); let node = root, c = g.turn, ko = g.ko, passes = g.passes; const amaf = new Int8Array(NN + 1); let end = false;
        while (node.ch && node.ch.length) {
          node = select(node);
          if (node.move === PASS) { passes++; ko = -1 } else { const caps = []; const n = place(b, node.move, c, ko, caps); ko = koAfter(b, node.move, n, caps); passes = 0; if (!amaf[node.move]) amaf[node.move] = c }
          c = 3 - c; if (passes >= 2) { end = true; break }
        }
        if (!end && node.n >= 1 && !node.ch) { expand(node, b, c, ko); }
        const diff = end ? score(b, null).diff : playout(b, c, ko, amaf);
        const bw = diff > 0 ? 1 : 0;
        for (let x = node; x; x = x.parent) {
          x.n++; if (x.c === 1) x.w += bw; else x.w += 1 - bw;
          if (x.ch) for (const k of x.ch) if (k.move >= 0 && amaf[k.move] === k.c) { k.rn++; k.rw += (k.c === 1 ? bw : 1 - bw) }
        }
        S.done++;
      }
    };
    S.best = function (temp) {
      const ks = root.ch.filter(k => k.n > 0).sort((a, b) => b.n - a.n);
      if (!ks.length) return { move: PASS, rate: 0.5 };
      let k = ks[0];
      if (temp && ks.length > 1 && rnd() < temp) k = ks[Math.min(ks.length - 1, 1 + ((rnd() * 4) | 0))];
      return { move: k.move, rate: k.w / k.n, top: ks.slice(0, 3).map(x => x.move) };
    };
    return S;
  }
  const LEVELS = { easy: { n: 400, temp: 0.35, name: '簡單' }, normal: { n: 1500, temp: 0, name: '普通' }, hard: { n: 4000, temp: 0, name: '困難' } };

  // 死子判定：從終局隨機下很多次，常被對方佔掉的子＝死子
  function deadStones(b, turn) {
    const cnt = new Int16Array(NN), R = 120;
    for (let i = 0; i < R; i++) { const t = b.slice(); playout(t, (i & 1) ? turn : 3 - turn, -1, null); const s = score(t, null).own; for (let p = 0; p < NN; p++) if (b[p] && s[p] === 3 - b[p]) cnt[p]++ }
    const dead = []; for (let p = 0; p < NN; p++) if (b[p] && cnt[p] > R * 0.7) dead.push(p);
    return dead;
  }

  // ---- 吃子題解題器：黑先，把 target 那塊白子吃掉 ----
  // 候選：目標群的氣、與它相鄰的黑子（被打吃時）的氣、距目標群兩步內的空點
  function cands(b, t, region) {
    const G = libsOf(b, t), S = new Set(G.libs);
    for (const q of G.stones) for (const r of NB[q]) if (b[r] === 1) { const H = libsOf(b, r); if (H.libs.length <= 2) H.libs.forEach(x => S.add(x)) }
    for (const l of G.libs) for (const r of NB[l]) if (b[r] === 0) S.add(r);
    return [...S].filter(p => !region || region.has(p));
  }
  let nodes = 0;
  // 黑先，depth 步內（含白應）能吃到 target 嗎？
  function canKill(b, t, ko, depth) {
    if (b[t] !== 2) return true;
    if (depth <= 0 || ++nodes > 400000) return false;
    const L = libsOf(b, t).libs.length; if (L > Math.ceil(depth / 2)) return false;
    for (const p of cands(b, t)) { const nb = b.slice(), caps = []; const n = place(nb, p, 1, ko, caps); if (n < 0) continue; if (nb[t] !== 2) return true; if (defends(nb, t, koAfter(nb, p, n, caps), depth - 1) === null) return true }
    return false;
  }
  // 白應：回傳能逃掉的那一手（null = 全部都逃不掉）
  function defends(b, t, ko, depth) {
    if (depth <= 0) return PASS;
    if (!canKill(b, t, -1, depth - 1)) return PASS; // 白隨手（pass）都吃不到
    const ms = cands(b, t); const ext = libsOf(b, t).libs; for (const x of ext) if (!ms.includes(x)) ms.push(x);
    // 也算提掉旁邊黑子
    for (const p of ms) { const nb = b.slice(), caps = []; const n = place(nb, p, 2, ko, caps); if (n < 0) continue; if (!canKill(nb, t, koAfter(nb, p, n, caps), depth - 1)) return p }
    return null;
  }
  // 最佳抵抗：選讓黑最難吃的一手（拖最久）
  function bestDefense(b, t, ko, depth) {
    const ms = cands(b, t); let best = PASS, bd = -1;
    for (const p of ms) { const nb = b.slice(), caps = []; const n = place(nb, p, 2, ko, caps); if (n < 0) continue; if (nb[t] !== 2) continue; let d = 1; while (d <= depth && !canKill(nb, t, koAfter(nb, p, n, caps), d)) d += 2; if (d > bd) { bd = d; best = p } }
    return best;
  }
  function solutions(b, t, depth) { const r = []; nodes = 0; for (const p of cands(b, t)) { const nb = b.slice(), caps = []; const n = place(nb, p, 1, -1, caps); if (n < 0) continue; if (nb[t] !== 2 || defends(nb, t, koAfter(nb, p, n, caps), depth - 1) === null) r.push(p) } return r }
  function minDepth(b, t, max) { for (let d = 1; d <= max; d += 2) { nodes = 0; if (canKill(b, t, -1, d)) return d } return 0 }
  function parse(rows) { const b = new Int8Array(NN); let t = -1; rows.forEach((r, y) => [...r].forEach((ch, x) => { const p = y * N + x; if (ch === 'X') b[p] = 1; else if (ch === 'O') b[p] = 2; else if (ch === 'T') { b[p] = 2; t = p } })); return { b, t } }

  // 每日：台灣日期 → 簡單/中等/困難 各一題
  function hash(s) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 }
  function daily(date, bank) { const h = hash('go9' + date); const out = []; ['e', 'm', 'h'].forEach((lv, i) => { const a = bank.filter(q => q.lv === lv); out.push(a[(h >>> (i * 7)) % a.length]) }); return out }
  function taipeiDate(d) { return new Date((d || Date.now()) + 8 * 3600e3).toISOString().slice(0, 10) }

  const G9 = { N, NN, KOMI, PASS, NB, newGame, play, undo, place, koAfter, whyIllegal, legalMoves, score, playout, search, LEVELS, deadStones, setSeed, libsOf, canKill, defends, bestDefense, solutions, minDepth, parse, daily, taipeiDate, hash, get nodes() { return nodes } };
  if (typeof module !== 'undefined') module.exports = G9; else root.G9 = G9;
})(this);
