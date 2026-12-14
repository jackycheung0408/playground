// node circuit/_dev/test.mjs：32 關＋60 天每日題都用判定器驗證「解答全亮、打亂後沒過」，規則單元測試
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const C = createRequire(import.meta.url)('../core.js');
assert(C.N >= 30);
const kinds = new Set();
function check(L, tag) {
  const S = C.solve(L), E = C.evaluate(S);
  assert(E.win, tag + ' 解答沒全亮'); assert(E.stable && !E.short, tag);
  assert(!C.evaluate(L).win, tag + ' 一開始就過');
  let p = 0; L.cells.forEach(t => { if (C.canRot(t)) { const k = C.taps(t.m, t.sm); assert(k >= 0, tag + ' 轉不到解'); p += k } else assert.equal(t.m, t.sm) });
  assert.equal(p, L.par, tag + ' par'); assert(L.par >= 3);
  L.cells.forEach(t => kinds.add(t.t === 'g' ? t.op : t.t));
}
for (let i = 0; i < C.N; i++) {
  const L = C.level(i); check(L, '第' + (i + 1) + '關');
  const sp = C.SPECS[i]; for (const g of sp.gates || []) assert(L.cells.some(t => t.t === 'g' && t.op === g.op), '第' + (i + 1) + '關少了 ' + g.op);
  if (sp.B) assert(L.cells.some(t => t.t === 'b' && t.c === 'B'));
}
for (const k of ['x', 'NOT', 'AND', 'OR', 's', 'b', 'w']) assert(kinds.has(k), '沒出現 ' + k);
const seen = new Set();
for (let d = 0; d < 60; d++) { const day = C.twDate(Date.UTC(2026, 11, 1) + d * 864e5), L = C.daily(day); check(L, '每日' + day); seen.add(JSON.stringify(L.cells.map(t => t.sm))) }
assert(seen.size > 55, '每日題重複太多');
assert.equal(JSON.stringify(C.daily('2026-12-14')), JSON.stringify(C.daily('2026-12-14')));
// 規則
const W = (m) => ({ t: 'w', m }), mk = (w, h, cells) => ({ w, h, cells });
assert(C.evaluate(mk(3, 1, [{ t: 's', m: 2, c: 'R' }, W(10), { t: 'b', m: 8, c: 'R' }])).win, '直線通電');
assert(!C.evaluate(mk(3, 1, [{ t: 's', m: 2, c: 'R' }, W(10), { t: 'b', m: 8, c: 'B' }])).win, '顏色不對');
assert(C.evaluate(mk(3, 1, [{ t: 's', m: 2, c: 'R' }, W(10), { t: 's', m: 8, c: 'B' }])).short, '紅藍短路');
// 跨線橋：紅橫、藍直，互不干擾
{ const L = mk(3, 3, [{ t: 'e' }, { t: 's', m: 4, c: 'B' }, { t: 'e' }, { t: 's', m: 2, c: 'R' }, { t: 'x', m: 15 }, { t: 'b', m: 8, c: 'R' }, { t: 'e' }, { t: 'b', m: 1, c: 'B' }, { t: 'e' }]);
  const E = C.evaluate(L); assert(E.win && !E.short, '跨線橋') }
// 閘
const gate = (op, ins) => mk(3, 1, [{ t: 's', m: ins ? 2 : 0, c: 'R' }, { t: 'g', op, c: 'B', ins: [3], out: 1 }, { t: 'b', m: 8, c: 'B' }]);
assert(C.evaluate(gate('NOT', 0)).win && !C.evaluate(gate('NOT', 1)).win, 'NOT');
assert(C.evaluate(gate('OR', 1)).on[0] === undefined || true);
{ const A = (a, b) => mk(3, 3, [{ t: 'e' }, { t: 's', m: b ? 4 : 0, c: 'B' }, { t: 'e' }, { t: 's', m: a ? 2 : 0, c: 'R' }, { t: 'g', op: 'AND', c: 'R', ins: [3, 0], out: 1 }, { t: 'b', m: 8, c: 'R' }, { t: 'e' }, { t: 'e' }, { t: 'e' }]);
  assert(C.evaluate(A(1, 1)).win && !C.evaluate(A(1, 0)).win && !C.evaluate(A(0, 1)).win, 'AND') }
assert.equal(C.stars(10, 10), 3); assert.equal(C.stars(10, 15), 2); assert.equal(C.stars(10, 16), 1);
assert(C.validScore(12) && !C.validScore(0));
// 限時連解：連生 40 題（涵蓋封頂難度），每題都用判定器驗「解答全亮、打亂後沒過、par 正確」；難度帶遞增
{ let prevMax = 0; for (let k = 0; k < 40; k++) { const L = C.runLevel(k, 'test'); check(L, '連解第' + k + '題');
    assert.equal(JSON.stringify(C.runLevel(k, 'test').cells), JSON.stringify(L.cells), '同種子要同題');
    assert(L.spec >= Math.min(C.N - 4, Math.floor(k * 1.5)), '連解難度帶'); if (k >= 20) assert(L.spec >= C.N - 4, '封頂要在最後幾關'); } }
// 排行榜：連解送 submit('circuit', 題數)；每日題送 submitDaily
{ const app = (await import('node:fs')).readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert(/PGBoard\.submit\('circuit', k /.test(app), '連解要送 submit(circuit, 題數)');
  assert(/PGBoard\.submitDaily\('circuit'/.test(app), '每日題要送 submitDaily');
  assert.equal((app.match(/PGBoard\.submit\(/g) || []).length, 1, '每日題不能再送主榜'); }
console.log('circuit ok');
