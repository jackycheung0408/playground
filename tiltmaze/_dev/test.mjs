// node tiltmaze/_dev/test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const T = createRequire(import.meta.url)('../core.js');
assert.equal(T.LEVELS.length, 12);
// 每關可解、可重現、機關有放到
for (let i = 0; i < 12; i++) {
  const L = T.level(i), L2 = T.level(i);
  assert.deepEqual(L.g, L2.g); assert(T.solve(L).goal, '第 ' + (i + 1) + ' 關不可解');
  const o = T.LEVELS[i], n = c => T.findAll(L, c).length;
  assert.equal(n('O'), o.holes || 0, 'holes ' + i); assert.equal(n('J'), o.springs || 0); assert.equal(n('M'), o.magnets || 0);
  assert.equal(n('D'), o.doors || 0, 'doors ' + i); assert.equal(n('K'), o.doors || 0); assert.equal(L.plats.length, o.plats || 0, 'plats ' + i);
  if (o.doors) { // 門關著時走不到終點
    const sw = L.sw; L.sw = {}; assert(!T.solve(L).goal, '門沒擋路 ' + i); L.sw = sw;
  }
}
for (let d = 1; d <= 40; d++) { const day = '2027-01-' + String(d % 28 + 1).padStart(2, '0'); assert(T.solve(T.daily(day)).goal, day) }
assert.notDeepEqual(T.daily('2026-12-13').g, T.daily('2026-12-14').g);
// 物理：撞牆停住、洞掉回起點、開關開門
{ const L = T.level(0), S = T.newState(L); for (let i = 0; i < 600; i++) T.step(S, -1, -1, 1 / 120); assert(S.x > 1.29 && S.y > 1.29 && S.x < 1.5, '牆'); }
{ const L = { g: ['#####', '#S.O#', '#####'].map(r => [...r]), W: 5, H: 3, sx: 1, sy: 1, plats: [], door: {}, sw: {} };
  const S = T.newState(L); let f = 0; for (let i = 0; i < 240; i++) { T.step(S, 1, 0, 1 / 120); if (S.ev.includes('fall')) f++ } assert(f >= 1 && S.falls >= 1, '洞') }
{ const L = { g: ['#######', '#SKD.G#', '#######'].map(r => [...r]), W: 7, H: 3, sx: 1, sy: 1, plats: [], door: { '3,1': 0 }, sw: { '2,1': 0 } };
  const S = T.newState(L); for (let i = 0; i < 600 && !S.done; i++) T.step(S, 1, 0, 1 / 120); assert(S.done, '開關門') }
// 機器人沿最短路滾，每關都要能過（含等平台）
const bot = T.autoplay;
for (let i = 0; i < 12; i++) { const S = bot(T.level(i)); assert(S.done, `機器人過不了第 ${i + 1} 關 t=${S.t.toFixed(1)} falls=${S.falls}`); console.log('lv', i + 1, S.t.toFixed(1) + 's', 'falls', S.falls) }
{ const S = bot(T.daily('2026-12-13')); assert(S.done, 'daily'); console.log('daily', S.t.toFixed(1)) }
assert(T.validScore(2000) && T.validScore(900000) && !T.validScore(1999) && !T.validScore(12.5));
assert.equal(T.twDate(Date.UTC(2026, 11, 13, 17)), '2026-12-14');
console.log('tiltmaze OK');
// 限時連解：生成器連生（涵蓋最高難度）每題都可解，機器人實滾幾題
{
  for (let n = 0; n < 40; n++) for (let r = 0; r < 3; r++) { const L = T.rush(n, (n * 9973 + r * 31337 + 7) >>> 0); assert(T.solve(L).goal, 'rush 無解 ' + n); assert.equal(L.plats.length, T.rushOpt(n).plats || 0) }
  for (const n of [0, 3, 6, 9, 11, 15, 30]) for (let r = 0; r < 3; r++) { const L = T.rush(n, 4242 + n * 17 + r); assert(bot(L).done, '連解第 ' + n + ' 題機器人滾不完') }
  assert(T.validRush(1) && T.validRush(200) && !T.validRush(0) && !T.validRush(1.5));
  const fs = await import('node:fs'); const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert(/PGBoard\.submit\('tiltmaze', TM\.validRush\(n\)/.test(app), '連解要送主榜');
  assert(/PGBoard\.submitDaily\('tiltmaze', TM\.validScore/.test(app), '每日要送 submitDaily');
  assert(!/PGBoard\.submit\('tiltmaze', TM\.validScore/.test(app));
  console.log('rush OK');
}
// 傾斜與轉向：手機往右歪，不管系統有沒有把網頁轉向，球都要往同一邊滾
{
  const near = (a, b, m) => assert(Math.abs(a[0] - b[0]) < .02 && Math.abs(a[1] - b[1]) < .02, m + ' ' + a + ' / ' + b), R = (b, c, b0, c0) => T.relTilt(T.gravity(b, c), T.gravity(b0, c0));
  near(R(0, 0, 0, 0), [0, 0], '歸零'); near(R(0, 22, 0, 0), [1, 0], '右'); near(R(0, -22, 0, 0), [-1, 0], '左'); near(R(22, 0, 0, 0), [0, 1], '下'); near(R(23, 0, 45, 0), [0, -1], '斜拿往上');
  for (const b0 of [0, 30, 45, 60, 89]) { assert(R(b0, 15, b0, 0)[0] > (b0 > 80 ? 0 : .2), '拿 ' + b0 + ' 度往右'); assert(R(b0 + 15, 0, b0, 0)[1] > .6 && R(b0 - 15, 0, b0, 0)[1] < -.6, '拿 ' + b0 + ' 度前後') }
  // 斜到很大也要連續，不能突然跳邊
  let p = R(40, 0, 40, 0); for (let g = 0; g <= 89; g++) { const q = R(40, g, 40, 0); assert(Math.hypot(q[0] - p[0], q[1] - p[1]) < .12, '跳動 ' + g); p = q }
  // 拖曳：畫面轉 90 度又反向轉回來時，手指往手機右邊拉＝遊戲往右
  for (const a of [0, 90, 180, 270]) { const v = T.toFrame(1, 0, a); near(T.toFrame(v[0], v[1], 360 - a), [1, 0], '來回換算 ' + a) }
  console.log('tilt OK');
}
