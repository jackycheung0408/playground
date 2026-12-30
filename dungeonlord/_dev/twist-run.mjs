// node dungeonlord/_dev/twist-run.mjs：每種本局狀況新手／熟手機器人各 20 局（地圖照種子隨機），中位分比平常日（抄進 twist.md）
process.env.DL_LIB = 1; const { bot } = await import('./test.mjs'); const { createRequire } = await import('module'); const G = createRequire(import.meta.url)('../core.js');
const med = a => a.sort((x, y) => x - y)[a.length >> 1], base = {}, only = process.env.ONLY && process.env.ONLY.split(',');
for (const t of G.TWISTS) { if (only && t.id != 'normal' && !only.includes(t.id)) continue; const row = [t.n];
  for (const smart of [false, true]) { const r = Array.from({ length: 20 }, (_, i) => bot('p' + i, smart, { free: true, tw: t.id })), m = med(r.map(G.score)), w = med(r.map(s => s.wave)), mx = Math.max(...r.map(G.score));
    if (t.id == 'normal') base[smart] = m; row.push(`${smart ? '熟手' : '新手'} ${m}（×${(m / base[smart]).toFixed(2)}）${w}波 最高${mx}`) } console.log(row.join('｜')) }
