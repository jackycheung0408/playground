// node miner/_dev/test.mjs：規則＋機器人礦工
import assert from 'assert'; import '../core.js'; const M = globalThis.MN, D = 1 / 60;
const run = (s, n) => { for (let i = 0; i < n; i++) M.step(s, D) };
// 目標一路變高；每關東西不重疊、都勾得到
for (let n = 1; n < 30; n++) assert(M.goal(n + 1) > M.goal(n));
for (let k = 1; k <= 12; k++) { const s = M.newGame({ seed: k }); for (let n = 1; n < 9; n++) { for (const a of s.obs) { assert(Math.abs(Math.atan2(a.x - M.PX, a.y - M.PY)) <= M.AMAX, '勾不到'); for (const b of s.obs) if (a !== b) assert(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r) } assert(s.obs.length > 12); M.next(s) } }
const one = (k, x = 200, y = 300) => { const s = M.newGame({ seed: 3 }); s.obs = [{ k, x, y, r: M.KIND[k].r, dir: 1 }, { k: 'g1', x: 20, y: 500, r: 9, dir: 1 }]; s.ph = 0; s.a = 0; return s }, fetch = s => { M.drop(s); let i = 0; do { M.step(s, D); i++ } while (s.mode !== 'swing' && i < 9e3); return i };
// 價錢、重的拉得慢、飲料變快、圖鑑和亮光蠟加價
{ const a = one('g1'), b = one('g4'); const ta = fetch(a), tb = fetch(b); assert.equal(a.money, 50); assert.equal(b.money, 500); assert(tb > ta * 2); const c = one('g4'); c.buff.tea = 1; assert(fetch(c) < tb * .75); const d = one('r1'); d.buff.book = 1; fetch(d); assert.equal(d.money, 33); const e = one('d'); e.buff.wax = 1; fetch(e); assert.equal(e.money, 900) }
// 炸藥：勾到才能用、用掉一個、不給錢；火藥桶會炸掉旁邊
{ const s = one('r2'); s.bombs = 1; assert(!M.blast(s)); M.drop(s); while (!s.got) M.step(s, D); assert(M.blast(s)); assert.equal(s.bombs, 0); run(s, 200); assert.equal(s.money, 0); const t = one('tnt'); t.obs.push({ k: 'g3', x: 240, y: 320, r: 22 }); M.drop(t); while (t.mode === 'down') M.step(t, D); assert.equal(t.obs.length, 1) }
// 時間到：達標過關、沒達標結束；商店扣錢
{ const s = M.newGame({ seed: 1 }); s.money = 649; s.t = .001; M.step(s, D); assert.equal(s.phase, 'lose'); const w = M.newGame({ seed: 1 }); w.money = 900; w.t = .001; M.step(w, D); assert.equal(w.phase, 'win'); M.shop(w); const q = w.shop[0]; assert.equal(q.k, 'bomb'); assert(M.buy(w, 0)); assert.equal(w.money, 900 - q.p); assert(!M.buy(w, 0)); M.next(w); assert.equal(w.n, 2); assert.equal(w.bombs, 1); assert.equal(w.phase, 'play') }
// 原作數值（_dev/parity.md）：目標、價錢、Exit Level
assert.deepEqual([1, 2, 4, 5, 6, 8, 9, 10].map(M.goal), [650, 1195, 3095, 4450, 6075, 10135, 12570, 15275]);
for (const [k, v] of [['g1', 50], ['g2', 100], ['g3', 250], ['g4', 500], ['r1', 11], ['r2', 20], ['d', 600], ['rat', 2], ['ratd', 602], ['bone', 7], ['skull', 20]]) assert.equal(M.KIND[k].v, v, k);
{ const s = M.newGame({ seed: 2 }); s.money = 700; M.exit(s); M.step(s, D); assert.equal(s.phase, 'win'); const l = M.newGame({ seed: 2 }); M.exit(l); M.step(l, D); assert.equal(l.phase, 'lose') }
{ const s = M.newGame({ seed: 9 }); for (let n = 1; n <= 10; n++) { const ks = new Set(s.obs.map(o => o.k)); if (n <= 2) assert(!ks.has('d') && !ks.has('tnt')); if (n === 9) assert(ks.has('ratd')); if (n === 10) assert(ks.has('tnt') && ks.has('d')); M.next(s) } }
// 機器人：err＝角度誤差、slow＝每次多想幾秒
function bot(seed, err, slow) { const s = M.newGame({ seed }); let R = (() => { let a = seed * 77; return () => (a = (a * 16807 + 11) % 2147483647) / 2147483647 })(), wait = 0, tg = null, i = 0;
  while (s.n < 40 && i++ < 6e5) { if (s.phase === 'win') { M.shop(s); s.shop.forEach((q, j) => { if (s.money - q.p > M.goal(s.n) + 200 && (q.k === 'tea' || q.k === 'bomb')) M.buy(s, j) }); M.next(s); tg = null; continue } if (s.phase === 'lose') break;
    if (s.mode === 'swing') { if (wait > 0) wait -= D; else { if (!tg || !s.obs.includes(tg)) { let b = -1; for (const o of s.obs) { if (o.k === 'tnt') continue; const d = Math.hypot(o.x - M.PX, o.y - M.PY), v = (o.k === 'bag' ? 220 : M.val(s, o)) / (d / 290 + d * M.KIND[o.k].w / 260 + 1), A = Math.atan2(o.x - M.PX, o.y - M.PY); if (s.obs.some(p => p !== o && Math.hypot(p.x - M.PX, p.y - M.PY) < d && Math.abs(Math.atan2(p.x - M.PX, p.y - M.PY) - A) < (p.r + 6) / Math.hypot(p.x - M.PX, p.y - M.PY))) continue; if (v > b) { b = v; tg = o } } if (b < 0) tg = s.obs[0]; tg.off = (R() - .5) * 2 * err } const A = Math.atan2(tg.x - M.PX, tg.y - M.PY) + tg.off; if (Math.abs(s.a - A) < .03) { M.drop(s); tg = null; wait = slow * R() } } }
    M.step(s, D); if (s.got && s.bombs && s.got.k[0] === 'r' && s.got.k.length === 2) M.blast(s) } return s }
const med = (e, w) => Array.from({ length: 15 }, (_, i) => bot(i + 1, e, w)).sort((a, b) => a.n - b.n); const lo = med(.13, 2.2), hi = med(.03, .4);
console.log(`miner：新手中位到第 ${lo[7].n} 關（$${lo[7].earned}）、熟手第 ${hi[7].n} 關（$${hi[7].earned}，最遠 ${hi[14].n}）`);
assert(lo[7].n >= 2 && lo[7].n <= 7, '新手'); assert(hi[7].n >= 6 && hi[14].n < 40, '熟手'); console.log('miner ok');
