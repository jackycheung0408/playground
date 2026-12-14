// 跳棋（中國跳棋）規則與 AI。座標用 cube (q,r,s=-q-r)，六角星 121 格。
// 跳法（使用者 2026-12-14 定）：對稱遠跳——同一直線上「中間恰好一顆棋、兩邊空格數相等」就能跳，可連跳。
// 勝利：目標營地 10 格全是自己的棋（使用者定：不算佔位）。
(function (root, f) { const m = f(); if (typeof module === 'object' && module.exports) module.exports = m; else root.TQ = m })(this, function () {
  'use strict';
  const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  const cells = [], idx = new Map();
  for (let q = -8; q <= 8; q++) for (let r = -8; r <= 8; r++) {
    const s = -q - r; if (s < -8 || s > 8) continue;
    const A = q >= -4 && r >= -4 && s >= -4, B = q <= 4 && r <= 4 && s <= 4;
    if (A || B) { idx.set(q + ',' + r, cells.length); cells.push([q, r, s]) }
  }
  const N = cells.length; // 121
  const at = (q, r) => { const v = idx.get(q + ',' + r); return v === undefined ? -1 : v };
  // 營地 0..5 依角度順時針：0 上(r<-4)、1 右上(q>4)、2 右下(s<-4)、3 下(r>4)、4 左下(q<-4)、5 左上(s>4)
  const campOf = c => { const [q, r, s] = c; return r < -4 ? 0 : q > 4 ? 1 : s < -4 ? 2 : r > 4 ? 3 : q < -4 ? 4 : s > 4 ? 5 : -1 };
  const CAMP = [[], [], [], [], [], []], cellCamp = new Int8Array(N);
  cells.forEach((c, i) => { const k = campOf(c); cellCamp[i] = k; if (k >= 0) CAMP[k].push(i) });
  // 營地尖端
  const APEX = [[4, -8], [8, -4], [4, 4], [-4, 8], [-8, 4], [-4, -4]].map(([q, r]) => at(q, r));
  const hexd = (a, b) => { const A = cells[a], B = cells[b]; return Math.max(Math.abs(A[0] - B[0]), Math.abs(A[1] - B[1]), Math.abs(A[2] - B[2])) };
  const DIST = [0, 1, 2, 3, 4, 5].map(k => { const d = new Int16Array(N); for (let i = 0; i < N; i++) d[i] = hexd(i, APEX[k]); return d });
  // 每格每方向的鄰居與射線
  const RAY = cells.map(([q, r]) => DIRS.map(([dq, dr]) => { const out = []; let k = 1; for (; ;) { const j = at(q + dq * k, r + dr * k); if (j < 0) break; out.push(j); k++ } return out }));
  const SEATS = { 2: [3, 0], 3: [3, 5, 1], 6: [3, 4, 5, 0, 1, 2] };

  function newGame(n) {
    const seats = SEATS[n], b = new Int8Array(N).fill(-1);
    seats.forEach((camp, p) => CAMP[camp].forEach(i => b[i] = p));
    return { n, seats, b, turn: 0, hist: [], winner: -1, moves: new Array(n).fill(0) };
  }
  const target = (g, p) => (g.seats[p] + 3) % 6;
  // 從 i 出發：回傳 Map(目的地 → 路徑陣列[i,...,dest])
  function dests(b, i) {
    const out = new Map();
    for (const ray of RAY[i]) if (ray.length && b[ray[0]] < 0) out.set(ray[0], [i, ray[0]]);
    const seen = new Set([i]), q = [[i]];
    while (q.length) {
      const path = q.shift(), p = path[path.length - 1];
      for (const ray of RAY[p]) {
        let k = 0; while (k < ray.length && b[ray[k]] < 0 && ray[k] !== i) k++;
        if (k >= ray.length || ray[k] === i) continue; // 中間那顆（起點棋已拿起，視為空）
        const land = k * 2 + 1; if (land >= ray.length) continue;
        let ok = true; for (let t = k + 1; t <= land; t++) if (b[ray[t]] >= 0 && ray[t] !== i) { ok = false; break }
        const L = ray[land]; if (!ok || seen.has(L)) continue;
        seen.add(L); const np = path.concat(L); if (!out.has(L)) out.set(L, np); q.push(np);
      }
    }
    out.delete(i); return out;
  }
  function allMoves(g, p) {
    const res = [];
    for (let i = 0; i < N; i++) if (g.b[i] === p) for (const [d, path] of dests(g.b, i)) res.push({ from: i, to: d, path });
    return res;
  }
  const won = (g, p) => CAMP[target(g, p)].every(i => g.b[i] === p);
  function play(g, m) {
    const p = g.turn; if (g.winner >= 0 || g.b[m.from] !== p || g.b[m.to] >= 0) return false;
    g.b[m.to] = p; g.b[m.from] = -1; g.hist.push({ p, from: m.from, to: m.to, path: m.path }); g.moves[p]++;
    if (won(g, p)) g.winner = p; else g.turn = (p + 1) % g.n;
    return true;
  }
  function pass(g) { g.hist.push({ p: g.turn, pass: true }); g.turn = (g.turn + 1) % g.n }
  function undoOne(g) {
    const h = g.hist.pop(); if (!h) return null;
    if (!h.pass) { g.b[h.from] = h.p; g.b[h.to] = -1; g.moves[h.p]-- }
    g.turn = h.p; g.winner = -1; return h;
  }
  // 悔到 human（座位 0）上一手之前
  function undo(g) { while (g.hist.length) { const h = undoOne(g); if (h.p === 0 && !h.pass) return true } return false }

  // ---------- AI ----------
  function evalP(b, p, k) { // 越小越好
    const D = DIST[k]; let s = 0, mx = 0, cnt = 0;
    for (let i = 0; i < N; i++) if (b[i] === p) { const d = D[i]; s += d; if (d > mx) mx = d; cnt++ }
    return s + Math.max(0, mx - 7) * 1.5;
  }
  const LEVELS = { easy: { name: '簡單', depth: 1, noise: 2.2 }, hard: { name: '困難', depth: 2, noise: 0 } };
  let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296;
  function setSeed(s) { seed = s >>> 0 }
  function aiMove(g, level) {
    const p = g.turn, k = target(g, p), L = LEVELS[level] || LEVELS.hard, b = g.b;
    const ms = allMoves(g, p); if (!ms.length) return null;
    const tgt = CAMP[k];
    let best = null, bv = Infinity;
    for (const m of ms) {
      // 不倒退出目標營地、不無故後退太多
      b[m.to] = p; b[m.from] = -1;
      let v;
      if (tgt.every(i => b[i] === p)) v = -1e9;
      else {
        v = evalP(b, p, k);
        if (L.depth > 1) {
          let v2 = v;
          for (let i = 0; i < N; i++) if (b[i] === p) for (const d of dests(b, i).keys()) {
            b[d] = p; b[i] = -1; const e = evalP(b, p, k) - (tgt.every(t => b[t] === p) ? 1e6 : 0); b[i] = p; b[d] = -1;
            if (e < v2) v2 = e;
          }
          v = v * 0.35 + v2 * 0.65;
        }
        // 把佔在自己營地邊緣、擋人的棋趕出去（小獎勵：離開出發營地）
        if (cellCamp[m.from] === g.seats[p] && cellCamp[m.to] !== g.seats[p]) v -= 0.3;
      }
      b[m.from] = p; b[m.to] = -1;
      v += (L.noise ? rnd() * L.noise : rnd() * 0.01);
      if (v < bv) { bv = v; best = m }
    }
    return best;
  }
  function taipeiDate(d) { return new Date((d ? +d : Date.now()) + 8 * 3600e3).toISOString().slice(0, 10) }
  const isJump = path => path.length > 2 || hexd(path[0], path[1]) > 1;
  return { isJump, cells, N, CAMP, APEX, DIRS, SEATS, LEVELS, cellCamp, newGame, dests, allMoves, play, pass, undo, won, target, aiMove, setSeed, evalP, taipeiDate };
});
