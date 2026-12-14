import { createRequire } from 'module';
const BM = createRequire(import.meta.url)('../core.js');
// 4 AI 對打 N 局，統計
const N = +process.argv[2] || 40, L = +(process.argv[3] ?? 3);
let self = 0, deaths = 0, draws = 0, ticks = 0, wins = [0,0,0,0], byWall = 0;
for (let r = 0; r < N; r++) {
  const S = BM.newRound({ seed: 1000 + r, n: 4 }), mem = [{}, {}, {}, {}];
  while (!S.over) {
    BM.step(S, S.players.map((p, i) => BM.aiThink(S, i, mem[i], L)));
    for (const e of S.events) if (e.k === 'die') { deaths++; if (e.by === e.id) self++; if (e.by === -1) byWall++ }
  }
  ticks += S.t; if (S.winner < 0) draws++; else wins[S.winner]++;
}
console.log({ N, L, avgSec: +(ticks / N / 60).toFixed(1), deaths, self, byWall, draws, wins });
