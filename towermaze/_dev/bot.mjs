// 機器人：照蛇形迷宮順序蓋塔、錢多了升級；test.mjs 與平衡用。node towermaze/_dev/bot.mjs [次數]
import { createRequire } from 'node:module';
const TM = createRequire(import.meta.url)('../core.js');
export function plan() { // 蛇形牆排：第 2,5,8,10 行，缺口左右交替
  const cells = [];
  [[2, 8], [5, 0], [8, 8], [10, 0]].forEach(([r, gap]) => { const cs = []; for (let c = 0; c < 9; c++) if (c !== gap) cs.push(c); cs.sort((a, b) => Math.abs(a - 4) - Math.abs(b - 4)); for (const c of cs) cells.push([c, r]) });
  return cells;
}
const ROT = ['pea', 'pea', 'boom', 'ice', 'pea', 'sky', 'boom', 'dart', 'pea', 'sky', 'ice', 'boom', 'dart'];
export function botTurn(S, opts = {}) {
  const P = opts.weak ? plan().slice(0, 16) : plan(); let i = 0;
  for (;;) {
    const free = P.filter(([c, r]) => !S.grid[TM.idx(c, r)]);
    const nTow = P.length - free.length;
    let built = false, poor = false;
    for (const [c, r] of free) { // 坑洞擋住某格就跳過，換下一格
      const type = opts.walls || (r % 2 === 0) === (c % 2 === 1) ? 'wall' : opts.weak ? 'pea' : ROT[S.grid.filter(t => t && t.type !== 'wall' && t.type !== 'rock').length % ROT.length];
      const why = TM.build(S, c, r, type); if (why === null) { built = true; break } if (why === '錢不夠') { poor = true; break }
    }
    if (built) continue; if (poor && !opts.weak) {} else if (poor) break;
    if (opts.weak) break;
    // 升級最便宜的
    const tws = S.grid.filter(t => t && TM.upCost(t, S) != null).sort((a, b) => TM.upCost(a, S) - TM.upCost(b, S));
    if (!tws.length || TM.upgrade(S, tws[0].c, tws[0].r)) break;
    if (++i > 200) break;
  }
}
export function play(max = 60, opts = {}) {
  const S = TM.newGame(opts.seed != null ? { seed: opts.seed, twist: opts.twist } : {});
  while (!S.over && S.wave < max) {
    if (!opts.idle) botTurn(S, opts);
    TM.startWave(S); let n = 0;
    while (S.active && n++ < 30 * 600) TM.tick(S);
  }
  return S;
}
if ((process.argv[1]||"").endsWith('bot.mjs')) for (let k = 0; k < (+process.argv[2] || 1); k++) { const t = Date.now(), S = play(80); console.log('波', S.wave, '命', S.lives, '分', S.score, 'ms', Date.now() - t); console.log('idle', play(80, { idle: 1 }).wave) }
