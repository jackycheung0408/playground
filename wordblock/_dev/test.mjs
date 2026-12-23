// 拼字方塊測試：node wordblock/_dev/test.mjs
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const DIR = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const WB = require(path.join(DIR, 'core.js'));
let fail = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.log('✗', m) } };

// 1. 詞庫
const raw2 = ['words2.txt','words2c.txt','words2x.txt'].flatMap(f => fs.readFileSync(path.join(DIR, '_dev/' + f), 'utf8').split(/\s+/).filter(Boolean));
ok(WB.W2.length > 2500 && WB.W4.length > 600, '詞庫數量 ' + WB.W2.length + '/' + WB.W4.length);
ok(WB.W2.every(w => /^[一-鿿]{2}$/.test(w)) && WB.W4.every(w => /^[一-鿿]{4}$/.test(w)), '詞都是 2／4 個漢字');
ok(new Set(WB.W2).size === WB.W2.length && new Set(WB.W4).size === WB.W4.length, '沒有重複');
ok(WB.DEAL4.length > 400 && WB.DEAL4.every(w => !WB.isWord(w[0], w[1]) && !WB.isWord(w[2], w[3])), '會發的成語，半組不是二字詞');
ok(WB.SL.size > 35000 && ['停車場', '洗衣機', '東張西望', '白雪公主'].every(w => WB.SL.has(w)), '擴充詞庫 ' + WB.SL.size);
ok(![...WB.SL].some(w => /[黨奸姦妓淫]|法輪|令狐/.test(w)), '擴充詞沒有不宜字眼');
ok(WB.W3.length > 600 && WB.W3.every(w => /^[一-鿿]{3}$/.test(w)), '三字詞 ' + WB.W3.length);
for (const w of '今天 可以 因為 加油 自由 當然 變化 捷運 颱風'.split(' ')) ok(WB.S2.has(w), '常用詞要收：' + w);
for (const f of ['words2.txt', 'words2c.txt', 'words2x.txt', 'words3.txt', 'idioms.txt']) { const miss = fs.readFileSync(path.join(DIR, '_dev/' + f), 'utf8').split(/\s+/).filter(w => /^[一-鿿]{2,4}$/.test(w) && w.length === (f[5] === '2' ? 2 : f[5] === '3' ? 3 : 4) && !WB.S2.has(w) && !WB.SL.has(w)); ok(!miss.length, f + ' 正本的詞都要能消：' + miss.slice(0, 5)) }
const raw2s = new Set(raw2); ok(WB.W2.every(w => raw2s.has(w)), 'words.js 跟 words2.txt 一致（改詞庫要跑 build.mjs）');
ok(WB.COMMON.length > 300, '常用字 ' + WB.COMMON.length);

