// node dice/_dev/test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const D = createRequire(import.meta.url)('../core.js');
const E = D.eighteen;
assert.equal(E([3,3,3,3]), '一色'); assert.equal(E([2,2,6,6]), '十八'); assert.equal(E([4,4,1,2]), '逼機');
assert.equal(E([5,1,5,6]), '7 點'); assert.equal(E([2,2,2,5]), '無點'); assert.equal(E([1,2,3,4]), '無點'); assert.equal(E([1,2]), '');
const seen = new Set(); for (let i = 0; i < 600; i++) for (const v of D.roll(6)) seen.add(v);
assert.deepEqual([...seen].sort(), [1,2,3,4,5,6]); assert.equal(D.roll(3).length, 3);
console.log('擲骰子：全過');
