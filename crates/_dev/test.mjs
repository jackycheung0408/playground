// node crates/_dev/test.mjs：規則、60 關都有解且最少推動次數正確、難度往上、產生器不卡
import assert from 'assert'; import '../core.js'; const C = globalThis.CR, LV = C.LEVELS;
// 規則：只能推不能拉、一次推一個、推到牆或另一個供品就推不動；復原、重來
{ const s = C.newGame(['#######', '#@$$. #', '#  $. #', '#   . #', '#######']);
  assert(!C.move(s, 3), '兩個供品連在一起推不動'); assert(C.move(s, 2) && C.move(s, 3) && C.move(s, 3), '推一個'); assert.equal(s.pushes, 1); assert.equal(s.moves, 3);
  C.move(s, 1); assert(s.box.has(s.L.W * 2 + 4), '往回走不會把箱子拉回來'); assert(C.undo(s) && C.undo(s)); assert.equal(s.pushes, 0); C.restart(s); assert.equal(s.moves, 0); assert.equal(s.p, s.L.p) }
// 過關、推到牆角提示
{ const s = C.newGame(['#####', '#@$.#', '#####']); C.move(s, 3); assert(s.won); const t = C.newGame(['#####', '#   #', '#@$ #', '# . #', '#####']); C.move(t, 3); C.move(t, 3); assert(!C.stuck(t)); const u2 = C.newGame(['#####', '#  $#', '#@ .#', '#####']); assert(C.stuck(u2)) }
// 點遠處空地會走過去、不推箱子
{ const s = C.newGame(['#######', '#@ $ .#', '#     #', '#######']); const p = C.path(s, s.L.W + 5); assert(p && p.length > 4); for (const d of p) C.move(s, d); assert.equal(s.pushes, 0); assert.equal(s.p, s.L.W + 5) }
// 60 關：都有解、最少推動次數和表上一樣、教學 5 關 3～8 步、不重複、整體越來越難
assert.equal(LV.length, 60); assert.equal(new Set(LV.map(l => l.r.join('/'))).size, 60);
for (let i = 0; i < 60; i++) { const r = C.solve(LV[i].r); assert(r, `第 ${i + 1} 關無解`); assert.equal(r.pushes, LV[i].p, `第 ${i + 1} 關推動次數`) }
for (let i = 0; i < 5; i++) { const m = C.minMoves(LV[i].r); assert(m >= 3 && m <= 8, `教學第 ${i + 1} 關 ${m} 步`) }
const avg = a => a.reduce((x, y) => x + y.p, 0) / a.length, parts = [0, 1, 2, 3, 4, 5].map(k => avg(LV.slice(k * 10, k * 10 + 10)));
for (let k = 1; k < 6; k++) assert(parts[k] >= parts[k - 1], '每 10 關平均推動次數往上'); console.log('選關每 10 關平均最少推動', parts.map(x => x.toFixed(1)).join(' → '));
// 自由模式：產生的隨機關都有解、每段不超過 50ms、越後面越難
const free = []; let worst = 0;
for (const t of [0, 4, 8, 12, 16, 20, 25, 30]) { const it = C.gen(777 + t, C.tier(t)); let r; do { const a = performance.now(); r = it.next(); worst = Math.max(worst, performance.now() - a) } while (!r.done); const v = r.value; assert(v, '產生失敗'); const s = C.solve(v.rows); assert(s && s.pushes === v.pushes, '隨機關要有解且最少推動正確'); free.push(v.pushes) }
console.log('自由模式第 1,5,9,…,31 關最少推動', free.join(' '), `・最長一段 ${worst.toFixed(1)}ms`); assert(worst < 50, '分段不能超過 50ms'); assert(free[free.length - 1] > free[0] * 3);
// 計分
assert.equal(C.points(10, 10, 2, 0), 300); assert.equal(C.points(12, 10, 2, 0), 240); assert.equal(C.points(20, 10, 2, 0), 200); assert.equal(C.points(10, 10, 2, 20), 600); assert.equal(C.stars(10, 10), 3); assert.equal(C.stars(15, 10), 2); assert.equal(C.stars(16, 10), 1);
console.log('crates ok');
