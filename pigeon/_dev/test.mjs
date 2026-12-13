// node pigeon/_dev/test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const P = createRequire(import.meta.url)('../core.js');
function check(g, tag) {
  const pos = g.start.slice(), hun = g.hun.slice();
  assert(!P.solved(pos, g.tgt), tag + ' 一開始不能已完成');
  assert.equal(new Set(pos).size, pos.length, tag + ' 鴿子不重疊');
  for (const c of g.sol) { const r = P.feed(pos, hun, c); assert.equal(r.kind, 'eat', tag + ' 參考解每步都有鴿子吃'); }
  assert(P.solved(pos, g.tgt), tag + ' 參考解要完成圖形'); assert(hun.every(h => h === 0));
  assert(g.sol.length <= g.limit);
}
P.LEVELS.forEach((_, i) => check(P.level(i), 'L' + (i + 1)));
const d0 = new Date('2026-12-13T00:00:00Z');
for (let i = 0; i < 120; i++) { const d = new Date(+d0 + i * 864e5).toISOString().slice(0, 10); check(P.daily(d), d); }
assert.deepEqual(P.daily('2026-12-13').start, P.daily('2026-12-13').start, '每日題固定');
// 規則：打架、看不到、不能丟在鴿子上
let pos = [P.idx(0, 0), P.idx(2, 0)], hun = [1, 1];
assert.equal(P.feed(pos, hun, P.idx(1, 0)).kind, 'fight');
assert.equal(P.feed(pos, hun, P.idx(8, 10)).kind, 'none');
assert.equal(P.feed(pos, hun, P.idx(0, 0)).kind, 'bad');
const r = P.feed(pos, hun, P.idx(0, 2)); assert.equal(r.kind, 'eat'); assert.equal(pos[0], P.idx(0, 2)); assert.equal(hun[0], 0);
assert.equal(P.feed(pos, hun, P.idx(0, 3)).kind, 'none', '吃飽不動');
console.log('pigeon ok');
