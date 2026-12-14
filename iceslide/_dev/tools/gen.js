// 產生 36 主關：node iceslide/_dev/tools/gen.js → 寫 iceslide/levels.js（每關 BFS 驗證有解，par＝最少步數）
const fs = require('fs'), path = require('path'), IS = require('../../core.js');
const T = [ // [數量, 設定, 名稱]
  [6, { w: 8, h: 9, mode: 'exit', rock: 7, min: 3, max: 6 }, '出口'],
  [6, { w: 9, h: 11, mode: 'exit', rock: 12, min: 6, max: 10 }, '出口'],
  [5, { w: 8, h: 10, mode: 'stars', rock: 9, stars: 3, min: 4, max: 9 }, '星星'],
  [4, { w: 9, h: 11, mode: 'exit', rock: 11, snow: 3, min: 6, max: 12, need: '_' }, '雪地'],
  [4, { w: 9, h: 11, mode: 'exit', rock: 11, portal: 1, min: 6, max: 12, need: 'A' }, '傳送門'],
  [4, { w: 9, h: 11, mode: 'exit', rock: 11, thin: 4, min: 6, max: 12, need: '~' }, '薄冰'],
  [4, { w: 10, h: 12, mode: 'stars', rock: 14, stars: 5, snow: 2, portal: 1, min: 9, max: 16 }, '星星＋機關'],
  [3, { w: 10, h: 12, mode: 'exit', rock: 15, stars: 0, snow: 2, thin: 3, portal: 1, min: 11, max: 18, need: '~' }, '大師'],
];
const out = []; let seed = 1;
for (const [n, o, name] of T) {
  const got = [];
  while (got.length < n) {
    const b = IS.generate(IS.rng(seed++ * 7919), o, 500);
    if (b && !got.some(g => g.rows.join() === b.rows.join())) got.push({ rows: b.rows, par: b.n, t: name });
  }
  got.sort((a, b) => a.par - b.par); out.push(...got);
  console.log(name, got.map(g => g.par).join(' '));
}
fs.writeFileSync(path.join(__dirname, '../../levels.js'), '// 由 _dev/tools/gen.js 產生，別手改\nvar IS_LEVELS=' + JSON.stringify(out).replace(/\},\{/g, '},\n{') + ';\nif(typeof module!=="undefined")module.exports=IS_LEVELS;\n');
console.log('total', out.length);
