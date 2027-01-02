// node estate/_dev/test.mjs：規則＋機器人（亂玩／認真玩各 120 局）＋200 局不卡死、錢對得起來
import assert from 'assert'; import '../core.js'; import '../maps.js'; import '../local.js'; import '../duel.js'; const E = globalThis.ES;
// 小地圖：人數決定大小，七張圖都要縮得出來、存讀正常
for (const id of Object.keys(E.MAPS)) for (const [foes, size] of [[1, 60], [3, 80], [7, 100]]) { const s = E.newGame({ seed: 3, map: id, foes }); assert.equal(s.size, size); assert.equal(E.TILES.length, size, id); assert.equal(E.PATH.length, size, id); assert.equal(new Set(E.POS.map(String)).size, size, id + size + ' 路重疊'); assert(E.PLOT.every((p, i) => E.TILES[i][0] !== 'land' || p), id + size + ' 地沒位置'); assert.equal(s.tiles.length, size); for (const g of Object.keys(E.GROUP)) assert(E.TILES.filter(t => t[2] === g).length >= 2, id + size + g); E.use('tw'); E.load(E.save(s)); assert.equal(E.TILES.length, size) }
E.use('tw');
// 地圖：100 格、繞一圈回到起點、不重疊
{ assert.equal(E.PATH.length, E.N); let x = 0, y = 0; for (const c of E.PATH) { x += c === 'R' ? 1 : c === 'L' ? -1 : 0; y += c === 'D' ? 1 : c === 'U' ? -1 : 0 } assert(x === 0 && y === 0); assert.equal(new Set(E.POS.map(p => p + '')).size, E.N) }
// 每張地圖：格數、地名不重複、路線是一圈、房子位置不壓到路或別塊地、存檔記得地圖、跑得完
const SIZES = '6,4,5,5,4,5,4,5,4,4,4,5,6', TYPES = E.TILES.map(t => t[0] + (t[2] || '')).join();
assert.deepEqual(Object.keys(E.MAPS), ['tw', 'taipei', 'newtaipei', 'taoyuan', 'taichung', 'tainan', 'kaohsiung']);
for (const id of Object.keys(E.MAPS)) {
  const M = E.MAPS[id]; assert.equal(M.g.map(g => g[1].length).join(), SIZES, id + ' 路段格數');
  const s = E.newGame({ seed: 2, map: id, me: 'smart', size: 100 }); assert.equal(E.map, id);
  assert.equal(E.TILES.map(t => t[0] + (t[2] || '')).join(), TYPES);
  const names = E.TILES.filter(t => t[0] === 'land').map(t => t[1]); assert.equal(new Set(names).size, 61, id + ' 地名重複：' + names.filter((n, i) => names.indexOf(n) !== i)); assert(names.every(n => n && n.length <= 7), id + ' 地名太長');
  assert.equal(E.PATH.length, E.N, id); let x = 0, y = 0; for (const c of E.PATH) { x += c === 'R' ? 1 : c === 'L' ? -1 : 0; y += c === 'D' ? 1 : c === 'U' ? -1 : 0 } assert(x === 0 && y === 0, id + ' 沒繞回起點');
  const road = new Set(E.POS.map(String)); assert.equal(road.size, E.N, id + ' 路重疊');
  const plots = E.PLOT.filter(Boolean).map(String); assert.equal(plots.length, 61); assert.equal(new Set(plots).size, 61, id + ' 房子重疊'); assert(plots.every(p => !road.has(p)), id + ' 房子壓到路');
  for (let i = 0; i < 400; i++) { if (!E.tick(s)) E.ai(s); s.ev = [] } const t = E.save(s); E.use(id === 'tw' ? 'taipei' : 'tw'); const b = E.load(t); assert.equal(b.map, id); assert.equal(E.map, id);
  let i = 0; while (!b.over && i++ < 2e5) { if (!E.tick(b)) E.ai(b); b.ev = [] } assert(b.over, id + ' 卡住');
}
// 舊存檔沒有 map＝全台灣
{ const s = E.newGame({ seed: 4, size: 100 }); delete s.map; delete s.size; E.use('taipei'); assert.equal(E.load(E.save(s)).map, 'tw'); assert.equal(E.TILES[1][1], '信義'); assert.equal(E.GROUP.tp[0], '台北') }
E.use('tw');
// 單步測試先關掉隨機的在地事件，模擬對局時再打開
const LOCAL = globalThis.ESLocal; globalThis.ESLocal = null;
const money = s => s.pl.reduce((a, p) => a + p.cash + p.bank, 0), start = 4 * (E.START_CASH + E.START_BANK), ok = s => assert.equal(money(s), start + s.mint - s.burn);
// 開局 2 張卡、路上的卡走過就撿（手滿不撿）
{ const s = E.newGame({ size: 100, seed: 5 }); assert(s.pl.every(p => p.items.length === 2)); assert.equal(s.drops.length, 5); s.gods = []; s.drops = [{ i: 1, k: 'tax' }]; s.pl[0].fix = 2; E.answer(s, null); E.tick(s); assert(s.pl[0].items.includes('tax')); assert.equal(s.drops.length, 0) }
// 過路費：同路段連在一起要加總
{ const s = E.newGame({ size: 100, seed: 3 }); s.tiles[1].o = 1; s.tiles[2].o = 1; s.tiles[3].o = 2; assert.equal(E.toll(s, 1), E.toll1(s, 1) + E.toll1(s, 2)); assert.equal(E.toll(s, 3), E.toll1(s, 3)); s.tiles[2].lv = 3; assert(E.toll1(s, 2) > E.toll1(s, 1) * 5) }
// 買地、加蓋、付過路費、破產
{ const s = E.newGame({ size: 100, seed: 5 }); s.q = null; s.pl[0].pos = 0; s.pl[0].fix = 2; s.q = { k: 'pre' }; E.answer(s, null); while (s.ph === 'move') E.tick(s); assert.equal(s.pl[0].pos, 2); assert.equal(s.q.k, 'buy'); E.answer(s, true); assert.equal(s.tiles[2].o, 0); ok(s) }
{ const s = E.newGame({ size: 100, seed: 5 }); s.tiles[2] = { o: 1, lv: 5 }; s.burn += s.pl[0].cash + s.pl[0].bank - 100; s.pl[0].cash = 100; s.pl[0].bank = 0; s.pl[0].fix = 2; s.pl[0].items = []; E.answer(s, null); while (s.ph === 'move') E.tick(s); assert(!s.pl[0].alive && s.over); ok(s) }
// 卡片：遙控骰子、免費通行、均富
{ const s = E.newGame({ size: 100, seed: 7 }); s.gods = []; s.pl[0].items = ['dice', 'free']; s.tiles[5] = { o: 2, lv: 2 }; E.answer(s, { use: 'dice', arg: 5 }); E.answer(s, null); while (s.ph === 'move') E.tick(s); assert.equal(s.pl[0].pos, 5); assert.equal(s.pl[0].items.length, 0); assert.equal(s.pl[0].cash, E.START_CASH); ok(s) }
{ const s = E.newGame({ size: 100, seed: 7 }); s.pl[0].items = ['avg']; s.burn += s.pl[1].cash - 1000; s.pl[1].cash = 1000; E.answer(s, { use: 'avg' }); assert(s.pl.every(p => p.cash === s.pl[0].cash)); ok(s) }
// 神明：窮神付錢加倍、財神免過路費
{ const s = E.newGame({ size: 100, seed: 9 }); s.gods = []; s.pl[0].god = 'cai'; s.pl[0].gd = 3; s.tiles[4 + 1] = { o: 1, lv: 3 }; s.pl[0].fix = 5; E.answer(s, null); while (s.ph === 'move') E.tick(s); assert.equal(s.pl[0].cash, E.START_CASH) }
// 存檔後接著玩結果一樣
function play(seed, me, n = 1e5) { const s = E.newGame({ seed, me, rounds: 30 }); let i = 0; while (!s.over && i++ < n) { if (!E.tick(s)) E.ai(s); s.ev = [] } return s }
{ const a = play(11, 'smart', 300), b = E.load(E.save(a)); while (!a.over) { if (!E.tick(a)) E.ai(a); a.ev = [] } while (!b.over) { if (!E.tick(b)) E.ai(b); b.ev = [] } assert.deepEqual(E.rank(a), E.rank(b)) }
// 在地事件：每張地圖都有不少地點對得到，錢對得起來
globalThis.ESLocal = LOCAL; for (const id of Object.keys(E.MAPS)) { E.use(id); const n = E.TILES.filter(t => t[0] === 'land' && LOCAL.some(e => e[0].test(t[1]))).length; assert(n >= 20, id + ' 在地事件太少：' + n) } E.use('tw');
// 挑戰：一天一次、每種玩法都跑得完、錢對得起來
{ for (let k = 0; k < 300; k++) { const s = E.newGame({ size: 100, seed: 900 + k }), m = money(s) - s.mint + s.burn, g = Object.keys(globalThis.ESDuel.GAMES)[k % Object.keys(globalThis.ESDuel.GAMES).length]; s.q = { k: 'pre' }; E.answer(s, { duel: { q: 1 + k % 3, game: g, pick: k % 3 } }); let n = 0; while (s.q && s.q.k === 'reply') { assert(n++ < 40, '挑戰停不下來'); E.answer(s, (k + n) % 3) } assert(s.log.some(l => l.includes(globalThis.ESDuel.GAMES[g][0]))); assert(!E.canDuel(s, 0)); assert.equal(money(s) - s.mint + s.burn, m) } }
// 剪刀石頭布輸贏：石頭贏剪刀、布贏石頭、剪刀贏布
{ const BEAT = { 石頭: '剪刀', 布: '石頭', 剪刀: '布' }; for (let k = 0; k < 120; k++) { const s = E.newGame({ size: 100, seed: 40 + k }); s.q = { k: 'pre' }; E.answer(s, { duel: { q: 1, game: 'rps', pick: k % 3 } }); const t = s.log.find(l => l.includes('剪刀石頭布：')), m = t.match(/你出(剪刀|石頭|布)、旺伯出(剪刀|石頭|布)/); assert(m, t); if (m[1] === m[2]) assert(t.includes('平手'), t); else assert(t.includes(BEAT[m[1]] === m[2] ? '你贏' : '旺伯贏'), t) } }
// 開局選項：對手少、錢加倍、物價不漲；自訂不上榜，預設照舊
{ const s = E.newGame({ size: 100, seed: 8, foes: 1, money: 2, cards: 0, infl: 0 }); assert.equal(s.pl.filter(p => p.alive).length, 2); assert.equal(s.pl[0].cash, E.START_CASH * 2); assert.equal(s.pl[0].items.length, 0); let i = 0; s.pl[0].ai = 'smart'; while (!s.over && i++ < 2e5) { if (!E.tick(s)) E.ai(s); s.ev = [] } assert(s.over); assert.equal(s.idx >= 1, true); assert.equal(E.score(s), null); assert(!E.newGame({ size: 100, seed: 8 }).custom) }
// 股票與合併：錢對得起來、賣得回來、身價算得到、換主人大樓失效
{ const s = E.newGame({ size: 100, seed: 4 }), m = money(s) - s.mint + s.burn, v = E.assets(s, 0); s.q = { k: 'pre' }; E.answer(s, { stock: { k: 1, n: 5 } }); assert.equal(E.shares(s.pl[0])[1], 5); assert.equal(E.assets(s, 0), v); E.answer(s, { stock: { k: 1, n: -9 } }); assert.equal(E.shares(s.pl[0])[1], 0); assert.equal(money(s) - s.mint + s.burn, m)
  const [a, b] = [1, 2]; s.tiles[a] = { o: 0, lv: 1 }; s.tiles[b] = { o: 0, lv: 1 }; const t0 = E.toll(s, a); E.answer(s, { merge: { i: a, kind: 'mall' } }); assert.equal(E.big(s, a), 'mall'); assert(E.toll(s, a) > t0 * 1.5); assert.equal(E.mergeOpts(s, 0).length, 0); s.tiles[b].o = 1; assert.equal(E.big(s, a), null) }
