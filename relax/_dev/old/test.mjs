// 療癒小舖測試：node relax/_dev/test.mjs（每種服務做得完、計分、併進來的遊戲都還在）
import fs from 'fs'; import assert from 'assert'; import { createRequire } from 'module';
const T = createRequire(import.meta.url)('../core.js'), root = decodeURIComponent(new URL('../../', import.meta.url).pathname);
// 機器人：v＝手指速度（每秒幾格），用真的手勢一步步做
function work(J, v) { let g = 0; const dt = 1 / 60, go = (pts) => { let [x, y] = pts[0]; const i = J.i; T.down(J, x, y); for (const [tx, ty] of pts.slice(1)) { while (!J.done && J.i === i && Math.hypot(tx - x, ty - y) > .5) { const d = Math.hypot(tx - x, ty - y), k = Math.min(1, v * dt / d), nx = x + (tx - x) * k, ny = y + (ty - y) * k; T.tick(J, dt); T.move(J, x, y, nx, ny, dt); x = nx; y = ny } } T.up(J); T.tick(J, .15) };
  while (!J.done) { assert(g++ < 600, J.kind + ' 第 ' + J.i + ' 步做不完'); const s = J.s;
    if (s.t === 'wipe') { const p = []; for (let k = 0, y = 4; y <= 158; y += s.r * 1.3, k++) p.push(k % 2 ? [156, y] : [4, y], k % 2 ? [4, y] : [156, y]); go(p) }
    else if (s.t === 'scrape') { const b = s.items.find(b => !b.out), p = []; for (let k = 0, y = b.y - b.r; y <= b.y + b.r; y += 9, k++) p.push([b.x + (k % 2 ? 1 : -1) * b.r, y], [b.x - (k % 2 ? 1 : -1) * b.r, y]); go(p) }
    else if (s.t === 'pull') { const b = s.items.find(b => !b.out); go([[b.x, b.y], [b.x + 9, b.y], [b.x - 9, b.y], [b.x + 9, b.y], [b.x - 9, b.y], [b.x, b.y - 50]]) }
    else if (s.t === 'push') { const b = s.items[0], q = b.x > 80 ? 1 : -1; go([[b.x - q * 20, b.y], [b.x + q * 100, b.y]]) }
    else if (s.t === 'slit') go([[10, 80], [152, 80]]);
    else { const b = s.items.find(b => !b.out); go([[22, b.y], [140, b.y]]) } }
  return J }
const res = {}; for (const [n, v] of [['慢慢來', 90], ['普通', 200], ['熟手', 330], ['太用力', 1500]]) { res[n] = T.ORDER.map(k => { let s = 0, t = 0, h = 0; for (let i = 0; i < 8; i++) { const J = work(T.newJob(k, i * 91 + 5), v); s += T.score(J); t += J.t; h += J.hurt } return { k, s: s / 8, t: t / 8, h: h / 8 } }); console.log(n, res[n].map(r => `${T.KINDS[r.k].n} ${Math.round(r.s)}分 ${r.t.toFixed(0)}秒 痛${r.h.toFixed(1)}`).join('｜')) }
const sum = n => res[n].reduce((a, r) => a + r.s, 0); assert(sum('慢慢來') < sum('普通') && sum('普通') < sum('熟手') && sum('熟手') <= T.MAX); assert(sum('慢慢來') > 3600, '慢慢來也不能太難看');
{ const J = T.newJob('ear', 3), b = J.s.items[0]; b.rub = 1; T.down(J, b.x, b.y); const r = T.move(J, b.x, b.y, b.x + 40, b.y, .016); assert(r.some(e => e.e === 'ouch') && J.care < 100 && !b.out, '扯太快會痛') }
{ const J = T.newJob('film', 3); let r = []; while (J.s.t === 'wipe') { for (let y = 0; y < 160 && J.s.t === 'wipe'; y += 8) T.move(J, 0, y, 160, y, .1); } J.s.items = [{ x: 60, y: 80, r: 9 }]; T.down(J, 45, 80); for (let k = 0; k < 3; k++) r.push(...T.move(J, 45 + k * 15, 80, 60 + k * 15, 80, .008)); assert(r.some(e => e.e === 'ouch') && J.s.items.length === 2, '推太快氣泡分裂') }
 assert(res['普通'].every(r => !r.h), '正常力道不會痛');
for (let i = 0; i < 300; i++) for (const k of T.ORDER) { const J = T.newJob(k, i * 7 + 1), n = T.KINDS[k].steps[0].n; if (n) assert.equal(J.s.items.length, n, k + ' 位置放不下') }
const d = T.day(9); assert.deepEqual(d, T.day(9)); assert.deepEqual(d.map(c => c.kind).sort(), T.ORDER.slice().sort());
const games = JSON.parse(fs.readFileSync(root + 'games.json', 'utf8')), me = games.find(g => g.id === 'relax'); assert(me && !me.in);
for (const k of T.ORDER) { const o = T.KINDS[k].old; assert(fs.existsSync(root + o + '/index.html'), o); const g = games.find(g => g.id === o); assert.equal(g.in, 'relax'); assert(me.kw.includes(g.name), '搜尋找不到 ' + o) }
const app = fs.readFileSync(root + 'relax/app.js', 'utf8'); for (const s of [".submit('relax'", ".submitDaily('relax'"]) assert(app.includes(s), s);
for (const m of fs.readFileSync(root + 'relax/sw.js', 'utf8').match(/SHELL=\[(.*?)\]/)[1].matchAll(/"([^"]+)"/g)) assert(fs.existsSync(root + 'relax/' + m[1].split('?')[0]), m[1]);
console.log('療癒小舖：✅ 全部通過');
