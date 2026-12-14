// node sudoku/_dev/test.mjs：每種變體×難度出題、驗證唯一解、解答合規、約束成立、速度
import { createRequire } from 'module'; const S = createRequire(import.meta.url)('../core.js');
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('✗', m) } };
for (const v of ['classic', 'killer', 'arrow']) for (const d of [0, 1, 2]) for (const seed of ['t1', 't2']) {
  const t = Date.now(), p = S.generate(v, d, seed), ms = Date.now() - t;
  ok(ms < 4000, `${v}${d} 太慢 ${ms}ms`);
  ok(S.count(p.givens, p.cons, 2, 2e6) == 1, `${v}${d} 非唯一解`);
  for (let i = 0; i < 81; i++) { ok(!p.givens[i] || p.givens[i] == p.solution[i], 'given 不符'); for (const j of S.PEERS[i]) ok(p.solution[i] != p.solution[j], '解答重複') }
  for (const c of p.cons) if (c.t == 'cage') { ok(c.cells.reduce((s, x) => s + p.solution[x], 0) == c.sum, '籠和'); ok(new Set(c.cells.map(x => p.solution[x])).size == c.cells.length, '籠內重複') }
    else ok(c.path.reduce((s, x) => s + p.solution[x], 0) == p.solution[c.circle], '箭頭和');
  if (v == 'killer') ok(p.cons.flatMap(c => c.cells).length == 81, '籠子沒蓋滿');
  ok(JSON.stringify(S.generate(v, d, seed).givens) == JSON.stringify(p.givens), '同種子不同題');
  console.log(v, d, seed, p.givens.filter(x => x).length + ' 提示', ms + 'ms');
}
// 限時連解：連生 24 題（涵蓋封頂難度），每題用不設上限的解數器驗唯一解、提示數隨題數不增
{ let prev = 99; for (let k = 0; k < 24; k++) { const t = Date.now(), p = S.generateRun(k, 'run-test'), ms = Date.now() - t, n = p.givens.filter(x => x).length, sp = S.runSpec(k);
    ok(S.count(p.givens, p.cons, 2, 2e6) == 1, `連解第 ${k} 題非唯一解`); ok(ms < 5000, `連解第 ${k} 題太慢 ${ms}ms`);
    for (let i = 0; i < 81; i++) ok(!p.givens[i] || p.givens[i] == p.solution[i], '連解 given 不符');
    if (sp.variant == 'classic') { ok(n <= prev, `連解一般數獨提示數沒遞減 ${k}`); prev = n } }
  ok(S.runSpec(0).min > S.runSpec(12).min && S.runSpec(12).min == S.runSpec(30).min, '連解難度曲線'); }
// 排行榜呼叫：連解送 submit('sudoku', 題數)，每日題送 submitDaily
{ const fs = await import('fs'), app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  ok(/PGBoard\.submit\('sudoku', run\.k/.test(app), '連解結算沒送 submit(sudoku, 題數)');
  ok(/PGBoard\.submitDaily\('sudoku'/.test(app), '每日題沒送 submitDaily');
  ok((app.match(/PGBoard\.submit\(/g) || []).length == 1, '每日題不該再送主榜 submit'); }
console.log(fail ? `失敗 ${fail}` : '全部通過'); process.exit(fail ? 1 : 0);
