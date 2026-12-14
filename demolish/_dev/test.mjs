// node demolish/_dev/test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const DM = createRequire(import.meta.url)('../core.js');
assert.equal(DM.LV.length, 12);
for (let i = 0; i < 12; i++) {
  const L = DM.level(i);
  // 不放炸藥：樓站得住、沒砸到人
  const W = DM.makeWorld(L); DM.detonate(W, []); while (!W.done) DM.step(W);
  assert(W.J.every(j => j.ok), L.n + ' 自己塌了');
  assert(!DM.evaluate(W).pass, L.n + ' 不炸就過關');
  // 存的解法要能過關
  assert(L.sol.length <= L.bombs);
  const e = DM.run(L, L.sol); assert(e.pass, L.n + ' 解法沒過：' + e.why);
  assert(DM.validScore(e.score));
}
// 每日一關：同一天一樣；鏡像版的解法（對應方塊）也能過
assert.deepEqual(DM.daily('2026-12-13'), DM.daily('2026-12-13'));
const seen = new Set();
for (let d = 0; d < 200 && seen.size < 20; d++) {
  const day = DM.twDate(Date.UTC(2027, 0, 1) + d * 864e5), D = DM.daily(day); const k = D.base + ':' + D.mir;
  if (seen.has(k)) continue; seen.add(k);
  const L = DM.level('daily', day), T = DM.level(D.base);
  const map = T.sol.map(i => { const r = T.blocks[i], x = D.mir ? 100 - r.x - r.w : r.x; return L.blocks.findIndex(q => Math.abs(q.x - x) < 1e-6 && Math.abs(q.y - r.y) < 1e-6 && q.w === r.w) });
  assert(map.every(i => i >= 0));
  const e = DM.run(L, map); assert(e.pass, day + ' 今日一關無解 ' + k + ' ' + e.why);
}
assert(DM.validScore(0) && DM.validScore(3000) && !DM.validScore(3001));
assert.equal(DM.twDate(Date.UTC(2026, 11, 13, 17)), '2026-12-14');
assert.equal(seen.size, 20);
// 限時連解：生成器出的每種變體（含最高難度）都用對應解法實跑過；送分
{
  const solFor = ([i, mir]) => { const L = DM.level([i, mir]), T = DM.level(i);
    return [L, T.sol.map(k => { const r = T.blocks[k], x = mir ? 100 - r.x - r.w : r.x; return L.blocks.findIndex(q => Math.abs(q.x - x) < 1e-6 && Math.abs(q.y - r.y) < 1e-6 && q.w === r.w) })] };
  const got = new Set();
  for (let n = 0; n < 60; n++) for (let r = 0; r < 4; r++) got.add(DM.rushPick(n, n * 7919 + r * 104729 + 1).join(':'));
  assert(got.has('11:0') || got.has('11:1'), '要出到最高難度');
  for (const k of got) { const v = k.split(':').map(Number); assert(v[1] === 0 || DM.MIR_OK.includes(v[0]));
    const [L, b] = solFor(v); assert(b.every(i => i >= 0)); const e = DM.run(L, b); assert(e.pass, '連解變體無解 ' + k + ' ' + e.why) }
  for (let n = 0; n < 12; n++) { const [i] = DM.rushPick(n, 5); assert(i <= Math.min(11, n) && i >= Math.min(11, n) - 2) }
  assert(DM.validRush(1) && DM.validRush(200) && !DM.validRush(0));
  const fs = await import('node:fs'), app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert(/PGBoard\.submit\('demolish', DM\.validRush\(n\)/.test(app), '連解要送主榜');
  assert(/PGBoard\.submitDaily\('demolish', e\.pass && DM\.validScore/.test(app), '每日要送 submitDaily');
  assert(!/PGBoard\.submit\('demolish', e\.pass/.test(app));
  console.log('rush variants', got.size);
}
console.log('demolish OK', seen.size, 'daily variants');
