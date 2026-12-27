// 星座命盤：node astro/_dev/test.mjs
import fs from 'fs'; import vm from 'vm'; import assert from 'assert'; import { fileURLToPath } from 'url';
const D = fileURLToPath(new URL('../', import.meta.url)), w = { Intl, Date, Math }; w.window = w; w.self = w; vm.createContext(w);
for (const f of ['astronomy.js', 'core.js', 'text.js', 'places.js']) vm.runInContext(fs.readFileSync(D + f, 'utf8'), w);
const A = w.ASTRO, T = w.ASTRO_TEXT, P = w.ASTRO_PLACES;
const near = (got, want, tol, msg) => assert(Math.abs(A.diff(got, want)) <= tol, `${msg}：算出 ${got.toFixed(3)}，應為 ${want}`);

// 已知日期對答案（星曆表公開值；黃經度數，0＝牡羊 0°）
// J2000：2000-01-01 12:00 UT
const J = Date.UTC(2000, 0, 1, 12), J2000 = { sun: 280.37, moon: 223.32, mercury: 271.89, venus: 241.57, mars: 327.96, jupiter: 25.25, saturn: 40.40, uranus: 314.81, neptune: 303.19, pluto: 251.45 };
for (const [k, v] of Object.entries(J2000)) near(A.longitude(k, J), v, .05, 'J2000 ' + k);
near(A.longitude('sun', Date.UTC(2000, 2, 20, 7, 35)), 0, .02, '2000 春分');
near(A.longitude('sun', Date.UTC(2024, 5, 20, 20, 51)), 90, .02, '2024 夏至');
near(A.longitude('jupiter', Date.UTC(2020, 11, 21, 18)), 300.48, .1, '2020 木土大合相（水瓶 0°29′）');
near(A.longitude('saturn', Date.UTC(2020, 11, 21, 18)), 300.48, .1, '2020 木土大合相');
{ const t = Date.UTC(2024, 3, 8, 18, 17); near(A.longitude('sun', t), 19.40, .05, '2024 日全食'); near(A.longitude('moon', t), 19.40, .1, '2024 日全食：日月同度') }

// 時區：台灣的日光節約要算到
assert.equal(A.toUtc(1975, 7, 1, 12, 0, 'Asia/Taipei').offset, 540, '1975 夏天是 UTC+9');
assert.equal(A.toUtc(1990, 7, 1, 12, 0, 'Asia/Taipei').offset, 480);
assert.equal(A.toUtc(1990, 7, 1, 12, 0, 'America/New_York').offset, -240);
assert.equal(A.toUtc(1990, 1, 1, 12, 0, 8).ms, Date.UTC(1990, 0, 1, 4));

// 上升：日出時上升≈太陽；天頂：太陽過中天時天頂≈太陽
for (const [lat, lon] of [[25.04, 121.56], [51.5, -0.13], [-33.9, 151.2]]) for (const mon of [0, 3, 6, 9]) {
  const obs = new w.Astronomy.Observer(lat, lon, 0), start = w.Astronomy.MakeTime(new Date(Date.UTC(2001, mon, 10)));
  const rise = w.Astronomy.SearchAltitude('Sun', obs, 1, start, 2, 0).date.getTime(), noon = w.Astronomy.SearchHourAngle('Sun', obs, 0, start).time.date.getTime();
  const eps = A.obliquity(rise);
  near(A.ascMc(A.ramcOf(rise, lon), lat, eps).asc, A.longitude('sun', rise), .3, `日出上升 ${lat} ${mon + 1} 月`);
  near(A.ascMc(A.ramcOf(noon, lon), lat, eps).mc, A.longitude('sun', noon), .3, `正午天頂 ${lat} ${mon + 1} 月`);
}
// 宮位：順時針不交錯、對宮差 180°；高緯改整宮
for (const lat of [-60, -25, 0, 25, 51, 65, 70]) for (let ramc = 0; ramc < 360; ramc += 17) {
  const h = A.houses(ramc, lat, 23.44); assert.equal(h.system, Math.abs(lat) > 66 ? 'whole' : 'placidus');
  let sum = 0; for (let i = 0; i < 12; i++) { const s = A.norm(h.cusps[(i + 1) % 12] - h.cusps[i]); assert(s > 0 && s < 180, `宮位交錯 lat ${lat} ramc ${ramc}`); sum += s; near(h.cusps[(i + 6) % 12], h.cusps[i] + 180, .001, '對宮') }
  near(sum, 0, .001, '繞一圈');
  if (lat <= 66) near(h.cusps[0], h.asc, .001, '一宮頭＝上升');
  for (let l = 0; l < 360; l += 13) { const n = A.houseOf(l, h.cusps); assert(n >= 1 && n <= 12) }
}
// 整張命盤
const c = A.chart({ date: '1990-08-15', time: '14:30', lat: 25.04, lon: 121.56, tz: 'Asia/Taipei' });
assert.equal(c.utc, Date.UTC(1990, 7, 15, 6, 30));
assert.deepEqual([c.planets.sun.sign, c.planets.moon.sign, A.signOf(c.houses.asc)], [4, 2, 8], '太陽獅子、月亮雙子、上升射手');
assert(c.planets.saturn.retro && !c.planets.sun.retro);
assert.equal(c.elements.reduce((a, b) => a + b), 8);
// 不知道時間：沒有上升和宮位、月亮不列相位、換星座日要標出來
const u = A.chart({ date: '1988-04-20', time: '', lat: 25.04, lon: 121.56, tz: 'Asia/Taipei' });
assert(!u.timeKnown && u.houses === null && !u.planets.sun.house);
assert.deepEqual([...u.planets.sun.maybe], [0, 1]);
assert(!u.aspects.some(a => a.a === 'moon' || a.b === 'moon'));

