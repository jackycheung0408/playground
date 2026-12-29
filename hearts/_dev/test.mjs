// node hearts/_dev/test.mjs：規則逐條＋電腦互打
import assert from 'assert'; import '../core.js'; const H = globalThis.HT, c = (u, r) => u * 13 + r; // r: 0=2 … 12=A
// 牌與分數
assert.equal(H.pts(H.QS), 13); assert.equal(H.pts(c(3, 0)), 1); assert.equal(H.pts(c(2, 12)), 0); assert.equal([...Array(52).keys()].reduce((a, x) => a + H.pts(x), 0), 26);
// 傳牌輪替：左、右、對家、不傳
assert.deepEqual([1, 2, 3, 4, 5].map(H.dir), ['L', 'R', 'A', 'N', 'L']); assert.equal(H.target(0, 'L'), 1); assert.equal(H.target(0, 'R'), 3); assert.equal(H.target(0, 'A'), 2);
{ const s = H.newGame({ seed: 1 }); assert.equal(s.phase, 'pass'); const my = s.hands[0].slice(0, 3), picks = [my, ...[1, 2, 3].map(p => H.aiPass(s, p))]; const toLeft = picks[0]; assert(H.pass(s, picks)); assert(toLeft.every(x => s.hands[1].includes(x)), '傳給左家'); assert(s.hands.every(h => h.length === 13)) }
{ const s = H.newGame({ seed: 1 }); s.n = 4; H.deal(s); assert.equal(s.phase, 'play', '第 4 手不傳') }
// 梅花 2 先出
const fix = hs => { const s = H.newGame({ seed: 2 }); s.hands = hs.map(h => h.slice().sort((a, b) => a - b)); s.phase = 'play'; s.first = true; s.broken = false; s.trick = []; s.done = -1; s.leader = s.turn = s.hands.findIndex(h => h.includes(H.C2)); return s };
{ const s = H.newGame({ seed: 3 }); H.pass(s, [0, 1, 2, 3].map(p => H.aiPass(s, p))); assert(s.hands[s.turn].includes(H.C2)); assert.deepEqual(H.legal(s, s.turn), [H.C2]) }
// 第一墩沒得跟也不能墊分牌；紅心沒破不能領；要跟花色
{ const s = fix([[c(0, 0), c(1, 1)], [c(3, 5), H.QS, c(1, 4)], [c(0, 5), c(3, 2)], [c(0, 7), c(1, 9)]]); H.play(s, 0, H.C2); assert.deepEqual(H.legal(s, 1), [c(1, 4)], '第一墩不墊分');
  H.play(s, 1, c(1, 4)); assert.deepEqual(H.legal(s, 2), [c(0, 5)], '要跟花色'); H.play(s, 2, c(0, 5)); H.play(s, 3, c(0, 7)); assert.equal(s.done, 3); H.collect(s); assert.equal(s.turn, 3);
  assert.deepEqual(H.legal(s, 3), [c(1, 9)]) }
{ const s = fix([[c(0, 0), c(3, 3), c(1, 2)], [c(0, 1)], [c(0, 2)], [c(0, 3)]]); s.first = false; s.hands[0] = s.hands[0].filter(x => x !== H.C2); s.turn = 0; s.trick = []; assert.deepEqual(H.legal(s, 0), [c(1, 2)], '紅心沒破不能領'); s.broken = true; assert.equal(H.legal(s, 0).length, 2);
  s.broken = false; s.hands[0] = [c(3, 3)]; assert.deepEqual(H.legal(s, 0), [c(3, 3)], '只剩紅心可以領') }
{ const s = fix([[c(0, 0)], [c(3, 1)], [c(3, 2)], [c(3, 3)]]); H.play(s, 0, H.C2); assert.deepEqual(H.legal(s, 1), [c(3, 1)], '全是分牌就能墊') }
// 黑桃 Q 13 分、收墩計分、滿 100 結束、射月
{ const s = fix([[c(0, 0), c(2, 0)], [c(0, 12), c(2, 1)], [c(0, 3), H.QS], [c(0, 4), c(3, 4)]]); for (const [p, x] of [[0, H.C2], [1, c(0, 12)], [2, c(0, 3)], [3, c(0, 4)]]) assert(H.play(s, p, x)); H.collect(s); assert.equal(s.turn, 1);
  H.play(s, 1, c(2, 1)); H.play(s, 2, H.QS); H.play(s, 3, c(3, 4)); H.play(s, 0, c(2, 0)); assert.equal(s.done, 2); H.collect(s); assert.deepEqual(s.taken, [0, 0, 14, 0]); assert.deepEqual(s.scores, [0, 0, 14, 0]); assert.equal(s.phase, 'hand') }
{ const s = H.newGame({ seed: 5 }); s.taken = [0, 26, 0, 0]; s.scores = [10, 10, 10, 80]; s.hands = [[], [], [], []]; s.done = 1; s.trick = []; H.collect(s); assert.deepEqual(s.scores, [36, 10, 36, 106], '射月'); assert.equal(s.phase, 'over'); assert.equal(H.place(s, 1), 1) }
// 排行榜分數
{ const s = H.newGame({ seed: 6 }); s.scores = [20, 50, 60, 101]; s.hist = []; assert.equal(H.rankScore(s), 80 + 100); s.scores = [101, 0, 0, 0]; assert.equal(H.rankScore(s), 1) }
// 電腦互打整局：牌數守恆、規則不違反；再算玩家勝率
function game(seed, me) { const s = H.newGame({ seed }); let guard = 0;
  while (s.phase !== 'over' && guard++ < 5000) {
    if (s.phase === 'pass') { const P = [0, 1, 2, 3].map(p => p === 0 && me ? me.pass(s) : H.aiPass(s, p)); assert(H.pass(s, P)) }
    else if (s.phase === 'hand') H.next(s);
    else if (s.done >= 0) H.collect(s);
    else { const p = s.turn, x = p === 0 && me ? me.play(s) : H.aiPlay(s, p); assert(H.legal(s, p).includes(x)); assert(H.play(s, p, x)) }
    if (s.phase === 'hand' || s.phase === 'over') { const h = s.hist[s.hist.length - 1]; assert.equal(h.add.reduce((a, b) => a + b, 0), h.moon >= 0 ? 78 : 26) } }
  assert.equal(s.phase, 'over'); return s }
