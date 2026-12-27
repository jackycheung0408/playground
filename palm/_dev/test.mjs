// 手相：node palm/_dev/test.mjs
import fs from 'fs'; import vm from 'vm'; import assert from 'assert'; import { fileURLToPath } from 'url';
const D = fileURLToPath(new URL('../', import.meta.url)), w = {}; w.window = w; vm.createContext(w);
for (const f of ['core.js', 'text.js']) vm.runInContext(fs.readFileSync(D + f, 'utf8'), w);
const C = w.PALM, T = w.PALM_TEXT, plain = v => JSON.parse(JSON.stringify(v));

// 模擬一張照片：手腕 (500,900)、中指根 (500,500)，右手（拇指在右）
const W = [500, 900], M = [500, 500], f = C.frame(W, M, 1);
assert.deepEqual(plain(f.from([.25, .5])), [600, 700]);
const lines = Object.fromEntries(C.KEYS.map(k => [k, C.TEMPLATE[k].map(f.from)]));
const r = C.analyze(W, M, lines, 'right');
assert.equal(r.side, 1);
const pick = o => Object.fromEntries(Object.entries(o).filter(([k]) => !['pts', 'pct'].includes(k)));
assert.deepEqual(plain(pick(r.lines.life)), { len: 'mid', arc: 'mid' });
assert.deepEqual(plain(pick(r.lines.head)), { len: 'mid', slope: 'soft', start: 'joined' });
assert.deepEqual(plain(pick(r.lines.heart)), { end: 'index', curve: 'up' });
assert.deepEqual(plain(pick(r.lines.fate)), { len: 'long' });

// 反方向描、左右鏡像、手掌歪斜、縮放：結果不變；選錯左右手靠生命線救回來
const rev = Object.fromEntries(Object.entries(lines).map(([k, p]) => [k, p.slice().reverse()]));
const mirror = Object.fromEntries(Object.entries(lines).map(([k, p]) => [k, p.map(q => [1000 - q[0], q[1]])]));
const a = .6, spin = q => [(q[0] * Math.cos(a) - q[1] * Math.sin(a)) * 2.5, (q[0] * Math.sin(a) + q[1] * Math.cos(a)) * 2.5];
const spun = Object.fromEntries(Object.entries(lines).map(([k, p]) => [k, p.map(spin)]));
for (const [w2, m2, l2, h, side] of [[W, M, rev, 'right', 1], [W, M, mirror, 'right', -1], [spin(W), spin(M), spun, 'left', 1]]) {
  const q = C.analyze(w2, m2, l2, h); assert.equal(q.side, side);
  for (const k of C.KEYS) assert.deepEqual(plain(pick(q.lines[k])), plain(pick(r.lines[k])), k);
}
// 只描一條也能算
assert.deepEqual(Object.keys(C.analyze(W, M, { heart: lines.heart }, 'right').lines), ['heart']);
// 重新取樣保留頭尾
const s = C.resample([[0, 0], [10, 0], [100, 0]], 5); assert.deepEqual(plain(s), [[0, 0], [25, 0], [50, 0], [75, 0], [100, 0]]);

// 每一種分類都有文字
for (const [k, attrs] of Object.entries({ life: { len: ['short', 'mid', 'long'], arc: ['wide', 'mid', 'narrow'] }, head: { len: ['short', 'mid', 'long'], slope: ['flat', 'soft', 'down'], start: ['joined', 'apart'] }, heart: { end: ['index', 'between', 'middle'], curve: ['up', 'flat'] }, fate: { len: ['short', 'long'] } }))
  for (const [at, list] of Object.entries(attrs)) for (const v of list) assert(T[k][at][v]?.[1], `${k}.${at}.${v}`);
assert(T.fate.none[1]);

// 頁面與隱私
const read = p => fs.readFileSync(D + p, 'utf8'), h = read('index.html'), app = read('app.js');
assert(h.includes('← 回 Playground')); assert(h.includes('僅供娛樂')); assert(!/<form/.test(h));
assert(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB|innerHTML|location\.(search|hash)\s*=|pushState|replaceState/.test(app), '照片和描線只留在記憶體');
assert(/URL_ = 'https:\/\/playgroundtw\.com\/palm\/'/.test(app) && !/URL_\s*\+/.test(app), '分享網址不能帶資料');
assert(!/id="withPhoto"[^>]*checked/.test(h), '分享圖預設不含照片');
for (const m of app.matchAll(/\$\('#([\w-]+)/g)) assert(h.includes(`id="${m[1]}"`), '缺 #' + m[1]);
for (const p of ['icon-192.png', 'icon-512.png', 'icon-maskable.png', 'apple-touch-icon.png']) assert(fs.existsSync(D + p), p);
const v = p => read(p).match(/pg-share\.js\?v=(\d+)/)[1]; assert.equal(v('index.html'), v('../index.html')); assert.equal(v('sw.js'), v('../index.html'));
console.log('手相：幾何判讀、左右手／方向、文字齊全、隱私 ✅ 全部通過');
