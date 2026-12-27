// node ktv/_dev/test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const K = createRequire(import.meta.url)('../core.js');
let ok = 0;
const allLines = new Set();
for (const s of K.SONGS) {
  assert.equal(s.lines.length, 8, s.name);
  for (const [t, r, m] of s.lines) {
    const n = [...t].length; assert.equal(r.length, n, t + ' 節奏'); assert.equal(m.length, n, t + ' 旋律');
    assert([...r].reduce((a, c) => a + +c, 0) <= 16, t + ' 超過兩小節'); assert(!/0/.test(r + m), t);
    assert(!allLines.has(t), '重複句 ' + t); allLines.add(t);
  }
  const c = K.buildChart(s);
  const tu = K.buildTurns(c); assert.equal(tu.length, 10); for (const u of tu) assert(u.start < u.hit && u.hit + K.GOOD < u.end && u.end <= c.total);
  assert(c.total > 35 && c.total < 75, s.name + ' 長度 ' + c.total);
  assert(K.maxScore(c) < 20000);
  ok++;
}
assert.equal(K.judge(0.05), 'perfect'); assert.equal(K.judge(-0.1), 'great'); assert.equal(K.judge(0.18), 'good'); assert.equal(K.judge(0.3), null); ok++;
assert.equal(K.arrows(5).length, 5); assert(K.arrows(50).every(d => K.DIRS.includes(d))); ok++;
const sc = K.scorer(); for (let i = 0; i < 20; i++) sc.hit('good'); assert.equal(sc.lv, K.MAX_LV); for (let i = 0; i < 20; i++) sc.missed(); assert.equal(sc.lv, K.MIN_LV); assert.equal(sc.combo, 0); ok++;
const ch = K.buildChart(K.SONGS[0]), mx = K.maxScore(ch); assert(mx > 5000); ok++;
assert.equal(K.rank(mx, mx), 'S'); assert.equal(K.rank(0, mx), 'D'); ok++;
assert.equal(K.dailySong('2026-12-13'), K.dailySong('2026-12-13'));
assert(new Set(Array.from({ length: 20 }, (_, i) => K.dailySong('2026-12-' + String(i + 1).padStart(2, '0')).id)).size >= 4); ok++;
assert(K.validScore(0) && K.validScore(20000) && !K.validScore(20001) && !K.validScore(1.5)); ok++;
console.log(`節奏舞王 OK ${ok}（滿分 ${mx}）`);