const R = H.rng(99), rnd = { pass: s => s.hands[0].slice().sort(() => R() - .5).slice(0, 3), play: s => { const L = H.legal(s, 0); return L[Math.floor(R() * L.length)] } };
const low = { pass: s => s.hands[0].slice().sort((a, b) => H.rank(b) - H.rank(a)).slice(0, 3), play: s => H.legal(s, 0).slice().sort((a, b) => H.rank(a) - H.rank(b))[0] }; // 新手：傳最大三張、每次出最小
const N = 200; let wa = 0, wr = 0, wl = 0, hs = 0, rl = 0; for (let i = 0; i < N; i++) { const a = game(i + 1), r = game(i + 1001, rnd), l = game(i + 2001, low); if (H.place(a, 0) === 1) wa++; if (H.place(r, 0) === 1) wr++; if (H.place(l, 0) === 1) wl++; hs += a.hist.length; rl += H.rankScore(l) }
const pc = x => (x / N * 100).toFixed(0) + '%';
console.log(`hearts：第 1 名機率　電腦打法 ${pc(wa)}（四家平均 25%）、新手打法（每次出最小）${pc(wl)}、完全亂出 ${pc(wr)}；一局平均 ${(hs / N).toFixed(1)} 手、新手平均榜分 ${(rl / N).toFixed(0)}`);
assert(wl / N >= 0.12, '隨便玩也有機會贏'); assert(wr / N > 0, '亂出也贏過');
console.log('hearts ok');
