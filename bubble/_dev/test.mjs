// node bubble/_dev/test.mjs：規則＋機器人玩家
import assert from 'assert'; import '../core.js'; const B = globalThis.BB, D = 1 / 60;
const mk = rows => { const s = B.newGame({ seed: 1, twist: 'normal' }); s.g = rows.map((t, r) => Array.from({ length: B.cols(r) }, (_, c) => t[c] && t[c] !== '.' ? +t[c] : -1)); s.drop = 0; s.shots = 0; s.fx = []; return s };
const go = s => { let i = 0; while (s.ball && i++ < 9999) B.step(s, D) };
// 關卡格式：偶數排 8 格、奇數排 7 格
B.LV.forEach((L, i) => L.forEach((t, r) => assert.equal(t.length, B.cols(r), `第 ${i + 1} 關第 ${r} 排`)));
assert(B.LV.length >= 20);
// 直直往上射，貼到正上方的格子
{ const s = mk(['11111111']); s.cur = 0; B.aim(s, 0); B.fire(s); go(s); assert(B.at(s, 1, 3) === 0 || B.at(s, 1, 4) === 0 || B.at(s, 1, 3) === 0, '貼在下一排'); assert.equal(B.count(s), 9) }
// 三顆同色破掉、底下掛著的掉下來、計分（10×破 + 10×2^掉）
{
  const s2 = mk(['0.111111', '0......', '2.......']); assert.deepEqual(B.floating(s2), []); s2.g[1][0] = -1; assert.deepEqual(B.floating(s2), [[2, 0]]) }
{ const s = mk(['33111111', '.2.....']); s.g[1][0] = 3; s.g[1][1] = -1; // 三顆 3：(0,0)(0,1)(1,0)
  const g = B.group(s, 0, 0); assert.equal(g.length, 3) }
assert.equal(B.dropPts(0), 0); assert.equal(B.dropPts(1), 20); assert.equal(B.dropPts(3), 80); assert.equal(B.dropPts(17), 1310720); assert.equal(B.dropPts(30), 1310720);
assert.equal(B.timeBonus(3), 50000); assert.equal(B.timeBonus(64.5), 440); assert.equal(B.timeBonus(70), 0);
// 實際射：左邊兩顆紅，射紅進去破三顆，掛在下面的掉下來
{ const s = mk(['00......', '.1.....', '..1.....']); s.g[1] = [-1, 1, -1, -1, -1, -1, -1]; s.g[2] = [-1, -1, 1, -1, -1, -1, -1, -1];
  // 把 1 掛在 0 下面：(1,0) 是 (0,0)(0,1) 的下方
  s.g[1] = [1, -1, -1, -1, -1, -1, -1]; s.g[2] = [-1, 1, -1, -1, -1, -1, -1, -1];
  s.g[0][2] = -1; s.cur = 0; // 射到 (0,2) 旁
  let ok = false; for (let a = -1.3; a <= 1.3; a += 0.005) { const t = B.trace(s, a); if (t.cell && t.cell[0] === 0 && t.cell[1] === 2) { B.aim(s, a); ok = true; break } } assert(ok, '找得到角度');
  B.fire(s); go(s); assert.equal(B.count(s), 0, '全破全掉'); assert.equal(s.phase, 'clear'); assert(s.score >= 30 + 40 + 40000, '破 3 + 掉 2 + 時間獎勵') }
// 碰牆反彈：斜射一定碰到牆再往上
{ const s = mk(['......11']); const t = B.trace(s, -1.2); assert(t.pts.length >= 3, '有反彈點'); assert(t.pts.some(p => Math.abs(p[0] - 0.5) < 1e-6)) }
// 天花板：每 every 發壓一格，泡泡一起往下；壓太低就輸
{ const s = mk(['01234567', '0123456']); const n = B.every(s); for (let i = 0; i < n; i++) { s.cur = 7; B.aim(s, 0.9 - i * 0.15); B.fire(s); go(s); if (s.phase !== 'play') break } assert.equal(s.drop, 1, '壓一格'); }
{ const s = mk(['01234567']); s.drop = B.ROWS - 2; s.shots = B.every(s) - 1; s.cur = 0; B.aim(s, 0.3); B.fire(s); go(s); assert.equal(s.phase, 'lose') }
// 太久不射自動發射
{ const s = mk(['01234567']); for (let i = 0; i < (B.IDLE + B.COUNT - .2) * 60; i++) B.step(s, D); assert(!s.ball); B.step(s, .3); assert(s.ball || s.shots === 1 || B.count(s) !== 8, '自動發射') }
// 顏色只出場上有的
{ for (let k = 0; k < 20; k++) { const s = B.newGame({ seed: k, level: 1 + k }); const c = B.colors(s); assert(c.includes(s.cur) && c.includes(s.nxt)) } }
// 過關→下一關
{ const s = B.newGame({ seed: 3 }); B.next(s); assert.equal(s.n, 2); assert.equal(s.phase, 'play') }
// 機器人：試很多角度挑最好的；err＝角度誤差、k＝考慮幾個角度
function value(s, a) { const t = B.trace(s, a); if (!t.cell) return -99; const [r, c] = t.cell; const c2 = { g: s.g.map(x => x.slice()), drop: s.drop }; B.put(c2, r, c, s.cur); const gr = B.group(c2, r, c); let v = 0; if (gr.length >= 3) { for (const [x, y] of gr) c2.g[x][y] = -1; v = 10 + gr.length + B.floating(c2).length * 3 } else v = (gr.length - 1) * 3; return v - (r + s.drop) * 0.6 }
function bot(seed, err, k, twist, cap = 30) { const s = B.newGame({ seed, twist }), R = B.rng(seed * 7 + 1); let i = 0;
  while (i++ < 4e5) { if (s.phase === 'clear') { if (s.n >= cap) break; B.next(s); continue } if (s.phase === 'lose') break;
    if (!s.ball) { let best = 0, bv = -1e9; for (let j = 0; j < k; j++) { const a = -B.AMAX + 0.02 + (2 * B.AMAX - 0.04) * j / (k - 1), v = value(s, a); if (v > bv) { bv = v; best = a } } B.aim(s, best + (R() - .5) * 2 * err); B.fire(s) } B.step(s, 1 / 30) }
  return s }
