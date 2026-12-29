// node snow/_dev/test.mjs：規則＋機器人
import assert from 'assert'; import '../core.js'; const C = globalThis.SC, D = 1 / 60;
// 開局：我方 3 人在右下、敵方 3 人在左上；每關多一人
{ const s = C.newGame(); assert.equal(C.alive(s, 1).length, 3); assert.equal(C.alive(s, 0).length, 3); assert(C.alive(s, 1).every(C.mine) && C.alive(s, 0).every(C.theirs)); assert.equal(C.newGame({ lv: 4 }).kids.filter(k => !k.team).length, 6) }
// 按住越久丟越遠；打中 3 次倒下、得 1 分
{ const s = C.newGame(); s.pause = 0; const e = C.alive(s, 0); e.forEach(k => { k.cd = 99 }); const t = e[0], k = s.sel; Object.assign(t, { x: k.x - 330, y: k.y - 330 }); const T0 = [t.x, t.y];
  for (const k2 of e.slice(1)) Object.assign(k2, { x: 30, y: 30, tx: 30, ty: 30 });
  for (let n = 0; n < 3; n++) { t.tx = t.x; t.ty = t.y; const d = Math.hypot(t.x - k.x, t.y - k.y); C.charge(s, t.x, t.y); const need = (d - 110) / 610 * C.CH; let w = 0; while (w < need - 1e-9) { C.step(s, D); w += D; C.charge(s, t.x, t.y) } k.ch = need; C.release(s); assert.equal(s.balls.length, 1); for (let i = 0; i < 200 && s.balls.length; i++) { [t.x, t.y] = T0; t.tx = t.x; t.ty = t.y; C.step(s, D) } [t.x, t.y] = T0; t.tx = t.x; t.ty = t.y; t.stun = 0 }
  assert(t.down && s.score === 1) }
// 雪堡擋住低飛的雪球
{ const s = C.newGame(); s.pause = 0; C.alive(s, 0).forEach(k => k.cd = 99); const f = C.FORTS[1], k = s.sel; Object.assign(k, { x: f.x + 100, y: f.y + 100 }); s.balls.push({ x: f.x + 30, y: f.y, z: 10, ux: -1, uy: 0, d: 40, go: 39, team: 1 }); C.step(s, D); assert.equal(s.balls.length, 0) }
// 我方不能走進敵區
{ const s = C.newGame(); s.pause = 0; C.alive(s, 0).forEach(k => k.cd = 99); C.walkTo(s, 10, 10); for (let i = 0; i < 600; i++) C.step(s, D); assert(C.mine(s.sel) || s.sel.x + s.sel.y >= C.S * 1.08 - 1) }
// 機器人：sk 0 新手（瞄不準、不閃），1 熟手
function bot(seed, sk) { const s = C.newGame({ seed }); let a = seed * 77 + 3, R = () => (a = a * 16807 % 2147483647) / 2147483647, w = .5, plan = null, i = 0;
  while (!s.over && s.lv < 30 && i++ < 60 * 900) { C.step(s, D); s.ev = [];
    if (plan) { if ((plan.t -= D) <= 0) { C.release(s); plan = null; w = sk ? .35 : 1 + R() } continue }
    if (sk) for (const k of C.alive(s, 1)) for (const b of s.balls) if (b.team === 0 && Math.hypot(b.x + b.ux * b.d - b.go * b.ux - k.x, b.y + b.uy * (b.d - b.go) - k.y) < 26 && b.d - b.go < 200) { s.sel = k; C.walkTo(s, k.x + b.uy * 50, k.y - b.ux * 50) }
    if ((w -= D) > 0) continue; const me = C.alive(s, 1), en = C.alive(s, 0); if (!me.length || !en.length) continue;
    const k = me[R() * me.length | 0]; C.grab(s, k); const t = en.reduce((p, q) => Math.hypot(q.x - k.x, q.y - k.y) < Math.hypot(p.x - k.x, p.y - k.y) ? q : p), e = sk ? 8 : 34;
    const px = t.x + (R() - .5) * e, py = t.y + (R() - .5) * e, d = Math.hypot(px - k.x, py - k.y) + (R() - .5) * e * 2; if (d < 120) { C.walkTo(s, k.x + 60, k.y + 60); w = .5; continue }
    if (C.charge(s, px, py)) plan = { t: Math.min(1, (d - 110) / 610) * C.CH } }
  return s }
const run = k => Array.from({ length: 41 }, (_, i) => bot(i + 1, k)).sort((a, b) => a.score - b.score), f = q => `中位 ${q[20].score} 分（第 ${q[20].lv} 關）、最差 ${q[0].lv} 關、最好 ${q[40].score} 分`;
const lo = run(0), hi = run(1); console.log('snow：新手', f(lo), '｜熟手', f(hi));
assert(lo.filter(s => s.lv >= 3).length >= 30, '新手大多要過前兩關'); assert(hi[20].score > lo[20].score * 1.5); assert(hi.every(s => s.over || s.lv >= 30)); console.log('snow ok');
