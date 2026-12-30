// node beans/_dev/parity-run.mjs：每種劇本新手／熟手各 20 局，比平常日中位數（結果抄進 parity.md）
process.env.BEANS_LIB = 1; const { bot } = await import('./test.mjs'); const B = globalThis.BN;
const med = a => a.sort((x, y) => x - y)[a.length >> 1], N = 20, base = {};
const only = process.env.ONLY ? process.env.ONLY.split(',') : null; for (const t of B.TW) { if (only && t.id !== 'normal' && !only.includes(t.id)) continue; const row = [t.n]; for (const [k, a] of [['lo', [7, .2, .2, 0]], ['hi', [8, .05, .03, 1]]]) {
  const r = Array.from({ length: N }, (_, i) => bot(i + 101, ...a, 6, t.id)), m = med(r.map(s => s.score)), c1 = r.filter(s => s.lv >= 2).length;
  if (t.id === 'normal') base[k] = m; row.push(`${k} 中位 ${m}（×${(m / base[k]).toFixed(2)}）第1關過 ${c1}/${N}`) } console.log(row.join('｜')) }