// 隨機關卡：同種子相同、10 個種子至少 8 種開局、沒有懸空、開局有得消、第 1 關顏色少
{ const key = s => JSON.stringify([s.tw.id, s.g]); assert.equal(key(B.newGame({ seed: 42 })), key(B.newGame({ seed: 42 })));
  assert(new Set(Array.from({ length: 10 }, (_, i) => key(B.newGame({ seed: i + 1 })))).size >= 8, '開局要不同');
  for (let k = 1; k <= 300; k++) { const s = B.newGame({ seed: k, level: 1 + k % 30 }); assert.deepEqual(B.floating(s), [], '懸空'); assert(B.playable(s), '開局有得消'); assert(B.count(s) >= 6); if (s.n === 1) assert(B.colors(s).length <= 3 + (s.tw.col || 0)); let prev = s.key; for (let j = 0; j < 4; j++) { B.next(s); assert.notEqual(s.key, prev, '不連續同一張'); prev = s.key; assert.deepEqual(B.floating(s), []) } } }
// 劇本：至少 6 種、約四分之一平常日、不連續同一種
{ assert(B.TW.length >= 7); for (const t of B.TW) { assert(t.n.length <= 5, t.n); assert(t.d.length <= 14, t.d) } let nm = 0; for (let k = 0; k < 2000; k++) { const t = B.pickTwist(B.rng(k), 'leak'); assert.notEqual(t.id, 'leak'); if (t.id === 'normal') nm++ } assert(nm > 380 && nm < 640, '平常日約四分之一 ' + nm) }
// 打得完：60 個種子，熟手機器人第 1 關都清得掉
{ let ok = 0; for (let k = 1; k <= 60; k++) { const s = bot(k, .008, 61, undefined, 1); if (s.phase === 'clear') ok++ } assert(ok >= 57, '第 1 關打得完 ' + ok + '/60') }
// 公平：每種劇本新手／熟手各 20 局（到第 12 關為止），分數中位數在平常日的 0.75～1.3 倍
const med = a => a.sort((x, y) => x - y)[a.length >> 1], tab = [];
const base = { lo: med(Array.from({ length: 20 }, (_, i) => bot(i + 1, .05, 25, 'normal', 8).score)), hi: med(Array.from({ length: 20 }, (_, i) => bot(i + 1, .008, 41, 'normal', 8).score)) };
for (const t of B.TW) { const lo = med(Array.from({ length: 20 }, (_, i) => bot(i + 1, .05, 25, t.id, 8).score)), hi = med(Array.from({ length: 20 }, (_, i) => bot(i + 1, .008, 41, t.id, 8).score)), rl = lo / base.lo, rh = hi / base.hi; tab.push(`${t.n}\t新手 ${rl.toFixed(2)}\t熟手 ${rh.toFixed(2)}`); if (process.env.TW !== '1') { assert(rl >= .75 && rl <= 1.3, t.n + ' 新手 ' + rl); assert(rh >= .75 && rh <= 1.3, t.n + ' 熟手 ' + rh) } }
console.log(tab.join('\n'));
const runs = (e, k) => Array.from({ length: 11 }, (_, i) => bot(i + 1, e, k, 'normal', 20)).sort((a, b) => a.n - b.n), lo = runs(.05, 25), hi = runs(.008, 41);
console.log(`bubble：平常日新手中位到第 ${lo[5].n} 關（${lo[5].score} 分，最差第 ${lo[0].n} 關）、熟手中位第 ${hi[5].n} 關（${hi[5].score} 分）`);
assert(lo[2].n >= 4, '新手大多過得了前三關'); assert(hi[5].n >= lo[5].n, '熟手不比新手差');
console.log('bubble ok');
