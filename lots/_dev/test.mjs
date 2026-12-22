// 抽籤機：node lots/_dev/test.mjs
import fs from 'fs'; import vm from 'vm'; import assert from 'assert'; import { webcrypto } from 'crypto'; import { fileURLToPath } from 'url';
const D = fileURLToPath(new URL('../', import.meta.url)), w = {}; w.window = w; vm.runInNewContext(fs.readFileSync(D + 'core.js', 'utf8'), w); const L = w.LOTS;
const P = t => [...L.parse(t).items];
assert.deepEqual(P('小明\n 阿華 \r\n\n美美'), ['小明', '阿華', '美美']);
assert.deepEqual(P('小明，阿華、美美;大雄\t胖虎'), ['小明', '阿華', '美美', '大雄', '胖虎']);
assert.deepEqual(P('1. 小明\n2) 阿華\n3、美美\n(4) 大雄'), ['小明', '阿華', '美美', '大雄'], '行首編號要去掉');
assert.deepEqual(P('1、2、3'), ['1', '2', '3']); assert.deepEqual(P('3.5 折\n7-11\n100 元'), ['3.5 折', '7-11', '100 元'], '數字開頭的選項不能切壞');
assert.deepEqual(P('小明\n小明'), ['小明', '小明'], '重複的保留'); assert.deepEqual(P(' \n,，'), []);
const big = L.parse(Array.from({ length: 130 }, (_, i) => 'a' + i).join('\n')); assert.equal(big.items.length, 100); assert.equal(big.over, 30);
assert.equal([...P('😀'.repeat(50))[0]].length, 30);
// 公平：每個選項機率相同
const u = () => webcrypto.getRandomValues(new Uint32Array(1))[0], N = 60000, c = Array(7).fill(0); for (let i = 0; i < N; i++) c[L.rnd(7, u)]++;
assert(c.reduce((s, v) => s + (v - N / 7) ** 2 / (N / 7), 0) < 30, '機率不平均 ' + c);
{ const q = [4294967295, 5]; assert.equal(L.rnd(7, () => q.shift()), 5, '尾巴要重抽') }
// 不重複：抽到完剛好每個一次
const dr = []; while (L.pool(20, dr, true).length) { const p = L.pool(20, dr, true); dr.push(p[L.rnd(p.length, u)]) } assert.equal(new Set(dr).size, 20); assert.equal(L.pool(20, dr, false).length, 20);
// 轉盤停的格子一定是抽中的那格
for (let n = 1; n <= 100; n++) for (let k = 0; k < n; k++) for (const j of [-.4, 0, .4]) assert.equal(L.wheelAt(L.wheelTo(k, n, 6, j), n), k, `轉盤 ${n} 格第 ${k} 格`);
assert.equal(L.autoName(['小明', '阿華', '美美']), '小明、阿華…'); assert.equal(L.autoName(['甲', '乙']), '甲、乙');
assert.deepEqual([...L.wrap('一二三四五', 2, s => s.length)], ['一二', '三四', '五']);
const h = fs.readFileSync(D + 'index.html', 'utf8'), a = fs.readFileSync(D + 'app.js', 'utf8');
assert(h.includes('← 回 Playground')); assert(!/Math\.random/.test(a), '抽籤不准用 Math.random'); assert(!/innerHTML/.test(a), '名單是使用者輸入，不准用 innerHTML');
for (const m of a.matchAll(/\$\('#([\w-]+)/g)) assert(h.includes(`id="${m[1]}"`), '缺 #' + m[1]);
for (const f of ['icon-192.png', 'icon-512.png', 'icon-maskable.png', 'apple-touch-icon.png']) assert(fs.existsSync(D + f), f);
const v = f => fs.readFileSync(D + f, 'utf8').match(/pg-share\.js\?v=(\d+)/)[1]; assert.equal(v('index.html'), v('../index.html'), 'pg-share.js 版號和首頁不同'); assert.equal(v('sw.js'), v('../index.html'));
console.log('抽籤機：解析、公平、不重複、轉盤對位 ✅ 全部通過');