// 派出所／醫院：陷害卡把人送進去，停兩天、期間收不到過路費，之後照常
{ const s = E.newGame({ size: 100, seed: 3 }); assert.equal(E.TILES.filter(t => t[0] === 'jail').length, 2); assert.equal(E.TILES.filter(t => t[0] === 'clinic').length, 2)
  s.q = { k: 'pre' }; s.pl[0].items = ['frame']; s.pl[2].cash += 9999; assert(E.useCard(s, 'frame')); assert.equal(s.pl[2].at, 'jail'); assert.equal(s.pl[2].skip, 2); assert.equal(E.TILES[s.pl[2].pos][0], 'jail') }
// 狹路相逢 12 種都分得出結果
for (const g of ['rps', 'look', 'fist', 'dice', 'coin', 'odd', 'hand', 'palm', 'card', 'wheel', 'red', 'ghost']) { const s = E.newGame({ size: 100, seed: 77 }); s.gods = []; s.q = { k: 'reply', who: 0, game: g, first: 1, back: { k: 'pre' } }; E.answer(s, 0); let n = 0; while (s.q && s.q.k === 'reply') { assert(n++ < 40); E.answer(s, n % 2) } assert(s.ev.some(e => e.k === 'duel' && e.game === g && e.d), g); ok(s) }
// 黑白切：先猜拳再指方向，沒中就重來，比到分出勝負
{ let multi = 0; for (let k = 0; k < 60; k++) { const s = E.newGame({ size: 100, seed: 300 + k }); s.gods = []; s.q = { k: 'pre' }; s.ph = 'pre'; E.duel(s, 0, 1, 'look', 1); const seen = []; let n = 0
  while (s.q && s.q.k === 'reply') { assert(n++ < 40); seen.push(s.q.lk.st); E.answer(s, n % 3) } const e = s.ev.filter(x => x.k === 'duel').pop(); assert(e && (e.win === 0 || e.win === 1)); assert.equal(s.q.k, 'pre'); if (seen.filter(x => x === 'dir').length > 1) multi++ } assert(multi > 10, '黑白切沒有重來') }
