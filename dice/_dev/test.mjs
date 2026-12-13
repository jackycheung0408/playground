// node dice/_dev/test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const D = createRequire(import.meta.url)('../core.js');
let ok = 0;
const E = d => D.evalDice(d);
assert.equal(E([3,3,3,3]).name, '一色三'); assert(E([1,1,1,1]).rank > E([6,6,6,5]).rank || !E([6,6,6,5]).ok);
assert.equal(E([2,2,6,6]).pts, 12); assert.equal(E([2,2,6,6]).name, '十八');
assert.equal(E([4,4,1,2]).pts, 3); assert.equal(E([4,4,1,2]).name, '逼機');
assert.equal(E([5,1,5,6]).pts, 7); assert.equal(E([2,2,2,5]).ok, false); assert.equal(E([1,2,3,4]).ok, false);
ok++;
// 窮舉機率：有點的機率合理
let s = 0; for (let a=1;a<7;a++)for(let b=1;b<7;b++)for(let c=1;c<7;c++)for(let d=1;d<7;d++) if (E([a,b,c,d]).ok) s++;
assert(s / 1296 > .5 && s / 1296 < .8, 'p=' + s / 1296); ok++;
for (let i = 0; i < 500; i++) assert(E(D.luckyRoll(D.RNG(i + 1))).ok); ok++;
// 機器人：照點數策略玩完整局
function bot(seed, smart) {
  const run = D.newRun(seed); let g = 0;
  while (!run.over && g++ < 2000) {
    const R = D.newRound(run, Math.max(10, Math.floor(D.maxBet(run) * .3)));
    assert(R.bet >= Math.min(10, run.bank) && R.bet <= run.coins && R.bet <= run.bank);
    if (R.raise) { const N = D.npc(run); D.callRaise(run, smart ? N.bluff > 0 || run.rn() < .2 : true) }
    if (!R.folded) { let t; do { t = D.playerThrow(run, false) } while (!t.final); if (smart && R.player.e.rank < 6) { D.useReroll(run); if (!R.player) { do { t = D.playerThrow(run, false) } while (!t.final) } } }
    const before = run.coins + run.bank, r = D.settle(run);
    if (!r.cleared) assert.equal(run.coins + run.bank, before);
    if (r.cleared && !run.over && smart) { D.buy(run, 'reroll') }
    assert(run.coins >= 0);
  }
  assert(run.over); const sc = D.score(run); assert(D.validScore(sc), 'score ' + sc); return run;
}
let wins = 0, st = [0,0,0,0,0,0,0]; for (let i = 1; i <= 400; i++) { const r = bot(i, true); st[r.stall]++; if (r.won) wins++ } console.log(st.join(" "));
console.log('smart bot 通關率', (wins / 4).toFixed(1) + '%'); assert(wins > 40 && wins < 300, '難度跑掉'); ok++;
// 每日同種子同結果
assert.equal(JSON.stringify(D.newRound(D.newRun(D.dailySeed('2026-12-13')), 50).npc), JSON.stringify(D.newRound(D.newRun(D.dailySeed('2026-12-13')), 50).npc)); ok++;
// 出碗算無點、三次後爆
{ const run = D.newRun(5); D.newRound(run, 10); let t; for (let i = 0; i < 3; i++) t = D.playerThrow(run, true); assert(t.final); assert.equal(run.round.player.e.rank, 0) } ok++;
console.log('dice ok', ok);
