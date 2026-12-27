// 姓名學：node xingming/_dev/test.mjs
import fs from 'fs'; import vm from 'vm'; import assert from 'assert'; import { fileURLToPath } from 'url';
const D = fileURLToPath(new URL('../', import.meta.url)), w = {}; w.window = w; vm.createContext(w);
for (const f of ['data.js', 'core.js', 'text.js']) vm.runInContext(fs.readFileSync(D + f, 'utf8'), w);
const X = w.XM, T = w.XM_TEXT, plain = o => JSON.parse(JSON.stringify(o));

// 康熙筆劃對答案（部首原形：氵4、艹6、辶7、阝8／7、忄4、扌4、王玉5、月肉6、衤6、礻5、犭4）
const KNOWN = { 王: 4, 陳: 16, 林: 8, 黃: 12, 張: 11, 李: 7, 劉: 15, 吳: 7, 蔡: 17, 楊: 13, 鄭: 19, 謝: 17, 郭: 15, 洪: 10, 許: 11, 邱: 12, 曾: 12, 徐: 10, 葉: 15, 蘇: 22, 蕭: 18, 羅: 20, 胡: 11, 范: 11, 鄧: 19, 阮: 12, 連: 14, 蔣: 17, 藍: 20, 戴: 18, 歐: 15, 陽: 17, 司: 5, 馬: 10, 諸: 16, 葛: 15,
  淑: 12, 芬: 10, 雅: 12, 婷: 12, 怡: 9, 玲: 10, 豪: 14, 冠: 9, 華: 14, 國: 11, 瑋: 14, 萱: 15, 翰: 16, 軒: 10, 恩: 10, 育: 10, 龍: 16, 鳳: 14, 一: 1, 四: 4, 五: 5, 七: 7, 九: 9, 十: 10, 台: 5, 臺: 14 };
for (const [c, n] of Object.entries(KNOWN)) assert.equal(X.strokes(c), n, `${c} 應為 ${n} 劃，查到 ${X.strokes(c)}`);
assert.equal(X.strokes('𡘙'), null, '查不到的字回 null，不猜');
assert.equal(X.strokes('A'), null);
for (const c of '张陈刘叶马') assert(X.isSimplified(c), c + ' 要提示是簡體');
for (const c of '王陳范于游台余松沈') assert(!X.isSimplified(c), c + ' 不該當成簡體');

// 五格對答案：單姓雙名、單姓單名、複姓雙名、複姓單名
const g = (s, m) => plain(X.grids([...s].map(X.strokes), [...m].map(X.strokes)));
assert.deepEqual(g('王', '小明'), { tian: 5, ren: 7, di: 11, wai: 9, zong: 15 });
assert.deepEqual(g('陳', '怡君'), { tian: 17, ren: 25, di: 16, wai: 8, zong: 32 });
assert.deepEqual(g('李', '安'), { tian: 8, ren: 13, di: 7, wai: 2, zong: 13 });
assert.deepEqual(g('歐陽', '志明'), { tian: 32, ren: 24, di: 15, wai: 23, zong: 47 });
assert.deepEqual(g('司馬', '光'), { tian: 15, ren: 16, di: 7, wai: 6, zong: 21 });

// 五行、81 數、生剋
assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(X.element).join(''), '木木火火土土金金水水');
assert.equal(X.num81(81), 81); assert.equal(X.num81(82), 2); assert.equal(X.num81(161), 1);
assert.equal(X.relation('木', '火'), 'gives'); assert.equal(X.relation('火', '木'), 'fed'); assert.equal(X.relation('木', '土'), 'controls'); assert.equal(X.relation('土', '木'), 'controlled'); assert.equal(X.relation('水', '水'), 'same');
const r = X.analyze([4], [3, 8], n => T.N81[n - 1][0]);
assert.deepEqual(plain(r.san), ['土', '金', '木']); assert.equal(r.up, 'gives');
for (let a = 1; a <= 32; a++) for (let b = 1; b <= 32; b++) { const s = X.analyze([a], [b, 9], n => T.N81[n - 1][0]).score; assert(s >= 50 && s <= 95) }

// 輸入檢查
assert.equal(X.check('王', '小明'), ''); assert.equal(X.check('歐陽', '明'), ''); assert.equal(X.check(' 王 ', '明'), '');
for (const [s, m] of [['', '明'], ['王', ''], ['Wang', '明'], ['王', '明1'], ['王王王', '明'], ['王', '小小明']]) assert(X.check(s, m), s + '/' + m);

// 文字齊全
assert.equal(T.N81.length, 81); for (const [lv, title, text] of T.N81) assert(lv >= 0 && lv <= 3 && title && text);
assert.equal(new Set(T.N81.map(x => x[1])).size, 81, '81 數標題重複');
for (const k of X.ELEMENTS) assert(T.NATURE[k]);
for (const k of ['same', 'fed', 'gives', 'controls', 'controlled']) assert(T.UP[k] && T.DOWN[k]);
assert(/UNICODE LICENSE V3/.test(fs.readFileSync(D + 'data.js', 'utf8')), 'data.js 要保留 Unicode 授權聲明');

// 頁面與隱私
const h = fs.readFileSync(D + 'index.html', 'utf8'), a = fs.readFileSync(D + 'app.js', 'utf8');
assert(h.includes('← 回 Playground')); assert(h.includes('僅供娛樂')); assert(!/<form/.test(h), '不用 form，避免姓名被帶進網址');
assert(!/fetch\(|XMLHttpRequest|sendBeacon|innerHTML|location\.(search|hash)\s*=|pushState|replaceState/.test(a), '姓名只留在裝置');
assert(/URL_ = 'https:\/\/playgroundtw\.com\/xingming\/'/.test(a) && !/URL_\s*\+/.test(a), '分享網址不能帶資料');
assert(!/id="full"[^>]*checked/.test(h), '分享圖預設不放全名');
assert([...a.matchAll(/count\(([^)]*)\)/g)].every(m => !/sur|given|cur/.test(m[1])), '統計不能帶姓名');
for (const m of a.matchAll(/\$\('#([\w-]+)/g)) assert(h.includes(`id="${m[1]}"`), '缺 #' + m[1]);
for (const f of ['icon-192.png', 'icon-512.png', 'icon-maskable.png', 'apple-touch-icon.png']) assert(fs.existsSync(D + f), f);
const v = f => fs.readFileSync(D + f, 'utf8').match(/pg-share\.js\?v=(\d+)/)[1]; assert.equal(v('index.html'), v('../index.html'), 'pg-share.js 版號和首頁不同'); assert.equal(v('sw.js'), v('../index.html'));
console.log('姓名學：康熙筆劃、五格、三才、隱私 ✅ 全部通過');
