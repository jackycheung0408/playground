// node drumfight/_dev/test.mjs：歌曲、譜面、計分、配樂
import assert from 'node:assert/strict'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const rq = createRequire(import.meta.url), D = rq('../core.js'), S = rq('../synth.js'), app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const play = (ch, d, f) => { const p = new D.Play(ch, d); for (const n of ch) { p.tick(n.t - .05); f(p, n) } p.tick(1e9); return p };
for (const s of D.SONGS) { const tl = D.build(s); assert(tl.len > 50 && tl.len < 90, s.n + ' 長度 ' + tl.len); let prev = 0;
  for (let i = 1; i < tl.beats.length; i++) assert(tl.beats[i] > tl.beats[i - 1], '拍點要遞增');
  for (const d of [0, 1, 2]) { const ch = D.chart(tl, d), hits = ch.filter(n => n.k !== 'R'); assert(hits.length > prev, `${s.n} 難度 ${d} 音符沒變多`); prev = hits.length;
    for (let i = 1; i < ch.length; i++) assert(ch[i].t - ch[i - 1].t >= D.DIFF[d].gap - 1e-6 && ch[i].t >= (ch[i - 1].end || 0), `${s.n} 音符太擠`);
    assert(hits.some(n => n.k === 'K') && hits.some(n => n.k === 'D')); assert(ch[0].t > 1.5, '開頭要有準備時間'); assert(ch.at(-1).t < tl.end);
    // 譜面要踩在旋律、鼓點或它們的半拍上
    const all = play(ch, d, (p, n) => { if (n.k === 'R') for (let k = 0; k < 40; k++) p.hit('D', n.t + (n.end - n.t) * k / 40); else assert.equal(p.hit(n.k, n.t).r, 'perfect') });
    assert.equal(all.miss, 0); assert.equal(all.maxCombo, hits.length); assert(all.won); assert(all.score >= D.DIFF[d].max && all.score < D.MAX_SCORE, s.n + ' 滿分 ' + all.score);
    const none = play(ch, d, () => {}); assert.equal(none.score, 0); assert(!none.won); assert.equal(none.miss, hits.length);
    const wrong = play(ch, d, (p, n) => n.k !== 'R' && p.hit(n.k === 'D' ? 'K' : 'D', n.t)); assert.equal(wrong.score, 0, '打錯不能有分');
    const late = play(ch, d, (p, n) => n.k !== 'R' && p.hit(n.k, n.t + .09)); assert(late.score < all.score * .7); } }
// 配樂：沒有壞值、不破音、主旋律音準（和上下半音比能量）
for (const s of D.SONGS) { const tl = D.build(s), a = S.render(tl, 22050); let pk = 0, e = 0; for (const v of a.L) { assert(Number.isFinite(v)); pk = Math.max(pk, Math.abs(v)); e += v * v } assert(pk < .95 && Math.sqrt(e / a.L.length) > .08, s.n + ' 音量');
  const E = (f, i, n) => { let c = 0, q = 0; for (let k = 0; k < n; k++) { const w = .5 - .5 * Math.cos(2 * Math.PI * k / n), x = (a.L[i + k] + a.R[i + k]) * w, p = 2 * Math.PI * f * k / a.sr; c += x * Math.cos(p); q += x * Math.sin(p) } return c * c + q * q };
  const long = tl.notes.filter(n => n.beats * n.spb > .28), good = long.filter(n => { const f = D.midi('A4') && 440 * 2 ** ((n.n - 69) / 12), i = (n.t + .03) * a.sr | 0, m = .24 * a.sr | 0, x = E(f, i, m); return x > E(f * 2 ** (1 / 12), i, m) && x > E(f / 2 ** (1 / 12), i, m) }).length; assert(good >= long.length * .95, `${s.n} 音準 ${good}/${long.length}`) }
for (const k of ['D', 'K']) assert(S.hitSound(k).every(v => Math.abs(v) < 1.6));
assert.equal(new Set([0, 1, 2, 3, 4, 5].map(i => D.dailySong(new Date(Date.UTC(2026, 11, 28 + i)).toISOString().slice(0, 10)).id)).size, 6, '六天要輪完六首');
assert(/PGBoard\.submit\('drumfight'/.test(app) && /PGBoard\.submitDaily\('drumfight'/.test(app));
console.log('drumfight OK：' + D.SONGS.length + ' 首歌 × 3 難度');
