// node marble/_dev/test.mjs：規則＋機器人玩家
import assert from 'assert'; import '../core.js'; const M = globalThis.MB, dt = 1 / 60, D = M.D;
const run = (S, n) => { for (let i = 0; i < n; i++) M.step(S, dt) };
// 6 條軌道：在畫面裡、不貼石像、不同圈之間留得下一顆珠
assert(M.TRACKS.length >= 6);
for (const t of M.TRACKS) { for (let s = 60; s <= t.L; s += 3) { const x = t.X[s], y = t.Y[s]; assert(x >= M.R && y >= M.R && x <= M.W - M.R && y <= M.H - M.R, t.name + ' 出界'); assert(Math.hypot(x - t.sx, y - t.sy) > 70, t.name + ' 太靠石像'); for (let u = s + 90; u <= t.L; u += 6) assert(Math.hypot(x - t.X[u], y - t.Y[u]) > D + 6, t.name + ' 圈太擠') } assert(t.L > 1500, t.name) }
// 擺一條固定的鏈
const chain = (cols, lvl = 1) => { const S = M.newGame({ seed: 5, lvl, tw: 'normal' }); S.rush = false; S.full = true; S.powCD = 1e9; S.coinCD = 1e9; S.b = cols.map((c, i) => ({ c, s: 400 + i * D })); return S };
const shootAt = (S, i, front) => { const b = S.b[i]; M.insert(S, i, (() => { const [x, y] = M.pos(S.tr, b.s), [fx, fy] = M.pos(S.tr, b.s + (front ? 6 : -6)); return { x: x + (fx - x) * 2, y: y + (fy - y) * 2, c: S.cur } })()) };
// 插入：不成三顆就只是多一顆，後面被推開
{ const S = chain([0, 1, 2, 3]); S.cur = 0; shootAt(S, 2, true); assert.equal(S.b.length, 5); assert.deepEqual(S.b.map(q => q.c), [0, 1, 2, 0, 3]); run(S, 30); for (let i = 0; i < 4; i++) assert(S.b[i + 1].s - S.b[i].s >= D - .5) }
// 三顆同色就消，加分
{ const S = chain([1, 0, 0, 2]); S.cur = 0; const sc = S.score; shootAt(S, 2, true); assert.deepEqual(S.b.map(q => q.c), [1, 2]); assert.equal(S.score - sc, 30) }
// 消掉後兩邊同色 → 吸回來再消（連鎖），連鎖加分
{ const S = chain([1, 1, 0, 0, 1, 3]); S.cur = 0; shootAt(S, 3, true); assert.deepEqual(S.b.map(q => q.c), [1, 1, 1, 3]); run(S, 60); assert.deepEqual(S.b.map(q => q.c), [3]); assert(S.score >= 30 + 30 + 100, '連鎖分') }
// 斷開的前段不會自己動，兩邊不同色也不會吸
{ const S = chain([1, 2, 0, 0, 3, 3]); S.full = true; S.cur = 0; shootAt(S, 3, true); const s0 = S.b[2].s; run(S, 60); assert.equal(S.b[2].s, s0); assert(S.b[0].s > 400) }
// 特殊珠：倒退、減速、瞄準、爆炸
{ for (const p of M.POW) { const S = chain([1, 0, 0, 2, 2, 3, 3, 1, 1]); S.b[1].p = p; S.cur = 0; shootAt(S, 2, true);
  if (p === 'back') { const s0 = S.b[0].s; run(S, 30); assert(S.b[0].s < s0) } if (p === 'slow') assert(S.slow > 0); if (p === 'aim') assert(S.aimT > 0); if (p === 'bomb') assert(S.b.length < 6) } }
// 只發得出場上還有的顏色；可以換珠
{ const S = chain([2, 2, 3]); run(S, 1); assert([2, 3].includes(S.cur) && [2, 3].includes(S.nx)); const a = S.cur, b = S.nx; M.swap(S); assert.equal(S.cur, b); assert.equal(S.nx, a) }
// 進洞扣一命，同一關重來；沒命就結束
{ const S = M.newGame({ seed: 1, tw: 'normal' }); S.b = [{ c: 0, s: S.tr.L }]; S.full = true; run(S, 200); assert.equal(S.lives, 2); assert.equal(S.n, 1); assert(S.b.length > 0); S.lives = 1; S.b.push({ c: 0, s: S.tr.L }); run(S, 300); assert.equal(S.phase, 'over') }
// 進度條滿就不出新珠，清光過關、換下一條軌道
{ const S = M.newGame({ seed: 2, tw: 'normal' }); run(S, 120); add: { S.lp = S.L.goal; S.full = true } const n = S.b.length; run(S, 60); assert(S.b.length <= n); S.b = []; run(S, 200); assert.equal(S.n, 2); assert.notEqual(S.tr, M.TRACKS[0]) }
// 開場珠子會先衝一段再慢下來
{ const S = M.newGame({ seed: 3, tw: 'normal' }); run(S, 120); const h = S.b[S.b.length - 1].s; assert(h > S.tr.L * .15 && h < S.tr.L * .45, '開場衝 ' + h) }
// ---------- 機器人 ----------
function bot(seed, err, wait, maxT = 2400, tw = 'normal') { const S = M.newGame({ seed, tw }); let R = (() => { let a = seed * 9301 + 7; return () => (a = (a * 16807) % 2147483647) / 2147483647 })(), cd = 1, T = 0;
  while (S.phase !== 'over' && T < maxT) { T += dt;
    if ((cd -= dt) <= 0 && !S.dying && S.phase === 'play') { cd = wait * (.6 + R() * .8);
      const pick = c => { let best = null, bv = -1; for (let i = 0; i < S.b.length; i++) { const q = S.b[i]; if (q.c !== c || q.s < 20) continue; const pair = (S.b[i + 1] && S.b[i + 1].c === c) || (S.b[i - 1] && S.b[i - 1].c === c); const [x, y] = M.pos(S.tr, q.s); let blocked = false; const A = Math.atan2(y - S.tr.sy, x - S.tr.sx), d = Math.hypot(x - S.tr.sx, y - S.tr.sy); for (const o of S.b) { if (o === q || o.s < 0) continue; const [ox, oy] = M.pos(S.tr, o.s), od = Math.hypot(ox - S.tr.sx, oy - S.tr.sy); if (od < d - 4) { let da = Math.abs(Math.atan2(oy - S.tr.sy, ox - S.tr.sx) - A); if (da > Math.PI) da = 2 * Math.PI - da; if (da * od < D * .95) { blocked = true; break } } } if (blocked) continue; const v = (pair ? 2 : 1) + q.s / S.tr.L; if (v > bv) { bv = v; best = [x, y] } } return [best, bv] };
      let [t, v] = pick(S.cur); const [t2, v2] = pick(S.nx); if (v2 > v + .5) { M.swap(S); t = t2 } if (t) { M.aim(S, Math.atan2(t[1] - S.tr.sy, t[0] - S.tr.sx) + (R() - .5) * 2 * err); M.fire(S) } else { M.aim(S, R() * 7); M.fire(S) } }
    M.step(S, dt) } return S }
