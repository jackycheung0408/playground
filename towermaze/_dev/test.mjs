// node towermaze/_dev/test.mjs：尋路、不能堵死、升級賣出、敵人種類、機器人打到幾波、頁面
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { play } from './bot.mjs';
const TM = createRequire(import.meta.url)('../core.js');
const { idx, SPAWN, EXIT } = TM;
// 空地圖：直線 13 格
{ const S = TM.newGame(); assert.equal(TM.path(S).length, 13); }
// 擋住會繞路；完全堵死要拒絕
{
  const S = TM.newGame({ money: 9999 });
  for (let c = 0; c < 8; c++) assert.equal(TM.build(S, c, 4, 'wall'), null);
  assert(TM.path(S).length > 13, '有牆要繞');
  assert.match(TM.build(S, 8, 4, 'wall'), /堵死/);
  assert.equal(S.grid[idx(8, 4)], null);
  assert(TM.build(S, ...SPAWN, 'wall') && TM.build(S, ...EXIT, 'wall'), '入口出口不能蓋');
  assert.match(TM.build(TM.newGame({ money: 5 }), 0, 0, 'pea'), /錢/);
}
// 有敵人站的格子不能蓋、不能把敵人關死
{
  const S = TM.newGame({ money: 9999 }); TM.startWave(S); for (let i = 0; i < 40; i++) TM.tick(S);
  const f = S.foes[0]; assert(f); assert(TM.canBuild(S, f.tc, f.tr, 'wall'), '敵人要走的格子不能蓋');
}
// 升級、賣出
{
  const S = TM.newGame({ money: 1000 }); TM.build(S, 0, 0, 'pea'); const tw = S.grid[0];
  const d1 = TM.stats(tw).d; assert.equal(TM.upgrade(S, 0, 0), null); assert.equal(TM.upgrade(S, 0, 0), null);
  assert(TM.stats(tw).d > d1 * 2.5); assert.match(TM.upgrade(S, 0, 0), /最高/);
  const m = S.money, v = TM.sellValue(tw); TM.sell(S, 0, 0); assert.equal(S.money, m + v); assert.equal(S.grid[0], null);
  assert.equal(v, Math.floor(tw.spent * 0.7));
}
// 飛行敵人無視迷宮、只有對空塔打得到；分身鬼死掉分裂；護甲
{
  const S = TM.newGame({ money: 9999 }); S.wave = 1; S.active = true; S.dist = TM.bfs(S.grid);
  for (let c = 0; c < 8; c++) TM.build(S, c, 6, 'wall');
  const fl = S.foes.length; S.queue = [['fly', 0]]; TM.tick(S); const f = S.foes[fl]; assert(f.fly);
  let n = 0; while (!f.done && n++ < 30 * 30) TM.tick(S);
  assert(f.done && n < 30 * 15, '紙鳶直飛出口');
  TM.build(S, 4, 8, 'boom'); S.active = true; S.queue = [['fly', 0]]; TM.tick(S); const g = S.foes[S.foes.length - 1]; const hp = g.hp;
  for (let i = 0; i < 30 * 8 && !g.dead; i++) TM.tick(S); assert.equal(g.hp, hp, '鞭炮攤打不到空中');
  const S2 = TM.newGame(); S2.wave = 6; S2.active = true; S2.dist = TM.bfs(S2.grid); S2.queue = [['split', 0]]; TM.tick(S2);
  const sp = S2.foes[0]; sp.hp = 1; S2.grid[idx(5, 2)] = { type: 'dart', lv: 1, cd: 0, c: 5, r: 2, spent: 0 };
  for (let i = 0; i < 90 && !sp.dead; i++) TM.tick(S2); assert(sp.dead); assert.equal(S2.foes.filter(x => x.k === 'mini').length, 2, '分身鬼分兩隻');
}
// 波次：越來越多越硬、第 10 波有魔王、第 5 波快腿、第 7 波紙鳶
{
  assert(TM.wave(20).length > TM.wave(1).length && TM.hpMul(20) > 5 * TM.hpMul(1));
  assert(TM.wave(10).some(x => x[0] === 'boss'));
  assert(TM.wave(5).filter(x => x[0] === 'fast').length > 5);
  assert(TM.wave(7).filter(x => x[0] === 'fly').length > 4);
  assert.deepEqual(TM.wave(13), TM.wave(13), '同一波固定');
}
// 機器人：會蓋迷宮的撐很久、不蓋的很快輸
{
  const t = Date.now(), B = play(80); const idle = play(80, { idle: 1 });
  console.log('機器人撐到第', B.wave, '波（分數', B.score + '）；不蓋塔第', idle.wave, '波；', Date.now() - t, 'ms');
  assert(B.wave >= 25 && B.wave < 80, '機器人波數 ' + B.wave); assert(idle.wave <= 4);
}
// 頁面
{
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert(html.includes('src="../pg-board.js"') && html.includes("PGBoard.submit('towermaze'"));
  const board = fs.readFileSync(new URL('../../pg-board.js', import.meta.url), 'utf8'); assert(/\btowermaze:\s*\{/.test(board));
  const sql = fs.readFileSync(new URL('../../_dev/supabase/pg_scores.sql', import.meta.url), 'utf8'); assert(/\('towermaze',/.test(sql));
  new Function(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
}
console.log('towermaze OK');
{ // 提早叫下一波
  const S = TM.newGame(); TM.startWave(S); let n = 0; while (S.queue.length && n++ < 9999) TM.tick(S);
  const m = S.money, b = TM.callEarly(S); if (!(b > 0 && S.money === m + b && S.wave === 2 && S.queue.length)) { console.error('callEarly 失敗'); process.exit(1) }
  const S2 = TM.newGame(); if (TM.callEarly(S2) !== 0) { console.error('沒開波不能提早叫'); process.exit(1) }
  console.log('提早叫下一波 OK');
}
