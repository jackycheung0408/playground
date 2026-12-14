// node gomoku/_dev/test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const G = createRequire(import.meta.url)('../core.js');
const N = 15, P = (x, y) => y * N + x;
const B = (list) => { const b = new Int8Array(225); for (const [x, y, c] of list) b[P(x, y)] = c; return b };
// 棋型表
const sh = (b, p, c) => G.shapes(b, p, c);
assert.equal(G.ptScore(B([[3, 7, 1], [4, 7, 1], [5, 7, 1], [6, 7, 1]]), P(7, 7), 1), 1e7, '成五');
assert.equal(sh(B([[4, 7, 1], [5, 7, 1], [6, 7, 1]]), P(7, 7), 1)[0], 6, '活四');
assert.equal(sh(B([[3, 7, 2], [4, 7, 1], [5, 7, 1], [6, 7, 1]]), P(7, 7), 1)[0], 5, '衝四');
assert.equal(sh(B([[5, 7, 1], [6, 7, 1]]), P(7, 7), 1)[0], 4, '活三');
assert.equal(sh(B([[4, 7, 2], [5, 7, 1], [6, 7, 1]]), P(7, 7), 1)[0], 3, '眠三');
assert.equal(sh(B([[6, 7, 1]]), P(7, 7), 1)[0], 2, '活二');
// 勝負
let b = B([[3, 7, 1], [4, 7, 1], [5, 7, 1], [6, 7, 1], [7, 7, 1]]); assert.equal(G.winLine(b, P(7, 7), false).length, 5);
b = B([[2, 7, 1], [3, 7, 1], [4, 7, 1], [5, 7, 1], [6, 7, 1], [7, 7, 1]]);
assert.ok(G.winLine(b, P(7, 7), false), '自由：長連算贏'); assert.equal(G.winLine(b, P(7, 7), true), null, '禁手：黑長連不算');
b[P(2, 7)] = 2; for (let x = 3; x <= 7; x++) b[P(x, 7)] = 2; b[P(8, 7)] = 2; assert.ok(G.winLine(b, P(7, 7), true), '白長連算贏');
// 禁手
assert.equal(G.forbidKind(B([[5, 7, 1], [6, 7, 1], [7, 5, 1], [7, 6, 1]]), P(7, 7)), '三三');
assert.equal(G.forbidKind(B([[4, 7, 1], [5, 7, 1], [6, 7, 1], [7, 4, 1], [7, 5, 1], [7, 6, 1], [3, 7, 2], [7, 3, 2]]), P(7, 7)), '四四');
assert.equal(G.forbidKind(B([[2, 7, 1], [3, 7, 1], [4, 7, 1], [5, 7, 1], [6, 7, 1]]), P(1, 7)), '長連');
assert.equal(G.forbidKind(B([[4, 7, 1], [5, 7, 1], [6, 7, 1], [3, 7, 2], [7, 5, 1], [7, 6, 1]]), P(7, 7)), null, '四三不是禁手');
assert.equal(G.forbidKind(B([[5, 7, 1], [6, 7, 1], [4, 7, 2], [7, 5, 1], [7, 6, 1]]), P(7, 7)), null, '眠三＋活三不是禁手');
assert.equal(G.forbidKind(B([[3, 7, 1], [4, 7, 1], [5, 7, 1], [6, 7, 1], [7, 3, 1], [7, 4, 1], [7, 5, 1], [7, 6, 1]]), P(7, 7)), null, '成五優先');
// AI 戰術
for (const lv of [0, 1, 2]) {
  const m = G.think(B([[3, 7, 2], [4, 7, 2], [5, 7, 2], [6, 7, 2], [7, 3, 1], [7, 4, 1], [8, 5, 1], [9, 9, 1]]), 2, { level: lv }).move;
  assert.ok(m == P(7, 7) || m == P(2, 7), '成五 lv' + lv);
  const k = G.think(B([[3, 7, 1], [4, 7, 1], [5, 7, 1], [6, 7, 1], [3, 3, 2], [9, 9, 2]]), 2, { level: lv }).move;
  assert.ok(k == P(7, 7) || k == P(2, 7), '擋五 lv' + lv);
}
// VCF：黑可連續衝四取勝
{ const b = B([[5, 5, 1], [6, 5, 1], [7, 5, 1], [4, 5, 2], [8, 7, 1], [8, 8, 1], [8, 9, 2], [9, 6, 1], [10, 6, 1], [11, 6, 1], [12, 6, 2], [1, 1, 2], [13, 13, 2], [1, 13, 2]]);
  const E = new G.Engine(b, false); const v = E.vcf(1, 10, { n: 5000 }); assert.ok(v, '找到 VCF'); assert.equal(G.think(b, 1, { level: 2 }).info, '連續衝四'); assert.equal(G.think(b, 2, { level: 2, time: 500 }).move != null, true) }
// 速度：困難一手要在時限內
{ let b = new Int8Array(225), side = 1, t = Date.now(); const seq = [];
  for (let i = 0; i < 12; i++) { const r = G.think(b, side, { level: 1, time: 150 }); b[r.move] = side; side = 3 - side }
  t = Date.now(); const r = G.think(b, side, { level: 2 }); const dt = Date.now() - t; assert.ok(dt < 3500, '困難思考 ' + dt + 'ms'); console.log('困難一手', dt, 'ms', r.info) }
// 對戰：困難 vs 簡單、困難 vs 普通
let seed = 7; const rng = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
function match(lvA, lvB, aColor, renju, time) {
  const b = new Int8Array(225); let side = 1;
  for (let n = 0; n < 225; n++) {
    const lv = side == aColor ? lvA : lvB;
    const r = G.think(b, side, { level: lv, renju, rng, time: lv == 2 ? time : undefined });
    if (r.move < 0 || b[r.move]) throw new Error('非法 ' + r.move);
    if (renju && side == 1) assert.ok(!G.isForbidden(b, r.move), 'AI 不下禁手');
    b[r.move] = side; if (G.winLine(b, r.move, renju)) return side == aColor ? 1 : -1;
    side = 3 - side;
  }
  return 0;
}
const res = {};
for (const [a, bb, games, time] of [[2, 0, 4, 400], [2, 1, 4, 500]]) {
  let w = 0; for (let g = 0; g < games; g++) w += match(a, bb, g % 2 ? 2 : 1, g >= 2, time) > 0;
  res[a + 'v' + bb] = w + '/' + games;
}
console.log('對戰', res);
assert.ok(+res['2v0'][0] >= 4, '困難要全勝簡單');
assert.ok(+res['2v1'][0] >= 3, '困難要贏普通');
console.log('gomoku ok');
