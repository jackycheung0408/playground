// node parkour/_dev/test.mjs：手感（土狼、緩衝、長按）、蹬牆、滑鏟、道具、可重現；搜尋機器人在多個種子＋每日地圖要跑得夠遠（地形不能出死局）
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const P = createRequire(import.meta.url)('../core.js');
const run = (s, n, inp) => { for (let i = 0; i < n; i++) P.step(s, typeof inp === 'function' ? inp(i, s) : inp); return s };
const flat = seed => { const s = P.newState(seed); s.bld = [{ i: 0, x0: -400, x1: 1e6, top: 420 }]; s.obs = []; s.items = []; s.genX = 1e9; return s };

// 長按跳得比較高
function apex(hold) { const s = flat(1); let top = 420; run(s, 120, i => ({ j: i < hold })); return s, (() => { const t = flat(1); let m = 420; for (let i = 0; i < 120; i++) { P.step(t, { j: i < hold }); m = Math.min(m, t.y) } return m })() }
const low = apex(1), high = apex(60);
assert(420 - high > (420 - low) * 1.6, '長按要明顯比較高 ' + (420 - low) + ' vs ' + (420 - high));

// 土狼時間：走出邊緣 0.06 秒內按跳還算數；0.2 秒後不行
function edge(delayTicks) {
  const s = flat(1); s.bld = [{ i: 0, x0: -400, x1: 300, top: 420 }];
  run(s, 400, (i, q) => ({})); // dummy
  const t = flat(1); t.bld = [{ i: 0, x0: -400, x1: 300, top: 420 }];
  let off = -1; for (let i = 0; i < 300 && !t.dead; i++) { if (off < 0 && !t.ground && t.vy >= 0) off = i; P.step(t, { j: off >= 0 && i >= off + delayTicks }); if (t.vy < -500) return true; if (t.y > 440) return false }
  return false;
}
assert(edge(7), '土狼時間內要能跳'); assert(!edge(30), '太晚不能跳');
// 跳躍緩衝：落地前 0.1 秒按也會跳
{ const s = flat(1); s.ground = false; s.y = 380; s.vy = 300; let jumped = false;
  for (let i = 0; i < 60; i++) { P.step(s, { j: i === 0 }); if (s.vy < -500) jumped = true }
  assert(jumped, '緩衝要生效') }
// 太早按（落地前 0.4 秒）不算
{ const s = flat(1); s.ground = false; s.y = 200; s.vy = 0; let jumped = false;
  for (let i = 0; i < 120; i++) { P.step(s, { j: i === 0 }); if (s.vy < -500) jumped = true }
  assert(!jumped, '太早按不該跳') }
// 滑鏟過招牌、站著會撞
{ const mk = () => { const s = flat(1); s.obs = [{ x: 300, w: 80, y0: 290, y1: 393, k: 'sign', b: 0 }]; return s };
  assert(run(mk(), 120, {}).dead, '站著撞招牌'); assert(!run(mk(), 120, { d: 1 }).dead, '滑鏟可過') }
// 水塔要跳過；護盾擋一次
{ const mk = () => { const s = flat(1); s.obs = [{ x: 300, w: 30, y0: 392, y1: 420, k: 'vent', b: 0 }]; return s };
  assert(run(mk(), 120, {}).dead); const s = mk(); s.shield = 1; assert(!run(s, 120, {}).dead); assert.equal(s.shield, 0) }
// 蹬牆跳：撞牆會貼住，連蹬能上去
{ const s = flat(1); s.bld = [{ i: 0, x0: -400, x1: 300, top: 420 }, { i: 1, x0: 300, x1: 3000, top: 250 }];
  run(s, 110, {}); assert(s.wall === 1, '要貼牆');
  run(s, 60, i => ({ j: i % 40 < 20 })); run(s, 120, {}); assert(!s.dead && s.y === 250 && s.x > 300, '蹬牆上得去') }
