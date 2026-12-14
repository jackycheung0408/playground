// node siege/_dev/sim.mjs 20 0 6：等級 a（玩家側）對 等級 b（電腦側）打 N 場
import { createRequire } from 'node:module';
const SG = createRequire(import.meta.url)('../core.js');
const [N = 10, la = 0, lb = 6] = process.argv.slice(2).map(Number);
let w = [0, 0], rounds = 0, ms = 0;
for (let g = 0; g < N; g++) {
  const S = SG.newMatch({ lvl: lb, seed: 100 + g }), r = SG.rng(7 + g), inv = [SG.aiInv(la), SG.aiInv(lb)];
  S.blocks.forEach(b => { if (b.settle) 0 }); SG.settle(S);
  while (S.winner < 0) {
    const s = S.turn, t0 = Date.now(), c = SG.aiChoose(S, s, s ? lb : la, inv[s], r); ms += Date.now() - t0;
    if (c.ammo !== 'egg') inv[s][c.ammo]--;
    SG.fire(S, s, c.ammo, c.ang, c.pow); SG.settle(S); SG.endTurn(S);
  }
  w[S.winner]++; rounds += S.round;
}
console.log(`L${la} vs L${lb}: ${w[0]}:${w[1]}  avg rounds ${(rounds / N).toFixed(1)}  ai ms/shot ${(ms / rounds / 2).toFixed(0)}`);
