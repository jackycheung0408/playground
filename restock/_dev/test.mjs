// node restock/_dev/test.mjs
import { createRequire } from 'module';
const R = createRequire(import.meta.url)('../core.js');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('✗', m) } };
// 每日可重現
ok(JSON.stringify(R.newGame('2026-12-13').queue) === JSON.stringify(R.newGame('2026-12-13').queue), '每日可重現');
ok(JSON.stringify(R.newGame('a').queue) !== JSON.stringify(R.newGame('b').queue), '不同天不同');
for (let s = 0; s < 200; s++) {
  const g = R.newGame('t' + s);
  g.lanes.forEach(L => ok(R.sorted(L) && L.length <= R.CAP, '初始貨架排好'));
  ok(g.queue.some(i => i.d < 0) && g.queue.some(i => i.d > 0), '有過期也有新鮮');
}
// 規則
{ const g = R.newGame('x'); g.queue[0] = { p: 0, d: -1 }; ok(R.place(g, 0, 0).r === 'expired', '過期不能上架'); }
{ const g = R.newGame('x'); g.queue[0] = { p: 1, d: 3 }; ok(R.place(g, 0, 0).r === 'wrong', '價標不對'); }
{ const g = R.newGame('x'); g.lanes[0] = [{ p: 0, d: 2 }]; g.queue[0] = { p: 0, d: 5 }; ok(R.place(g, 0, 0).r === 'order', '新的放前面不行'); ok(R.place(g, 0, 1).r === 'ok', '放後面可以'); }
{ const g = R.newGame('x'); g.queue[0] = { p: 0, d: 3 }; ok(R.trash(g).r === 'waste', '新鮮丟掉扣分'); g.queue[1] = { p: 0, d: -2 }; ok(R.trash(g).r === 'trash', '過期丟掉加分'); }
{ const g = R.newGame('x'); g.lanes[0] = [1, 2, 3, 4].map(d => ({ p: 0, d })); g.queue[0] = { p: 0, d: 9 }; ok(R.place(g, 0, 4).r === 'full', '滿了'); }
// 完美機器人：每 0.8 秒做一件事，分數合理且上榜範圍內
const bot = seed => { const g = R.newGame(seed); while (!R.over(g)) { R.tick(g, 0.8); const it = R.cur(g); if (it.d < 0) R.trash(g); else { const r = R.place(g, it.p, R.bestPos(g, it.p)); if (r.r === 'full') { } } } return g };
for (let s = 0; s < 50; s++) { const g = bot('b' + s); ok(g.score > 300 && R.validScore(g.score) && g.stats.bad === 0, '機器人 ' + g.score + ' bad ' + g.stats.bad); }
// 亂玩不會壞
for (let s = 0; s < 50; s++) { const g = R.newGame('r' + s); while (!R.over(g)) { R.tick(g, 0.3); Math.random() < .2 ? R.trash(g) : R.place(g, Math.floor(Math.random() * 6), Math.floor(Math.random() * 5)) } ok(R.validScore(g.score), '亂玩分數範圍') }
// 下班人潮：最後 20 秒客人兩倍快
{ const g = R.newGame('rush'); let a = 0, b = 0; while (!R.over(g)) { const n = R.tick(g, 0.1).length; g.t < R.RUSH ? a += n : b += n; g.queue[g.qi] = { p: 0, d: -1 } } ok(b > a * 0.6 && R.rush({ t: 45 }) && !R.rush({ t: 30 }), '人潮變快 ' + a + '/' + b); ok(R.verdict(g).name, '有評語'); }
console.log(bad ? `restock 測試失敗 ${bad}` : 'restock 測試通過'); process.exit(bad ? 1 : 0);
