// node parade/_dev/test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { play } from './bot.mjs';
const PD = createRequire(import.meta.url)('../core.js');
// 地圖：每條路連續、同終點、格子在界內
for (const m of PD.MAPS) { const ends = new Set(m.paths.map(p => p.at(-1).join())); assert.equal(ends.size, 1, m.n); for (const p of m.paths) for (const [x, y] of PD.expand(p)) assert(x >= 0 && y >= 0 && x < PD.COLS && y < PD.ROWS) }
// 每日固定
assert.deepEqual(PD.makeDay('2026-12-13'), PD.makeDay('2026-12-13'));
assert.notDeepEqual(PD.makeDay('2026-12-13').waves, PD.makeDay('2026-12-14').waves);
assert.equal(PD.makeDay('2026-12-13').waves.length, 15);
// 佈陣／不能蓋在路上／組合技
const G = PD.newGame('2026-12-13'); const road = [...G.road][0].split(',').map(Number);
assert(!PD.build(G, 'drum', road[0], road[1]));
const free = []; for (let y = 0; y < PD.ROWS; y++) for (let x = 0; x < PD.COLS - 1; x++) if (PD.canBuild(G, x, y) && PD.canBuild(G, x + 1, y)) free.push([x, y]);
const [fx, fy] = free[0]; assert(PD.build(G, 'lion', fx, fy)); const lion = PD.towerAt(G, fx, fy), base = PD.stats(G, lion).dmg;
assert(PD.build(G, 'drum', fx + 1, fy)); assert.equal(PD.combosOf(G, lion)[0].n, '鼓催獅'); assert(Math.abs(PD.stats(G, lion).dmg - base * 1.5) < 1e-9);
const g0 = G.gold; assert(PD.upgrade(G, lion)); assert.equal(lion.lv, 2); assert(G.gold < g0);
PD.sell(G, lion); assert(!PD.towerAt(G, fx, fy));
// 抗性：石魈怕鑼鼓、紙影怕炮仗
assert(PD.ENEMIES.stone.r.sound > 1 && PD.ENEMIES.paper.r.fire > 1 && PD.ENEMIES.paper.r.force < 1);
// 不佈陣一定輸；機器人能撐、分數在上限內、同一天結果固定
const none = play('2026-12-13', 'none'); assert(!none.won && none.wave < 5);
let wins = 0; for (const d of ['2026-12-14', '2026-12-15', '2026-12-18', '2026-12-20']) { const g = play(d, 'smart'); assert(g.wave >= 7 && PD.validScore(g.score), d + ' ' + g.score); if (g.won) wins++ }
assert(wins >= 1);
assert.equal(play('2026-12-14', 'smart').score, play('2026-12-14', 'smart').score);
assert(!PD.validScore(-1) && !PD.validScore(100001) && PD.validScore(60000));
assert.equal(PD.twDate(Date.UTC(2026, 11, 13, 17)), '2026-12-14');
console.log('parade OK');
