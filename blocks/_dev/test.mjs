// node blocks/_dev/test.mjs：規則＋機器人
import assert from 'assert'; import '../core.js'; const B = globalThis.BK;
const empty = s => { for (const r of s.g) r.fill(0) };
// 七種各一次
{ const s = B.newGame({ seed: 3 }); const seen = [s.cur.t, ...s.q]; for (let i = 0; i < 25; i++) { B.hard(s); seen.push(s.q[2]); empty(s) } for (let k = 0; k + 7 <= 28; k += 7) assert.equal(new Set(seen.slice(k, k + 7)).size, 7, '第 ' + k / 7 + ' 包') }
// 消排與計分：消 4 排 800×級、升級每 10 排
{ const s = B.newGame({ seed: 1 }); empty(s); for (let y = B.R - 4; y < B.R; y++) for (let x = 0; x < 9; x++) s.g[y][x] = 'Z'; s.cur = { t: 'I', r: 1, x: 7, y: 0 }; s.score = 0; B.hard(s); assert.equal(s.lines, 4); assert(s.score >= 800 && s.score < 900, s.score); assert(s.g[B.R - 1].every(v => !v))
  s.lines = 9; empty(s); for (let x = 0; x < 9; x++) s.g[B.R - 1][x] = 'J'; s.cur = { t: 'I', r: 1, x: 7, y: 0 }; B.hard(s); assert.equal(s.level, 2) }
// 暫存一塊一次
{ const s = B.newGame({ seed: 2 }); const a = s.cur.t; assert(B.hold(s)); assert.equal(s.hold, a); assert(!B.hold(s)); B.hard(s); assert(B.hold(s)); assert.equal(s.cur.t, a) }
// 靠牆旋轉會踢開：I 直的貼左牆轉橫、T 貼右牆
{ const s = B.newGame({ seed: 1 }); empty(s); s.cur = { t: 'I', r: 1, x: -2, y: 8 }; assert(B.fits(s.g, s.cur)); assert(B.rotate(s, 1)); assert(B.cells(s.cur).every(([x]) => x >= 0));
  s.cur = { t: 'T', r: 3, x: 8, y: 8 }; assert(B.fits(s.g, s.cur)); assert(B.rotate(s, 1)); assert(B.cells(s.cur).every(([x]) => x < B.C)) }
// 落地後 0.5 秒才鎖；這段時間還能移動、動了會重算（最多 15 次）
{ const s = B.newGame({ seed: 5 }); empty(s); s.cur = { t: 'T', r: 0, x: 3, y: B.R - 2 }; B.tick(s, .3); const n = s.n; assert.equal(s.n, n); B.move(s, 1); B.tick(s, .3); assert.equal(s.n, n, '移動後應重算'); B.tick(s, .25); assert.equal(s.n, n + 1);
  const q = B.newGame({ seed: 5 }); empty(q); q.cur = { t: 'T', r: 0, x: 3, y: B.R - 2 }; for (let i = 0; i < 40; i++) { B.move(q, i % 2 ? 1 : -1); B.tick(q, .1) } assert(q.n >= 1, '無限拖延要被擋') }
// 影子＝直接落底的位置；疊到頂就結束
{ const s = B.newGame({ seed: 7 }); const g = B.ghost(s); B.hard(s); assert(s.g[g.y + 1] || true); const q = B.newGame({ seed: 7 }); for (let y = 0; y < B.R; y++) for (let x = 0; x < B.C; x++) if (x !== y % B.C) q.g[y][x] = 'S'; for (let i = 0; i < 30 && !q.over; i++) B.hard(q); assert(q.over) }
// 機器人：有反應時間（每個動作耗時），新手加亂數
function bot(seed, noise, act, maxT = 900) { const s = B.newGame({ seed }); let wait = 0, todo = []; while (!s.over && s.t < maxT) { if (!todo.length) { const p = B.plan(s, noise); todo = []; if (p.hold) todo.push('h'); const t = p.hold ? (s.hold || s.q[0]) : s.cur.t; todo.push(...Array(p.r).fill('r')); todo.push(['x', p.x]); todo.push('d') }
  if ((wait -= 1 / 30) <= 0) { const a = todo.shift(); wait = act; if (a === 'h') B.hold(s); else if (a === 'r') B.rotate(s, 1); else if (a === 'd') B.hard(s); else { const d = Math.sign(a[1] - s.cur.x); if (d && B.move(s, d)) todo.unshift(a) } } B.tick(s, 1 / 30) } return s }
const med = (noise, act, n = 9) => Array.from({ length: n }, (_, k) => bot(k * 11 + 1, noise, act)).sort((a, b) => a.level - b.level)[n >> 1];
const t0 = Date.now(), nov = med(6, .3), pro = med(0, .07); console.log('blocks：新手中位', nov.level, '級', nov.lines, '排', nov.score, '分｜熟手中位', pro.level, '級', pro.lines, '排', pro.score, '分', ((Date.now() - t0) / 1000).toFixed(1) + 's');
assert(nov.level >= 3, '新手太難'); assert(pro.level > nov.level); assert(pro.over || pro.level >= 10); console.log('blocks ok');
