// node betel/_dev/test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const BT = createRequire(import.meta.url)('../core.js');
const a = BT.makeNight('2026-12-13'), b = BT.makeNight('2026-12-13'), c = BT.makeNight('2026-12-14');
assert.deepEqual(a, b); assert.notDeepEqual(a, c);
assert(a.length >= 25 && a.length <= 50, 'len ' + a.length);
for (const o of a) { assert(BT.NS.includes(o.n)); if (o.kind === 'nut') assert.equal(o.lime, 'none'); assert(o.patience > 15) }
// 熟客：第一次一定講清楚，之後才講暗號；暗號的單跟第一次一樣
const first = {};
for (const o of a) if (o.reg) { if (!first[o.reg]) { assert(!o.code); first[o.reg] = o } else { assert(o.code); assert.equal(BT.desc(o), BT.desc(first[o.reg])) } }
assert(a.some(o => o.code), '要有暗號客');
// 規則：灰要在包葉前
let S = BT.newGame('x'); S.line.push({ who: 't', kind: 'leaf', lime: 'red', n: 6, patience: 30, left: 30 }); BT.seat(S, 0);
assert.equal(BT.act(S, 'red', [0]), '先拿檳榔');
assert.equal(BT.act(S, 'take', [0], 6), null); assert.equal(BT.act(S, 'wrap', [0]), '手還在忙');
S.busy = 0; BT.act(S, 'wrap', [0]); S.busy = 0; assert.equal(BT.act(S, 'red', [0]), '包好了不能再抹灰');
S.boards[0].wrap = false; BT.act(S, 'red', [0]); S.busy = 0; BT.act(S, 'wrap', [0]); S.busy = 0;
const r = BT.serve(S, 0); assert(r.ok && r.pts === 90 + 30 + 30);
// 批次比較省時間
const bs = [{ n: 6 }, { n: 6 }];
assert(BT.cost('red', bs) < BT.cost('red', [bs[0]]) * 2);
// 機器人：照單做、能批次就批次，分數要在合理範圍
function bot(day, mem) {
  const S = BT.newGame(day), know = {};
  for (let f = 0; f < 18000; f++) {
    if (BT.tick(S, 0.05)) break;
    while (S.line.length && S.boards.includes(null)) BT.seat(S, 0);
    if (S.busy > 0) continue;
    const real = b => { if (!b.c.code) { if (b.c.reg) know[b.c.reg] = b.c; return b.c } return mem ? know[b.c.reg] || b.c : { kind: 'leaf', lime: 'red', n: 6 } };
    const B = S.boards.map((b, i) => b && { b, i, o: real(b) }).filter(Boolean);
    let x = B.find(z => !z.b.n); if (x) { BT.act(S, 'take', [x.i], x.o.n); continue }
    for (const L of ['red', 'white']) { const g = B.filter(z => !z.b.lime && !z.b.wrap && z.o.lime === L); if (g.length) { BT.act(S, L, g.map(z => z.i)); x = 1; break } }
    if (x) continue;
    const w = B.filter(z => z.o.kind === 'leaf' && !z.b.wrap); if (w.length) { BT.act(S, 'wrap', w.map(z => z.i)); continue }
    if (B.length) BT.serve(S, B[0].i);
  }
  return S;
}
const good = bot('2026-12-13', true), dumb = bot('2026-12-13', false);
console.log('bot', good.score, good.served, good.gone, good.wrong, '| no-memory', dumb.score, dumb.wrong);
assert(good.score > 3000 && good.score < 30000 && good.wrong === 0);
assert(dumb.score < good.score - 300, '記不住暗號要吃虧');
assert(BT.validScore(0) && !BT.validScore(-1) && !BT.validScore(30001));
assert.equal(BT.twDate(Date.UTC(2026, 11, 13, 17)), '2026-12-14');
// 雙榜：自由模式上主榜、每日題上 betel_d
{ const _fs = await import('node:fs'), _app = _fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  if (!/PGBoard\.submitDaily\('betel'/.test(_app) || !/PGBoard\.submit\('betel'/.test(_app)) throw new Error('雙榜接線不見了'); }
console.log('betel OK');
