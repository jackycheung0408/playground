// node xiangqi/_dev/test.mjs（約 30 秒，含 AI 對戰）
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const X = createRequire(import.meta.url)('../core.js');
const S = (r, c) => r * 9 + c, M = (a, b) => a << 8 | b;
const empty = () => new Int8Array(90);
const legalOf = (b, side) => X.legal(new X.Pos(b, side));
// 走法數（標準 perft）
function perft(pos, d) { if (!d) return 1; let n = 0; for (const m of X.legal(pos)) { const q = pos.make(m); n += perft(pos, d - 1); pos.unmake(m, q) } return n }
assert.deepEqual([1, 2, 3].map(d => perft(new X.Pos(X.initBoard(), 1), d)), [44, 1920, 79666], 'perft');
// 將帥照面：帥不能走到將的同一直線
let b = empty(); b[S(9, 3)] = X.K; b[S(0, 4)] = -X.K; b[S(5, 0)] = X.R;
assert.ok(!legalOf(b, 1).includes(M(S(9, 3), S(9, 4))), '照面');
b[S(3, 4)] = -X.P; assert.ok(legalOf(b, 1).includes(M(S(9, 3), S(9, 4))), '中間有子可以');
// 蹩馬腿
b = empty(); b[S(9, 4)] = X.K; b[S(0, 3)] = -X.K; b[S(5, 4)] = X.N; b[S(4, 4)] = X.P;
let ms = legalOf(b, 1); assert.ok(!ms.includes(M(S(5, 4), S(3, 3))) && ms.includes(M(S(5, 4), S(6, 2))), '蹩馬腿');
// 塞象眼、相不過河
b = empty(); b[S(9, 4)] = X.K; b[S(0, 3)] = -X.K; b[S(7, 2)] = X.B; b[S(6, 3)] = X.P;
ms = legalOf(b, 1); assert.ok(!ms.includes(M(S(7, 2), S(5, 4))) && ms.includes(M(S(7, 2), S(5, 0))), '塞象眼');
b = empty(); b[S(9, 4)] = X.K; b[S(0, 3)] = -X.K; b[S(5, 2)] = X.B; assert.ok(!legalOf(b, 1).includes(M(S(5, 2), S(3, 4))), '相不過河');
// 兵：沒過河不能橫走，過河可以
b = empty(); b[S(9, 4)] = X.K; b[S(0, 3)] = -X.K; b[S(6, 0)] = X.P; b[S(3, 8)] = X.P;
ms = legalOf(b, 1); assert.ok(!ms.includes(M(S(6, 0), S(6, 1))) && ms.includes(M(S(3, 8), S(3, 7))), '兵');
// 炮翻山吃
b = empty(); b[S(9, 4)] = X.K; b[S(0, 3)] = -X.K; b[S(7, 1)] = X.C; b[S(5, 1)] = X.P; b[S(2, 1)] = -X.N;
ms = legalOf(b, 1); assert.ok(ms.includes(M(S(7, 1), S(2, 1))) && !ms.includes(M(S(7, 1), S(5, 1))) && !ms.includes(M(S(7, 1), S(4, 1))), '炮');
// 不能送將：被車牽制的仕不能走
b = empty(); b[S(9, 4)] = X.K; b[S(8, 4)] = X.A; b[S(0, 4)] = -X.R; b[S(0, 3)] = -X.K;
assert.ok(!legalOf(b, 1).some(m => m >> 8 === S(8, 4)), '牽制');
// 將死判勝、困斃判負
let g = X.newGame(); g.b = empty(); g.b[S(0, 4)] = -X.K; g.b[S(2, 4)] = X.R; g.b[S(1, 3)] = X.R; g.b[S(9, 3)] = X.K; g.side = 1; g.hist = [{ key: 1, chk: false }];
const mate1 = X.think(g.b, 1, { depth: 4, time: 2000 });
const st = X.play(g, mate1.move); assert.equal(st && st.win, 1, 'AI 一步殺：' + X.notation(g.b, mate1.move));
// 長將判負：紅車來回將軍，黑將來回躲
g = X.newGame(); g.b = empty(); g.b[S(0, 4)] = -X.K; g.b[S(0, 0)] = -X.R; g.b[S(9, 3)] = X.K; g.b[S(5, 4)] = X.R; g.b[S(3, 8)] = -X.P; g.side = -1;
g.hist = [{ key: new X.Pos(g.b, -1).key, chk: true }];
let res = null; const seq = [M(S(0, 4), S(0, 3)), M(S(5, 4), S(5, 3)), M(S(0, 3), S(0, 4)), M(S(5, 3), S(5, 4))];
for (let i = 0; i < 12 && !res; i++) res = X.play(g, seq[i % 4]);
assert.ok(res && res.win === -1 && /長將/.test(res.why), '長將判負 ' + JSON.stringify(res));
// 互相重複無將 → 和
g = X.newGame(); res = null; const s2 = [M(S(9, 0), S(8, 0)), M(S(0, 0), S(1, 0)), M(S(8, 0), S(9, 0)), M(S(1, 0), S(0, 0))];
for (let i = 0; i < 12 && !res; i++) res = X.play(g, s2[i % 4]);
assert.ok(res && res.win === 0, '重複和棋');
// 悔棋
g = X.newGame(); const b0 = Array.from(g.b); X.play(g, M(S(7, 7), S(7, 4))); X.undo(g); assert.deepEqual(Array.from(g.b), b0); assert.equal(g.side, 1);
// 記譜
assert.equal(X.notation(X.initBoard(), M(S(7, 7), S(7, 4))), '炮二平五');
assert.equal(X.notation(X.initBoard(), M(S(0, 1), S(2, 2))), '馬２進３');
// 思考時間有上限
let t = Date.now(); X.think(X.initBoard(), 1, X.LEVELS.master); assert.ok(Date.now() - t < 4000, '大師思考 ' + (Date.now() - t));
// AI 對戰：大師（紅）對新手（黑）要贏
function match(red, black, max) {
  const g = X.newGame(); let r = null;
  for (let i = 0; i < max && !r; i++) { const lv = g.side > 0 ? red : black; const o = Object.assign({}, X.LEVELS[lv], { time: Math.min(X.LEVELS[lv].time, 600), hist: g.hist.map(h => h.key) }); r = X.play(g, X.think(g.b, g.side, o).move) }
  return [r, g.moves.length];
}
const [r1, n1] = match('hard', 'easy', 160); console.log('高手 vs 新手：', r1, n1, '步');
assert.ok(r1 && r1.win === 1, '高手要贏新手');
// 難度要一級比一級強（下 10 盤、輪流先手，看子力或勝負）
for (const [hi, lo] of [['mid', 'easy'], ['hard', 'mid']]) {
  let s = 0;
  for (let i = 0; i < 10; i++) { const g = X.newGame(), me = i % 2 ? -1 : 1; let r = null; for (let k = 0; k < 120 && !r; k++) r = X.play(g, X.think(g.b, g.side, Object.assign({}, X.LEVELS[g.side === me ? hi : lo], { hist: g.hist.map(h => h.key) })).move); s += Math.sign(r ? r.win * me : new X.Pos(g.b, 1).sc * me) }
  assert.ok(s >= 4, `${hi} 要比 ${lo} 強（${s}）`);
}
console.log('象棋測試通過');
// 殘局：每局紅先 n 步內必殺、且沒有更短的殺法
{
  const src = (await import('node:fs')).readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const PZ = eval(src.match(/const PZ = (\[[\s\S]*?\]);/)[1]);
  const mate = (pos, n) => { for (const m of X.legal(pos)) { const q = pos.make(m), rep = X.legal(pos); let ok = !rep.length; if (!ok && n > 1) { ok = true; for (const r of rep) { const q2 = pos.make(r), s = mate(pos, n - 1); pos.unmake(r, q2); if (!s) { ok = false; break } } } pos.unmake(m, q); if (ok) return true } return false };
  for (const [i, p] of PZ.entries()) { const b = empty(); for (const t of p.b.split(',')) { const [q, v] = t.split(':'); b[+q] = +v }
    assert.ok(mate(new X.Pos(b, 1), p.n) && !mate(new X.Pos(Int8Array.from(b), 1), p.n - 1), '殘局 ' + (i + 1)); }
  console.log('殘局 ok', PZ.length);
}
