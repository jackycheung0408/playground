// 夜市攤販測試：node stall/_dev/test.mjs（規則、每道菜做得完、機器人開攤、併進來的遊戲都還在）
import fs from 'fs'; import assert from 'assert'; import { createRequire } from 'module';
const T = createRequire(import.meta.url)('../core.js'), root = decodeURIComponent(new URL('../../', import.meta.url).pathname);
// 用固定手藝做完一道菜；err＝失誤率、lag＝每個動作花幾秒
function cook(it, R, err, lag, clock) {
  let g = 0; while (!it.done) { assert(g++ < 5000, it.kind + ' 做不完'); const s = T.cur(it), dt = 1 / 30; clock(dt);
    if (s.t === 'stop') { const at = (T.GOLD[0] + T.GOLD[1]) / 2 + (R() - .5) * err; let n = it.i; while (!it.done && it.i === n && it.v < at) { T.tick(it, dt); clock(dt) } if (!it.done && it.i === n) T.act(it, { tap: 1 }) }
    else if (s.t === 'hold') { const at = T.LINE + (R() - .5) * err; const n = it.i; T.act(it, { hold: true }); while (!it.done && it.i === n && it.v < at) { T.tick(it, dt); clock(dt) } if (!it.done && it.i === n) T.act(it, { hold: false }) }
    else if (s.t === 'swipe') { clock(lag); T.act(it, { swipe: R() < err * .3 ? 'x' : s.dirs[it.v] }) }
    else if (s.t === 'shake') T.act(it, { dist: 25 });
    else if (s.t === 'circle') T.act(it, { ang: .28, dt });
    else { clock(lag); T.act(it, { pick: R() < err * .3 ? 'x' : it.need[it.i].find(x => !it.got.includes(x)) }) } } }
for (const k of T.ORDER) { const it = T.newItem(k, T.rng(5)); let t = 0; cook(it, T.rng(1), 0, .3, d => t += d); assert(T.quality(it) > .99, k + ' 完美做法要滿分 ' + T.quality(it)); assert(t < 9, k + ' 太久 ' + t);
  for (const [i, n] of Object.entries(it.need)) { const s = T.FOODS[k].steps[i]; assert.equal(new Set(n).size, s.n); assert(n.every(x => s.from.includes(x))) } }
// 焦、溢出、選錯都會扣，但一定能往下做
{ const it = T.newItem('eggcake', T.rng(1)); T.act(it, { hold: true }); for (let i = 0; i < 200 && it.i === 0; i++) T.tick(it, .02); for (let i = 0; i < 400 && !it.done; i++) T.tick(it, .02); assert(it.done && T.quality(it) < .2) }
{ const it = T.newItem('bento', T.rng(1)); assert(T.act(it, { pick: '沒有這道' }).bad); assert.equal(it.got.length, 0) }
{ const it = T.newItem('apple', T.rng(1)); let bad = 0; for (let i = 0; i < 40; i++) { const r = T.act(it, { ang: .6, dt: .016 }); if (r && r.bad) bad++ } assert(bad > 0, '太快要斷') }
// 新攤位第一位客人就點它；同種子同客人
assert.deepEqual([0, 1].map(i => T.customer(9, i, 1).items[0].kind), ['eggcake', 'drink']);
for (let n = 2; n <= 10; n++) assert.equal(T.customer(9, 0, n).items[0].kind, T.openStalls(n).at(-1));
assert.deepEqual(T.customer(9, 4, 11), T.customer(9, 4, 11)); assert.equal(T.openStalls(T.DAILY_NIGHT).length, T.ORDER.length);
// 機器人開攤
function shift(seed, night, daily, err, lag) { const S = T.newShift(seed, night, daily), R = T.rng(seed ^ 77); let g = 0;
  while (!S.over) { assert(g++ < 9e4); const i = S.seats.map((c, i) => [c ? c.pat : 1e9, i]).sort((a, b) => a[0] - b[0])[0][1], c = S.seats[i];
    if (!c) { T.step(S, .1); continue }
    T.step(S, lag); for (const it of c.items) cook(it, R, err, lag, d => T.step(S, d)); if (S.seats[i] === c && !S.over) T.serve(S, i) }
  return S }
const avg = (f, n = 12) => { let s = 0; for (let i = 0; i < n; i++) s += f(i * 97 + 3); return s / n };
const rows = []; for (const [name, err, lag] of [['新手', .5, .9], ['普通', .25, .5], ['高手', .08, .28]]) {
  const m = []; for (let n = 1; n <= 14; n++) m.push(Math.round(avg(s => shift(s, n, false, err, lag).money)));
  const pass = avg(s => { let n = 1; while (n < 60 && shift(s + n, n, false, err, lag).money >= T.target(n)) n++; return n - 1 }), d = Math.round(avg(s => shift(s, T.DAILY_NIGHT, true, err, lag).money)); rows.push({ name, pass, d }); console.log(name, '每晚營收', m.join(' '), '｜平均過', pass.toFixed(1), '晚｜今日挑戰', d) }
console.log('目標', Array.from({ length: 14 }, (_, i) => T.target(i + 1)).join(' '));
assert(rows[0].pass >= 1 && rows[0].pass < rows[1].pass && rows[1].pass < rows[2].pass && rows[2].pass < 59, '難度要分得出高低'); assert(T.validDaily(rows[2].d));
// 併進來的遊戲：資料夾還在、首頁不再單獨列、可以從這款進去
const games = JSON.parse(fs.readFileSync(root + 'games.json', 'utf8')), me = games.find(g => g.id === 'stall'); assert(me && !me.in);
const olds = [...T.ORDER.map(k => T.FOODS[k].old).filter(Boolean), ...T.OLD.map(x => x[0])]; for (const o of olds) { assert(fs.existsSync(root + o + '/index.html'), o); assert.equal(games.find(g => g.id === o).in, 'stall', o + ' 要標 in:stall'); assert((me.kw + me.desc).includes(games.find(g => g.id === o).name), '搜尋找不到 ' + o) }
assert.deepEqual(games.filter(g => g.in === 'stall').map(g => g.id).sort(), olds.sort()); assert(!games.some(g => !g.in && g.cat.includes('美食')));
const app = fs.readFileSync(root + 'stall/app.js', 'utf8'); for (const s of [".submit('stall'", ".submitDaily('stall'"]) assert(app.includes(s), s);
console.log('夜市攤販：✅ 全部通過');
