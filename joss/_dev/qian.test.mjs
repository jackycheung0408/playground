// 求籤規則測試：node joss/_dev/qian.test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const YL = createRequire(import.meta.url)('../qian.js');
let ok = 0;
// 籤詩：20 首、每首 4 句 × 7 字、不重複、每類 4 首、都有白話解
assert.equal(YL.POEMS.length, 32);
const seen = new Set();
for (const p of YL.POEMS) {
  assert.equal(p.lines.length, 4, p.name);
  for (const l of p.lines) { assert.equal([...l].length, 7, p.name + ' ' + l); assert(!seen.has(l), '重複句 ' + l); seen.add(l) }
  assert(p.plain.length >= 20, p.name + ' 白話解太短');
  assert(['上上', '上吉', '中吉', '中平', '下'].includes(p.grade));
  ok++;
}
for (const c of YL.CATS) assert.equal(YL.POEMS.filter(p => p.cat === c.id).length, 4);
// 每日籤：同日同類固定、不同日會變
assert.equal(YL.dailyPoem('single', '2026-12-13'), YL.dailyPoem('single', '2026-12-13'));
const vary = new Set(Array.from({ length: 30 }, (_, i) => YL.dailyPoem('crush', '2026-12-' + String(i + 1).padStart(2, '0')).no));
assert(vary.size >= 3, '每日籤沒變化'); ok++;
assert.equal(YL.twDate(Date.UTC(2026, 11, 13, 17)), '2026-12-14'); ok++;
// 判定
assert.equal(YL.judge(0.1, 0).valid, false);
assert.equal(YL.judge(2, 0).valid, false);
assert.equal(YL.judge(0.7, 60).valid, false);
assert.equal(YL.judge(0.7, 5).quality, 'good');
assert.equal(YL.judge(0.7, 40).quality, 'bad'); ok++;
// 機率與面
let rs = 1; const r = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
const cnt = { holy: 0, laugh: 0, yin: 0 }; for (let i = 0; i < 20000; i++) cnt[YL.roll('good', r)]++;
assert(Math.abs(cnt.holy / 20000 - 0.66) < 0.02); assert(Math.abs(cnt.laugh - cnt.yin) / 20000 < 0.03);
assert.deepEqual(YL.faces('laugh'), [true, true]); assert.deepEqual(YL.faces('yin'), [false, false]);
const f = YL.faces('holy'); assert.notEqual(f[0], f[1]); ok++;
// 機器人：好好擲平均擲幾次連三聖筊（要 5~12），亂擲比較多
function play(q) { let n = 0, s = 0; while (s < 3) { n++; s = YL.roll(q, r) === 'holy' ? s + 1 : 0 } return n }
const avg = q => { let t = 0; for (let i = 0; i < 4000; i++) t += play(q); return t / 4000 };
const g = avg('good'), b = avg('bad');
assert(g > 5 && g < 12, 'good avg ' + g); assert(b > g * 2, 'bad avg ' + b); ok++;
assert(YL.validScore(3) && YL.validScore(99) && !YL.validScore(2) && !YL.validScore(100)); ok++;
// 原本月老的 1～20 號不能變；每個神明都有人問
assert.deepEqual(YL.POEMS.slice(0, 20).map(p => p.cat), ['single', 'crush', 'dating', 'family', 'past'].flatMap(c => [c, c, c, c])); assert.equal(YL.POEMS[0].lines[0], '紅線早繫在腳邊'); assert.equal(YL.POEMS[19].no, 20);
assert.deepEqual(YL.POEMS.map(p => p.no), YL.POEMS.map((_, i) => i + 1)); assert(YL.POEMS.every(p => !p.name.includes('undefined'))); assert.equal(new Set(YL.CATS.map(c => c.who)).size, 4);
for (const k of ['holy', 'laugh', 'yin']) assert.equal(YL.YES[k].length, 2); ok++;
console.log(`求籤 OK ${ok}（好好擲平均 ${g.toFixed(1)} 次、亂擲 ${b.toFixed(1)} 次）`);
