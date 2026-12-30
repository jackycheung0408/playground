// node squad/_dev/twist.mjs：每種本局狀況，新手／熟手機器人各 20 局的分數中位數，和平常日比
import { SQ, play } from './bot.mjs';
const med = a => a.sort((x, y) => x - y)[a.length >> 1];
export function table(n = 20) {
  const run = (tw, react, miss) => Array.from({ length: n }, (_, i) => play({ seed: i + 1, react, miss, twist: tw }).s);
  const rows = SQ.TW.map(t => { const lo = run(t.id, .5, .75), hi = run(t.id, .25, .1); return { id: t.id, n: t.n, lo: med(lo.map(s => s.score)), hi: med(hi.map(s => s.score)), c1: lo.filter(s => s.cleared >= 1).length, max: Math.max(...hi.map(s => s.score)) } });
  const b = rows[0]; for (const r of rows) { r.rlo = r.lo / b.lo; r.rhi = r.hi / b.hi } return rows;
}
if (process.argv[1] && process.argv[1].endsWith('twist.mjs')) for (const r of table()) console.log(`${r.n}\t新手 ${r.lo}（${r.rlo.toFixed(2)}）\t熟手 ${r.hi}（${r.rhi.toFixed(2)}）\t新手過第1關 ${r.c1}/20\t最高 ${r.max}`);
