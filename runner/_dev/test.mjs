// 街頭跑酷測試：node runner/_dev/test.mjs（合輯入口：每款都在、有封面、搜得到、離線清單沒漏）
import fs from 'fs'; import assert from 'assert';
const root = decodeURIComponent(new URL('../../', import.meta.url).pathname), rd = f => fs.readFileSync(root + f, 'utf8');
const games = JSON.parse(rd('games.json')), me = games.find(g => g.id === 'runner'), list = games.filter(g => g.in === 'runner');
assert(me && !me.in); assert(list.length >= 3);
for (const g of list) { for (const f of [g.href + 'index.html', g.image]) assert(fs.existsSync(root + f), f); assert(g.line && (me.kw + me.desc).includes(g.name), '搜尋找不到 ' + g.id) }
const h = rd('runner/index.html'); assert(h.includes('data-hub="runner"') && h.includes('回 Playground') && !/pg-pixel|pg-pxart/.test(h));
for (const m of rd('runner/sw.js').match(/SHELL=\[(.*?)\]/)[1].matchAll(/"([^"]+)"/g)) assert(fs.existsSync(root + 'runner/' + m[1].split('?')[0]), m[1]);
console.log('街頭跑酷：✅ 全部通過（' + list.length + ' 款）');
