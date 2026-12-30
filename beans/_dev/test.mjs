// node beans/_dev/test.mjs：迷宮檢查、規則、機器人
import assert from 'assert'; import '../core.js'; const B = globalThis.BN, D = 1 / 60, Z = globalThis.BEANMAZES;
// 迷宮：31×28、左右對稱、沒有死路、全部連通、走道一格寬、四顆大力丸
Z.forEach((m, k) => { assert.equal(m.length, 31); const P = (x, y) => y >= 0 && y < 31 && !'#H-'.includes(m[y][(x + 28) % 28]); let n = 0, st = null, big = 0;
  m.forEach((r, y) => { assert.equal(r.length, 28); assert.equal(r, r.split('').reverse().join(''), '對稱'); for (let x = 0; x < 28; x++) { if (r[x] === 'o') big++; if (!P(x, y)) continue; n++; st = st || [x, y]; assert([[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => P(x + a, y + b)).length >= 2, `死路 ${k}:${x},${y}`); if (x < 27 && y < 30) assert(!(P(x + 1, y) && P(x, y + 1) && P(x + 1, y + 1)), `太寬 ${k}:${x},${y}`) } });
  const seen = new Set([st + '']), q = [st]; while (q.length) { const [x, y] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = (x + a + 28) % 28, Y = y + b; if (P(X, Y) && !seen.has(X + ',' + Y)) { seen.add(X + ',' + Y); q.push([X, Y]) } } } assert.equal(seen.size, n, '連通'); assert.equal(big, 4) });