// 狹路相逢：不用按，回合開始自己遇上
{ let hit = 0; for (let k = 0; k < 40; k++) { const s = E.newGame({ seed: 500 + k, me: 'smart' }); let i = 0; while (!s.over && i++ < 400) { if (!E.tick(s)) E.ai(s); s.ev = [] } if (s.log.some(l => l.includes('找'))) hit++ } assert(hit > 20, '沒有隨機挑戰 ' + hit)
  const s = E.newGame({ seed: 9 }); s.q = { k: 'reply', who: 0, game: 'rps', first: 1, back: { k: 'pre' } }; E.answer(s, 0); assert.equal(s.q.k, 'pre'); assert(s.pl[0].duel) }
// 挑戰：被挑戰的是真人就由他自己選（電腦找他也一樣），想太久才隨機
{ const s = E.newGame({ size: 100, seed: 5 }); s.q = { k: 'pre' }; s.ph = 'pre'; s.cur = 1; s.pl[0].ai = null
  assert(E.duel(s, 1, 0, 'rps', 1)); assert.equal(s.q.k, 'reply'); assert.equal(E.actor(s), 0); assert.equal(E.tick(s), false)
  E.answer(s, 2); assert.equal(s.q.k, 'pre'); const e = s.ev.filter(x => x.k === 'duel').pop(); assert.equal(e.win, 0); assert.deepEqual(e.show, { a: 1, b: 2 }) }