// 2. 找詞
const blank = () => new Array(WB.W * WB.H).fill(null);
const B = WB.H - 1;
const put = (cells, x, y, c, gold) => { cells[y * WB.W + x] = { c, gold: gold ? 1 : 0 } };
let c = blank(); put(c, 0, B, '花'); put(c, 1, B, '生');
let f = WB.findWords(c); ok(f.length === 1 && f[0].w === '花生', '橫向二字詞');
c = blank(); put(c, 1, B, '花'); put(c, 0, B, '生'); f = WB.findWords(c); ok(f.length === 1 && f[0].w === '花生', '右→左也算');
c = blank(); put(c, 3, B - 1, '花'); put(c, 3, B, '生'); f = WB.findWords(c); ok(f.length === 1 && f[0].dir === 1, '直向上→下');
c = blank(); put(c, 3, B - 1, '生'); put(c, 3, B, '花'); f = WB.findWords(c); ok(f.length === 1 && f[0].w === '花生', '下→上也算');
for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { c = blank(); put(c, 3, 5, '花'); put(c, 3 + dx, 5 + dy, '生'); f = WB.findWords(c); ok(f.length === 1 && f[0].w === '花生', '斜向 ' + dx + ',' + dy) }
for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]]) { c = blank(); '圖書館'.split('').forEach((ch, i) => put(c, 3 + dx * i, 5 + dy * i, ch)); f = WB.findWords(c); ok(f.length === 1 && f[0].w === '圖書館' && f[0].cells.length === 3, '三字詞，裡面的二字詞不重算 ' + dx + ',' + dy) }
c = blank(); put(c, 0, B, '故'); put(c, 1, B, '事'); ok(WB.S2.has('故事') && WB.S2.has('事故') && WB.findWords(c).length === 1, '正反都是詞只算一次');
c = blank(); put(c, 0, 3, '花'); put(c, 2, 3, '生'); put(c, 6, 4, '花'); put(c, 0, 5, '生'); ok(WB.findWords(c).length === 0, '沒相鄰、跨左右邊不算');
for (const [dx, dy] of [[-1, 0], [0, -1], [1, 1], [-1, -1]]) { c = blank(); '一石二鳥'.split('').forEach((ch, i) => put(c, 3 + dx * i, 5 + dy * i, ch, 1)); f = WB.findWords(c); ok(f.length === 1 && f[0].w === '一石二鳥', '成語方向 ' + dx + ',' + dy) }
c = blank(); '一石二鳥'.split('').forEach((ch, i) => put(c, i, B, ch, 1)); f = WB.findWords(c);
ok(f.some(o => o.w === '一石二鳥') && f.every(o => o.w.length === 4 || !['石二'].includes(o.w)), '成語 & 內部二字詞不重算');
ok(WB.wordScore([{ w: '花生' }], 1, 1) === 10 && WB.wordScore([{ w: '圖書館' }], 1, 1) === 40 && WB.wordScore([{ w: '一石二鳥' }], 2, 1) === 200 && WB.wordScore([{ w: '花生' }, { w: '人生' }], 1, 2) === 60, '計分：基本×等級×連鎖×多詞加成');

// 3. 連鎖：消掉「人口」後上面的「花」掉到「生」左邊… 造一個兩段連鎖
let g = WB.newGame({ seed: 1 }); g.cells = blank(); g.cur = null;
put(g.cells, 0, B, '人'); put(g.cells, 1, B, '口'); put(g.cells, 0, B - 1, '花'); put(g.cells, 1, B - 1, '中'); put(g.cells, 0, B - 2, '大'); put(g.cells, 2, B, '生');
// 第一輪：人口（橫）消，上面的字往下掉
let r1 = WB.resolve(g); ok(r1 && r1.words.some(o => o.w === '人口'), '第一輪消人口');
ok(g.cells[B * WB.W].c === '花' && g.cells[(B - 1) * WB.W].c === '大', '消除後往下掉');
g = WB.newGame({ seed: 1 }); g.cells = blank(); g.cur = null;
put(g.cells, 0, B, '人'); put(g.cells, 1, B, '口'); put(g.cells, 1, B - 1, '嗯'); put(g.cells, 1, B - 2, '花'); put(g.cells, 2, B, '生');
r1 = WB.resolve(g); const r2 = WB.resolve(g);
ok(r1 && r1.chain === 1 && r2 && r2.chain === 2 && r2.words.some(o => o.w === '花生'), '連鎖：人口消掉，花掉下來跟生成詞（第 2 連鎖）');
ok(g.chainMax === 2 && g.score === 10 + 20, '連鎖分數 ' + g.score);

// 4. 操作：移動、旋轉、牆、落下、保留
g = WB.newGame({ seed: 5 });
ok(g.cur.x === 3 && g.cur.rot === 0, '出生位置');
for (let i = 0; i < 10; i++) WB.move(g, -1); ok(g.cur.x === 0, '左牆');
WB.rotate(g, 1); WB.rotate(g, 1); ok(g.cur.rot === 2 && g.cur.x === 1, '靠牆旋轉會被推開');
const a0 = g.cur.a.c; WB.holdSwap(g); ok(g.hold.a.c === a0 && g.holdUsed && !WB.holdSwap(g), '保留一次');
WB.hardDrop(g); ok(g.cells.filter(Boolean).length === 2 && !g.cur, '落下放上兩格');

