// 療癒小舖測試：node relax/_dev/test.mjs（合輯入口：每款都在、有封面、搜得到、離線清單沒漏）
import fs from 'fs'; import assert from 'assert';
const root = decodeURIComponent(new URL('../../', import.meta.url).pathname), rd = f => fs.readFileSync(root + f, 'utf8');
const games = JSON.parse(rd('games.json')), me = games.find(g => g.id === 'relax'), list = games.filter(g => g.in === 'relax');
assert(me && !me.in); assert(list.length >= 6);
for (const g of list) { for (const f of [g.href + 'index.html', g.image]) assert(fs.existsSync(root + f), f); assert(g.line && (me.kw + me.desc).includes(g.name), '搜尋找不到 ' + g.id) }
const h = rd('relax/index.html'); assert(h.includes('data-hub="relax"') && h.includes('回 Playground') && !/pg-pixel|pg-pxart/.test(h));
for (const m of rd('relax/sw.js').match(/SHELL=\[(.*?)\]/)[1].matchAll(/"([^"]+)"/g)) assert(fs.existsSync(root + 'relax/' + m[1].split('?')[0]), m[1]);
console.log('療癒小舖：✅ 全部通過（' + list.length + ' 款）');
