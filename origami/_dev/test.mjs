// node origami/_dev/test.mjs：每關 BFS 有解且 par＝最少折數、存的解可重播；折紙規則單元；每日一題
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url), OG = req('../core.js'), LV = req('../levels.js');
assert(LV.length >= 30, '至少 30 關');
LV.forEach((l, i) => {
  const P = OG.parse(l), T = OG.target(l), tk = OG.vkey(T);
  assert.equal(l.sol.length, l.par, '第' + (i + 1) + '關 解長度≠par');
  const r = OG.solve(P, tk, null, l.par, 2e6);
  assert.equal(r.n, l.par, '第' + (i + 1) + '關 par 不是最少折數');
  assert.equal(OG.vkey(OG.view(P, OG.apply(P, r.sol))), tk, '第' + (i + 1) + '關 BFS 解重播失敗');
  if (l.par > 1) assert.equal(OG.solve(P, tk, null, l.par - 1, 2e6).n, -1);
  assert(new Set(T.c.filter(Boolean)).size >= 2, '第' + (i + 1) + '關 目標只有一色');
});
const P = f => OG.parse({ f, b: 'w' }), V = (p, S) => OG.vkey(OG.view(p, S));
// 左半翻到右邊：鏡射、露出背面、疊兩層
{ const p = OG.parse({ f: ['ry'], b: 'k' }); const S = OG.fold(p.start, { a: 0, k: 1, s: 0 });
  assert.equal(S.w, 1); assert.equal(S.s[0].length, 2); assert.equal(V(p, S), '1,1|k') }
// 右邊翻到左邊
{ const p = OG.parse({ f: ['ry'], b: 'k' }); const S = OG.fold(p.start, { a: 0, k: 1, s: 1 }); assert.equal(V(p, S), '1,1|k') }
// 鏡射順序：rgb 左兩格翻過去 → g 背面疊在 b 上、r 背面到最右
{ const p = OG.parse({ f: ['rgb'], b: ['RGB'] }); const S = OG.fold(p.start, { a: 0, k: 2, s: 0 });
  assert.equal(V(p, S), '2,1|GR'); assert.deepEqual(S.s[0], [5, 2]) }
// 大的一半翻過去：紙會變長
{ const p = OG.parse({ f: ['rgbb'], b: 'w' }); const S = OG.fold(p.start, { a: 0, k: 1, s: 1 }); assert.equal(S.w, 3); assert.equal(V(p, S), '3,1|www') }
// 折兩次：第二次把右邊整疊翻過來，最上面是那疊最底下那層（b）的背面
{ const p = OG.parse({ f: ['rgyb'], b: ['RGYB'] }); let S = OG.fold(p.start, { a: 0, k: 2, s: 0 }); assert.equal(V(p, S), '2,1|GR');
  S = OG.fold(S, { a: 0, k: 1, s: 1 }); assert.equal(S.s[0].length, 4); assert.equal(V(p, S), '1,1|B') }
// 橫線
{ const p = OG.parse({ f: ['r', 'g'], b: 'p' }); assert.equal(V(p, OG.fold(p.start, { a: 1, k: 1, s: 0 })), '1,1|p') }
// 異形紙：洞不算紙
{ const p = OG.parse({ f: ['r.', 'gy'], b: 'w' }); assert.equal(p.cells.length, 3); assert.equal(V(p, OG.fold(p.start, { a: 0, k: 1, s: 1 })), '1,2|rw') }
// 編碼
for (const s of ['x1<', 'y3>', 'x12>']) assert.equal(OG.enc(OG.dec(s)), s);
assert.equal(OG.stars(3, 3), 3); assert.equal(OG.stars(3, 5), 2); assert.equal(OG.stars(3, 6), 1); assert.equal(OG.stars(3, 3, true), 1);
assert.equal(OG.score(4, 37.4), 4037); assert.equal(OG.score(4, 5000), 4999);
assert(OG.validScore(4037)); assert(!OG.validScore(999)); assert(!OG.validScore(31000));
// 每日一題：可重現、par 4–5、BFS 驗證、每天不同
const seen = new Set();
for (let k = 0; k < 20; k++) {
  const d = new Date(Date.UTC(2026, 11, 1 + k)).toISOString().slice(0, 10), a = OG.daily(d), b = OG.daily(d);
  assert.deepEqual(a, b); assert(a.par >= 4 && a.par <= 5, d + ' par ' + a.par);
  const p = OG.parse(a), tk = OG.vkey(OG.target(a));
  assert.equal(OG.solve(p, tk, null, a.par, 2e6).n, a.par, d); seen.add(a.f.join());
}
assert(seen.size >= 19);
console.log('origami ok');
