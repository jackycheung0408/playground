// 產生 origami/levels.js：node origami/_dev/tools/gen.js
const fs = require('fs'), path = require('path'), OG = require('../../core.js');
const SEC = [
  ['入門', 6, i => ({ w: [2, 3], h: [2, 3], n: i < 3 ? 1 : 2, colors: 2, back: ['w'], kinds: ['stripe', 'quad'] })],
  ['翻面', 6, i => ({ w: [3, 4], h: [2, 3], n: i < 2 ? 2 : 3, colors: 2, back: ['p', 'k', 'w'], kinds: ['stripe', 'quad', 'check'], decoy: 1 })],
  ['多層', 6, i => ({ w: [3, 4], h: [3, 4], n: 3, colors: 3, back: ['w', 'p'], spots: 1, decoy: 1 })],
  ['花背面', 6, i => ({ w: [4, 4], h: [3, 4], n: i < 3 ? 3 : 4, colors: 2, backPattern: i % 2 ? 'check' : 'stripe', decoy: 1 })],
  ['異形紙', 6, i => ({ w: [4, 5], h: [4, 5], n: i < 2 ? 3 : 4, colors: 3, holes: 1 + (i % 2), back: ['w', 'k'], decoy: 1 })],
  ['大師', 6, i => ({ w: [4, 5], h: [4, 5], n: i < 3 ? 4 : 5, colors: 4, back: ['w', 'p', 'k'], spots: 2, decoy: 2 })],
];
const out = []; let seed = 1000;
for (const [t, cnt, fn] of SEC) for (let i = 0; i < cnt; i++) {
  const lv = OG.genLevel(seed += 101, fn(i), 600);
  if (!lv) throw new Error('生不出來 ' + t + i);
  out.push({ t, f: lv.f, b: lv.b, sol: lv.sol, par: lv.par });
}
const txt = '/* 由 _dev/tools/gen.js 產生，別手改 */\n(function (r) {\n  const L = [\n' + out.map(l => '    ' + JSON.stringify(l)).join(',\n') + '\n  ];\n  if (typeof module !== "undefined") module.exports = L; else r.OG_LEVELS = L;\n})(typeof self !== "undefined" ? self : this);\n';
fs.writeFileSync(path.join(__dirname, '../../levels.js'), txt);
console.log(out.length, 'levels', out.map(l => l.par).join(''));
