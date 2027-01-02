// node _dev/tests/juice.test.mjs：pg-juice.js 在沒有 Audio／vibrate 的環境也不會壞，靜音有記住
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert/strict';
const store = {}, calls = [], ctx = { localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v } }, navigator: { vibrate: p => calls.push(p) }, document: { querySelectorAll: () => [] } };
ctx.window = ctx; vm.createContext(ctx); vm.runInContext(fs.readFileSync(new URL('../../pg-juice.js', import.meta.url), 'utf8'), ctx);
const J = ctx.PGJuice; for (const n of ['tap', 'put', 'good', 'coin', 'tick', 'bad', 'win', 'nope']) J.sfx(n);
assert(calls.length >= 5, '有震動'); J.setMuted(true); assert.equal(store['pg.mute'], '1'); const n = calls.length; J.sfx('win'); assert.equal(calls.length, n, '靜音不震動');
J.pop(null); J.shake(null); J.float(null, '+1');
// iPhone：沒有 vibrate 時補上，點的是隱藏的「開關」勾選框
const els = [], ios = { localStorage: ctx.localStorage, navigator: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X)' }, setTimeout: f => f(),
  document: { querySelectorAll: () => [], body: { append: e => els.push(e) }, createElement: t => { const e = { t, style: {}, attrs: {}, kids: [], clicks: 0, isConnected: true, setAttribute(k, v) { this.attrs[k] = v }, append(c) { this.kids.push(c) }, click() { this.clicks++ } }; return e } } };
ios.window = ios; vm.createContext(ios); vm.runInContext(fs.readFileSync(new URL('../../pg-juice.js', import.meta.url), 'utf8'), ios);
assert.equal(typeof ios.navigator.vibrate, 'function', 'iPhone 補上 vibrate'); ios.navigator.vibrate([20, 60, 40]);
assert.equal(els.length, 1); assert.equal(els[0].kids[0].attrs.switch, '', '用開關勾選框'); assert.equal(els[0].clicks, 2, '陣列的兩下都會震');
// 第一次點就先啟動聲音（不要等打中東西才啟動，會停 0.1 秒以上）；靜音時不啟動
for (const mute of [false, true]) { const L = {}; let made = 0; const w = { document: {}, localStorage: { getItem: () => mute ? '1' : null, setItem() {} }, addEventListener: (e, f) => L[e] = f, removeEventListener: e => delete L[e],
    AudioContext: class { constructor() { made++; this.state = 'running' } } }; w.window = w; vm.createContext(w); vm.runInContext(fs.readFileSync(new URL('../../pg-juice.js', import.meta.url), 'utf8'), w);
  L.pointerup(); if (L.click) L.click(); if (made !== (mute ? 0 : 1)) throw Error('音效提早啟動不對：靜音=' + mute + ' 建了 ' + made); if (!mute && Object.keys(L).length) throw Error('啟動後監聽沒拿掉') }
console.log('pg-juice ✅（含 iPhone 震動）');
