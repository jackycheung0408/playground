// node fly/_dev/test.mjs：規則＋機器人
import assert from 'assert'; import '../core.js'; const F = globalThis.FY, D = 1 / 60;
const fly = (o = {}) => { const s = F.newGame({ seed: 1 }); s.ph = 'fly'; s.next = 1e9; Object.assign(s, { x: 1000, h: 60, vx: 800, vy: -200 }, o); return s }, meet = (k, o) => { const s = fly(o); s.ppl = [{ x: 1008, k, hit: 0 }]; F.step(s, D); return s };
assert(meet('ama').vy > 600); assert(meet('bat').vx > 1200); assert(meet('tramp', { vy: -500 }).vy > 800); assert.equal(meet('rider', { ups: 1 }).ups, 2); assert.equal(meet('rider').ups, 3); assert(meet('dog').vx < 560); assert(meet('nap').vx < 640);
assert(meet('sumo').over); { const s = meet('sumo', { down: true }); assert(!s.over && s.vy > 0) }
// 下降按＝往上撞（扣次數），上升按＝往下撞（要集滿）
{ const s = fly(); F.press(s); assert.equal(s.ups, 2); assert(s.vy > 0); F.press(s); assert(s.vy > 0); s.meter = 100; F.press(s); assert(s.vy < 0 && s.down && s.meter === 0); s.ups = 0; const v = s.vy; F.press(s); assert.equal(s.vy, v) }
// 速度很快也不會穿過路人；沒人的話一定會停
{ const s = fly({ vx: 2600, h: 40, vy: -10 }); s.ppl = [{ x: 1020, k: 'bat', hit: 0 }]; F.step(s, D); assert.equal(s.hits, 1); const q = fly({ vx: 2600, vy: 900 }); let i = 0; while (!q.over && i++ < 6000) F.step(q, D); assert(q.over) }
// 機器人 sk：0 亂按、1 會看
function bot(seed, sk) { const s = F.newGame({ seed }); let a = seed * 53 + 7, R = () => (a = a * 16807 % 2147483647) / 2147483647, i = 0, w = .4 + R(); for (let k = 0; k < 5; k++) R();
  while (!s.over && i++ < 60 * 1200) { F.step(s, D); s.ev = []; if ((w -= D) > 0) continue; if (s.ph === 'angle' || s.ph === 'power') { const g = s.ph === 'angle' ? 42 : 100; if (R() < (sk ? 0 : .04) || Math.abs(s.gauge - g) < (sk ? 5 : 1.5)) { F.press(s); w = .3 } continue } if (s.ph !== 'fly') continue;
    if (!sk) { if (R() < .012) F.press(s); continue }
    const land = (vy, vx) => { const t = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * F.G * (s.h - 60)))) / F.G; return s.x + vx * t }, at = (x, r) => s.ppl.find(p => !p.hit && Math.abs(p.x - x) < r); if (s.vy < 0 && s.h < 190 && s.h > 70) { const p = at(land(s.vy, s.vx), 50); if ((!p || F.KIND[p.k].bad) && R() < .5) { F.press(s); w = .15 } } else if (s.vy > 0 && s.meter >= 100 && s.h > 100) { const t = (s.h - 60) / 1050, p = at(s.x + (s.vx + 190) * t, 26); if (p && (!F.KIND[p.k].bad || p.k === 'sumo') && R() < .3) { F.press(s); w = .15 } } } return s }
const run = k => Array.from({ length: 41 }, (_, i) => bot(i + 1, k)).sort((a, b) => a.x - b.x), f = q => `中位 ${F.dist(q[20])} 公尺、${q[20].t.toFixed(0)} 秒、最好 ${F.dist(q[40])}`, lo = run(0), hi = run(1); console.log('fly：亂按', f(lo), '｜熟手', f(hi)); console.log('結束原因', [lo, hi].map(q => q.filter(s => s.why[0] === '被').length + ' 次被接住/41').join('、'));
assert(hi.every(s => s.over) && F.dist(hi[20]) > F.dist(lo[20]) * 1.8 && F.dist(lo[20]) > 150); console.log('fly ok');