// 文字與地點齊全
for (const k of ['SUN', 'MOON', 'ASC', 'MERCURY', 'VENUS', 'MARS', 'JUPITER', 'SATURN', 'SIGNS', 'GLYPH', 'HOUSE']) { assert.equal(T[k].length, 12, k); assert.equal(new Set(T[k].map(String)).size, 12, k + ' 有重複') }
for (const k of A.BODIES) assert(T.PLANETS[k] && T.THEME[k], k);
for (const a of A.ASPECTS) assert(T.ASPECT[a.key]);
for (const p of [...P.TW, ...P.WORLD]) { assert(Math.abs(p[1]) <= 66 && Math.abs(p[2]) <= 180, p[0]); A.offsetMin(p[3], J) }
assert.equal(P.TW.length, 22);

// 合盤：分數在範圍內、交換兩人結果相同、不知道時間也算得出來
const mk = (date, time) => A.chart({ date, time, lat: 25.04, lon: 121.56, tz: 'Asia/Taipei' });
const people = [c, u, mk('1992-02-03', '08:00'), mk('2000-11-30', ''), mk('1975-07-07', '23:50'), mk('1983-05-15', '12:00')], totals = new Set();
for (const p of people) for (const q of people) {
  const m = A.match(p, q), r = A.match(q, p); totals.add(m.total);
  assert.equal(m.total, r.total); assert.equal(JSON.stringify(m.scores), JSON.stringify(r.scores));
  for (const v of Object.values(m.scores)) assert(v >= 35 && v <= 98);
}
assert(totals.size > 8, '分數要有差別');
for (const k of Object.keys(T.MATCH_NAME)) assert.equal(T.MATCH_TEXT[k].length, 3, k);
assert.equal(T.VERDICT.at(-1)[0], 0);
// 今日提醒：同一天固定、每天都不一樣
assert.equal(JSON.stringify(A.daily(c, '2026-12-28', 'Asia/Taipei')), JSON.stringify(A.daily(c, '2026-12-28', 'Asia/Taipei')));
for (const who of people) {
  const say = i => { const d = A.daily(who, new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10), 'Asia/Taipei');
    return T.DAY_PHASE[d.phase] + (d.hit ? (d.hit.good ? T.DAY_GOOD : T.DAY_TENSE)[d.hit.n] : '') + T.DAY_TASK[(d.day + who.planets.sun.sign * 5) % T.DAY_TASK.length] };
  for (let i = 0; i < 60; i++) assert.notEqual(say(i), say(i + 1), '連兩天一樣');
}
assert.equal(T.DAY_PHASE.length, 12); assert.equal(new Set(T.DAY_TASK).size, T.DAY_TASK.length);

// 頁面與隱私
const h = fs.readFileSync(D + 'index.html', 'utf8'), a = fs.readFileSync(D + 'app.js', 'utf8');
assert(h.includes('← 回 Playground')); assert(h.includes('僅供娛樂')); assert(!/<form/.test(h), '不用 form，避免生日被帶進網址');
assert(!/fetch\(|XMLHttpRequest|sendBeacon|innerHTML|location\.(search|hash)\s*=|pushState|replaceState/.test(a), '出生資料只留在裝置');
assert(/const KEY = 'as\.birth', URL_ = 'https:\/\/playgroundtw\.com\/astro\/'/.test(a) && !/URL_\s*\+/.test(a), '分享網址不能帶資料');
for (const m of a.matchAll(/\$\('#([\w-]+)'\)/g)) assert(h.includes(`id="${m[1]}"`), '缺 #' + m[1]);
for (const f of ['icon-192.png', 'icon-512.png', 'icon-maskable.png', 'apple-touch-icon.png']) assert(fs.existsSync(D + f), f);
const v = f => fs.readFileSync(D + f, 'utf8').match(/pg-share\.js\?v=(\d+)/)[1]; assert.equal(v('index.html'), v('../index.html'), 'pg-share.js 版號和首頁不同'); assert.equal(v('sw.js'), v('../index.html'));
console.log('星座命盤：星曆對答案、時區、上升／宮位、隱私 ✅ 全部通過');
