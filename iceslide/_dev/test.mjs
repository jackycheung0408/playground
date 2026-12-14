// node iceslide/_dev/test.mjs：每關 BFS 有解且 par＝最少步數、解可重播；規則單元測試；每日一題
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url), IS = req('../core.js'), LV = req('../levels.js');
assert(LV.length >= 30, '至少 30 關');
LV.forEach((l, i) => {
  const L = IS.parse(l.rows), r = IS.solve(L);
  assert(L.start >= 0, i + ' 沒起點');
  assert.equal(r.n, l.par, '第' + (i + 1) + '關 par 不對');
  assert(IS.replay(L, r.sol), '第' + (i + 1) + '關 解重播失敗');
  if (L.mode === 'stars') assert(L.stars.length > 0);
});
const P = r => IS.parse(r), st = (L, d, s) => IS.step(L, s || IS.init(L), d);
// 撞牆才停
{ const L = P(['#####', '#S..#', '#####']); const r = st(L, 1); assert.equal(r.p, 8); assert.equal(st(L, 3).res, 'none') }
// 出口：滑過就算過
{ const L = P(['######', '#S.E.#', '######']); assert.equal(st(L, 1).res, 'win') }
// 雪地停
{ const L = P(['######', '#S_..#', '######']); assert.equal(st(L, 1).p, 8) }
// 傳送門：方向不變
{ const L = P(['#######', '#SA#B.#', '#######']); const r = st(L, 1); assert.equal(r.p, 12) }
// 薄冰：離開碎掉，再過去掉水
{ const L = P(['#####', '#S~.#', '###.#', '###E#', '#####']); let r = st(L, 1); assert.equal(r.res, 'ok'); r = st(L, 3, r); assert.equal(r.res, 'fall') }
// 星星模式
{ const L = P(['######', '#S*.*#', '######']); assert.equal(st(L, 1).res, 'win') }
assert.equal(IS.solve(P(['#####', '#S#E#', '#####'])).n, -1);
assert.equal(IS.stars(5, 5), 3); assert.equal(IS.stars(5, 7), 2); assert.equal(IS.stars(5, 8), 1);
assert(IS.validScore(12)); assert(!IS.validScore(0));
// 每日一題：可重現、有解、每天不同
const seen = new Set();
for (let k = 0; k < 20; k++) {
  const d = new Date(Date.UTC(2026, 11, 1 + k)).toISOString().slice(0, 10), a = IS.daily(d), b = IS.daily(d);
  assert.deepEqual(a, b); assert(a.par >= 5, d + ' 太簡單'); assert.equal(IS.solve(P(a.rows)).n, a.par); seen.add(a.rows.join());
}
assert(seen.size >= 19);
// 限時連解：連生 30 題（涵蓋封頂難度），每題 BFS 重算有解、par 正確、解可重播；難度曲線遞增
for (let k = 0; k < 30; k++) {
  const a = IS.runLevel(k, 'test'), L = P(a.rows), r = IS.solve(L);
  assert(r.n > 0, '連解第 ' + k + ' 題無解'); assert.equal(r.n, a.par); assert(IS.replay(L, r.sol));
  assert.deepEqual(IS.runLevel(k, 'test'), a, '同種子要同題');
}
assert(IS.runSpec(0).min < IS.runSpec(10).min && IS.runSpec(0).w < IS.runSpec(10).w);
assert.deepEqual(IS.runSpec(10).min, IS.runSpec(40).min);
// 排行榜：連解送 submit('iceslide', 題數)；每日題送 submitDaily
{ const app = (await import('node:fs')).readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert(/PGBoard\.submit\('iceslide', k /.test(app), '連解要送 submit(iceslide, 題數)');
  assert(/PGBoard\.submitDaily\('iceslide'/.test(app), '每日題要送 submitDaily');
  assert.equal((app.match(/PGBoard\.submit\(/g) || []).length, 1, '每日題不能再送主榜'); }
console.log('iceslide ok');
