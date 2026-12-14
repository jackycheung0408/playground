// 騎樓停機車測試：node parking/_dev/test.mjs
import { createRequire } from 'module'; const P = createRequire(import.meta.url)('../core.js');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('✗', m) } };
const legal = (L) => { const g = new Map(); for (const p of L.ps) for (const [x, y] of P.cells(p)) { const k = x + ',' + y; ok(x >= 0 && y >= 0 && x < P.W && y < P.H, '出界'); ok(!g.has(k), '重疊'); g.set(k, 1) } };
// 依 BFS 提示一步步走，真的能停進去，且步數＝最少步數
function play(L) { let ps = L.ps.map(p => ({ ...p })), n = 0; while (!P.won(ps, L.goal) && n < 60) { const s = P.solve(ps, L.goal); const [lo, hi] = P.range(ps, s.first.i); ok(s.first.to >= lo && s.first.to <= hi, '提示越界'); const p = ps[s.first.i]; ps[s.first.i] = { ...p, [p.v ? 'y' : 'x']: s.first.to }; n++ } return n }
let prev = 0;
for (let n = 1; n <= P.LEVELS; n++) { const L = P.level(n); ok(L && L.n >= 2, `第${n}關沒解`); legal(L); ok(L.ps[0].kind == 'me' && L.ps[0].v, '紅車要直的'); ok(play(L) == L.n, `第${n}關照提示步數不對`); if (n % 10 == 0) { ok(L.n >= prev, '難度要往上'); prev = L.n } }
const a = P.daily('2026-12-13'), b = P.daily('2026-12-13'), c = P.daily('2026-12-14');
ok(JSON.stringify(a) == JSON.stringify(b), '每日要可重現'); ok(JSON.stringify(a) != JSON.stringify(c), '每天不同');
for (const d of ['2026-12-15', '2027-01-01', '2027-02-14']) { const L = P.daily(d); ok(L && L.n >= 4, d + ' 每日題太簡單或沒解'); legal(L); ok(play(L) == L.n, d + ' 每日走不完') }
// 限時連解：連生 16 題（涵蓋最高難度），每題 BFS 有解、照提示走得完、難度往上
{ let lo = 0, hi = 0; for (let k = 0; k < 16; k++) { const L = P.rush(777, k); ok(L && L.n >= 1, `連解第${k}題沒解`); legal(L); ok(play(L) == L.n, `連解第${k}題走不完`); if (k < 3) lo += L.n; if (k >= 13) hi += L.n }
  ok(hi > lo, '連解難度要往上'); ok(P.rushLv(100) <= 26 && P.rushLv(0) < P.rushLv(5), 'rushLv');
  ok(JSON.stringify(P.rush(5, 3)) == JSON.stringify(P.rush(5, 3)), '連解同種子可重現'); ok(P.RUSH_SEC >= 180 && P.SKIP_SEC > 0, '時間設定') }
{ const fs = await import('fs'), app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  ok(/PGBoard\.submit\('parking', n > 0 \? n : null/.test(app), '連解結算要送主榜 submit(parking, 題數)');
  ok(/PGBoard\.submitDaily\('parking', moves/.test(app), '每日題要送 submitDaily');
  ok((app.match(/PGBoard\.submit\(/g) || []).length == 1, '主榜只該有連解一處送分') }
ok(P.stars(5, 5) == 3 && P.stars(8, 5) == 2 && P.stars(9, 5) == 1, '星數');
console.log(bad ? `parking: ${bad} 項失敗` : 'parking: 全部通過'); process.exit(bad ? 1 : 0);