// 神明：附身當下的效果、土地公拿走別人的地、衰神不能買、福神擋坐牢
{ const s = E.newGame({ size: 100, seed: 8 }); s.gods = []; s.q = { k: 'pre' }; s.pl[0].items = ['god']; const before = s.pl[0].cash + s.pl[0].items.length; assert(E.useCard(s, 'god')); assert.equal(s.pl[0].gd, 3); assert(s.pl[0].god === 'cai' ? s.pl[0].cash > 21000 : true)
  const go = god => { const t = E.newGame({ size: 100, seed: 8 }); t.gods = []; t.drops = []; t.pl[0].god = god; t.pl[0].gd = 3; t.tiles[2] = { o: 1, lv: 2 }; t.pl[0].fix = 2; E.answer(t, null); while (t.ph === 'move') E.tick(t); return t }
  assert.equal(go('tu').tiles[2].o, 0) }
// 骰子：兩人各擲兩顆，大的贏
for (let k = 0; k < 40; k++) { const s = E.newGame({ size: 100, seed: 100 + k }); s.gods = []; s.q = { k: 'pre' }; s.ph = 'pre'; E.duel(s, 0, 1, 'dice', 0); const e = s.ev.filter(x => x.k === 'duel').pop(), x = e.show.a[0] + e.show.a[1], y = e.show.b[0] + e.show.b[1]; assert.equal(e.win, x === y ? undefined : x > y ? 0 : 1) }
// 銀行：買地只收現金、股票只用存款
{ const s = E.newGame({ size: 100, seed: 8 }); s.gods = []; s.drops = []; s.pl[0].cash = 0; s.pl[0].bank = 90000; s.pl[0].fix = 2; E.answer(s, null); while (s.ph === 'move') E.tick(s); assert.notEqual(s.q && s.q.k, 'buy')
  const t = E.newGame({ size: 100, seed: 8 }); const c = t.pl[0].cash; assert(E.trade(t, 0, 0, 2)); assert.equal(t.pl[0].cash, c); assert(t.pl[0].bank < 14000); assert(E.trade(t, 0, 0, -2)); assert.equal(t.pl[0].cash, c); t.pl[0].bank = 0; assert.equal(E.trade(t, 0, 0, 1), false) }
