// node _dev/tests/juice.test.mjs：pg-juice.js 在沒有 Audio／vibrate 的環境也不會壞，靜音有記住
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert/strict';
const store = {}, calls = [], ctx = { localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v } }, navigator: { vibrate: p => calls.push(p) }, document: { querySelectorAll: () => [] } };
ctx.window = ctx; vm.createContext(ctx); vm.runInContext(fs.readFileSync(new URL('../../pg-juice.js', import.meta.url), 'utf8'), ctx);
const J = ctx.PGJuice; for (const n of ['tap', 'put', 'good', 'coin', 'tick', 'bad', 'win', 'nope']) J.sfx(n);
assert(calls.length >= 5, '有震動'); J.setMuted(true); assert.equal(store['pg.mute'], '1'); const n = calls.length; J.sfx('win'); assert.equal(calls.length, n, '靜音不震動');
J.pop(null); J.shake(null); J.float(null, '+1'); console.log('pg-juice ✅');
