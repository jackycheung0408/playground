// node tiaoqi/_dev/test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const T = createRequire(import.meta.url)('../core.js');
const at = (q, r) => T.cells.findIndex(c => c[0] === q && c[1] === r);
assert.equal(T.N, 121); T.CAMP.forEach(c => assert.equal(c.length, 10));
for (const n of [2, 3, 6]) { const g = T.newGame(n); assert.equal([...g.b].filter(x => x >= 0).length, n * 10); assert.equal(T.allMoves(g, 0).length > 0, true) }
// 空盤上的跳法
const g = T.newGame(2); g.b.fill(-1);
const o = at(0, 0); g.b[o] = 0;
let d = T.dests(g.b, o); assert.equal(d.size, 6, '只有 6 個走一步');
g.b[at(1, 0)] = 1; d = T.dests(g.b, o); assert(d.has(at(2, 0)), '貼著跳');
g.b[at(1, 0)] = -1; g.b[at(2, 0)] = 1; d = T.dests(g.b, o); assert(d.has(at(4, 0)), '隔一格遠跳'); assert(!d.has(at(3, 0)));
g.b[at(3, 0)] = 1; d = T.dests(g.b, o); assert(!d.has(at(4, 0)) && !d.has(at(6, 0)), '中間兩顆不能跳');
// 連跳：(0,0) 跳 (1,0)→(2,0) 再跳 (2,1)→(2,2)
g.b.fill(-1); g.b[o] = 0; g.b[at(1, 0)] = 1; g.b[at(2, 1)] = 1;
d = T.dests(g.b, o); assert.deepEqual(d.get(at(2, 2)), [o, at(2, 0), at(2, 2)]);
// 不可原地繞回
assert(!d.has(o));
// 勝利：目標全是自己才算
const w = T.newGame(2); w.b.fill(-1); const tg = T.CAMP[T.target(w, 0)];
tg.forEach((i, k) => w.b[i] = k ? 0 : 1); assert(!T.won(w, 0), '佔位不算');
tg.forEach(i => w.b[i] = 0); assert(T.won(w, 0));
// 悔棋
const u = T.newGame(2); const before = [...u.b];
T.play(u, T.aiMove(u, 'hard')); T.play(u, T.aiMove(u, 'hard')); assert(T.undo(u)); assert.deepEqual([...u.b], before); assert.equal(u.turn, 0);
// AI 對戰：都要下完；困難贏簡單
let hardWins = 0;
for (let s = 1; s <= 6; s++) {
  T.setSeed(s); const h = T.newGame(2), lv = s % 2 ? ['hard', 'easy'] : ['easy', 'hard']; let it = 0;
  while (h.winner < 0 && it < 1000) { const m = T.aiMove(h, lv[h.turn]); m ? T.play(h, m) : T.pass(h); it++ }
  assert(h.winner >= 0, '2 人局要下完'); if (lv[h.winner] === 'hard') hardWins++;
}
assert(hardWins >= 4, '困難贏簡單 ' + hardWins);
for (const n of [3, 6]) { T.setSeed(n); const h = T.newGame(n); let it = 0; while (h.winner < 0 && it < 3000) { const m = T.aiMove(h, 'hard'); m ? T.play(h, m) : T.pass(h); it++ } assert(h.winner >= 0, n + ' 人局要下完') }
console.log('tiaoqi ok', hardWins + '/6');
