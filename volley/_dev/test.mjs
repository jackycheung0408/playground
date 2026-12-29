// node volley/_dev/test.mjs：規則（照原作的格數物理）＋電腦對打
import assert from 'assert'; import '../core.js'; const V = globalThis.VB, N = { x: 0, y: 0, hit: 0 };
const live = (m = '15') => { const s = V.newGame({ m }); s.ph = 'play'; s.pf = 0; return s };
const run = (s, n, a = N, b = N) => { for (let i = 0; i < n; i++) V.step(s, [a, b]) }, hold = (s, n, a = N) => { for (let i = 0; i < n; i++) { Object.assign(s.b, { x: 300, y: 20, vx: 0, vy: 0 }); V.step(s, [a, N]) } };
// 開場 → 開打；落左邊＝右邊得分 → 慢動作（每格 0.2 秒）→ 淡出 → READY → 由得分的人發球
{ const s = V.newGame({ m: '15' }); assert.equal(s.ph, 'start'); run(s, 50); assert.equal(s.ph, 'play');
  Object.assign(s.b, { x: 150, y: 250, vy: 5 }); s.p[0].x = 40; run(s, 1); assert.deepEqual(s.sc, [0, 1]); assert.equal(s.ph, 'slow'); run(s, 1); assert.equal(s.fdt, .2);
  run(s, 6); assert.equal(s.ph, 'fade'); run(s, 5); assert.equal(s.ph, 'ready'); assert.equal(s.b.x, 376); assert.equal(s.b.y, 0); run(s, 30); assert.equal(s.ph, 'play'); assert.equal(s.fdt, 1 / 25) }
// 15 分制到 15 結束、自由模式掉 5 球結束；結束有贏輸動作
{ const s = live('15'); s.sc = [14, 9]; Object.assign(s.b, { x: 300, y: 250, vy: 5 }); s.p[1].x = 400; run(s, 8); assert.equal(s.ph, 'end'); assert.equal(s.p[0].st, 5); assert.equal(s.p[1].st, 6); run(s, 80); assert(s.over)
  const q = live('free'); q.sc = [3, 4]; Object.assign(q.b, { x: 150, y: 250, vy: 5 }); q.p[0].x = 40; run(q, 8); assert.equal(q.ph, 'end') }
// 跑速 6、跳 -16 重力 1（滯空 32 格）、網子擋人
{ const s = live(); hold(s, 1, { x: 1, y: 0 }); assert.equal(s.p[0].x, 42); hold(s, 1, { x: 0, y: -1 }); let n = 0; while (s.p[0].st) { hold(s, 1); n++ } assert(n >= 30 && n <= 33, '滯空 ' + n); hold(s, 60, { x: 1, y: 0 }); assert.equal(s.p[0].x, V.NET - V.PH) }
// 飛撲：地上按殺球＋方向 → 往前撲 8／格，落地趴 5 格才能動；空中按殺球不會撲
{ const s = live(); s.p[0].x = 100; run(s, 1, { x: 1, y: 0, hit: 1 }); assert.equal(s.p[0].st, 3); assert.equal(s.p[0].x, 106); while (s.p[0].st === 3) hold(s, 1); assert.equal(s.p[0].st, 4); const x = s.p[0].x; hold(s, 3, { x: -1, y: -1 }); assert.equal(s.p[0].x, x); hold(s, 3); assert.equal(s.p[0].st, 0)
  const q = live(); run(q, 1, { x: 0, y: 0, hit: 1 }); assert.equal(q.p[0].st, 0) }
// 一般碰球：水平速度＝偏移/3，往上至少 15
{ const s = live(); s.p[0].x = 100; Object.assign(s.b, { x: 112, y: 222, vx: 0, vy: 3 }); run(s, 1); assert.equal(s.b.vx, 4); assert(s.b.vy <= -14) }
// 殺球六個方向：按左右 20、不按 10；上／平／下
{ const go = (x, y) => { const s = live(); s.p[0].x = 150; run(s, 1, { x: 0, y: -1 }); run(s, 1, { x: 0, y: 0, hit: 1 }); assert.equal(s.p[0].st, 2); Object.assign(s.b, { x: s.p[0].x + 10, y: s.p[0].y - 6, vx: 0, vy: 4 }); run(s, 1, { x, y }); assert(s.b.hot > 0); return s.b };
  for (const x of [-1, 0, 1]) { const u = go(x, -1), f = go(x, 0), d = go(x, 1); const sp = x ? 20 : 10; for (const b of [u, f, d]) assert.equal(b.vx, sp); assert(u.vy < -20 && d.vy > 20 && Math.abs(f.vy) <= 1) } }
// 球不出界、不穿網（網下面那段）
{ const R = (() => { let a = 5; return () => (a = a * 16807 % 2147483647) / 2147483647 })(); for (let n = 0; n < 400; n++) { const b = { x: 30 + R() * 370, y: R() * 150, vx: Math.round((R() - .5) * 40), vy: Math.round((R() - .5) * 30) }; for (let i = 0; i < 90; i++) { const x0 = b.x; if (V.ballFrame(b) === 3) break; assert(b.x >= 0 && b.x <= V.W); if (b.y > 200) assert(!(x0 < V.NET - 26 && b.x > V.NET + 26) && !(x0 > V.NET + 26 && b.x < V.NET - 26)) } } }
// 電腦對打：強的贏弱的、同等差不多、會殺球也會飛撲、打得完
function match(a, b, seed, m = '15') { const s = V.newGame({ seed, m }); let i = 0; s.smash = 0; s.dive = 0; while (!s.over && i++ < 25 * 900) { V.step(s, [V.ai(s, 0, a), V.ai(s, 1, b == null ? V.level(s) : b)]); for (const e of s.ev) { if (e.k === 'smash') s.smash++; if (e.k === 'dive') s.dive++ } } return s }
const wins = (a, b) => { let w = 0, r = 0, sm = 0, dv = 0; for (let k = 1; k <= 20; k++) { const s = match(a, b, k * 7); assert(s.over, '打不完 ' + s.sc); w += s.sc[0] > s.sc[1]; r = Math.max(r, s.rally); sm += s.smash; dv += s.dive } return [w, r, sm, dv] };
const A = wins(1, 0), C = wins(.7, .7); console.log('volley：強對弱', A, '｜同等', C, '（勝場/20、最長來回、殺球、飛撲）'); assert(A[0] >= 16 && C[0] >= 5 && C[0] <= 15 && C[2] > 100 && C[3] > 5);
const fr = l => Array.from({ length: 15 }, (_, k) => match(l, null, k * 3 + 1, 'free').sc[0]).sort((x, y) => x - y)[7], q = [0, 1].map(fr); console.log('自由模式得分中位（弱／強）', q); assert(q[1] > q[0]); console.log('volley ok');
