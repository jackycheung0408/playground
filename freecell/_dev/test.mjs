// node freecell/_dev/test.mjs：發牌、規則、求解機器人
import assert from 'assert'; import '../core.js'; const F = globalThis.FC;
const show = n => { const c = F.deal(n), r = []; for (let y = 0; y < 7; y++) r.push(c.map(col => col[y] == null ? '' : F.NAME(col[y])).filter(Boolean).join(' ')); return r };
// 已知牌局（Rosetta Code「Deal cards for FreeCell」的第 1 局、第 617 局）
assert.deepEqual(show(1), ['JD 2D 9H JC 5D 7H 7C 5H', 'KD KC 9S 5S AD QC KH 3H', '2S KS 9D QD JS AS AH 3C', '4C 5C TS QH 4H AC 4D 7S', '3S TD 4S TH 8H 2C JH 7D', '6D 8S 8D QS 6C 3D 8C TC', '6S 9C 2H 6H']);
assert.deepEqual(show(617), ['7D AD 5C 3S 5S 8C 2D AH', 'TD 7S QD AC 6D 8H AS KH', 'TH QC 3H 9D 6S 8D 3D TC', 'KD 5H 9S 3C 8S 7H 4D JS', '4C QS 9C 9H 7C 6H 2C 2S', '4S TS 2H 5D JC 6C JH QH', 'JD KS KC 4H']);
for (let i = 0; i < 2000; i++) assert.notEqual(F.randomGame(), 11982);
// 一次能搬幾張
{ const s = F.make(1); assert.equal(F.cap(s), 5); s.free = [1, -1, -1, -1]; assert.equal(F.cap(s), 4); s.cols[0] = []; s.cols[1] = []; assert.equal(F.cap(s), 16); assert.equal(F.cap(s, true), 8) }
// 疊牌規則、暫放格、完成格
{ const s = { n: 0, cols: [[F.rk ? 4 * 9 + 3 : 0], [4 * 8 + 2], [4 * 8 + 0], [0], [], [], [], []], free: [-1, -1, -1, -1], home: [-1, -1, -1, -1], moves: 0 }; // 10♠、9♥、9♣、A♣
  assert(F.legal(s, { t: 'c', i: 1 }, { t: 'c', i: 0 })); assert(!F.legal(s, { t: 'c', i: 2 }, { t: 'c', i: 0 }), '同色不能疊');
  assert(F.legal(s, { t: 'c', i: 3 }, { t: 'h' })); assert(!F.legal(s, { t: 'c', i: 1 }, { t: 'h' }));
  F.move(s, { t: 'c', i: 1 }, { t: 'c', i: 0 }); assert.equal(F.run(s.cols[0]), 2); assert(F.move(s, { t: 'c', i: 0 }, { t: 'c', i: 4 }, 2)); assert.equal(s.cols[4].length, 2);
  F.move(s, { t: 'c', i: 2 }, { t: 'f', i: 0 }); assert(!F.legal(s, { t: 'c', i: 3 }, { t: 'f', i: 0 }), '暫放格只能放一張');
  const a = F.autoAll(s); assert.equal(a.length, 1); assert.equal(s.home[0], 0) }
// 搬太多張不行
{ const s = F.make(1); s.free = [1, 2, 3, 5]; s.cols = [[4 * 9 + 3, 4 * 8 + 2, 4 * 7 + 3], [4 * 9 + 0], [6], [7], [8], [9], [10], [11]]; assert(!F.legal(s, { t: 'c', i: 0 }, { t: 'c', i: 1 }, 3)); s.free[0] = -1; assert(F.legal(s, { t: 'c', i: 0 }, { t: 'c', i: 1 }, 2)) }
// 點一下自動搬：A 直接上完成格
{ const s = F.make(1); const i = s.cols.findIndex(c => F.rk(c[c.length - 1]) === 0); if (i >= 0) assert.equal(F.smart(s, { t: 'c', i }).to.t, 'h') }
// 計分
{ const s = F.make(1); assert.equal(F.points(s, 10), 0); s.home = [12, 12, 12, 12]; assert.equal(F.points(s, 100), 520 + 500 + 800) }
// 求解機器人：隨機 60 局大多解得開
const t0 = Date.now(); let ok = 0, steps = 0; const N = 60; for (let k = 1; k <= N; k++) { const g = (k * 7919) % 32000 + 1; const d = F.solve(F.make(g)); if (d >= 0) { ok++; steps += d } }
console.log(`freecell：求解 ${ok}/${N} 局（平均 ${Math.round(steps / ok)} 步，${((Date.now() - t0) / 1000).toFixed(1)} 秒）`); assert(ok >= N * .9, '解不開的太多');
assert.equal(F.solve(F.make(11982), 20000), -1); console.log('freecell ok');
