// 塔羅抽牌：node tarot/_dev/test.mjs
import fs from 'fs'; import vm from 'vm'; import assert from 'assert'; import { webcrypto } from 'crypto'; import { fileURLToPath } from 'url';
const D = fileURLToPath(new URL('../', import.meta.url)), w = {}; w.window = w; vm.runInNewContext(fs.readFileSync(D + 'core.js', 'utf8'), w); const T = w.TAROT;
// 78 張：22 大牌＋4 花色×14，名稱與代號不重複，正逆位都有關鍵字和解讀
assert.equal(T.CARDS.length, 78); assert.equal(T.CARDS.filter(c => !c.suit).length, 22);
for (const s of 'wcsp') assert.equal(T.CARDS.filter(c => c.suit === s).length, 14);
assert.equal(new Set(T.CARDS.map(c => c.id)).size, 78); assert.equal(new Set(T.CARDS.map(c => c.name)).size, 78);
for (const c of T.CARDS) for (const m of [c.up, c.rev]) { assert(m && m.k && m.k.length <= 12, c.name + ' 關鍵字'); assert(m.t && m.t.length >= 10, c.name + ' 解讀') }
assert.equal(new Set(T.CARDS.flatMap(c => [c.up.t, c.rev.t])).size, 156, '解讀不可重複');
// 洗牌：整副都在、不重複、順序與正逆位夠平均
const u = () => webcrypto.getRandomValues(new Uint32Array(1))[0], N = 4000, first = Array(78).fill(0); let rev = 0;
for (let i = 0; i < N; i++) { const d = T.shuffle(u); assert.equal(new Set(d.map(c => c.i)).size, 78); first[d[0].i]++; rev += d.filter(c => c.r).length }
assert(Math.abs(rev / (N * 78) - .5) < .01, '逆位比例'); assert(first.reduce((s, v) => s + (v - N / 78) ** 2 / (N / 78), 0) < 140, '洗牌不平均');
{ const q = [4294967295, 5]; assert.equal(T.rnd(7, () => q.shift()), 5, '尾巴要重抽') }
assert.equal(T.SPREADS.one.length, 1); assert.equal(T.SPREADS.three.length, 3); for (const n of [...T.SPREADS.one, ...T.SPREADS.three]) assert(T.LEAD[n]);
for (let i = 0; i < 500; i++) assert(T.summary(T.shuffle(u).slice(0, 3)).length >= 1);
// 檔案
const read = f => fs.readFileSync(D + f, 'utf8'), h = read('index.html'), a = read('app.js'), art = read('art.js');
assert(h.includes('← 回 Playground') && h.includes('僅供娛樂') && a.includes('僅供娛樂'));
assert(!/innerHTML/.test(a), '問題是使用者輸入，不准用 innerHTML'); assert(!/Math\.random/.test(a + read('core.js')), '抽牌用 crypto');
assert(!/supabase|fetch\(|sendBeacon/i.test(a), '問題不能送出去'); assert(a.includes("url = 'https://playgroundtw.com/tarot/'"), '分享網址固定、不帶參數');
assert(!/\.q\b/.test(a.slice(a.indexOf('function picture'), a.indexOf('async function share') + 900)), '分享圖和文字不放問題');
for (const m of a.matchAll(/\$\('#([\w-]+)/g)) assert(h.includes(`id="${m[1]}"`), '缺 #' + m[1]);
assert.equal((art.match(/^    \(P(, x)?\) => /gm) || []).length, 22, '22 張大牌圖');
for (const f of ['icon-192.png', 'icon-512.png', 'icon-maskable.png', 'apple-touch-icon.png']) assert(fs.existsSync(D + f), f);
const v = f => read(f).match(/pg-share\.js\?v=(\d+)/)[1]; assert.equal(v('index.html'), v('../index.html'), 'pg-share.js 版號和首頁不同'); assert.equal(v('sw.js'), v('../index.html'));
console.log('塔羅抽牌：78 張牌義、洗牌不重複、分享不帶問題 ✅ 全部通過');