// 過路費先扣存款，現金留著
{ const s = E.newGame({ size: 100, seed: 8 }); s.gods = []; s.drops = []; s.tiles[2] = { o: 1, lv: 1 }; s.pl[0].items = []; const c = s.pl[0].cash, b = s.pl[0].bank; s.pl[0].fix = 2; E.answer(s, null); while (s.ph === 'move') E.tick(s); assert(s.pl[0].bank < b); assert(s.pl[0].cash >= c, s.log.join()) }
// 200 局：不卡死、錢對得起來（含打到剩一人）
let steps = 0; for (let k = 0; k < 200; k++) { const s = E.newGame({ seed: 1000 + k, me: k % 2 ? 'rand' : 'smart', rounds: k % 4 === 0 ? 0 : 30 }); let i = 0; while (!s.over && i++ < 2e5) { if (!E.tick(s)) E.ai(s); s.ev = []; if (i % 50 === 0) ok(s) } assert(s.over, '卡住 ' + k); ok(s); steps += i }
// 難度：亂玩約兩成拿第一、認真玩四成以上
const rate = me => { let w = 0, sc = []; for (let k = 0; k < 600; k++) { const s = play(5000 + k, me); if (s.rank[0] === 0) w++; sc.push(E.score(s) || 0) } sc.sort((a, b) => a - b); return [w / 600, sc[300], sc[599]] };
const r0 = rate('rand'), r1 = rate('smart'); console.log(`estate：亂玩 第一 ${(r0[0] * 100).toFixed(0)}%、分數中位 ${r0[1]}、最高 ${r0[2]}｜認真 第一 ${(r1[0] * 100).toFixed(0)}%、中位 ${r1[1]}、最高 ${r1[2]}｜200 局 ${steps} 步`);
assert(r0[0] >= .17 && r0[0] <= .3, '亂玩勝率'); assert(r1[0] >= .4, '認真勝率'); assert(r1[2] <= 4000); console.log('estate ok');
// 經過起點可挑一塊地加蓋：付錢、升一層；不蓋就照走
{ const s = E.newGame({ size: 100, seed: 5 }); s.gods = []; s.tiles[1].o = 0; s.q = { k: 'pre' }; s.pl[0].pos = E.N - 1; s.pl[0].fix = 4; E.answer(s, null); E.tick(s); assert.equal(s.q.k, 'lap'); const c = s.pl[0].cash; E.answer(s, 1); assert.equal(s.tiles[1].lv, 1); assert.equal(s.pl[0].cash, c - E.upCost(s, 1)); ok0(s) }
function ok0(s) { while (s.ph === 'move') E.tick(s); assert.equal(s.pl[0].pos, 3) }
await import('./ring.test.mjs');
await import('./online.test.mjs');
