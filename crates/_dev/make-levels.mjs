// 產生選關的 60 關：node crates/_dev/make-levels.mjs → 改寫 core.js 最後的 LEVELS 區塊（固定種子，可重現）
import fs from 'fs'; import '../core.js'; const C = globalThis.CR, F = new URL('../core.js', import.meta.url);
const out = [], seen = new Set(), add = (r, tut) => { const k = r.rows.join('/'); if (seen.has(k)) return false; const s = C.solve(r.rows); if (!s || s.pushes !== r.pushes) throw Error('求解不符 ' + k); seen.add(k); out.push({ r: r.rows, p: r.pushes, b: r.boxes, tut }); return true };
// 教學 5 關：一兩個供品、3～8 步解得開，一關比一關多一點
const want = [[1, 1], [1, 2], [1, 3], [2, 2], [2, 3]]; let seed = 1;
for (const [n, pu] of want) for (;;) { const r = C.run(C.gen(seed++, { w: 4 + (n > 1), h: 3 + (n > 1), n, min: pu, exact: pu, walls: .1, cap: 5000 })); if (seed > 50000) throw Error('教學關找不到'); if (!r || r.pushes !== pu) continue; const m = C.minMoves(r.rows); if (m >= 3 && m <= 8) { if (add(r, 1)) { out[out.length - 1].m = m; break } } }
out.sort((a, b) => a.m - b.m || a.p - b.p);
// 其餘：各難度多產生一些，照難度分數排序，平均挑 55 關
const pool = []; for (let t = 0; t < 34; t++) for (let k = 0; k < 6; k++) { const r = C.run(C.gen(9000 + t * 37 + k, C.tier(t))); if (r) pool.push({ ...r, d: r.pushes * (1 + .25 * r.boxes) + r.w * r.h * .05 }) }
pool.sort((a, b) => a.d - b.d); const pick = []; for (let i = 0; i < 55; i++) pick.push(pool[Math.round(i * (pool.length - 1) / 54)]);
for (const r of pick) if (!add(r, 0)) { const alt = pool.find(q => !seen.has(q.rows.join('/')) && q.d >= r.d); add(alt, 0) }
const src = fs.readFileSync(F, 'utf8'), a = src.indexOf('/*LEVELS*/'), b = src.indexOf('/*END*/');
const body = '/*LEVELS*/\n  root.CR.LEVELS = [\n' + out.map(o => `    { p: ${o.p}, b: ${o.b}, r: ${JSON.stringify(o.r)} }`).join(',\n') + '\n  ];\n  ';
fs.writeFileSync(F, src.slice(0, a) + body + src.slice(b)); console.log('關卡', out.length, '推動次數', out.map(o => o.p).join(' '));
