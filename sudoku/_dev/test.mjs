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
console.log(fail ? `失敗 ${fail}` : '全部通過'); process.exit(fail ? 1 : 0);