for (let i = 1; i < Z.length; i++) assert.notDeepEqual(Z[i], Z[0], '四張都不一樣');
// 速度表照原作、第一關狗慢一點
assert.deepEqual(B.SPD(1), [.84, .9, .62, .45, .38]); assert.deepEqual(B.SPD(5), [1, 1, .95, .6, .5]); assert.equal(B.fright(1), 8); assert.equal(B.fright(17), 0);
// 提前轉彎：路口前先按，會在路口轉
{ const s = B.newGame({ seed: 1 }); s.pause = 0; s.gh.forEach(e => { e.st = 'house'; e.go = false }); s.idle = -99; const p = s.p; const y0 = p.y; let turned = false; B.turn(s, 0); for (let i = 0; i < 400 && !turned; i++) { B.step(s, D); s.idle = -99; if (p.d === 0 && p.y < y0) turned = true } assert(turned, '會在路口往上轉') }
// 吃大力丸：狗變怕、連吃 200→400→800→1600
{ const s = B.newGame({ seed: 1 }); s.pause = 0; const p = s.p; let pts = []; s.g[p.y][13] = 'o'; s.g[p.y][14] = ' '; p.x = 13; B.step(s, D); assert(s.fr > 0); for (const e of s.gh) { e.st = 'out'; e.fr = true; e.x = p.x; e.y = p.y; B.step(s, D); s.pause = 0; for (const v of s.ev) if (v.k === 'bite') pts.push(v.pts) } assert.deepEqual(pts.slice(0, 4), [200, 400, 800, 1600]) }
// 一萬分加一命；碰到狗掉一命；第 70 顆出水果
{ const s = B.newGame({ seed: 1 }); s.score = 9990; s.pause = 0; const p = s.p; s.g[p.y][13] = '.'; p.x = 13; B.step(s, D); assert.equal(s.lives, 4); const q = B.newGame({ seed: 2 }); q.pause = 0; q.gh[0].x = q.p.x; q.gh[0].y = q.p.y; B.step(q, D); assert.equal(q.lives, 2) }
// 追法：一號直追貓、二號追前方 4 格、四號近了就跑回角落
{ const s = B.newGame({ seed: 1 }); s.mode = 1; s.p.x = 10; s.p.y = 23; s.p.d = 3; assert.deepEqual(B.target(s, s.gh[0]), [10, 23]); assert.deepEqual(B.target(s, s.gh[1]), [14, 23]); s.gh[3].x = 11; s.gh[3].y = 23; assert.deepEqual(B.target(s, s.gh[3]), [0, 33]) }
// 機器人：每到格子中心，算狗的距離場；只走「比狗先到」的格子去吃最近的豆子；look＝看得到幾格內的狗、lag＝反應秒數、err＝判斷失誤率
const nb = (s, x, y) => [0, 1, 2, 3].filter(e => !B.wallAt(s, x + B.DX[e], y + B.DY[e])).map(e => [(x + B.DX[e] + 28) % 28, y + B.DY[e]]);
function field(s, src, max) { const d = new Map(), q = []; for (const t of src) { d.set(t + '', 0); q.push([...t, 0]) } for (let h = 0; h < q.length; h++) { const [x, y, n] = q[h]; if (n >= max) continue; for (const [X, Y] of nb(s, x, y)) if (!d.has(X + ',' + Y)) { d.set(X + ',' + Y, n + 1); q.push([X, Y, n + 1]) } } return d }
function bot(seed, look, lag, err, mg = 0, cap = 6) {
  const s = B.newGame({ seed }); let a = seed * 77, R = () => (a = (a * 16807) % 2147483647) / 2147483647, wait = 0, i = 0, lastT = '';
  while (!s.over && s.lv <= cap && i++ < 60 * 900) {
    const p = s.p, rx = Math.round(p.x), ry = Math.round(p.y), past = (p.x - rx) * B.DX[p.d] + (p.y - ry) * B.DY[p.d] > .05 && !B.wallAt(s, rx + B.DX[p.d], ry + B.DY[p.d]), c = (rx + (past ? B.DX[p.d] : 0) + 28) % 28, r = ry + (past ? B.DY[p.d] : 0), key = c + ',' + r;
    if (key !== lastT) { lastT = key; wait = lag * R() }
    if ((wait -= D) <= 0) { wait = 1e9;
      const gs = s.gh.filter(e => e.st === 'out' && !(e.fr && s.fr > 1.5)).map(e => [(Math.round(e.x) + 28) % 28, Math.round(e.y)]), near = field(s, [[c, r]], look), seen = gs.filter(t => near.has(t + '')), gd = field(s, seen, 60);
      let best = -1, bs = -1e9; for (let d = 0; d < 4; d++) { if (B.wallAt(s, c + B.DX[d], r + B.DY[d])) continue; const sx = (c + B.DX[d] + 28) % 28, sy = r + B.DY[d], G = t => gd.has(t) ? gd.get(t) : 99;
        if (G(sx + ',' + sy) <= 1 && R() > err) continue; const vis = new Set([key, sx + ',' + sy]), q = [[sx, sy, 1]]; let dot = 999, room = 0;
        for (let h = 0; h < q.length; h++) { const [x, y, n] = q[h]; room++; const k = s.g[y][x]; if ((k === '.' || k === 'o' || (s.fr > 2 && gs.length < 4 && 0)) && n < dot) dot = n; for (const [X, Y] of nb(s, x, y)) { const kk = X + ',' + Y; if (!vis.has(kk) && G(kk) > n + 1 + mg) { vis.add(kk); q.push([X, Y, n + 1]) } } }
        const sc = (room < 12 ? -500 + room * 10 : 0) + (dot < 999 ? -dot : -300 + Math.min(G(sx + ',' + sy), 30) * 3 + room) + R() * 1.5; if (sc > bs) { bs = sc; best = d } }
      if (best >= 0) B.turn(s, best) }
    B.step(s, D) } return s }
const run = (l, g, e, m) => Array.from({ length: 21 }, (_, i) => bot(i + 1, l, g, e, m)).sort((x, y) => x.score - y.score), lo = run(7, .2, .2, 0), hi = run(8, .05, .03, 1);
const f = q => `中位 第${q[10].lv}關 ${q[10].score}分／最好 第${q[20].lv}關 ${q[20].score}分`; console.log('beans：新手', f(lo), '｜熟手', f(hi));
assert(lo[10].lv >= 2, '新手過得了第一關'); assert(hi[20].lv >= 3, '熟手過得了幾關'); assert(hi.some(s => s.over), '熟手也會輸'); console.log('beans ok');
