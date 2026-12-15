// node drumfight/_dev/test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const D = createRequire(import.meta.url)('../core.js');
let ok = 0;
// 譜面規則：8 格；蓄力後 4 格內不能有音符、要在小節內放開
for (const tier of D.PAT) for (const p of tier) {
  assert.equal(p.length, 8, p); assert(/^[TSH.]+$/.test(p), p); assert(/[T]/.test(p) || /H/.test(p), p + ' 沒有攻擊');
  for (let s = 0; s < 8; s++) if (p[s] === 'H') { assert(s + 4 < 8, p + ' 蓄力跨小節'); for (let k = 1; k <= 4; k++) assert.equal(p[s + k], '.', p + ' 蓄力中有音符') }
}
ok++;
// 地圖：7 層、第一層打怪、最後 boss、每層至少一個能打的
for (let sd = 1; sd < 200; sd++) {
  const m = D.makeMap(sd); assert.equal(m.length, D.FLOORS); assert.equal(m[0][0].type, 'fight'); assert.equal(m[6][0].type, 'boss');
  for (const row of m.slice(1, 6)) { assert(row.length >= 2 && row.length <= 3); assert(row.some(x => x.type === 'fight' || x.type === 'elite')) }
}
ok++;
assert.equal(D.judge(.05, { charms: {} }), 'perfect'); assert.equal(D.judge(-.1, { charms: {} }), 'good'); assert.equal(D.judge(.2, { charms: {} }), null);
assert.equal(D.judge(.08, { charms: { eye: 1 } }), 'perfect'); ok++;

// 機器人打完整一局：acc＝每個音符打中機率，pickNode 選第幾條路
function play(seed, acc, choose = 0, spd) {
  const run = D.newRun(seed, spd), r = D.RNG(seed + 7);
  for (run.floor = 0; run.floor < D.FLOORS; run.floor++) {
    const row = run.map[run.floor], nd = row[Math.min(choose, row.length - 1)];
    if (nd.type === 'rest') { D.rest(run); continue }
    if (nd.type === 'shrine') { D.addCharm(run, D.charmOffer(run)[0]); continue }
    const b = D.Battle(run, nd); let guard = 0;
    while (!b.over && guard++ < 400) {
      const m = b.gen();
      for (const n of m.notes) { if (b.over) break; if (n.done) continue; r() < acc ? b.hit(n, r() < .7 ? 'perfect' : 'good', n.type === 'H' ? 'perfect' : undefined) : b.miss(n) }
    }
    assert(guard < 400, '戰鬥打不完');
    if (run.dead) break;
    D.addCharm(run, D.charmOffer(run)[0]);
  }
  return run;
}
let wins = 0, maxS = 0;
for (let sd = 1; sd <= 40; sd++) { const run = play(sd, 1, sd % 3); assert(run.won, 'all-hit 沒贏 ' + sd); wins++; maxS = Math.max(maxS, D.score(run)) }
assert(maxS < D.MAX_SCORE, 'max ' + maxS); ok++;
let dead = 0; for (let sd = 1; sd <= 40; sd++) if (play(sd, .3).dead) dead++;
assert(dead >= 38, '亂打太容易活 ' + dead); ok++;
let mid = 0; for (let sd = 1; sd <= 60; sd++) if (play(sd, .85).won) mid++;
assert(mid > 5 && mid < 60, '85% 準度勝場 ' + mid); ok++;
// 連擊、符咒
const run = D.newRun(5); D.addCharm(run, 'peace'); assert.equal(run.maxHp, 125); assert(D.comboMul(run, 100) === 1.5); D.addCharm(run, 'combo'); assert(D.comboMul(run, 100) === 2); ok++;
assert.equal(D.dailySeed('2026-12-13'), D.dailySeed('2026-12-13')); assert.notEqual(D.dailySeed('2026-12-13'), D.dailySeed('2026-12-14'));
assert(D.validScore(0) && !D.validScore(D.MAX_SCORE + 1) && !D.validScore(1.5)); ok++;
// 難度：快的 bpm 較高、分數倍率；全中快速仍低於上限
let maxF = 0; for (let sd = 1; sd <= 40; sd++) { const r2 = play(sd, 1, sd % 3, 'fast'); assert(r2.won); maxF = Math.max(maxF, D.score(r2)) }
assert(maxF < D.MAX_SCORE, 'fast max ' + maxF);
{ const a = D.newRun(9, 'slow'), b2 = D.newRun(9, 'fast'), n = a.map[0][0]; assert(D.Battle(a, n).gen().bpm < D.Battle(b2, n).gen().bpm); assert.equal(D.newRun(1, 'x').spd, 'std') } ok++;
console.log(`drumfight OK ${ok}（全中最高 ${maxS}、30% 死 ${dead}/40、85% 勝 ${mid}/60）`);
