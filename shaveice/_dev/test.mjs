// node shaveice/_dev/test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const S = createRequire(import.meta.url)('../core.js');
// 正中央一直堆：堆高、穩定、不超過 60 格
let b = S.newBowl(), falls = 0;
for (let i = 0; i < 1400; i++) { S.drop(b, 29.5 + Math.sin(i) * 2); if (S.stats(b).risk >= 1) { S.collapse(b); falls++; } }
let s = S.stats(b);
assert(s.H > 40 && s.H <= 60, '置中高度 ' + s.H); assert.equal(falls, 0);
for (let i = 1; i < S.N; i++) assert(Math.abs(b.h[i] - b.h[i - 1]) <= S.REPOSE + 1, '坡度');
// 質量守恆
assert.equal(s.mass + b.lost, 1400);
// 一直堆偏邊會塌
b = S.newBowl(); let c = 0;
for (let i = 0; i < 600 && !c; i++) { S.drop(b, 48); if (S.stats(b).risk >= 1) { S.collapse(b); c = 1; } }
assert(c && b.falls === 1, '偏邊要塌');
// 碗外掉地上
b = S.newBowl(); S.drop(b, -3); S.drop(b, 70); assert.equal(b.lost, 2);
// 配料與煉乳
b = S.newBowl(); for (let i = 0; i < 900; i++) S.drop(b, 30);
assert(!S.addTop(b, 'mango', 2)); assert(S.addTop(b, 'mango', 30)); assert(!S.addTop(b, 'x', 30));
for (const k of ['bean', 'ball', 'taro']) S.addTop(b, k, 31);
for (let i = 0; i < S.N; i++) S.pourMilk(b, i);
const sc = S.score(b);
assert.equal(sc.milk, 120); assert.equal(sc.tops, 4 * 15 + 100);
assert(sc.total > 300 && sc.total < 2000, '總分 ' + sc.total);
console.log('shaveice ok', sc);
