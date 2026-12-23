// node snakeevo/_dev/test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const SE = createRequire(import.meta.url)('../core.js');
const { W, H, key } = SE;
// 同種子同地圖
const a = SE.newRun('2026-12-13'), b = SE.newRun('2026-12-13'), c = SE.newRun('2026-12-14');
assert.deepEqual([...a.walls], [...b.walls]); assert.notDeepEqual([...a.walls], [...c.walls]);
assert(!a.walls.has(key(7, 15)));
// 機器人：BFS 找最近食物／出口
function bfs(S) {
  const h = S.snake[0], prev = new Map([[key(h.x, h.y), -1]]), q = [[h.x, h.y]];
  const goal = S.exit ? [S.exit] : S.foods;
  const wrap = S.muts.wrap;
  while (q.length) {
    const [x, y] = q.shift();
    if (goal.some(g => g.x === x && g.y === y) && !(x === h.x && y === h.y)) {
      let k = key(x, y), d = -1; while (prev.get(k) !== -1) { const p = prev.get(k); d = p.d; k = p.k } return d;
    }
    for (let d = 0; d < 4; d++) {
      let nx = x + SE.DIRS[d][0], ny = y + SE.DIRS[d][1];
      if (wrap) { nx = (nx + W) % W; ny = (ny + H) % H }
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const k = key(nx, ny); if (prev.has(k) || SE.occupied(S, k, true)) continue;
      if (S.enemies.some(e => Math.abs(e.body[0].x - nx) + Math.abs(e.body[0].y - ny) <= 1)) continue;
      prev.set(k, { k: key(x, y), d }); q.push([nx, ny]);
    }
  }
  for (let d = 0; d < 4; d++) { const nx = h.x + SE.DIRS[d][0], ny = h.y + SE.DIRS[d][1]; if (nx >= 0 && ny >= 0 && nx < W && ny < H && !SE.occupied(S, key(nx, ny), true) && (d + 2) % 4 !== S.dir) return d }
  return S.dir;
}
function bot(seed, pref) {
  const S = SE.newRun(seed);
  for (let t = 0; t < 30000 && !S.dead; t++) {
    if (S.choice) { SE.choose(S, S.choice.find(m => pref.includes(m)) || S.choice[0]); continue }
    const d = bfs(S); if ((d + 2) % 4 !== S.dir) S.queue = [d];
    SE.step(S);
  }
  return S;
}
let floors = [];
for (let i = 0; i < 12; i++) { const S = bot('t' + i, ['armor', 'venom', 'magnet', 'wrap']); floors.push(S.floor); assert(SE.validScore(SE.total(S))) }
console.log('bot floors', floors.join(','));
assert(Math.max(...floors) >= 4, '機器人要能爬幾層');
// 突變：穿牆
let S = SE.newRun('w'); S.walls.clear(); S.foods = []; S.enemies = []; S.snake = [{ x: 0, y: 5 }, { x: 1, y: 5 }]; S.dir = 3;
SE.step(S); assert(S.dead); S = SE.newRun('w'); S.walls.clear(); S.foods = []; S.enemies = []; S.muts.wrap = 1; S.snake = [{ x: 0, y: 5 }, { x: 1, y: 5 }]; S.dir = 3;
SE.step(S); assert(!S.dead); assert.equal(S.snake[0].x, W - 1);
// 硬頭擋一次
S = SE.newRun('a'); S.walls.clear(); S.enemies = []; S.shield = 1; S.snake = [{ x: 0, y: 5 }]; S.dir = 3; SE.step(S); assert(!S.dead); SE.step(S); assert(S.dead);
// 毒鱗：敵蛇撞身體會死；沒毒則你被咬斷
for (const v of [0, 1]) {
  S = SE.newRun('v'); S.walls.clear(); S.foods = []; S.muts.venom = v; S.snake = [{ x: 5, y: 4 }, { x: 5, y: 5 }, { x: 5, y: 6 }, { x: 5, y: 7 }, { x: 5, y: 8 }];
  const e = { body: [{ x: 4, y: 7 }, { x: 3, y: 7 }, { x: 2, y: 7 }], dir: 1, boss: false, grow: 0 }; S.enemies = [e]; S.rnd = () => .01;
  SE.moveEnemy(S, e); assert.equal(S.enemies.length, 0);
  if (v) assert.equal(S.snake.length, 5), assert(S.foods.length > 0); else assert.equal(S.snake.length, 3);
}
// 分身吃東西
S = SE.newRun('g'); S.walls.clear(); S.enemies = []; S.muts.twin = 1; SE.nextFloor(S); S.walls.clear(); S.enemies = [];
const h = S.snake[0]; S.foods = [{ x: W - 1 - h.x, y: h.y - 1, c: 'r' }]; S.dir = 0; SE.step(S); assert(S.eaten >= 1, '分身吃到');
// 尾巴變牆
S = SE.newRun('t'); S.walls.clear(); S.enemies = []; S.muts.tailwall = 3; for (let i = 0; i < 10; i++) { S.dir = i % 2 ? 1 : 0; SE.step(S) } assert(S.tmp.size > 0);
assert.equal(SE.twDate(Date.UTC(2026, 11, 13, 17)), '2026-12-14');
// 速度：第 1 層夠慢（230 毫秒一格），越高層越快，選「加速」更快，有下限
const ms = (floor, speed) => SE.tickMs({ floor, muts: { speed } });
assert.equal(ms(1, 0), 230); assert(ms(5, 0) < ms(1, 0) && ms(5, 2) < ms(5, 0)); assert.equal(ms(99, 3), 90);
console.log('snakeevo OK');
