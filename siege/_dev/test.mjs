// node siege/_dev/test.mjs：城堡、物理（倒塌、落地傷害）、砲彈、風、電腦強度、無盡補給、頁面腳本
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const SG = createRequire(import.meta.url)('../core.js');
const { GY, CELL } = SG;
const alive = (S, side) => S.blocks.filter(b => !b.dead && (side == null || b.side === side));

// 城堡：蓋好就穩，不會自己塌
for (let t = 0; t < SG.TPL.length; t++) for (const lvl of [0, 5, 12]) {
  const S = SG.newMatch({ lvl, tpl: t, seed: 3 });
  const before = S.blocks.map(b => b.y + ',' + b.hp).join();
  SG.settle(S);
  assert.equal(S.blocks.map(b => b.y + ',' + b.hp).join(), before, `藍圖 ${t} 等級 ${lvl} 蓋好要穩`);
  assert(SG.king(S, 0) && SG.king(S, 1), '兩邊都有老闆');
  for (const b of alive(S, 1)) assert(b.x > SG.W / 2 + 150, '電腦城在右邊平地');
  for (const b of alive(S, 0)) assert(b.x + b.w < SG.W / 2 - 150, '玩家城在左邊平地');
}
// 等級高：城比較硬、比較高、老闆比較多血
{
  const hp = lvl => { const S = SG.newMatch({ lvl, tpl: 0, seed: 5 }); return alive(S, 1).reduce((a, b) => a + b.hp, 0) };
  assert(hp(10) > hp(0) * 1.4, '第 10 關的城比第 1 關硬');
  assert(SG.king(SG.newMatch({ lvl: 10, seed: 1 }), 1).max > 100);
}
// 拆掉柱子，上面整片會塌（落下＋落地傷害）
{
  const S = SG.newMatch({ lvl: 0, tpl: 0, seed: 1 }); SG.settle(S);
  const beam = alive(S, 1).filter(b => b.m === 'b').sort((a, b) => a.y - b.y)[0];
  const under = alive(S, 1).filter(b => Math.abs(b.y - (beam.y + beam.h)) < 1 && b.x < beam.x + beam.w && b.x + b.w > beam.x);
  assert(under.length >= 2);
  const y0 = beam.y; for (const b of under) b.dead = true; S.wake = true; SG.settle(S);
  assert(beam.dead || beam.y > y0 + 10, '樑沒支撐就掉下去');
}
// 方塊壓到老闆會扣血
{
  const S = SG.newMatch({ lvl: 0, tpl: 0, seed: 1 }); SG.settle(S);
  const K = SG.king(S, 1); const hp0 = K.hp;
  S.blocks.push({ id: 9999, side: 1, m: 'w', x: K.x - 2, y: K.y - 200, w: CELL, h: CELL, hp: 80, max: 80, vy: 0, dead: false });
  for (const b of alive(S, 1)) if (b !== K && b.id !== 9999 && b.y < K.y && b.x < K.x + K.w && b.x + b.w > K.x) b.dead = true;
  S.wake = true; SG.settle(S);
  assert(K.hp < hp0, '被砸到要扣血 ' + K.hp);
}
// 軌跡：風往右，同一發飛得更遠
{
  const far = w => { const p = SG.path(0, 45, 0.7, w, 8); return p[p.length - 1][0] };
  assert(far(80) > far(0) + 30 && far(-80) < far(0) - 30, '風會推砲彈');
}
// 找一發能打到電腦城的角度力道，比較各種砲彈
function aimAt(S, side) {
  const K = SG.king(S, 1 - side); let best = null;
  for (let a = 15; a <= 75; a += 1) for (let p = 0.4; p <= 1; p += 0.01) {
    const h = SG.probe(S, side, a, p, S.windA); if (!h || !h.b || h.b.side === side) continue;
    const d = Math.hypot(h.x - K.x, h.y - K.y); if (!best || d < best.d) best = { a, p, d };
  }
  return best;
}
{
  const dmg = {};
  for (const t of SG.ORDER) {
    const S = SG.newMatch({ lvl: 0, tpl: 0, seed: 2, windMax: 0 }); SG.settle(S);
    const tot = () => alive(S, 1).reduce((a, b) => a + b.hp, 0); const t0 = tot();
    const c = aimAt(S, 0); SG.fire(S, 0, t, c.a, c.p); SG.settle(S);
    dmg[t] = t0 - tot();
    assert(dmg[t] > 0, t + ' 要造成傷害');
  }
  assert(dmg.bomb > dmg.egg, '臭豆腐彈比雞蛋糕痛 ' + JSON.stringify(dmg));
  assert(dmg.pot > dmg.egg, '鑄鐵鍋比雞蛋糕痛 ' + JSON.stringify(dmg));
}
// 珍珠會分三顆
{
  const S = SG.newMatch({ lvl: 0, seed: 1, windMax: 0 }); SG.settle(S);
  SG.fire(S, 0, 'pearl', 50, 0.8); let n = 0;
  for (let i = 0; i < 600 && S.proj.length; i++) { SG.step(S); n = Math.max(n, S.proj.length) }
  assert.equal(n, 3, '分成三顆');
}
// 鑄鐵鍋：打穿紙箱繼續飛
{
  const S = SG.newMatch({ lvl: 0, seed: 1, windMax: 0 }); SG.settle(S);
  S.blocks = S.blocks.filter(b => b.side === 0 || b.m === 'K');
  const K = SG.king(S, 1);
  S.blocks.push({ id: 5001, side: 1, m: 'c', x: K.x - 60, y: GY - 200, w: CELL, h: 200, hp: 1, max: 35, vy: 0, dead: false });
  const p = { x: K.x - 120, y: GY - 18, vx: 700, vy: -45, t: 'pot', side: 0, r: 9, pierce: 2, split: true, age: 0, hit: [] };
  S.proj.push(p); SG.settle(S);
  assert(S.blocks.find(b => b.id === 5001).dead, '紙箱破');
  assert(K.hp < K.max, '穿過去打到老闆');
}
// 電腦：等級越高越強；一定分得出勝負（20 回合有上限）
function duel(la, lb, seed) {
  const S = SG.newMatch({ lvl: lb, seed }), r = SG.rng(seed * 7), inv = [SG.aiInv(la), SG.aiInv(lb)];
  SG.settle(S);
  while (S.winner < 0) {
    const s = S.turn, c = SG.aiChoose(S, s, s ? lb : la, inv[s], r);
    if (c.ammo !== 'egg') { assert(inv[s][c.ammo] > 0, '不能用沒有的彈'); inv[s][c.ammo]-- }
    SG.fire(S, s, c.ammo, c.ang, c.pow); SG.settle(S); SG.endTurn(S);
  }
  return S;
}
{
  let rounds = { 0: 0, 8: 0 }, n = 6;
  for (let g = 0; g < n; g++) for (const l of [0, 8]) rounds[l] += duel(0, l, 50 + g).round;
  assert(rounds[8] < rounds[0] * 0.6, '高等電腦打得快：' + JSON.stringify(rounds));
  let w = 0; for (let g = 0; g < 6; g++) if (duel(8, 0, 80 + g).winner === 0) w++;
  assert(w >= 4, '高等打低等要贏多數 ' + w);
}
// 撐滿 20 回合：剩血比對方多才算贏，一樣多是平手（曾經滿血對滿血也判玩家贏）；回合數不超過榜的上限 20
for (const [a, b, w] of [[1, 1, 2], [.8, .8, 2], [.9, .8, 0], [.8, .9, 1]]) {
  const S = SG.newMatch({ lvl: 0, seed: 1 }); SG.settle(S);
  for (const [i, f] of [[0, a], [1, b]]) { const k = SG.king(S, i); k.hp = k.max * f }
  let n = 0; while (S.winner < 0 && n++ < 99) SG.endTurn(S);
  assert.equal(n, 40, '兩邊各 20 回合'); assert.equal(S.winner, w, '比剩血 ' + a + ':' + b); assert.equal(S.round, 20); assert(S.timeout);
}
// 電腦試射速度（手機上不能卡）
{
  const S = SG.newMatch({ lvl: 10, seed: 4 }); SG.settle(S);
  const t0 = Date.now(); for (let i = 0; i < 5; i++) SG.aiChoose(S, 1, 10, SG.aiInv(10), SG.rng(i + 1));
  assert((Date.now() - t0) / 5 < 150, '一次思考 <150ms');
}
// 無盡：補給
{
  const run = SG.newRun(); const opts = SG.upOptions(run, SG.rng(3));
  assert.equal(opts.length, 3); assert.equal(new Set(opts.map(o => o.id)).size, 3);
  run.armor = 2; run.helmet = 3; run.scope = 2;
  for (let s = 1; s < 30; s++) for (const o of SG.upOptions(run, SG.rng(s))) assert(!['armor', 'helmet', 'scope'].includes(o.id), '滿級的不再出現');
  const S = SG.newMatch({ lvl: 0, seed: 1, player: { armor: 1, helmet: 2 } });
  assert.equal(SG.king(S, 0).max, 160, '安全帽加血');
  const front = alive(S, 0).filter(b => b.x === 90 + 6 * CELL && b.m !== 'b');
  assert(front.length && front.every(b => b.m === 'i'), '前排換鐵皮');
}
// 每日關卡：同一天同一座城
{
  const a = SG.newMatch({ lvl: 5, seed: SG.dailySeed('2026-12-14') }), b = SG.newMatch({ lvl: 5, seed: SG.dailySeed('2026-12-14') });
  assert.deepEqual(a.blocks.map(x => [x.m, x.x, x.y]), b.blocks.map(x => [x.m, x.x, x.y]));
  assert.equal(a.wind, b.wind);
}
// 頁面：排行榜只在無盡模式送、有接 pg-board
{
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert(html.includes('../pg-board.js'));
  const subs = html.match(/PGBoard\.submit\('siege'/g) || [];
  assert.equal(subs.length, 2, '無盡贏／輸各一處');
  const board = fs.readFileSync(new URL('../../pg-board.js', import.meta.url), 'utf8');
  assert(/\bsiege:\s*\{/.test(board), 'pg-board GAMES 有 siege');
  const sql = fs.readFileSync(new URL('../../_dev/supabase/pg_scores.sql', import.meta.url), 'utf8');
  assert(/\('siege',/.test(sql) && /\('siege_d',/.test(sql), 'pg_games 有 siege／siege_d');
  assert(html.includes("submitDaily('siege'"), '今日關卡送小榜');
  const js = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  new Function(js); // 語法
}
console.log('siege OK');