const many = (e, w, n = 11) => Array.from({ length: n }, (_, i) => bot(i + 1, e, w)).sort((a, b) => a.n - b.n), lo = many(.1, 1.5), hi = many(.015, .45);
console.log(`marble：新手中位到第 ${lo[5].n} 關（${lo[5].score} 分，最差第 ${lo[0].n} 關）、熟手中位第 ${hi[5].n} 關（${hi[5].score} 分）`);
assert(lo[5].n >= 3, '新手要過得了前兩關'); assert(lo[0].n >= 2, '最差的新手也要過第一關'); assert(hi[5].n > lo[5].n, '熟手要比較遠'); 
// 隨機：同種子相同、10 個種子至少 8 種開局、軌道都有效、第 1 關從長的抽、不連續同軌、劇本不連兩局
const sig = S => S.tw.id + S.tr.name + S.tr.L + S.tr.X[50].toFixed(1) + S.L.pal.join('');
{ const a = M.newGame({ seed: 42 }), b = M.newGame({ seed: 42 }); assert.equal(sig(a), sig(b)); run(a, 300); run(b, 300); assert.equal(a.score, b.score); assert.deepEqual(a.b.map(q => q.c), b.b.map(q => q.c)) }
assert(new Set(Array.from({ length: 10 }, (_, i) => sig(M.newGame({ seed: 100 + i })))).size >= 8);
{ const long = M.TRACKS.map((t, k) => [t.L, k]).sort((a, b) => b[0] - a[0]).slice(0, 2).map(x => x[1]); let ok = 0, t0 = Date.now(), worst = 0;
  for (let i = 0; i < 40; i++) { const S = M.newGame({ seed: 500 + i }); assert(long.includes(S.order[0])); for (let n = 2; n <= 8; n++) { const t1 = Date.now(); S.n = n; M.start(S); worst = Math.max(worst, Date.now() - t1); assert.notEqual(S.order[n - 1], S.order[n - 2]); assert(S.L.pal.length >= 3); if (M.valid(S.tr)) ok++ } }
  assert(ok >= 270, '變形軌道有效 ' + ok); assert(worst < 50, '產生軌道 ' + worst + 'ms') }
{ let last = null; for (let i = 0; i < 60; i++) { const S = M.newGame({ seed: 900 + i, last }); assert.notEqual(S.tw.id, last); last = S.tw.id } }
{ const c = {}; for (let i = 0; i < 400; i++) { const id = M.newGame({ seed: 2000 + i }).tw.id; c[id] = (c[id] || 0) + 1 } assert(c.normal > 60 && c.normal < 140, '平常日約四分之一 ' + c.normal); assert.equal(Object.keys(c).length, M.TW.length) }
// 公平：每種劇本新手、熟手各 20 局，分數中位在平常日 0.75～1.3 倍
const med = a => a.map(S => S.score).sort((x, y) => x - y)[a.length >> 1], fair = {};
for (const t of M.TW) { const L = Array.from({ length: 20 }, (_, i) => bot(i + 1, .1, 1.5, 300, t.id)), H = Array.from({ length: 20 }, (_, i) => bot(i + 1, .05, .8, 300, t.id)); fair[t.id] = [med(L), med(H), L.filter(S => S.n >= 2).length, L.filter(S => S.phase !== 'over').length + '/' + H.filter(S => S.phase !== 'over').length] }
const base = fair.normal; console.log(Object.entries(fair).map(([k, v]) => `${k} 新手 ${(v[0] / base[0]).toFixed(2)} 熟手 ${(v[1] / base[1]).toFixed(2)} 過第1關 ${v[2]}/20 未結束 ${v[3]} ${v[0]} ${v[1]}`).join('\n'));
for (const [k, v] of Object.entries(fair)) { assert(v[0] / base[0] >= .75 && v[0] / base[0] <= 1.3, k + ' 新手比例'); assert(v[1] / base[1] >= .75 && v[1] / base[1] <= 1.3, k + ' 熟手比例'); assert(v[2] >= base[2] - 2, k + ' 第 1 關過關率') }
console.log('marble ok');
