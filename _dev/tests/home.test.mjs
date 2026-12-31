// 首頁找遊戲測試：抽出 index.html 的 #find（分類表＋搜尋），用真的 games.json 跑。
import fs from 'fs'; import vm from 'vm'; import assert from 'assert'; import { fileURLToPath } from 'url';
const read = f => fs.readFileSync(fileURLToPath(new URL('../../' + f, import.meta.url)), 'utf8');
const src = (read('index.html').match(/<script id="find">([\s\S]*?)<\/script>/) || [])[1]; assert(src, 'index.html 沒有 <script id="find">');
const ctx = vm.createContext({}); vm.runInContext(src, ctx); const { CATS, find } = ctx.PGFind;
const games = JSON.parse(read('games.json')).filter(g => !g.in);   // 併進別款的不在首頁
const merged = JSON.parse(read('games.json')).filter(g => g.in); for (const g of merged) assert(games.some(x => x.id === g.in), g.id + ' 併進的遊戲不在首頁');
const ids = (view, list = games) => [...find(list, view)].sort(), q = s => ids({ q: s });
const has = (s, ...want) => { const r = q(s); for (const w of want) assert(r.includes(w), `搜尋「${s}」要找到 ${w}，結果：${r}`) };
// 分類
for (const g of games) {
  assert(Array.isArray(g.cat) && g.cat.length >= 1 && g.cat.length <= 2, g.id + ' 要有 1–2 個分類');
  for (const c of g.cat) assert(CATS.includes(c), `${g.id} 的分類「${c}」不在 CATS`);
}
for (const c of CATS) { const r = ids({ cat: c }); assert(r.length >= 3 && r.length <= 25, `分類「${c}」有 ${r.length} 款，要 3–25 款`);
  assert.deepEqual(r, games.filter(g => g.cat.includes(c)).map(g => g.id).sort()) }
const all = games.map(g => g.id).sort();
assert.deepEqual(ids({ cat: '全部' }), all); assert.deepEqual(q(''), all); assert.deepEqual(q(' 　'), all);
assert.deepEqual(ids({ cat: '今日' }), games.filter(g => g.daily).map(g => g.id).sort());
// 搜尋
for (const g of merged) has(g.name, g.in); has('珍奶', 'stall'); has('美食', 'stall'); has('ＫＴＶ', 'ktv'); has('ktv點歌', 'ktv');
has('下棋', 'chess'); has('棋類', 'chess'); has('圍棋', 'chess');
has('占卜', 'fortune', 'joss'); has('冒險', 'snakeevo', 'gemrpg', 'cardtower'); has('運氣', 'joss', 'pick', 'scratch'); has('模擬', 'life'); has('文字', 'wordchain');   // 併掉的分類名仍搜得到
has('臺灣', 'onestroke'); assert.deepEqual(q('臺灣'), q('台灣'));
assert.deepEqual(q('夜市　街機'), q('夜市').filter(x => q('街機').includes(x))); assert(q('夜市 街機').length < q('夜市').length);
assert.deepEqual(q('沒有這種遊戲xyz'), []);
// 說明只在其他欄位都沒中時才找
const mk = (id, name, desc) => ({ id, name, desc, cat: ['動作'] }), two = [mk('a', '釣魚', '在河邊'), mk('b', '划船', '順便釣魚，小心鱷魚')];
assert.deepEqual(ids({ q: '釣魚' }, two), ['a']); assert.deepEqual(ids({ q: '鱷魚' }, two), ['b']); assert.deepEqual(ids({ q: '划船 鱷魚' }, two), ['b']);
// 併進合輯的子遊戲：平常不列，搜尋時直接列出；沒有自己頁面的（gone）不列
const { pool } = ctx.PGFind, full = JSON.parse(read('games.json')), sub = s => [...find(pool(full, { q: s }), { q: s })];
assert.deepEqual([...pool(full, { cat: '全部' })].map(g => g.id).sort(), all);
for (const g of merged) { const r = sub(g.name), page = read(g.id + '/index.html');
  assert.equal(r.includes(g.id), !g.gone, `搜尋「${g.name}」` + (g.gone ? '不該' : '要') + '直接列出它'); assert(r.includes(g.in), g.name + ' 也要找到合輯 ' + g.in);
  assert.equal(!!g.gone, /http-equiv="?refresh|location\.replace\(/.test(page) && page.length < 6000, g.id + ' 只剩轉址頁的要標 gone') }
for (const [s, w] of [['珍珠奶茶', 'shake'], ['感情線', 'palm'], ['五子棋', 'gomoku']]) assert(sub(s).includes(w), `搜尋「${s}」要找到 ${w}`);
// 歡迎框三列：名單都存在、同一天固定、每天會換、不重複；玩過的第一列變「接著玩」
const { tips, EASY, PALS } = ctx.PGFind, T = (rec, d) => [...tips(full, rec, d)].map(([t, g]) => [t, g.id]);
for (const id of [...EASY, ...PALS]) assert(full.some(g => g.id === id && !g.gone), '歡迎框名單沒有這款：' + id);
for (let d = 20800; d < 20900; d++) { const a = T([], d), b = T(['yuelao', 'gomoku', 'brawl'], d); assert.equal(a.map(x => x[0]).join(), '新手推薦,今日挑戰,找朋友玩'); assert.deepEqual(b[0], ['接著玩', 'gomoku']);
  for (const x of [a, b]) { assert.equal(new Set(x.map(y => y[1])).size, 3); assert(full.find(g => g.id === x[1][1]).daily) } assert.deepEqual(T([], d), a) }
assert(new Set(Array.from({ length: 40 }, (_, d) => T([], 20800 + d)[1][1])).size > 30);
console.log(`home：${games.length} 款遊戲 ${CATS.length} 個分類＋搜尋 ✅ 全部通過`);
