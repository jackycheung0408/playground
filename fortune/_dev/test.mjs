// 算命館測試：node fortune/_dev/test.mjs（合輯入口：每款都在、有封面、搜得到、離線清單沒漏）
import fs from 'fs'; import assert from 'assert';
const root = decodeURIComponent(new URL('../../', import.meta.url).pathname), rd = f => fs.readFileSync(root + f, 'utf8');
const games = JSON.parse(rd('games.json')), me = games.find(g => g.id === 'fortune'), list = games.filter(g => g.in === 'fortune');
assert(me && !me.in); assert(list.length >= 5);
for (const g of list) { for (const f of [g.href + 'index.html', g.image]) assert(fs.existsSync(root + f), f); assert(g.line && (me.kw + me.desc).includes(g.name), '搜尋找不到 ' + g.id) }
const h = rd('fortune/index.html'); assert(h.includes('data-hub="fortune"') && h.includes('回 Playground') && !/pg-pixel|pg-pxart/.test(h));
for (const m of rd('fortune/sw.js').match(/SHELL=\[(.*?)\]/)[1].matchAll(/"([^"]+)"/g)) assert(fs.existsSync(root + 'fortune/' + m[1].split('?')[0]), m[1]);
for (const g of list) { const p = rd(g.id + '/index.html'); assert(p.includes('href="../fortune/">← 回算命館') && !p.includes('href="../"'), g.id + ' 要回算命館') }
console.log('算命館：✅ 全部通過（' + list.length + ' 款）');