// 掉下去會死；護盾救一次
{ const s = flat(1); s.bld = [{ i: 0, x0: -400, x1: 200, top: 420 }]; run(s, 400, {}); assert(s.dead && s.why === '掉下去了') }
// 羽毛二段跳
{ const s = flat(1); s.feather = 10; run(s, 1, {}); run(s, 45, i => ({ j: i < 3 })); const v0 = s.vy; run(s, 3, { j: 1 }); assert(s.vy < v0 - 300, '空中可再跳') }
// 越跑越快
assert(P.speedAt(40000) > P.speedAt(0) + 200); assert.equal(P.speedAt(1e7), P.SPEED_MAX);
// 可重現：同種子同地形
{ const a = P.newState(42), b = P.newState(42); run(a, 3000, i => ({ j: i % 97 < 8 })); run(b, 3000, i => ({ j: i % 97 < 8 })); assert.equal(a.x, b.x); assert.equal(JSON.stringify(a.bld), JSON.stringify(b.bld)) }
assert.notEqual(P.dailySeed('2026-12-14'), P.dailySeed('2026-12-15'));
assert(P.validScore(500) && !P.validScore(3) && !P.validScore(1.5));

// 地形可行性：搜尋機器人（每 0.1 秒從幾種按法裡挑一個能活最久的，往前看 1.2 秒，二層）
const PLANS = [[0, 0], [1, 2], [1, 8], [1, 18], [1, 30], [2, 36]]; // [0 不按 / 1 跳按幾格 / 2 滑幾格]
const TICK = 12, LOOK = 150;
const inpOf = (p, k, s) => p[0] === 1 ? { j: k < p[1] } : p[0] === 2 ? { d: k < p[1] } : reflex(s, k);
// 往前看時用的反射動作：前面有水塔就跳、有招牌就滑、貼牆就連蹬
function reflex(s, k) {
  if (s.wall >= 0) return { j: s.vy < 0 || k % 2 === 0 };
  const a = s.x + 22, near = s.sp * 0.22;
  for (const o of s.obs) { if (o.gone || o.x + o.w < s.x || o.x > a + near + 60) continue;
    if (o.k === 'sign' && o.x < a + 40 + s.sp * 0.05) return { d: 1 };
    if (o.k === 'vent' && o.x < a + near && s.ground) return { j: 1 }; }
  const b = P.support(s, s.x); if (s.ground && b && b.x1 - (s.x + 22) < s.sp * 0.05) return { j: 1 };
  return { j: !s.ground && s.vy < 0 };
}
function survive(s0, p, depth) {
  const s = P.clone(s0); let n = 0;
  for (; n < TICK && !s.dead; n++) P.step(s, inpOf(p, n, s));
  if (s.dead) return n;
  if (depth > 0) { let best = 0; for (const q of PLANS) { const v = survive(s, q, depth - 1); if (v > best) best = v; if (best >= LOOK) break } return n + best }
  let k = 0; for (; k < LOOK && !s.dead; k++) P.step(s, k < 30 && p[0] ? inpOf(p, k + TICK, s) : reflex(s, k));
  return n + k;
}
function bot(seed, maxM) {
  const s = P.newState(seed); let plan = PLANS[0];
  while (!s.dead && P.dist(s) < maxM) {
    let best = -1; for (const p of PLANS) { const v = survive(s, p, 0); if (v > best) { best = v; plan = p } if (best >= LOOK + 2 * TICK) break }
    for (let k = 0; k < TICK && !s.dead; k++) P.step(s, inpOf(plan, k, s));
  }
  return s;
}
const GOAL = +(process.argv[2] || 3000);
const seeds = [1, 2, 3, 77, P.dailySeed(P.twDate()), P.dailySeed('2027-01-01')];
for (const sd of seeds) { const s = bot(sd, GOAL); assert(!s.dead, `種子 ${sd} 在 ${P.dist(s)}m ${s.why} x=${s.x|0} y=${s.y|0} ` + JSON.stringify(s.obs.filter(o => Math.abs(o.x - s.x) < 500).map(o => [o.k, o.x | 0, o.w | 0, o.y0 | 0, o.y1 | 0])) + JSON.stringify(s.bld.filter(b => b.x1 > s.x - 300 && b.x0 < s.x + 500).map(b => [b.x0 | 0, b.x1 | 0, b.top]))) ; process.stdout.write(`種子 ${sd}: ${P.dist(s)}m 金幣 ${s.coins}\n`) }
console.log('跑酷 OK');
