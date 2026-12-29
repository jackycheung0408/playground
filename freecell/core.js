/* 新接龍：規則（不碰畫面）。掛在 globalThis.FC。
 * 牌 0..51：點數 c>>2（0＝A … 12＝K），花色 c&3（0 梅花、1 方塊、2 紅心、3 黑桃），1、2 是紅色。
 * 狀態 s：cols[8][]（底→上）、free[4]（-1 空）、home[4]（每個花色已上到第幾點，-1 空）。 */
(function () {
  'use strict';
  const rk = c => c >> 2, su = c => c & 3, red = c => su(c) === 1 || su(c) === 2;
  const NAME = c => 'A23456789TJQK'[rk(c)] + 'CDHS'[su(c)];
  // 微軟發牌（Jim Horne 公開的演算法，Rosetta Code「Deal cards for FreeCell」）：同號牌局和原版一樣
  function deal(n) { let st = n >>> 0; const rnd = () => (st = (st * 214013 + 2531011) % 2147483648) >>> 16, a = []; for (let i = 0; i < 52; i++) a.push(i); const out = [];
    while (a.length) { const j = rnd() % a.length, c = a[j]; a[j] = a[a.length - 1]; a.pop(); out.push(c) }
    const cols = [[], [], [], [], [], [], [], []]; out.forEach((c, i) => cols[i % 8].push(c)); return cols }
  const UNSOLVABLE = [11982];
  function randomGame(R = Math.random) { let n; do n = 1 + Math.floor(R() * 32000); while (UNSOLVABLE.includes(n)); return n }
  function make(n) { return { n, cols: deal(n), free: [-1, -1, -1, -1], home: [-1, -1, -1, -1], moves: 0 } }
  const clone = s => ({ n: s.n, cols: s.cols.map(c => c.slice()), free: s.free.slice(), home: s.home.slice(), moves: s.moves });
  const on = (a, b) => rk(b) === rk(a) - 1 && red(a) !== red(b); // b 可以疊在 a 上
  const left = s => 52 - s.home.reduce((t, h) => t + h + 1, 0);
  const won = s => left(s) === 0;
  // 一次能搬幾張：（空暫放格＋1）×2^空排數；搬到空排時那一排不算
  function cap(s, toEmpty) { const f = s.free.filter(x => x < 0).length, e = s.cols.filter(c => !c.length).length - (toEmpty ? 1 : 0); return (f + 1) * Math.pow(2, Math.max(0, e)) }
  function run(col) { let k = col.length ? 1 : 0; while (k < col.length && on(col[col.length - k - 1], col[col.length - k])) k++; return k } // 排底部連續可搬的張數
  const canHome = (s, c) => s.home[su(c)] === rk(c) - 1;
  // 取出來源最上面那張
  const top = (s, f) => f.t === 'f' ? s.free[f.i] : s.cols[f.i][s.cols[f.i].length - 1];
  // 搬：from {t:'c'|'f', i}，to {t:'c'|'f'|'h', i}，n 張（只有排到排可以多張）。合法回傳 true
  function legal(s, from, to, n = 1) {
    const c0 = from.t === 'f' ? s.free[from.i] : s.cols[from.i][s.cols[from.i].length - n]; if (c0 == null || c0 < 0) return false;
    if (from.t === 'f') n = 1; else { if (n > run(s.cols[from.i])) return false }
    if (to.t === 'h') return n === 1 && canHome(s, c0) && (to.i == null || to.i === su(c0));
    if (to.t === 'f') return n === 1 && s.free[to.i] < 0;
    if (from.t === 'c' && to.i === from.i) return false; const d = s.cols[to.i];
    if (!d.length) return n <= cap(s, true); return on(d[d.length - 1], c0) && n <= cap(s, false) }
  function apply(s, from, to, n = 1) { let cs; if (from.t === 'f') { cs = [s.free[from.i]]; s.free[from.i] = -1 } else cs = s.cols[from.i].splice(s.cols[from.i].length - n, n);
    if (to.t === 'h') s.home[su(cs[0])] = rk(cs[0]); else if (to.t === 'f') s.free[to.i] = cs[0]; else s.cols[to.i].push(...cs); s.moves++; return cs }
  function move(s, from, to, n = 1) { if (!legal(s, from, to, n)) return null; return apply(s, from, to, n) }
  // 自動上完成格（安全的才上：A、2 隨時；其他要兩個異色花色都已上到點數−1）
  function safe(s, c) { const r = rk(c); if (r <= 1) return true; const o = red(c) ? [0, 3] : [1, 2]; return s.home[o[0]] >= r - 1 && s.home[o[1]] >= r - 1 }
  function autoOne(s) { for (let i = 0; i < 4; i++) { const c = s.free[i]; if (c >= 0 && canHome(s, c) && safe(s, c)) { apply(s, { t: 'f', i }, { t: 'h' }); return { from: { t: 'f', i }, c } } }
    for (let i = 0; i < 8; i++) { const col = s.cols[i], c = col[col.length - 1]; if (c != null && canHome(s, c) && safe(s, c)) { apply(s, { t: 'c', i }, { t: 'h' }); return { from: { t: 'c', i }, c } } } return null }
  function autoAll(s) { const r = []; let m; while ((m = autoOne(s))) r.push(m); return r }
  // 點一下自動搬：完成格 → 能接的排（搬最多張）→ 空排 → 暫放格
  function smart(s, from, k) {
    if (from.t === 'f') { const c = s.free[from.i]; if (c < 0) return null; if (canHome(s, c)) return { to: { t: 'h' }, n: 1 }; for (let i = 0; i < 8; i++) if (s.cols[i].length && legal(s, from, { t: 'c', i })) return { to: { t: 'c', i }, n: 1 }; for (let i = 0; i < 8; i++) if (!s.cols[i].length) return { to: { t: 'c', i }, n: 1 }; return null }
    const col = s.cols[from.i]; if (!col.length) return null; const R = run(col), want = k ? Math.min(k, R) : 0;
    if ((!want || want === 1) && canHome(s, col[col.length - 1])) return { to: { t: 'h' }, n: 1 };
    for (let n = want || R; n >= (want || 1); n--) for (let i = 0; i < 8; i++) if (i !== from.i && s.cols[i].length && legal(s, from, { t: 'c', i }, n)) return { to: { t: 'c', i }, n };
    if (col.length > 1 || want) for (let i = 0; i < 8; i++) if (!s.cols[i].length) { const n = Math.min(want || R, cap(s, true)); if (n >= 1 && (want ? n === want : true) && (n < col.length)) return { to: { t: 'c', i }, n } }
    if (!want || want === 1) { const f = s.free.indexOf(-1); if (f >= 0) return { to: { t: 'f', i: f }, n: 1 } } return null }
  // 所有合法的單張步（求解、判斷卡死用；不算排到空排來回搬同一張）
  function moves1(s) { const r = [], src = []; for (let i = 0; i < 4; i++) if (s.free[i] >= 0) src.push({ t: 'f', i }); for (let i = 0; i < 8; i++) if (s.cols[i].length) src.push({ t: 'c', i });
    const ef = s.free.indexOf(-1), ec = s.cols.findIndex(c => !c.length);
    for (const f of src) { const c = top(s, f); if (canHome(s, c)) r.push([f, { t: 'h' }]); for (let i = 0; i < 8; i++) if (s.cols[i].length && !(f.t === 'c' && f.i === i) && on(s.cols[i][s.cols[i].length - 1], c)) r.push([f, { t: 'c', i }]);
      if (ec >= 0 && !(f.t === 'c' && s.cols[f.i].length === 1)) r.push([f, { t: 'c', i: ec }]); if (ef >= 0 && f.t === 'c') r.push([f, { t: 'f', i: ef }]) } return r }
  const stuck = s => !won(s) && moves1(s).length === 0;
  // 求解（最佳優先，單張步＋自動上完成格）：回傳步數或 -1
  function key(s) { return s.cols.map(c => c.join(',')).sort().join('|') + '#' + s.free.filter(x => x >= 0).sort((a, b) => a - b).join(',') }
  // 估價：還沒上的牌、壓在較小牌上面的牌、佔用的暫放格越多越差；排好的連續段加分
  function score(s) { let h = left(s) * 3; for (const col of s.cols) { let mn = 99; for (let k = 0; k < col.length; k++) { const r = rk(col[k]); if (r > mn) h += 1; else mn = r } const R = run(col); h -= R > 1 ? (R - 1) * .5 : 0 }
    h += s.free.filter(x => x >= 0).length * 1.5 - s.cols.filter(c => !c.length).length; return h }
  function solve(s0, limit = 200000) { const s = clone(s0); autoAll(s); if (won(s)) return 0; const seen = new Set([key(s)]); const heap = [[score(s), 0, s]]; let n = 0;
    const push = x => { heap.push(x); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break;[heap[p], heap[i]] = [heap[i], heap[p]]; i = p } };
    const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (b < heap.length && heap[b][0] < heap[m][0]) m = b; if (m === i) break;[heap[m], heap[i]] = [heap[i], heap[m]]; i = m } } return t };
    while (heap.length && n++ < limit) { const [, d, cur] = pop(); for (const [f, t] of moves1(cur)) { const x = clone(cur); apply(x, f, t); autoAll(x); if (won(x)) return d + 1; const k = key(x); if (seen.has(k)) continue; seen.add(k); push([score(x) + (d + 1) * .05, d + 1, x]) } } return -1 }
  // 排行榜分數：上完成格每張 10 分；過關再加 500＋快的獎勵（15 分鐘內，每快 1 秒加 1 分）
  const points = (s, t) => (52 - left(s)) * 10 + (won(s) ? 500 + Math.max(0, Math.round(900 - t)) : 0);
  globalThis.FC = { rk, su, red, NAME, deal, randomGame, UNSOLVABLE, make, clone, on, left, won, cap, run, canHome, top, legal, apply, move, safe, autoOne, autoAll, smart, moves1, stuck, solve, points };
})();
