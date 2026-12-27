/* 數獨 純邏輯：產生終盤、挖洞並驗證唯一解 */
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
  // 回傳解數（0/1/2），超過節點上限回 -1
  function count(givens, limit = 2, budget = 6000) {
    const g = givens.slice(); let n = 0, nodes = 0;
    for (let i = 0; i < 81; i++) if (g[i] && PEERS[i].some(j => g[j] == g[i])) return 0;
    const ok = (i, d) => !PEERS[i].some(j => g[j] == d);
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
  const TARGET = [40, 31, 0];   // 提示數下限：易、中、難（難＝挖到不能再挖）
  // 種子字串裡的 classic 要留著：舊存檔靠它重出同一題
  function generate(diff, seed, minOverride) {
    const r = rng(seed + '|classic|' + diff + (minOverride == null ? '' : '|m' + minOverride)), sol = fullGrid(r);
    const g = sol.slice(), min = minOverride == null ? TARGET[diff] : minOverride; let left = 81;
    for (const i of shuf([...Array(81).keys()], r)) { if (left <= min) break; const v = g[i]; g[i] = 0;
      if (count(g) == 1) left--; else g[i] = v }
    return { diff, seed, givens: g, solution: sol };
  }
  // 限時連解：第 k 題（0 起算）的提示數下限 46→28，第 12 題後封頂
  function runSpec(k) { const t = Math.min(k, 12) / 12; return { diff: t < .34 ? 0 : t < .67 ? 1 : 2, min: Math.round(46 - 18 * t) } }
  // 生成後再用不設節點上限的解數器驗一次唯一解，不唯一（理論上不會）就換種子重生
  function generateRun(k, seed) { for (let n = 0; ; n++) { const sp = runSpec(k), p = generate(sp.diff, seed + '#' + k + (n ? '~' + n : ''), sp.min);
      if (count(p.givens, 2, 2e6) == 1) return Object.assign(p, { run: k }) } }
  const api = { generate, generateRun, runSpec, count, rng, PEERS, R, C, B, fullGrid };
  if (typeof module == 'object' && module.exports) module.exports = api; else root.SudokuCore = api;
})(this);
