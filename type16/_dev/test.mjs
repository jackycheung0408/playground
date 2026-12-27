// 16 型人格：node type16/_dev/test.mjs
import fs from 'fs'; import vm from 'vm'; import assert from 'assert'; import { fileURLToPath } from 'url';
const D = fileURLToPath(new URL('../', import.meta.url)), w = {}; w.window = w; vm.runInNewContext(fs.readFileSync(D + 'core.js', 'utf8'), w); const T = w.T16;
const plain = v => JSON.parse(JSON.stringify(v));
// 題目：兩版、五個向度，快速版每向度 7 題、完整版 13 題（奇數不平手），兩邊都有放在選項一
assert.equal(T.VERS.q.len, 35); assert.equal(T.VERS.f.len, 65); assert.equal(T.Q.length, 65);
assert.equal(new Set(T.Q.map(q => q[0])).size, 65, '題目不能重複');
for (const [v, per, min] of [['q', 7, 2], ['f', 13, 5]]) {
  const qs = T.Q.slice(0, T.VERS[v].len);
  for (let d = 0; d < 5; d++) { const q = qs.filter(q => q[3] === d); assert.equal(q.length, per); for (const side of [0, 1]) assert(q.filter(x => x[4] === side).length >= (v === 'q' ? 1 : min), `${v} 版向度 ${d} 正反向要混合`) }
  // 16 型 × A/T ＝ 32 種都算得出來
  for (const c of T.TYPES.map(t => t.c)) for (const at of ['A', 'T']) {
    const want = c + at, r = T.score(qs.map(q => want[q[3]] === T.DIMS[q[3]].a ? q[4] : 1 - q[4])); assert.equal(T.full(r), c + '-' + at); assert.deepEqual(plain(r.pct), [100, 100, 100, 100, 100]);
  }
  const n = [0, 0, 0, 0, 0], most = (per + 1) / 2, r = T.score(qs.map(q => n[q[3]]++ < most ? q[4] : 1 - q[4])); assert.equal(T.full(r), 'ESTJ-A'); assert.deepEqual(plain(r.pct), Array(5).fill(Math.round(most / per * 100)));
}
const codes = T.TYPES.map(t => t.c); assert.equal(codes.length, 16); assert.equal(new Set(codes).size, 16); assert.equal(new Set(T.TYPES.map(t => t.n)).size, 16);
for (const c of codes) for (const t of Object.values(T.byCode(c))) assert(t, c + ' 有空欄位');
// 配對
for (const a of codes) {
  const scores = codes.map(b => T.match(a, b)); for (const b of codes) assert.equal(T.match(a, b), T.match(b, a));
  assert.equal(scores.filter(s => s === Math.max(...scores)).length, 1, a + ' 最合要唯一'); assert.equal(T.match(a, T.best(a)), 95); assert.equal(T.match(a, T.hard(a)), 50);
  assert(codes.includes(T.best(a)) && codes.includes(T.hard(a))); assert.equal(T.notes(a, T.best(a)).length, 4);
}
assert.equal(T.notes('INTJ', 'INTJ', 'A', 'T').length, 5); assert.equal(T.notes('INTJ', 'INTJ', 'A', 'T')[4].same, false); assert.equal(T.notes('INTJ', 'ENTP', 'A', null).length, 4);
// 分享網址：新的帶 -A／-T，舊的（四個字母、四個百分比）照樣能開
const r = { code: 'INTJ', at: 'T', pct: [71, 57, 86, 100, 57] }; assert.deepEqual(plain(T.parse(T.query(r))), r);
assert.deepEqual(plain(T.parse(T.query(r) + '&openExternalBrowser=1')), r);
assert.deepEqual(plain(T.parse('?t=INTJ&p=71-57-86-100')), { code: 'INTJ', at: null, pct: [71, 57, 86, 100] });
assert.equal(T.parse(''), null); assert.equal(T.parse('?t=XXXX'), null); assert.equal(T.parse('?t=INTJ-X'), null); assert.equal(T.parse('?t=<img>'), null); assert.equal(T.parse('?t=INTJ&p=999-1-1-1').pct, null);
// 圖騰：16 個都有、彼此不同、座標在框內
for (const c of codes) { const m = T.MARKS[c]; assert(m && m.length >= 2, c + ' 沒圖騰'); for (const n of JSON.stringify(m).match(/-?\d+(\.\d+)?/g).map(Number)) assert(n >= 0 && n <= 406, c + ' 座標怪怪的 ' + n) }
assert.equal(new Set(codes.map(c => JSON.stringify(T.MARKS[c]))).size, 16);
// 檔案
const h = fs.readFileSync(D + 'index.html', 'utf8'), a = fs.readFileSync(D + 'app.js', 'utf8');
assert(h.includes('← 回 Playground') && h.includes('僅供娛樂') && a.includes('僅供娛樂'));
for (const s of [h, a, fs.readFileSync(D + 'core.js', 'utf8'), fs.readFileSync(D + 'manifest.webmanifest', 'utf8')]) assert(!/mbti|16personalities/i.test(s), '不能用商標或別站名稱');
assert(!/innerHTML/.test(a), '不准用 innerHTML'); assert(!/supabase|fetch\(|sendBeacon/i.test(a), '作答不能送出去');
for (const m of a.matchAll(/\$\('#([\w-]+)/g)) assert(h.includes(`id="${m[1]}"`), '缺 #' + m[1]);
for (const f of ['icon-192.png', 'icon-512.png', 'icon-maskable.png', 'apple-touch-icon.png']) assert(fs.existsSync(D + f), f);
const v = f => fs.readFileSync(D + f, 'utf8').match(/pg-share\.js\?v=(\d+)/)[1]; assert.equal(v('index.html'), v('../index.html'), 'pg-share.js 版號和首頁不同'); assert.equal(v('sw.js'), v('../index.html'));
console.log('16 型人格：題目、16 型、配對、分享參數、圖騰 ✅ 全部通過');
