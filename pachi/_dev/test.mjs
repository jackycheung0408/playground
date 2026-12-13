// node pachi/_dev/test.mjs
import { createRequire } from 'module'; const C = createRequire(import.meta.url)('../core.js');
let fail = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fail = 1 };
function play(seed, pol) { const g = C.newGame(seed); while (!g.over) { if (g.t < C.TIME) C.launch(g, pol(g)); C.step(g, 1 / 30) } return g }
const b1 = C.makeBoard('pachi-2026-12-13'), b2 = C.makeBoard('pachi-2026-12-13');
ok(JSON.stringify(b1) === JSON.stringify(b2) && b1.pegs.length > 60, '每日盤面可重現、釘子夠多 (' + b1.pegs.length + ')');
const weak = play('w', () => 0.05); ok(weak.score === 0 && weak.shots > 10, '力道太小珠子掉回發射道不得分');
const res = []; for (let i = 0; i < 20; i++) res.push(play('s' + i, g => .78 + g.rnd() * .2));
const avg = res.reduce((a, g) => a + g.score, 0) / res.length, mx = Math.max(...res.map(g => g.score));
ok(avg > 1000 && avg < 9000, '亂打機器人平均 ' + Math.round(avg) + ' 分');
ok(mx <= C.MAX_SCORE, '分數不超過上限 (' + mx + ')');
ok(res.every(g => g.t < C.TIME + 16), '每局都會結束（沒卡珠）');
const cupHits = res.reduce((a, g) => a + (g.hits[300] || 0), 0); ok(cupHits > 0, '中間大獎口打得進 (' + cupHits + ' 次)');
ok(C.prize(0).name && C.prize(3600).name === '夜光溜溜球' && C.prize(99999).next === null, '獎品對照');
const d = play('pachi-x', () => .85), d2 = play('pachi-x', () => .85); ok(d.score === d2.score, '同種子同打法分數一樣');
process.exit(fail);
