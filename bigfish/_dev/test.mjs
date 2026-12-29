// node bigfish/_dev/test.mjs：規則＋機器人
import assert from 'assert'; import '../core.js'; const B = globalThis.BF, D = 1 / 60;
const at = (s, k, dx = 0) => { const f = { k, r: B.FR[k], x: s.p.x + dx, y: s.p.y, vx: 0, ph: 0, chase: 0, dead: 0 }; s.fish = [f]; return f };
// 吃得下：同級以下；吃不下：比自己大（第 4 級永遠吃不下）
{ const s = B.newGame(); s.p.inv = 0; at(s, 0); B.step(s, D); assert.equal(s.eaten, 1); assert.equal(s.score, 10); at(s, 1); B.step(s, D); assert.equal(s.lives, B.LIVES - 1) }
{ const s = B.newGame(); s.tier = 2; s.p.inv = 0; at(s, 2); B.step(s, D); assert.equal(s.eaten, 1); s.p.inv = 0; at(s, 3); B.step(s, D); assert.equal(s.lives, 2) }
// 成長條：過第一個紅三角變大、填滿過關、新關從小魚開始
{ const s = B.newGame(); s.p.inv = 9; const [m1] = B.mark(1); for (let i = 0; i < m1; i++) { at(s, 0); B.step(s, D) } assert.equal(s.tier, 1); s.g = B.goal(1) - 1; at(s, 0); B.step(s, D); assert(s.clear > 0); for (let i = 0; i < 200; i++) B.step(s, D); assert.equal(s.lv, 2); assert.equal(s.tier, 0) }
// 連吃：6 隻＝2 倍、12 隻＝3 倍；停太久就掉
{ const s = B.newGame(); s.p.inv = 9; for (let i = 0; i < 12; i++) { at(s, 0); B.step(s, D); if (i === 5) assert.equal(s.mult, 2) } assert.equal(s.mult, 3); s.fish = []; for (let i = 0; i < 60 * 3; i++) B.step(s, D); assert(s.mult < 3) }
// 衝刺有冷卻；水母電到變慢、水雷扣命
{ const s = B.newGame(); assert(B.dash(s)); assert(!B.dash(s)); s.p.inv = 0; s.fish = []; s.haz = [{ k: 'jelly', x: s.p.x, y: s.p.y, vy: 0, r: 16, ph: 0 }]; B.step(s, D); assert(s.p.stun > 0 && s.lives === 3); s.haz = [{ k: 'mine', x: s.p.x, y: s.p.y, vy: 0, r: 14, ph: 0 }]; B.step(s, D); assert.equal(s.lives, 2) }
// 機器人：sk 0 新手（反應慢、看得近），1 熟手
function bot(seed, sk) { const s = B.newGame({ seed }); let a = seed * 91 + 5, R = () => (a = a * 16807 % 2147483647) / 2147483647, think = 0, i = 0;
  while (!s.over && s.lv < 15 && i++ < 60 * 600) { B.step(s, D); s.ev = []; if ((think -= D) > 0) continue; think = sk ? .08 : .3 + R() * .2; const p = s.p, see = sk ? 220 : 130;
    const threat = s.fish.filter(f => !B.edible(s, f) && Math.hypot(f.x - p.x, f.y - p.y) < see).concat(s.haz.filter(h => h.k === 'mine' && Math.hypot(h.x - p.x, h.y - p.y) < see * .6));
    if (threat.length && R() < (sk ? 1 : .6)) { let vx = 0, vy = 0; for (const f of threat) { const d = Math.hypot(p.x - f.x, p.y - f.y) || 1; vx += (p.x - f.x) / d; vy += (p.y - f.y) / d } B.point(s, Math.max(30, Math.min(s.w - 30, p.x + vx * 150)), Math.max(30, Math.min(s.h - 30, p.y + vy * 150))); if (sk && threat.some(f => Math.hypot(f.x - p.x, f.y - p.y) < 80)) B.dash(s); continue }
    const food = s.fish.filter(f => B.edible(s, f)).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    if (food) B.point(s, food.x + (sk ? 0 : (R() - .5) * 40), food.y + (sk ? 0 : (R() - .5) * 40)); else B.point(s, s.w / 2, s.h / 2) }
  return s }
const run = k => Array.from({ length: 41 }, (_, i) => bot(i + 1, k)).sort((a, b) => a.score - b.score), f = q => `中位 ${q[20].score} 分（第 ${q[20].lv} 關）、最差第 ${q[0].lv} 關、最好 ${q[40].score}`;
const lo = run(0), hi = run(1); console.log('bigfish：新手', f(lo), '｜熟手', f(hi));
assert(lo.filter(s => s.lv >= 3).length >= 30, '新手大多要過前兩關'); assert(hi[20].score > lo[20].score * 1.4); console.log('bigfish ok');
