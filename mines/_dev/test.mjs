// node mines/_dev/test.mjs：規則＋機器人玩家
import assert from 'assert'; import '../core.js'; const M = globalThis.MW;
// 原作三級
assert.deepEqual([M.LV.b, M.LV.i, M.LV.e].map(l => [l.w, l.h, l.n]), [[9, 9, 10], [16, 16, 40], [30, 16, 99]]);
// 第一下安全、雷數正確、數字正確
for (let s = 1; s <= 300; s++) { const b = M.make(9, 9, 10, s), i = s % 81; assert(M.open(b, i) > 0, '第一下踩雷'); assert.equal(b.mine.reduce((a, c) => a + c, 0), 10); for (let j = 0; j < 81; j++) assert.equal(b.cnt[j], M.nb(b, j).filter(k => b.mine[k]).length) }
// 手做盤面：只有右下角一顆雷
const hand = (w, h, mines) => { const b = M.make(w, h, mines.length, 1); for (const i of mines) b.mine[i] = 1; for (let i = 0; i < w * h; i++) b.cnt[i] = M.nb(b, i).filter(k => b.mine[k]).length; b.state = 'play'; return b };
{ const b = hand(5, 5, [24]); assert.equal(M.open(b, 0), 24); assert.equal(b.state, 'win'); assert.equal(b.st[24], 2, '贏了自動插旗') }
// 插旗：旗子不會被翻開、問號循環
{ const b = hand(5, 5, [12]); M.mark(b, 0); assert.equal(b.st[0], 2); assert.equal(b.flags, 1); assert.equal(M.open(b, 0), 0); M.mark(b, 0); assert.equal(b.st[0], 3); assert.equal(b.flags, 0); M.mark(b, 0); assert.equal(b.st[0], 0); M.mark(b, 1, false); M.mark(b, 1, false); assert.equal(b.st[1], 0) }
// 雙擊數字：旗數對才翻周圍；旗插錯就踩雷
{ const b = hand(3, 3, [0]); M.open(b, 4); assert.equal(b.st[4], 1); assert.equal(M.chord(b, 4), 0, '沒插旗不翻'); M.mark(b, 0); assert.equal(M.chord(b, 4), 7); assert.equal(b.state, 'win') }
{ const b = hand(3, 3, [0]); M.open(b, 4); M.mark(b, 8); assert.equal(M.chord(b, 4), -1); assert.equal(b.state, 'lose'); assert.equal(b.boom, 0) }
// 踩雷輸、計時第一下才開始、上限 999
{ const b = hand(3, 3, [0]); assert.equal(M.open(b, 0), -1); assert.equal(b.state, 'lose'); const c = M.make(9, 9, 10, 2); M.tick(c, 5); assert.equal(M.shown(c), 0); M.open(c, 40); M.tick(c, 2.5); assert.equal(M.shown(c), 3); M.tick(c, 5000); assert.equal(M.shown(c), 999) }
{ for (let s = 1; s < 50; s++) { const b = M.make(16, 16, 40, s, 1); M.open(b, 100); assert.equal(b.cnt[100], 0) } }
// 自由模式盤面越來越大；快的分數高
for (let k = 0; k < 20; k++) { const a = M.stage(k), z = M.stage(k + 1); assert(z.w * z.h >= a.w * a.h && z.n >= a.n) }
{ const b = M.make(9, 9, 10, 1); b.t = 5; const f = M.boardScore(b); b.t = 80; const s = M.boardScore(b); assert(f > s && s === 100 && f <= 300) }
// 機器人：三級勝率，自由模式能走幾盤
const R = M.rng(7); const rate = lv => { let w = 0; for (let s = 1; s <= 200; s++) { const L = M.LV[lv], b = M.make(L.w, L.h, L.n, s * 31); let n = 0; while (b.state !== 'win' && b.state !== 'lose' && n++ < 5000) M.botStep(b, R); assert(n < 5000, '機器人卡住'); w += b.state === 'win' } return w / 200 };
const wr = { b: rate('b'), i: rate('i'), e: rate('e') }; console.log('機器人勝率', wr); assert(wr.b > .7 && wr.i > .4 && wr.e > .1 && wr.b > wr.i && wr.i > wr.e);
const free = s => { let k = 0, sc = 0; for (; k < 40; k++) { const g = M.stage(k), b = M.make(g.w, g.h, g.n, s * 97 + k, 1); let n = 0; while (b.state !== 'win' && b.state !== 'lose' && n++ < 5000) { M.botStep(b, R); b.t += .8 } if (b.state === 'lose') return [k, sc]; sc += M.boardScore(b) } return [k, sc] };
const fr = Array.from({ length: 40 }, (_, i) => free(i + 1)).sort((a, b) => a[1] - b[1]); console.log(`自由模式（每步 0.8 秒的機器人）：中位 ${fr[20][0]} 盤 ${fr[20][1]} 分，最高 ${fr[39][1]} 分`);
assert(fr[20][0] >= 1 && fr[39][1] < 200000); console.log('mines ok');
