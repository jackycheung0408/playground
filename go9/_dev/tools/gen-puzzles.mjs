// 產生吃子題：node go9/_dev/tools/gen-puzzles.mjs > go9/puzzles.js
import { createRequire } from 'node:module';
const G = createRequire(import.meta.url)('../../core.js');
let s = +(process.argv[2] || 7); const R = () => (s = (s * 48271) % 2147483647) / 2147483647;
const out = [], seen = new Set(), want = { e: 30, m: 30, h: 25 }, got = { e: 0, m: 0, h: 0 };
const t0 = Date.now();
while ((got.e < want.e || got.m < want.m || got.h < want.h) && Date.now() - t0 < 240e3) {
  const b = new Int8Array(81), W = 6;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const r = R(); if (r < .28) b[y * 9 + x] = 1; else if (r < .5) b[y * 9 + x] = 2 }
  // 合法：每塊都要有氣
  let ok = true; for (let p = 0; p < 81; p++) if (b[p] && G.libsOf(b, p).libs.length === 0) ok = false; if (!ok) continue;
  const ws = []; for (let p = 0; p < 81; p++) if (b[p] === 2) ws.push(p); if (!ws.length) continue;
  const t = ws[(R() * ws.length) | 0], g = G.libsOf(b, t);
  if (g.stones.length < 2 || g.libs.length < 2 || g.libs.length > 3) continue;
  // 黑子不能一開始就被打吃（太亂）
  let bad = false; for (let p = 0; p < 81; p++) if (b[p] === 1 && G.libsOf(b, p).libs.length < 2) bad = true; if (bad) continue;
  const d = G.minDepth(b, t, 7); if (d < 3) continue;
  const lv = d === 3 ? 'e' : d === 5 ? 'm' : 'h'; if (got[lv] >= want[lv]) continue;
  const sol = G.solutions(b, t, d); if (sol.length !== 1) continue;
  const key = [...b].join(''); if (seen.has(key)) continue; seen.add(key);
  // 轉到四個角之一
  const rot = (R() * 8) | 0, tr = p => { let x = p % 9, y = (p / 9) | 0; if (rot & 1) x = 8 - x; if (rot & 2) y = 8 - y; if (rot & 4) [x, y] = [y, x]; return y * 9 + x };
  const rows = Array.from({ length: 9 }, () => Array(9).fill('.'));
  for (let p = 0; p < 81; p++) if (b[p]) { const q = tr(p); rows[(q / 9) | 0][q % 9] = b[p] === 1 ? 'X' : g.stones.includes(p) && p === t ? 'T' : 'O' }
  out.push({ lv, d, rows: rows.map(r => r.join('')) }); got[lv]++;
}
console.log('// 自動產生並由 _dev/test.mjs 重新驗證：黑先吃掉 ▲ 那塊白子，正解唯一\nvar G9_PUZZLES = ' + JSON.stringify(out, null, 0).replace(/\},\{/g, '},\n{') + ';\nif (typeof module !== "undefined") module.exports = G9_PUZZLES;');
console.error(got, (Date.now() - t0) / 1000 + 's');
