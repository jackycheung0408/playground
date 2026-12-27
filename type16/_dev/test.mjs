// 16 型人格：node type16/_dev/test.mjs
import fs from 'fs'; import vm from 'vm'; import assert from 'assert'; import { fileURLToPath } from 'url';
const D = fileURLToPath(new URL('../', import.meta.url)), w = {}; w.window = w; vm.runInNewContext(fs.readFileSync(D + 'core.js', 'utf8'), w); const T = w.T16;
const plain = v => JSON.parse(JSON.stringify(v));
// 題目：每向度 7 題（奇數不平手），兩邊都有放在選項一
assert.equal(T.Q.length, 28); assert.equal(new Set(T.Q.map(q => q[0])).size, 28);
for (let d = 0; d < 4; d++) { const q = T.Q.filter(q => q[3] === d); assert.equal(q.length, 7); assert(q.some(x => x[4] === 0) && q.some(x => x[4] === 1)) }
// 16 型都算得出來
const codes = T.TYPES.map(t => t.c); assert.equal(codes.length, 16); assert.equal(new Set(codes).size, 16); assert.equal(new Set(T.TYPES.map(t => t.n)).size, 16);
for (const c of codes) {
  const r = T.score(T.Q.map(q => c[q[3]] === T.DIMS[q[3]].a ? q[4] : 1 - q[4])); assert.equal(r.code, c); assert.deepEqual(plain(r.pct), [100, 100, 100, 100]);
  for (const t of Object.values(T.byCode(c))) assert(t, c + ' 有空欄位');
}
{ const n = [0, 0, 0, 0], r = T.score(T.Q.map(q => n[q[3]]++ < 4 ? q[4] : 1 - q[4])); assert.equal(r.code, 'ESTJ'); assert.deepEqual(plain(r.pct), [57, 57, 57, 57]) }
// 配對
for (const a of codes) {
  const scores = codes.map(b => T.match(a, b)); for (const b of codes) assert.equal(T.match(a, b), T.match(b, a));
  assert.equal(scores.filter(s => s === Math.max(...scores)).length, 1, a + ' 最合要唯一'); assert.equal(T.match(a, T.best(a)), 95); assert.equal(T.match(a, T.hard(a)), 50);
  assert(codes.includes(T.best(a)) && codes.includes(T.hard(a))); assert.equal(T.notes(a, T.best(a)).length, 4);
}
// 分享網址
const r = { code: 'INTJ', pct: [71, 57, 86, 100] }; assert.deepEqual(plain(T.parse(T.query(r))), r);
assert.deepEqual(plain(T.parse(T.query(r) + '&openExternalBrowser=1')), r);
assert.equal(T.parse(''), null); assert.equal(T.parse('?t=XXXX'), null); assert.equal(T.parse('?t=<img>'), null); assert.equal(T.parse('?t=INTJ&p=999-1-1-1').pct, null);
// 角色：16 張都畫得出、彼此不同、有內容
const art = codes.map(c => T.sprite(c)); for (const [i, g] of art.entries()) { assert.equal(g.length, 1600); assert(g.filter(Boolean).length > 500, codes[i] + ' 太空') }
assert.equal(new Set(art.map(g => g.join())).size, 16);
// 檔案
const h = fs.readFileSync(D + 'index.html', 'utf8'), a = fs.readFileSync(D + 'app.js', 'utf8');
assert(h.includes('← 回 Playground') && h.includes('僅供娛樂') && a.includes('僅供娛樂'));
for (const s of [h, a, fs.readFileSync(D + 'core.js', 'utf8'), fs.readFileSync(D + 'manifest.webmanifest', 'utf8')]) assert(!/mbti|16personalities/i.test(s), '不能用商標或別站名稱');
assert(!/innerHTML/.test(a), '不准用 innerHTML'); assert(!/supabase|fetch\(|sendBeacon/i.test(a), '作答不能送出去');
for (const m of a.matchAll(/\$\('#([\w-]+)/g)) assert(h.includes(`id="${m[1]}"`), '缺 #' + m[1]);
for (const f of ['icon-192.png', 'icon-512.png', 'icon-maskable.png', 'apple-touch-icon.png']) assert(fs.existsSync(D + f), f);
const v = f => fs.readFileSync(D + f, 'utf8').match(/pg-share\.js\?v=(\d+)/)[1]; assert.equal(v('index.html'), v('../index.html'), 'pg-share.js 版號和首頁不同'); assert.equal(v('sw.js'), v('../index.html'));
console.log('16 型人格：題目、16 型、配對、分享參數、角色 ✅ 全部通過');
