/* 數獨變體 純邏輯：產生終盤、挖洞驗證唯一解。變體：classic／killer（籠子加總）／arrow（圓圈＝箭身總和） */
(function (root) {
  'use strict';
  const R = i => i / 9 | 0, C = i => i % 9, B = i => (R(i) / 3 | 0) * 3 + (C(i) / 3 | 0);
  const PEERS = [];
  for (let i = 0; i < 81; i++) { const s = new Set(); for (let j = 0; j < 81; j++) if (j != i && (R(j) == R(i) || C(j) == C(i) || B(j) == B(i))) s.add(j); PEERS.push([...s]) }
  function rng(seed) { let a = 0; for (const ch of String(seed)) a = Math.imul(a ^ ch.charCodeAt(0), 2654435761) >>> 0; a ||= 1;
    return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  const shuf = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]] } return a };
  const BIT = d => 1 << d, popc = m => { let c = 0; while (m) { m &= m - 1; c++ } return c };

  function fullGrid(r) {
    const g = new Array(81).fill(0);
    (function f(i) { if (i == 81) return true; const ds = shuf([1, 2, 3, 4, 5, 6, 7, 8, 9], r);
      for (const d of ds) { if (PEERS[i].some(j => g[j] == d)) continue; g[i] = d; if (f(i + 1)) return true } g[i] = 0; return false })(0);
    return g;
  }
  // 額外約束：cell → 約束清單
  function index(cons) { const by = Array.from({ length: 81 }, () => []); for (const c of cons) for (const x of c.cells) by[x].push(c); return by }
  function feasible(c, g) {
    if (c.t == 'cage') { let s = 0, k = 0, used = 0;
      for (const x of c.cells) { const v = g[x]; if (v) { if (used & BIT(v)) return false; used |= BIT(v); s += v } else k++ }
      const r = c.sum - s; if (!k) return r == 0; let lo = 0, hi = 0, n = 0;
      for (let d = 1; d <= 9 && n < k; d++) if (!(used & BIT(d))) { lo += d; n++ } if (n < k) return false; n = 0;
      for (let d = 9; d >= 1 && n < k; d--) if (!(used & BIT(d))) { hi += d; n++ } return lo <= r && r <= hi }
    // arrow
    const cv = g[c.circle]; let s = 0, k = 0; for (const x of c.path) { if (g[x]) s += g[x]; else k++ }
    if (!cv) return s + k <= 9; return s + k <= cv && cv <= s + 9 * k && (k || s == cv);
  }
  // 回傳解數（0/1/2），超過節點上限回 -1
  function count(givens, cons, limit = 2, budget = 6000) {
    const g = givens.slice(), by = index(cons); let n = 0, nodes = 0;
    for (let i = 0; i < 81; i++) if (g[i] && PEERS[i].some(j => g[j] == g[i])) return 0;
    for (const c of cons) if (!feasible(c, g)) return 0;
    const ok = (i, d) => { if (PEERS[i].some(j => g[j] == d)) return false; g[i] = d; const r = by[i].every(c => feasible(c, g)); g[i] = 0; return r };
    (function f() {
      if (n >= limit || nodes > budget) return; nodes++;
      let best = -1, bm = 0, bc = 10;
      for (let i = 0; i < 81; i++) if (!g[i]) { let m = 0, c = 0; for (let d = 1; d <= 9; d++) if (ok(i, d)) { m |= BIT(d); c++ }
        if (c < bc) { bc = c; best = i; bm = m; if (!c) return } }
      if (best < 0) { n++; return }
      for (let d = 1; d <= 9; d++) if (bm & BIT(d)) { g[best] = d; f(); g[best] = 0; if (n >= limit) return }
    })();
    return nodes > budget ? -1 : n;
  }
  const N4 = i => [i - 9, i + 9, C(i) ? i - 1 : -1, C(i) < 8 ? i + 1 : -1].filter(j => j >= 0 && j < 81);
  const N8 = i => { const o = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; const r = R(i) + dr, c = C(i) + dc; if (r >= 0 && r < 9 && c >= 0 && c < 9) o.push(r * 9 + c) } return o };
  function makeCages(sol, r) {
    const own = new Array(81).fill(-1), cages = [];
    for (const start of shuf([...Array(81).keys()], r)) { if (own[start] >= 0) continue;
      const want = 2 + (r() * 3.2 | 0), cells = [start]; own[start] = cages.length; let used = BIT(sol[start]);
      while (cells.length < want) { const fr = []; for (const x of cells) for (const y of N4(x)) if (own[y] < 0 && !(used & BIT(sol[y]))) fr.push(y);
        if (!fr.length) break; const y = fr[r() * fr.length | 0]; own[y] = cages.length; cells.push(y); used |= BIT(sol[y]) }
      cages.push(cells) }
    // 單格籠併到鄰居
    for (let k = 0; k < cages.length; k++) if (cages[k].length == 1) { const x = cages[k][0];
      for (const y of shuf(N4(x), r)) { const o = own[y]; if (o != k && cages[o].length < 5 && !cages[o].some(z => sol[z] == sol[x])) { cages[o].push(x); own[x] = o; cages[k] = []; break } } }
    return cages.filter(c => c.length).map(cells => ({ t: 'cage', cells: cells.sort((a, b) => a - b), sum: cells.reduce((s, x) => s + sol[x], 0) }));
  }
  function makeArrows(sol, r, want) {
    const used = new Set(), out = [];
    for (let tries = 0; tries < 400 && out.length < want; tries++) {
      const c = r() * 81 | 0; if (used.has(c) || sol[c] < 3) continue;
      const len = 2 + (r() * 2.2 | 0), path = []; let s = 0, cur = c, okp = true;
      for (let k = 0; k < len; k++) { const opts = N8(cur).filter(y => !used.has(y) && y != c && !path.includes(y) && s + sol[y] <= sol[c]);
        if (!opts.length) { okp = false; break } cur = opts[r() * opts.length | 0]; path.push(cur); s += sol[cur] }
      if (!okp || s != sol[c]) continue;
      used.add(c); path.forEach(y => used.add(y)); out.push({ t: 'arrow', circle: c, path, cells: [c, ...path] });
    }
    return out;
  }
  const TARGET = { classic: [40, 31, 0], killer: [24, 12, 4], arrow: [34, 26, 18] };
  // diff 0 易 1 中 2 難
  function generate(variant, diff, seed, minOverride) {
    const r = rng(seed + '|' + variant + '|' + diff + (minOverride == null ? '' : '|m' + minOverride)), sol = fullGrid(r);
    const cons = variant == 'killer' ? makeCages(sol, r) : variant == 'arrow' ? makeArrows(sol, r, 9 + diff * 2) : [];
    const g = sol.slice(), min = minOverride == null ? TARGET[variant][diff] : minOverride; let left = 81;
    for (const i of shuf([...Array(81).keys()], r)) { if (left <= min) break; const v = g[i]; g[i] = 0;
      if (count(g, cons) == 1) left--; else g[i] = v }
    return { variant, diff, seed, givens: g, solution: sol, cons };
  }
  // 限時連解：第 k 題（0 起算）的變體與提示數下限。前 3 題一般數獨，之後一般→殺手→箭頭輪替；提示數隨 k 遞減（12 題後封頂）
  const RUN = { classic: [46, 28], killer: [30, 10], arrow: [38, 20] };
  function runSpec(k) { const v = k < 3 ? 'classic' : ['classic', 'killer', 'arrow'][k % 3], t = Math.min(k, 12) / 12, [a, b] = RUN[v];
    return { variant: v, diff: t < .34 ? 0 : t < .67 ? 1 : 2, min: Math.round(a + (b - a) * t) } }
  // 生成後再用不設節點上限的解數器驗一次唯一解，不唯一（理論上不會）就換種子重生
  function generateRun(k, seed) { for (let n = 0; ; n++) { const sp = runSpec(k), p = generate(sp.variant, sp.diff, seed + '#' + k + (n ? '~' + n : ''), sp.min);
      if (count(p.givens, p.cons, 2, 2e6) == 1) return Object.assign(p, { run: k }) } }
  const api = { generate, generateRun, runSpec, count, rng, PEERS, R, C, B, fullGrid };
  if (typeof module == 'object' && module.exports) module.exports = api; else root.SudokuCore = api;
})(this);
