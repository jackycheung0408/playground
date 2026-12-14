// node reversi/_dev/bench.mjs — 速度量測（不在測試裡）
import { createRequire } from 'node:module';
const R = createRequire(import.meta.url)('../core.js');
function perft(b, c, d, passed) { if (!d) return 1; const ms = R.legal(b, c); if (!ms.length) { if (passed) return 1; return perft(b, 3 - c, d - 1, true) } let n = 0; for (const m of ms) n += perft(R.play(b, m, c).b, 3 - c, d - 1, false); return n }
console.log('perft', [1, 2, 3, 4, 5, 6].map(d => perft(R.initial(), 1, d)));
const rng = R.mkRng(5);
for (const E of [12, 14, 16]) {
  for (let g = 0; g < 3; g++) {
    let b = R.initial(), c = 1;
    while (R.count(b).e > E) { const ms = R.legal(b, c); if (!ms.length) { c = 3 - c; continue } b = R.play(b, ms[Math.floor(rng() * ms.length)], c).b; c = 3 - c }
    if (!R.legal(b, c).length) c = 3 - c;
    const t = Date.now(); const r = R.think(b, c, { level: 3, end: 20 });
    console.log(E, r.info, r.nodes, Date.now() - t, 'ms');
  }
}
let b = R.initial(), c = 1; for (let i = 0; i < 20; i++) { const ms = R.legal(b, c); b = R.play(b, ms[Math.floor(rng() * ms.length)], c).b; c = 3 - c }
for (const lv of [0, 1, 2, 3]) { const t = Date.now(); const r = R.think(b, c, { level: lv }); console.log('lv', lv, r.info, r.nodes, Date.now() - t) }
for (const d of ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17']) { const t = Date.now(); const p = R.genDaily(d); console.log(d, p && p.type, p && p.empties, p && p.best, p && p.n, Date.now() - t, 'ms') }
