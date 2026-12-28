// node pachi/_dev/test.mjs
import { createRequire } from 'module'; import fs from 'fs'; const C = createRequire(import.meta.url)('../core.js'), dir = decodeURIComponent(new URL('../', import.meta.url).pathname);
let fail = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fail = 1 };
// 機器人：skill＝每次該打時真的打到的機率；none＝完全不碰撥桿
function play(seed, skill, lim = 900) {
  const g = C.newGame(seed), r = C.rng(seed + 'bot'), hold = [0, 0], seen = new Set(); let bad = 0;
  while (!g.over && g.t < lim) {
    if (g.wait) C.launch(g, r());
    for (const s of [0, 1]) {
      const f = g.flips[s], b = g.balls.find(b => !b.lane && b.vy > -50 && b.y > 552 && b.y < 600 && (s ? b.x > 172 && b.x < 222 : b.x < 162 && b.x > 112));
      if (hold[s] > 0) { hold[s] -= 1 / 60; if (hold[s] <= 0) C.press(g, s, false) } else if (b && skill && !seen.has(b)) { if (r() < skill) { C.press(g, s, true); hold[s] = .16 } else { seen.add(b) } }
    }
    for (const b of seen) if (b.y < 540 || !g.balls.includes(b)) seen.delete(b);
    C.step(g, 1 / 60); g.events.length = 0;
    for (const b of g.balls) if (!isFinite(b.x + b.y) || b.x < C.L || b.x > 349 || b.y < 12) bad++;
  }
  g.bad = bad; return g;
}
const avg = (a, f) => a.reduce((s, g) => s + f(g), 0) / a.length, N = 40, run = k => Array.from({ length: N }, (_, i) => play('s' + i, k));
const T = { 不碰: run(0), 新手: run(.5), 普通: run(.75), 熟手: run(.92) };
for (const [k, a] of Object.entries(T)) console.log(`  ${k}：平均 ${Math.round(avg(a, g => g.score))} 分（${Math.min(...a.map(g => g.score))}～${Math.max(...a.map(g => g.score))}）、${Math.round(avg(a, g => g.t))} 秒、點亮整組 ${avg(a, g => g.sets).toFixed(1)} 次`);
const all = Object.values(T).flat();
ok(all.every(g => g.over), '每局都會結束（沒卡珠）'); ok(all.every(g => !g.bad), '珠子不會飛出檯面'); ok(all.every(g => g.score <= C.MAX_SCORE), '分數不超過上限');
ok(avg(T.熟手, g => g.score) > avg(T.普通, g => g.score) * 1.15 && avg(T.普通, g => g.score) > avg(T.不碰, g => g.score) * 1.3, '會打的人分數比較高');
ok(avg(T.新手, g => g.t) > 40, '新手一局也有 40 秒以上'); ok(T.普通.some(g => g.sets), '六個燈籠點得完');
ok(JSON.stringify(C.makeBoard('a')) === JSON.stringify(C.makeBoard('a')), '同種子同檯面'); ok(new Set(Array.from({ length: 40 }, (_, i) => JSON.stringify(C.makeBoard('q' + i)))).size === 40, '每一台不一樣');
for (let i = 0; i < 60; i++) { const b = C.makeBoard('g' + i), c = [...b.bumps, ...b.pegs]; for (const p of c) for (const q of c) if (p !== q && Math.hypot(p.x - q.x, p.y - q.y) < p.r + q.r + 18) { ok(false, '機關太近 g' + i); i = 99 } }
for (const p of [0, .5, 1]) { const g = C.newGame('z'); C.launch(g, p); for (let i = 0; i < 90; i++) C.step(g, 1 / 60); ok(!g.balls.some(b => b.lane), '力道 ' + p + ' 都進得了檯面') }
ok(C.prize(0).name && C.prize(99999).next === null, '獎品對照');
const a = play('pachi-x', .8), b = play('pachi-x', .8); ok(a.score === b.score, '同種子同打法分數一樣');
for (const m of fs.readFileSync(dir + 'sw.js', 'utf8').match(/SHELL=\[(.*?)\]/)[1].matchAll(/"([^"]+)"/g)) if (!fs.existsSync(dir + m[1].split('?')[0])) ok(false, 'sw 快取的檔案不存在 ' + m[1]);
process.exit(fail);
