// node notes/_dev/test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require2 = createRequire(import.meta.url);
const NT = createRequire(import.meta.url)('../core.js');
let ok = 0;
assert(NT.BOARD.length >= 30); assert.equal(new Set(NT.BOARD).size, NT.BOARD.length);
for (const s of NT.BOARD) { const c = NT.chunks(s); assert(c.length >= 3 && c.length <= 6, s); assert(c.every(x => x && !NT.DECOY.includes(x)), s) } ok++;
// 字卡：含全部正解、誘餌隨進度增加且不重複正解
const r = NT.rng(7);
for (let k = 0; k < 20; k++) for (let i = 0; i < NT.BOARD.length; i++) {
  const c = NT.cards(i, k, r), p = NT.chunks(NT.BOARD[i]);
  for (const x of p) assert(c.includes(x)); assert.equal(c.length, p.length + Math.min(3, 1 + Math.floor(k / 3)));
} ok++;
// 每日同一堂
assert.deepEqual(NT.lesson(NT.hash('notes2026-12-13')), NT.lesson(NT.hash('notes2026-12-13')));
assert.notDeepEqual(NT.lesson(NT.hash('notes2026-12-13')), NT.lesson(NT.hash('notes2026-12-14'))); ok++;
// 越後面越快，最短 2.2 秒、每張卡至少約 0.5 秒
for (let i = 0; i < NT.BOARD.length; i++) { assert(NT.stay(i, 0) > NT.stay(i, 12)); assert(NT.stay(i, 30) >= 2.2); assert(NT.stay(i, 30) / NT.chunks(NT.BOARD[i]).length >= 0.5) } ok++;
// 模擬：每張卡花 x 秒的玩家 60 秒拿幾分
function sim(per, errRate, seed) {
  const rr = NT.rng(seed), order = NT.lesson(seed); let t = 0, k = 0, sc = 0, cb = 0;
  while (t < NT.LEN) { const i = order[k % order.length], n = NT.chunks(NT.BOARD[i]).length, st = NT.stay(i, k); let u = 0, pos = 0;
    while (pos < n && u < st) { u += per; if (rr() < errRate) { sc = Math.max(0, sc + NT.WRONG); cb = -1; continue } if (u <= st) { pos++; sc += 5 } }
    if (pos === n) { cb++; sc += Math.round(NT.lineScore(n, true, st - u, st) * NT.mult(cb)) } else cb = 0; if (cb < 0) cb = 0; t += Math.min(u, st) + 0.28; k++ }
  return sc;
}
const pro = sim(0.45, 0.03, 1), mid = sim(0.8, 0.1, 2), slow = sim(1.4, 0.15, 3);
assert(pro > mid && mid > slow, [pro, mid, slow]); assert(NT.validScore(pro) && pro < 3000, pro); ok++;
assert.equal(NT.twDate(Date.UTC(2026, 11, 13, 17)), '2026-12-14'); assert(!NT.validScore(5001) && !NT.validScore(-1)); ok++;
// 雙榜：自由模式上主榜、每日題上 notes_d
{ const _fs = await import('node:fs'), _app = _fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  if (!_app.includes("PGBoard.submitDaily('notes'") || !_app.includes("PGBoard.submit('notes'")) throw new Error('雙榜接線不見了'); }
// 連抄加乘最多 ×2；評語 5 級
assert.equal(NT.mult(0), 1); assert.equal(NT.mult(99), 2); assert.equal(NT.GRADES.length, 5);
assert.equal(NT.grade(10, 0, 0).t, '模範生'); assert.equal(NT.grade(0, 8, 5).t, '上課在睡覺'); ok++;
assert(_app2().includes('window.PGJuice'), '手感接線不見了'); ok++;
function _app2() { return require2('fs').readFileSync(new URL('../app.js', import.meta.url), 'utf8') }
console.log(`notes OK ${ok}（快手 ${pro}／普通 ${mid}／慢 ${slow} 分）`);
