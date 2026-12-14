// node fryer/_dev/test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const FR = createRequire(import.meta.url)('../core.js');
assert.equal(FR.FOODS.length, 6);
assert.equal(FR.grade(0.5), 'raw'); assert.equal(FR.grade(0.85), 'under'); assert.equal(FR.grade(1), 'gold');
assert.equal(FR.grade(1.3), 'over'); assert.equal(FR.grade(1.6), 'burnt');
assert.match(FR.color('chk', 0), /^rgb/); assert.match(FR.color('chk', 2), /^rgb/);
const a = FR.makeOrders('2026-12-13', 40), b = FR.makeOrders('2026-12-13', 40), c = FR.makeOrders('2026-12-14', 40);
assert.deepEqual(a, b); assert.notDeepEqual(a, c);
for (const o of a) { assert(o.items.length >= 1 && o.items.length <= 4); assert(FR.SEASON.includes(o.season)); assert(o.patience > 0) }
const o = { items: ['bean', 'chk'], season: 'salt' };
assert.equal(FR.pick(o, [{ food: 'chk', d: 1 }]), null);
const tray = [{ food: 'chk', d: 1.6 }, { food: 'bean', d: 1 }, { food: 'chk', d: 1 }];
assert.deepEqual(FR.pick(o, tray), [1, 2]); // 挑金黃那塊
const p = FR.scoreBag(o, [{ food: 'bean', d: 1, drained: true }, { food: 'chk', d: 1, drained: true }], 'salt', 1, 0);
assert(p.perfect && p.pts === 200 + 40 + 60 + 30);
const q = FR.scoreBag(o, [{ food: 'bean', d: 1.6, drained: false }, { food: 'chk', d: 1, drained: true }], 'spicy', 0, 3);
assert(!q.perfect && q.pts === -30 - 20 + 100 - 40);
assert(FR.validScore(0) && !FR.validScore(-1) && !FR.validScore(30001));
// 理論上限：90 秒最多約 20 袋 × 4 塊滿分，不超過上限
assert(20 * (400 + 40 + 60 + 150) < 30000);
assert.equal(FR.twDate(Date.UTC(2026, 11, 13, 17)), '2026-12-14');
// 雙榜：自由模式上主榜、每日題上 fryer_d
{ const _fs = await import('node:fs'), _app = _fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  if (!/PGBoard\.submitDaily\('fryer'/.test(_app) || !/PGBoard\.submit\('fryer'/.test(_app)) throw new Error('雙榜接線不見了'); }
console.log('fryer OK');
