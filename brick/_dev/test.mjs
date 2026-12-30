// node brick/_dev/test.mjs：規則、碰撞、機器人
import assert from 'assert'; import '../core.js'; const K = globalThis.BRK, D = 1 / 60;
// 20 張圖、每張 13 欄、都有可打的磚
{ const M = K.maps(); assert(M.length >= 20); for (const m of M) { assert(m.rows.every(r => r.length === 13), m.n); assert(m.rows.join('').match(/[1-8S]/), m.n) } }
// 發球：按一下就飛；3 秒不按自己發
{ const s = K.newGame({}); K.step(s, { px: 200 }, D); assert(s.balls[0].stuck); K.step(s, { px: 200, fire: 1 }, D); assert(!s.balls[0].stuck && s.balls[0].vy < 0); const q = K.newGame({}); for (let i = 0; i < 200; i++) K.step(q, { px: 200 }, D); assert(!q.balls[0].stuck) }
// 落點決定角度：打在右邊往右飛、左邊往左飛
{ const go = dx => { const s = K.newGame({}); s.br = [{ x: 0, y: 60, c: '1', hp: 1 }]; s.balls = [{ x: 208 + dx, y: K.PY - 30, vx: 0, vy: 300 }]; for (let i = 0; i < 20; i++) K.step(s, { px: 208 }, D); return s.balls[0].vx }; assert(go(25) > 100 && go(-25) < -100 && Math.abs(go(0)) < 40) }
// 高速不穿磚、不穿板：每一格球都不會在磚裡
{ const s = K.newGame({ stage: 3 }); s.foeT = 1e9; for (const b of s.balls) b.stuck = 0; s.balls[0].vx = 900; s.balls[0].vy = -1300; let lost = 0; for (let i = 0; i < 60 * 20 && !s.over; i++) { const n = s.br.length; K.step(s, { px: s.balls[0] ? s.balls[0].x : 200 }, D); for (const b of s.balls) for (const q of s.br) assert(!(b.x > q.x + 2 && b.x < q.x + K.BW - 2 && b.y > q.y + 2 && b.y < q.y + K.BH - 2), '球卡進磚裡'); if (s.dying) lost++ } assert.equal(lost, 0, '板子在球下面卻掉球') }
// 卡牆角：只剩打不破的磚，球不能永遠橫著彈（太久會被微調）
{ const s = K.newGame({}); s.br = [{ x: 0, y: 200, c: 'G', hp: Infinity }, { x: 384, y: 200, c: 'G', hp: Infinity }, { x: 192, y: 100, c: '1', hp: 1 }]; s.balls = [{ x: 100, y: 300, vx: 400, vy: -1 }]; s.foeT = 1e9; let minVy = 1e9; for (let i = 0; i < 60 * 45 && s.br.length > 2; i++) { K.step(s, { px: s.balls[0] ? s.balls[0].x : 200 }, D); if (s.balls[0]) minVy = Math.min(minVy, Math.abs(s.balls[0].vy)) } assert(minVy > 50, '球太橫 ' + minVy); assert.equal(s.br.length, 2, '45 秒內要打到最後一塊') }
// 鐵磚要打多下、銅磚打不破；膠囊一次一種
{ const s = K.newGame({}); s.br = [{ x: 192, y: 100, c: 'S', hp: 2 }, { x: 0, y: 100, c: 'G', hp: Infinity }]; s.balls = [{ x: 208, y: 140, vx: 0, vy: -300 }]; for (let i = 0; i < 30; i++) K.step(s, { px: 208 }, D); assert.equal(s.br[0].hp, 1)
  const q = K.newGame({}); q.caps = [{ x: 208, y: K.PY - 2, k: 'long' }]; K.step(q, { px: 208 }, D); assert.equal(q.eff, 'long'); q.caps = [{ x: 208, y: K.PY - 2, k: 'laser' }]; K.step(q, { px: 208 }, D); assert.equal(q.eff, 'laser'); assert.equal(q.pad.tw, 64); q.balls[0].stuck = 0; q.balls[0].vy = -200; K.step(q, { px: 208, fire: 1 }, D); assert(q.shots.length === 2)
  const m = K.newGame({}); m.balls[0].stuck = 0; m.balls[0].vy = -200; m.caps = [{ x: 208, y: K.PY - 2, k: 'multi' }]; K.step(m, { px: 208 }, D); assert.equal(m.balls.length, 3); const w = K.newGame({}); w.caps = [{ x: 208, y: K.PY - 2, k: 'warp' }]; K.step(w, { px: 208 }, D); for (let i = 0; i < 120; i++) K.step(w, { px: 208 }, D); assert.equal(w.stage, 2) }
// 機器人：追預測落點，有反應延遲與誤差、板子速度上限
function bot(seed, err, vmax, lag) { const s = K.newGame({ seed }); let px = 208, tx = 208, tt = 0; while (!s.over && s.t < 600) { if ((tt -= D) <= 0) { tt = lag; const b = s.balls.filter(b => b.vy > 0).sort((a, c) => c.y - a.y)[0]; const c = s.caps[0]; let x = b ? K.landX(s, b) : null; if (x == null && c) x = c.x; if (x == null) x = 208; let off = 0; const t = s.br.filter(q => q.c !== 'G'); if (b && t.length && x != null) { const q = t[Math.floor(s.R() * t.length)], ang = Math.max(-1, Math.min(1, Math.atan2(q.x + 16 - x, K.PY - q.y) )); off = ang / 1.05 * s.pad.w / 2 } tx = x - off * .9 + (s.R() - .5) * 2 * err } px += Math.sign(tx - px) * Math.min(Math.abs(tx - px), vmax * D); K.step(s, { px, fire: s.eff === 'laser' && s.R() < .1 }, D) } return s }
const N = 30, nov = Array.from({ length: N }, (_, k) => bot(k * 13 + 1, 34, 330, .18)), st = nov.map(s => s.stage).sort((a, b) => a - b), fail1 = st.filter(x => x === 1).length;
const pro = Array.from({ length: 9 }, (_, k) => bot(k * 7 + 3, 4, 900, .03)).map(s => s.stage).sort((a, b) => a - b), nt = nov.map(s => (s.over ? "x" : "") + Math.round(s.t)).join(" ");
console.log('brick：新手 30 局關數', st.join(' '), '｜第 1 關沒過', fail1, '｜新手時間', nt, '｜熟手中位', pro[4], '關');
assert(fail1 <= 2 && st[15] >= 3 && pro[4] > st[15]); console.log('brick ok');
