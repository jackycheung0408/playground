// node estate/_dev/online.test.mjs：連線房間規則（座位、回答驗證、離開接手、狀態傳送、整局跑得完）
import assert from 'assert'; import '../core.js'; import '../local.js'; import '../duel.js'; globalThis.ESLocal = null; import '../online.js';
const E = globalThis.ES, O = globalThis.ESOnline;
const two = () => E.newGame({ seed: 4, size: 100, map: 'tw', seats: O.seats([{ nick: '阿明' }, { nick: '阿明' }]) });
{ const s = two(); assert.deepEqual(s.pl.map(p => p.n), ['阿明', '阿明2', '珍珠妹', '胖老闆']); assert.deepEqual(s.pl.map(p => p.ai), [null, null, 'safe', 'card']); assert(s.online && s.map === 'tw'); assert.equal(O.seats([{ nick: '一二三四五六七八' }])[0].n, '一二三四五六') }
// 只收「輪到他、回答現在這一題」的答案
{ const s = two(); assert(!O.accept(E, s, 1, 5, { qn: 5, a: null }), '還沒輪到'); s.cur = 1; assert(!O.accept(E, s, 1, 5, { qn: 4, a: null }), '舊題號'); assert(O.accept(E, s, 1, 5, { qn: 5, a: null })); assert.equal(s.ph, 'move') }
// 離開→電腦接手、回來→還他；想太久代答一題後還是真人
{ const s = two(); s.cur = 1; assert(O.takeover(s, 1) && s.pl[1].ai); assert(E.tick(s)); assert(O.giveBack(s, 1) && !s.pl[1].ai); s.q = { k: 'pre' }; s.ph = 'pre'; assert(O.auto(E, s)); assert.equal(s.pl[1].ai, null); assert.equal(s.ph, 'move') }
// 房主破產但還有真人 → 繼續；真人全倒 → 結束
{ const s = two(); s.gods = []; s.tiles[2] = { o: 2, lv: 5 }; s.pl[0].cash = 100; s.pl[0].bank = 0; s.pl[0].items = []; s.pl[0].fix = 2; E.answer(s, null); while (s.ph === 'move') E.tick(s); assert(!s.pl[0].alive && !s.over);
  E.tick(s); assert.equal(s.cur, 1); s.tiles[s.pl[1].pos + 2] = { o: 2, lv: 5 }; s.pl[1].cash = 100; s.pl[1].bank = 0; s.pl[1].fix = 2; E.answer(s, null); while (s.ph === 'move') E.tick(s); assert(s.over); assert.equal(E.score(s), null) }
// 傳送：不帶亂數、事件清掉、大小在廣播限制內
{ const s = two(), p = O.pack(s); assert.equal(p.rs, 0); assert.equal(p.ev.length, 0); assert(s.rs !== 0); assert(JSON.stringify(p).length < 2e4) }
// 回到上一場：30 分鐘內、房主要有整局資料
{ const r = { code: 'ABCD', me: 'x', at: 1e6 }; assert(O.usable(r, 1e6 + 60e3)); assert(!O.usable(r, 1e6 + 13 * 3600e3)); assert(!O.usable({ ...r, host: true }, 1e6)); assert(O.usable({ ...r, host: true, s: '{}' }, 1e6)); assert(!O.usable(null, 0)) }
// 房主存檔讀回來還是連線局
{ const s = two(); s.seatIds = ['a', 'b']; const t = E.load(E.save(s)); assert(t.online && t.rs === s.rs); assert.deepEqual(t.seatIds, ['a', 'b']) }
{ assert(O.usable({ code: 'ABCD', me: 'x', host: true, lobby: true, at: 0 }, 1000)) }
// 房主的開局設定：錢、卡片、物價
{ const s = E.newGame({ seed: 6, seats: O.seats([{ nick: 'a' }, { nick: 'b' }]), money: 2, cards: 4, infl: 0 }); assert.equal(s.pl[0].cash, E.START_CASH * 2); assert.equal(s.pl[1].items.length, 4); assert.equal(s.infl, 0) }
// 暫停中不收答案
{ const s = two(); s.cur = 1; s.hold = 'a'; assert(!O.accept(E, s, 1, 1, { qn: 1, a: null })); s.hold = ''; assert(O.accept(E, s, 1, 1, { qn: 1, a: null })) }
// 換房主順位與任期
{ const ids = ['h', 'a', 'b']; assert.equal(O.waitFor(ids, 'h', 'a'), O.SILENT); assert(O.waitFor(ids, 'h', 'b') > O.waitFor(ids, 'h', 'a')); assert.equal(O.waitFor(ids, 'h', 'x'), Infinity)
  assert(O.newer(1, 'z', 0, 'a')); assert(!O.newer(0, 'a', 1, 'z')); assert(O.newer(1, 'a', 1, 'b')); assert(!O.newer(1, 'c', 1, 'b')) }
// 30 局全員代打跑得完
// 房間可選電腦人數：兩個真人、不要電腦＝只有兩家
{ const s = E.newGame({ seed: 5, seats: O.seats([{ nick: 'a' }, { nick: 'b' }]), foes: 1 }); assert.deepEqual(s.pl.map(p => p.alive), [true, true]); let i = 0; while (!s.over && i++ < 2e5) { if (!E.tick(s) && !O.auto(E, s)) break; s.ev = [] } assert(s.over) }
// 客人被挑戰：只有他能回答；想太久就代答
{ const s = E.newGame({ seed: 4, rounds: 30, seats: O.seats([{ nick: 'a' }, { nick: 'b' }]) }); s.q = { k: 'pre' }; s.ph = 'pre'; s.cur = 0
  assert(E.duel(s, 0, 1, 'fist', 2)); assert.equal(O.accept(E, s, 0, 1, { qn: 1, a: 0 }), false); assert.equal(O.accept(E, s, 1, 1, { qn: 1, a: 0 }), true); assert.equal(s.q.k, 'pre')
  s.day++; assert(E.duel(s, 0, 1, 'rps', 0)); assert(O.auto(E, s)); assert.equal(s.q.k, 'pre') }
// 8 人滿桌：跑得完、每個人都輪得到
{ const s = E.newGame({ seed: 12, rounds: 30, seats: O.seats([{ nick: 'a' }, { nick: 'b' }]), foes: 7 }); assert.equal(s.pl.length, 8); assert.equal(new Set(s.pl.map(p => p.n)).size, 8); const seen = new Set(); let i = 0; while (!s.over && i++ < 2e5) { seen.add(s.cur); if (!E.tick(s) && !O.auto(E, s)) break; s.ev = [] } assert(s.over); assert.equal(seen.size, 8) }
for (let k = 0; k < 30; k++) { const s = E.newGame({ seed: 70 + k, rounds: 30, seats: O.seats([{ nick: 'a' }, { nick: 'b' }, { nick: 'c' }]) }); let i = 0; while (!s.over && i++ < 2e5) { if (!E.tick(s) && !O.auto(E, s)) break; s.ev = [] } assert(s.over, '卡住 ' + k) }
console.log('estate online ok');
