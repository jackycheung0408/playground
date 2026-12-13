// node go9/_dev/test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url), G = req('../core.js'), BANK = req('../puzzles.js');
const P = (x, y) => y * 9 + x;
// 提子
let g = G.newGame();
for (const [x, y] of [[1, 0], [0, 0], [0, 1]]) assert.equal(G.play(g, P(x, y)), null); // 黑 B1 白 A1 黑 A2 → 提
assert.equal(g.b[P(0, 0)], 0); assert.equal(g.caps[1], 1);
// 自殺禁手
g = G.newGame(); G.play(g, P(1, 0)); G.play(g, P(5, 5)); G.play(g, P(0, 1)); // 白下 A1 自殺
assert.match(G.play(g, P(0, 0)), /自殺/);
// 打劫：.XO. / X.XO / .XO.
g = G.newGame(); const seq = [[1, 0], [2, 0], [0, 1], [3, 1], [1, 2], [2, 2], [2, 1], [8, 8], [8, 7], [1, 1]];
for (const [x, y] of seq) assert.equal(G.play(g, P(x, y)), null, 'seq ' + x + y);
assert.equal(g.b[P(2, 1)], 0, '白提黑'); assert.match(G.play(g, P(2, 1)), /打劫/);
G.play(g, P(7, 7)); G.play(g, P(6, 6)); assert.equal(G.play(g, P(2, 1)), null, '劫材後可提回');
// 悔棋
const before = g.b.slice(); G.play(g, P(4, 4)); G.undo(g, 1); assert.deepEqual(g.b, before);
// 數子：空棋盤白贏貼目
assert.equal(G.score(new Int8Array(81)).diff, -7);
const half = new Int8Array(81); for (let y = 0; y < 9; y++) { half[y * 9 + 4] = 1; half[y * 9 + 5] = 2 }
let s = G.score(half); assert.equal(s.black, 45); assert.equal(s.white, 36 + 7);
// 兩次 pass 結束
g = G.newGame(); G.play(g, -1); G.play(g, -1); assert(g.over);
// 題庫：每題重新驗證正解唯一、步數
assert(BANK.length >= 60); const lv = { e: 0, m: 0, h: 0 };
for (const q of BANK) { const { b, t } = G.parse(q.rows); assert(t >= 0); assert.equal(G.minDepth(b, t, 7), q.d); const sol = G.solutions(b, t, q.d); assert.equal(sol.length, 1, q.rows.join('/')); lv[q.lv]++ }
assert(lv.e && lv.m && lv.h);
// 每日固定
assert.deepEqual(G.daily('2026-12-13', BANK), G.daily('2026-12-13', BANK));
// AI：困難級要明顯贏過簡單級（跑 2 局，黑白互換）
G.setSeed(3); let hardWins = 0;
for (let k = 0; k < 2; k++) {
  g = G.newGame(); const lvOf = c => (c === 1) === (k === 0) ? 'normal' : 'easy';
  while (!g.over && g.moves.length < 160) { const L = lvOf(g.turn) === 'normal' ? { n: 700, temp: 0 } : { n: 150, temp: 0.35 }; const S = G.search(g, {}); S.step(L.n); const m = S.best(L.temp).move; if (G.play(g, m)) G.play(g, -1) }
  const d = G.score(g.b, G.deadStones(g.b, g.turn)).diff; if ((d > 0) === (k === 0)) hardWins++;
}
assert(hardWins >= 1, '普通要贏簡單');
console.log('go9 ok', lv);