// 5. 發字：組內兩字不會自己成詞；成語分兩組連著來
let pairs = 0, bad = 0, idi = 0;
for (let s = 1; s <= 40; s++) {
  g = WB.newGame({ seed: s * 7919 });
  for (let k = 0; k < 60 && !g.over; k++) {
    const p = g.cur; pairs++;
    if (!p.idiom && WB.isWord(p.a.c, p.b.c)) bad++;
    if (p.half === 1) { idi++; ok(g.next.idiom === p.idiom && g.next.a.c === p.idiom[2], '成語後半跟在下一組') }
    const m = WB.bestMove(g); if (m) { g.cur.rot = m.rot; g.cur.x = m.x; g.cur.y = Math.max(g.cur.y, m.rot === 3 ? 1 : 0) }
    WB.commit(g);
  }
}
ok(bad === 0, '發的組不會自己就是詞（' + bad + '/' + pairs + '）');
ok(idi > 20, '有發成語 ' + idi);

// 6. 每日：同一天同樣下法 → 同樣分數；不同天字序不同
const play = (g, cap) => { let k = 0; while (!g.over && k++ < cap) { const m = WB.bestMove(g); if (m) { g.cur.rot = m.rot; g.cur.x = m.x; g.cur.y = Math.max(g.cur.y, m.rot === 3 ? 1 : 0) } WB.commit(g) } return g };
const d1 = play(WB.daily('2026-12-14'), 150), d2 = play(WB.daily('2026-12-14'), 150), d3 = WB.daily('2026-12-15');
ok(d1.score === d2.score && d1.log.join() === d2.log.join() && d1.score > 0, '每日可重現 ' + d1.score);
ok(WB.daily('2026-12-14').cur.a.c + WB.daily('2026-12-14').cur.b.c !== d3.cur.a.c + d3.cur.b.c || WB.daily('2026-12-14').next.a.c !== d3.next.a.c, '不同天字序不同');
ok(WB.twDate(new Date('2026-12-14T17:00:00Z')) === '2026-12-15', '台灣日期');

// 7. 模擬：機器人能消詞、會升級、最後會疊到頂（速度越來越快）
let scores = [], levels = [], ends = 0;
for (let s = 1; s <= 30; s++) { const g = play(WB.newGame({ seed: s }), 600); scores.push(g.score); levels.push(g.level); if (g.over) ends++; ok(WB.validScore(g.score), '分數合法'); }
scores.sort((a, b) => a - b);
ok(scores[0] > 0 && scores[15] > 1000, '機器人中位數分數 ' + scores[15]);
ok(Math.max(...levels) >= 8, '會升級 ' + Math.max(...levels));
ok(ends >= 25, '會結束 ' + ends + '/30');
ok(WB.dropMs(1) > WB.dropMs(5) && WB.dropMs(5) > WB.dropMs(10) && WB.dropMs(20) >= 110, '越來越快');

// 8. 頁面接線
{ const h = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(DIR, 'sw.js'), 'utf8'); for (const f of ['words', 'core', 'app']) { const m = h.match(new RegExp(f + '\\.js\\?v=\\d+')); ok(m && sw.includes('"' + m[0] + '"'), f + '.js 版號要和 sw.js 一致') } }
const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8'), app = fs.readFileSync(path.join(DIR, 'app.js'), 'utf8');
ok(html.includes('../pg-board.js') && app.includes("PGBoard.submit('wordblock'") && app.includes("PGBoard.submitDaily('wordblock'"), '接 pg-board');
const pg = fs.readFileSync(path.join(DIR, '../pg-board.js'), 'utf8'); ok(/wordblock:\s*\{/.test(pg), 'pg-board GAMES 有 wordblock');
ok(!/innerHTML\s*=\s*[^;]*\b(nick|name)\b/.test(app), '不用 innerHTML 顯示名字');

console.log(fail ? `拼字方塊：${fail}/${n} 失敗` : `拼字方塊：${n} 項全過（機器人分數 ${scores[0]}–${scores[29]}）`);
process.exit(fail ? 1 : 0);
