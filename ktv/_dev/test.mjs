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
  for (let i = 1; i < c.notes.length; i++) if (c.notes[i].kind === c.notes[i - 1].kind && c.notes[i].kind === 'lyric') assert(c.notes[i].t > c.notes[i - 1].t);
  const ts = c.notes.map(n => n.t).sort((a, b) => a - b);
  for (let i = 1; i < ts.length; i++) assert(ts[i] - ts[i - 1] > 2 * K.GOOD - 1e-9 || ts[i] - ts[i - 1] >= 60 / s.bpm / 2 - 1e-9, s.name + ' 音符太擠');
  assert(c.total > 35 && c.total < 75, s.name + ' 長度 ' + c.total);
  assert(K.maxScore(c) < 20000);
  ok++;
}
assert.equal(K.judge(0.05), 'perfect'); assert.equal(K.judge(-0.1), 'good'); assert.equal(K.judge(0.2), null); ok++;
// 機器人：完美 = maxScore；手抖 ±60ms 有高分；亂點（每 50ms）分數很低
function bot(chart, tapTimes) {
  const notes = chart.notes.map(n => ({ ...n })).sort((a, b) => a.t - b.t), s = K.scorer();
  const events = tapTimes.slice().sort((a, b) => a - b); let ni = 0;
  for (const t of events) {
    while (ni < notes.length && notes[ni].t < t - K.GOOD) { if (!notes[ni].done) s.missed(); ni++ }
    const n = K.nearest(notes.slice(ni), t), g = n && K.judge(t - n.t);
    if (g) { n.done = true; s.hit(n.kind, g) } else s.strayTap();
  }
  for (; ni < notes.length; ni++) if (!notes[ni].done) s.missed();
  return s;
}
let rs = 3; const r = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
const ch = K.buildChart(K.SONGS[0]), mx = K.maxScore(ch);
assert.equal(bot(ch, ch.notes.map(n => n.t)).score, mx); ok++;
const shaky = bot(ch, ch.notes.map(n => n.t + (r() - .5) * .12)).score;
assert(shaky > mx * .6, 'shaky ' + shaky); ok++;
const spam = bot(ch, Array.from({ length: Math.floor(ch.total / .05) }, (_, i) => i * .05)).score;
assert(spam < mx * .2, 'spam ' + spam); ok++;
assert.equal(K.rank(mx, mx), 'S'); assert.equal(K.rank(0, mx), 'D'); ok++;
assert.equal(K.dailySong('2026-12-13'), K.dailySong('2026-12-13'));
assert(new Set(Array.from({ length: 20 }, (_, i) => K.dailySong('2026-12-' + String(i + 1).padStart(2, '0')).id)).size >= 4); ok++;
assert(K.validScore(0) && K.validScore(20000) && !K.validScore(20001) && !K.validScore(1.5)); ok++;
console.log(`ktv OK ${ok}（滿分 ${mx}、手抖 ${shaky}、亂點 ${spam}）`);
