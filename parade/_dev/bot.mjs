import { createRequire } from 'node:module';
const PD = createRequire(import.meta.url)('../core.js');
export function play(day, mode) {
  const G = PD.newGame(day); let guard = 0;
  // 依離路格數排序可建格
  const cells = []; for (let y = 0; y < PD.ROWS; y++) for (let x = 0; x < PD.COLS; x++) if (PD.canBuild(G, x, y)) { let n = 0; for (const c of G.road) { const [a, b] = c.split(',').map(Number); if (Math.hypot(a - x, b - y) <= 1.5) n++ } cells.push({ x, y, n }) }
  cells.sort((a, b) => b.n - a.n);
  const order = ['drum', 'lion', 'flag', 'fire', 'drum', 'lion', 'fire', 'drum', 'lion', 'fire', 'flag', 'lion', 'drum', 'fire'];
  let oi = 0;
  while (!G.over && guard++ < 200000) {
    if (PD.between(G)) {
      if (G.wave) PD.interest(G);
      if (mode == 'smart') {
        for (let k = 0; k < 6; k++) {
          const want = order[oi % order.length], c = cells.find(c => PD.canBuild(G, c.x, c.y));
          if (c && oi < order.length && G.gold >= PD.TOWERS[want].cost) { PD.build(G, want, c.x, c.y); oi++; continue }
          const t = G.towers.filter(t => t.lv < 3).sort((a, b) => a.lv - b.lv)[0];
          if (oi >= 6 && t && G.gold >= PD.upCost(t)) { PD.upgrade(G, t); continue } break;
        }
      }
      PD.startWave(G);
    }
    PD.step(G);
  }
  return G;
}
