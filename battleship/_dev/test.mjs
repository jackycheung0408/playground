// node battleship/_dev/test.mjs：規則、特殊彈、AI 強度（困難明顯比簡單少手）、熱圖不會打已知格
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const B = createRequire(import.meta.url)('../core.js');
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
// 隨機艦隊合法
for (let i = 0; i < 300; i++) assert(B.validFleet(B.randomFleet(rnd)));
assert(!B.validFleet([{ len: 4, v: false, r: 0, c: 0 }, { len: 3, v: true, r: 0, c: 1 }, { len: 3, v: false, r: 5, c: 0 }, { len: 2, v: false, r: 7, c: 0 }]), '重疊');
assert(!B.validFleet([{ len: 4, v: false, r: 0, c: 6 }, { len: 3, v: true, r: 2, c: 1 }, { len: 3, v: false, r: 5, c: 0 }, { len: 2, v: false, r: 7, c: 0 }]), '出界');
// 開砲、擊沉、重複打
const F = [{ len: 4, v: false, r: 0, c: 0 }, { len: 3, v: true, r: 2, c: 0 }, { len: 3, v: false, r: 5, c: 3 }, { len: 2, v: true, r: 6, c: 7 }];
const b = B.newBoard(F), v = B.newView();
assert.equal(B.fire(b, 'n', 7, 0)[0].hit, false);
assert.equal(B.fire(b, 'n', 7, 0).length, 0, '打過的不能再打');
for (let c = 0; c < 3; c++) assert.equal(B.fire(b, 'n', 0, c)[0].sunk, -1);
const s = B.fire(b, 'n', 0, 3)[0]; assert.equal(s.sunk, 0); assert.equal(s.cells.length, 4);
B.applyResults(v, [s]); assert.deepEqual(v.left, [3, 3, 2]); assert.equal(v.k[0 * 8 + 3], 3);
// 十字彈：中心 (3,0) → (2,0)(4,0)(3,0) 是巡洋艦、(3,1) 空、(-1) 出界略過
const x = B.fire(b, 'x', 3, 0); assert.equal(x.length, 4); assert.equal(B.gain(x), 3); assert(x.some(o => o.sunk === 1));
// 雷達：(6,7)(7,7) 巡邏艇、(5,3..5) → 中心 (6,6) 看到巡邏艇 2 格＋(5,5)
assert.equal(B.radar(b, 6, 6), 3); B.fire(b, "n", 7, 7); assert.equal(B.radar(b, 6, 6), 2, '打中的格不算');
assert(!B.allSunk(b));
// 魚雷：第 5 列從左跑，(5,0..2) 空、(5,3) 撞到船停下
{ const b2 = B.newBoard(F), t = B.fire(b2, 't', 5, 6); assert.equal(t.length, 4); assert.equal(t[3].hit, true); assert.equal(t[3].c, 3); assert.equal(b2.shots[5 * 8 + 4], 0, '撞到就停');
  const t2 = B.fire(b2, 't', 5, 0); assert.equal(t2[0].c, 4, '打過的格子直接穿過'); assert.equal(B.fire(B.newBoard(F), 't', 3, 0)[1], undefined);
  const w = B.newView(); assert(B.canTarget(w, 't', 2, 5)); for (let x = 0; x < 8; x++) w.k[2 * 8 + x] = 1; assert(!B.canTarget(w, 't', 2, 5)) }
// 熱圖：已知格權重 0，命中旁邊最熱
{ const w = B.newView(); w.k[3 * 8 + 3] = 2; w.k[0] = 1; const h = B.heat(w);
  assert.equal(h[0], 0); assert.equal(h[27], 0);
  const mx = Math.max(...h); assert([19, 35, 26, 28].some(i => h[i] === mx), '命中旁邊要最熱');
  const m = B.aiMove(w, 'hard', 0, rnd); assert([19, 35, 26, 28].includes(m.r * 8 + m.c)); }
// 雷達 0 的區域熱度為 0
{ const w = B.newView(); w.radar.push({ r: 4, c: 4, n: 0 }); const h = B.heat(w); assert.equal(h[4 * 8 + 4], 0); assert(h[0] > 0) }
// AI 強度
let e = 0, hd = 0; const n = 150;
for (let i = 0; i < n; i++) { e += B.simulate('easy', rnd); hd += B.simulate('hard', rnd) }
e /= n; hd /= n; console.log('平均手數 簡單', e.toFixed(1), '困難', hd.toFixed(1));
assert(hd < 28 && e > hd + 8, 'AI 強度');
assert(B.validScore(20)); assert(!B.validScore(3)); assert(!B.validScore(100));
// 排行榜設定一致
assert(/battleship:/.test(fs.readFileSync(new URL('../../pg-board.js', import.meta.url), 'utf8')));
assert(/\('battleship',\s*5,\s*99,\s*true/.test(fs.readFileSync(new URL('../../_dev/supabase/pg_scores.sql', import.meta.url), 'utf8')));
console.log('battleship ok');
