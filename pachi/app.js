/* 夜市彈珠台：畫面、撥桿操作、音效、存檔（規則和物理在 core.js）。畫在一半大小的 buf 再放大，工具是 ../pg-pxart.js */
'use strict';
const P = PachiCore, J = window.PGJuice, $ = s => document.querySelector(s), { spr, pick, hash } = PXA, cv = $('#cv'), cx = cv.getContext('2d'), buf = document.createElement('canvas');
const TW = P.W / 2, TH = P.H / 2, FONT = '"Cubic11","Noto Sans TC",sans-serif', GOLD = ['#6a3a10', '#b87a1c', '#e6ae38', '#ffe08a'];
const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
['mT', 'mG'].forEach(i => { const b = J.muteButton(); $('#' + i).append(b); b.addEventListener('pointerdown', e => e.stopPropagation()) });
let g = P.newGame('menu'), mode = 'free', playing = false, paused = false, pow = 0, chg = null, last = 0, T = 0, W, H, S, ox, oy, D, bg = {}, parts = [], fl = [], msg = null, shk = 0;
const ptrs = new Map();

/* ---------- 尺寸 ---------- */
function resize() {
  W = innerWidth; H = innerHeight; D = Math.min(3, devicePixelRatio || 1); cv.width = W * D; cv.height = H * D;
  S = Math.min(W / P.W, (H - 52 - 66) / P.H); ox = (W - P.W * S) / 2; oy = 52 + Math.max(0, (H - 52 - 66 - P.H * S) / 2);
  buf.width = Math.ceil(W / S / 2) + 2; buf.height = Math.ceil(H / S / 2) + 2; bg.back = null;
}
addEventListener('resize', resize);

/* ---------- 靜態圖 ---------- */
const segD = (x, y, s) => { const dx = s.x2 - s.x1, dy = s.y2 - s.y1, t = Math.max(0, Math.min(1, ((x - s.x1) * dx + (y - s.y1) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - s.x1 - dx * t, y - s.y1 - dy * t) };
// 珠子跑得到的範圍，往外到邊框的距離（負的＝在裡面）
const edge = (x, y) => y < P.CY ? Math.hypot(x - P.CX, y - P.CY) - P.R : Math.abs(x - P.CX) - P.R;
function table(B) {
  const mir = x => 334 - x, inSling = (x, y) => { if (x < 66 || x > 100 || y < 470 || y > 535) return false; const t = (x - 66) / 34; return y > 470 + t * 65 && y < 515 + t * 20 };
  return spr(TW, TH, (i, j) => {
    const x = i * 2 + 1, y = j * 2 + 1, e = edge(x, y);
    if (e > 13) return null; if (e > 11) return '#1a0c10'; if (e > 2) return (Math.floor(e) === 7 && (i + j) % 7 === 0) ? '#fff2c0' : pick(GOLD, .95 - e * .075 - (x - 180) / 900, i, j); if (e > 0) return '#1a0c10';
    for (const s of B.segs) { if (s.lamp != null) continue; const d = segD(x, y, s); if (d < s.r + 2.2) return d > s.r + .4 ? '#120a1c' : s.sling != null ? pick(['#a81e1a', '#e8442e', '#ff9a70'], .75 - d * .1, i, j) : pick(['#6a7488', '#aab6c8', '#f0f6ff'], .8 - d * .18 - (s.gate ? .3 : 0), i, j) }
    const sx = x < 167 ? x : mir(x); if (inSling(sx, y)) return ((sx + y * .3 | 0) % 14) < 7 ? '#fff0d0' : '#d8392c';
    if (x > P.RW) return pick(['#0c0a1c', '#1c1838', '#2c2650'], .5 - (Math.abs(x - 335) / 14) * .4, i, j);
    if (y > 562 && sx < 99 && sx > 44 && y > 562 - (99 - sx) * .58 + 4) return pick(['#4a1020', '#7a1c28', '#a82c30'], .7 - (y - 540) / 160, i, j);
    if (sx < 44 && y > 480) return pick(['#14122a', '#241f44'], .5 - (y - 480) / 300, i, j);
    // 夜市街景：天空、月亮、攤位棚、石板路
    const md = Math.hypot(x - 250, y - 156); if (md < 20) return Math.hypot(x - 256, y - 150) < 5 || Math.hypot(x - 243, y - 162) < 4 ? '#d8c890' : '#f6e6b0'; if (md < 30) return pick(['#1c1a4a', '#4a3e70'], .8 - (md - 20) / 14, i, j);
    if (y < 340 && hash(i, j) > .994) return '#9a94d0';
    const n = Math.floor(x / 62), sh = hash(n, 5), top = 356 + Math.round(sh * 26);
    if (y > top && y < 452) { const u = x - n * 62, k = y - top;
      if (k < 18) return k < 2 || k > 15 ? '#160e26' : (Math.floor(u / 8) % 2) ? pick(['#7a2438', '#a83a44'], .7 - k / 40, i, j) : pick(['#8a7088', '#b89aa0'], .7 - k / 40, i, j);
      if (u < 5 || u > 57) return '#1c1030'; if (y > 420) return pick(['#2a1630', '#4a2438'], .6 - (y - 420) / 70, i, j);
      return pick(['#4a2030', '#8a4028', '#c87030'], .75 - Math.abs(u - 31) / 50 - k / 160, i, j) }
    if (y >= 452) { const v = (y - 452) / 200, row = Math.floor(Math.sqrt(v) * 9), tx = (x - 167) / (22 + v * 50) + (row % 2) * .5 + 50; return tx % 1 < .06 || Math.floor(Math.sqrt(Math.max(0, v - .006)) * 9) !== row ? '#1a1430' : pick(['#221a3a', '#382a50', '#54395a'], .55 - v * .5 + (hash(Math.floor(tx), row) - .5) * .25, i, j) }
    return pick(['#100e30', '#1c1a4a', '#342460', '#5a2e66'], Math.pow(y / 420, 1.5), i, j)
  })
}
const back = () => spr(buf.width, buf.height, (x, y) => (x + y) % 12 === 0 || (x - y + 1200) % 12 === 0 ? '#3a1434' : pick(['#1c0a20', '#2a0f2e', '#3a1638'], .4 + .3 * Math.sin(x * .05) - y / buf.height * .4, x, y));
// 包子：打到會笑
const bun = hit => spr(28, 28, (x, y) => {
  const dx = x - 13.5, dy = y - 13.5, d = Math.hypot(dx, dy); if (d > 13) return null; if (d > 12) return '#1a0c10'; if (d > 10) return hit ? '#fff0a0' : pick(['#a81e1a', '#e8442e', '#ff9a70'], .6 - (dx + dy) / 34, x, y); if (d > 9.2) return '#5a2c18';
  const ey = Math.abs(Math.abs(dx) - 3.5); if (hit) { if ((ey < .6 && Math.abs(dy) < .6) || (ey > .5 && ey < 1.6 && dy > .4 && dy < 1.6)) return '#3a1a14'; if (Math.abs(dx) < 2 && dy > 3 && dy < 5.6) return '#c8342a' } else { if (ey < 1.1 && dy > -1 && dy < 1.6) return '#3a1a14'; if (Math.abs(dx) < 1.6 && dy > 3.4 && dy < 4.6) return '#a8502c' }
  if (Math.abs(Math.abs(dx) - 6) < 1.1 && dy > 1.4 && dy < 3.6) return '#ffb0a0'; if (dy < -4 && Math.abs((Math.atan2(dy + 9, dx) * 3) % 1) < .22) return '#d8b890';
  return pick(['#e0b888', '#ffe8c4', '#fffaf0'], .75 - (dx + dy) / 26 + (hit ? .2 : 0), x, y)
});

/* ---------- 畫 ---------- */
function otext(t, x, y, size, c = '#fff3dc', al = 'center') { cx.font = `900 ${size}px ${FONT}`; cx.textAlign = al; cx.textBaseline = 'middle'; cx.lineJoin = 'round'; cx.lineWidth = Math.max(3, size * .22); cx.strokeStyle = '#1a0c18'; cx.strokeText(t, x, y); cx.fillStyle = c; cx.fillText(t, x, y) }
const X = x => ox + x * S, Y = y => oy + y * S;
function lampPic(Q, x, y, on, hit) { const { disc, box, g: G } = Q; if (on) { G.globalAlpha = .22 + .06 * Math.sin(T * 6 + y); disc(x, y, 12, '#ffb040'); G.globalAlpha = 1 } const r = hit > 0 ? 6 : 5; box(x - 3, y - 8, 7, 2, '#e6ae38'); disc(x, y, r + 1, '#1a0c10'); disc(x, y, r, on ? '#ffc83a' : '#5a2430'); disc(x - 1, y - 1, r - 3, on ? '#fff6c8' : '#7a3a44'); box(x, y - 4, 1, 9, on ? '#e8842a' : '#40161e'); box(x - 3, y + 6, 7, 2, '#e6ae38'); box(x, y + 8, 1, 3, on ? '#ffc83a' : '#6a3a20') }
function flipPic(Q, f) { const t = P.tip(f), n = 26; for (const [o, c0, c1] of [[1.2, '#1a0c10'], [0, '#e8442e', '#ffd34a'], [-1.4, '#ff8a68', '#fff2b0']]) for (let i = 0; i <= n; i++) { const q = i / n, r = 3.6 - q * .8 + o; if (r > .3) Q.disc((f.x + (t.x - f.x) * q) / 2, (f.y + (t.y - f.y) * q) / 2 - (o < 0 ? .8 : 0), r, c1 && q > .72 ? c1 : c0) } Q.disc(f.x / 2, f.y / 2, 1.6, '#fff0d0') }
function draw() {
  const G = buf.getContext('2d'), Q = PXA.on(G), B = g.board; G.setTransform(1, 0, 0, 1, 0, 0); G.drawImage(bg.back || (bg.back = back()), 0, 0);
  const bx = Math.round(ox / S / 2), by = Math.round(oy / S / 2); G.translate(bx, by);
  if (bg.of !== B) { bg.of = B; bg.table = table(B); bg.bun = [bun(false), bun(true)] } G.drawImage(bg.table, 0, 0);
  // 上方的串燈
  for (let i = 0; i < 15; i++) { const a = Math.PI * (1.08 + i * .06), x = (P.CX + Math.cos(a) * 180) / 2, y = (P.CY + Math.sin(a) * 180) / 2, on = g.multi ? Math.floor(T * 10 + i) % 2 : Math.floor(T * 2 + i) % 3 === 0; Q.disc(x, y, 1.5, on ? '#fffbe0' : '#c8502a') }
  for (const l of B.lanes) { Q.disc(l.x / 2, l.y / 2, 7, '#1a0c18'); Q.disc(l.x / 2, l.y / 2, 6, l.on ? '#ffd34a' : '#3a2c60') }
  for (const l of B.lamps) lampPic(Q, l.i < 3 ? 9 : 158, l.y / 2, l.on, l.hit);
  for (const p of B.pegs) { Q.disc(p.x / 2, p.y / 2, 3.4, '#1a0c10'); Q.disc(p.x / 2, p.y / 2, 2.4, '#e6ae38'); Q.box(p.x / 2 - 1, p.y / 2 - 1, 1, 1, '#fff6c0') }
  for (const p of B.bumps) { G.globalAlpha = .35; Q.disc(p.x / 2 + 1, p.y / 2 + 3, 12, '#08060f'); G.globalAlpha = 1; if (p.hit > 0) { G.globalAlpha = .35; Q.disc(p.x / 2, p.y / 2, 17, '#ffe07a'); G.globalAlpha = 1 } G.drawImage(bg.bun[p.hit > 0 ? 1 : 0], Math.round(p.x / 2 - 14), Math.round(p.y / 2 - 14 - (p.hit > 0 ? 1 : 0))) }
  for (const s of B.segs) if (s.sling != null && s.hit > 0) for (let k = 0; k <= 12; k++) Q.disc((s.x1 + (s.x2 - s.x1) * k / 12) / 2 + (s.sling ? -1 : 1), (s.y1 + (s.y2 - s.y1) * k / 12) / 2, 2, '#fff6c0');
  // 兩邊的救珠彈簧、拉桿彈簧
  for (const s of [0, 1]) { const x = s ? 152 : 14.5, on = g.kick[s]; for (let k = 0; k < 3; k++) for (let q = 0; q < 4; q++) Q.box(x - q, 268 + k * 7 + q, q * 2 + 1, 1, on ? (Math.floor(T * 4) % 3 === 2 - k ? '#fff6c0' : '#4ad08a') : '#2c2648') }
  const pl = 311 + (chg != null ? pow * 11 : 0); for (let y = pl; y < 328; y += 3) Q.box(163, y, 9, 1, y % 2 ? '#aab6c8' : '#6a7488'); Q.box(162, pl - 3, 11, 4, '#1a0c10'); Q.box(163, pl - 2, 9, 2, '#e8442e');
  for (const f of g.flips) flipPic(Q, f);
  for (const p of parts) { G.globalAlpha = Math.min(1, p.life * 3); Q.box(p.x / 2, p.y / 2, 2, 2, p.c) } G.globalAlpha = 1;
  const balls = g.wait ? [{ x: P.LANE, y: 610 + (chg != null ? pow * 22 : 0) }] : g.balls;
  for (const b of balls) { const x = b.x / 2, y = b.y / 2; if (b.tr) b.tr.forEach((q, i) => { G.globalAlpha = .1 + i * .07; Q.disc(q[0] / 2, q[1] / 2, 1.5 + i * .4, '#bcd0ff') }); G.globalAlpha = 1; Q.disc(x, y, 4.6, '#120a1c'); Q.disc(x, y, 3.8, '#9aa6bc'); Q.disc(x - .6, y - .6, 2.6, '#dfe8f4'); Q.box(x - 2, y - 2, 2, 2, '#ffffff') }
  cx.setTransform(D, 0, 0, D, 0, 0); cx.imageSmoothingEnabled = false; const jx = shk > 0 ? (Math.random() - .5) * 6 : 0; cx.fillStyle = '#1c0a20'; cx.fillRect(0, 0, W, H); cx.drawImage(buf, ox - bx * 2 * S + jx, oy - by * 2 * S, buf.width * 2 * S, buf.height * 2 * S);
  // 文字
  B.lanes.forEach((l, i) => { cx.font = `900 ${15 * S}px ${FONT}`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = l.on ? '#5a2408' : '#c8b8f0'; cx.fillText('發大財'[i], X(l.x), Y(l.y) + 1) });
  const n = B.lamps.filter(l => l.on).length;
  if (playing) { otext(g.multi ? '三珠齊發！' : `燈籠 ${n}／6`, X(167), Y(440), 19 * S, g.multi ? '#ffd34a' : '#ffe7b8'); const mu = g.mult * (g.multi ? 2 : 1); if (mu > 1) otext('分數 ×' + mu, X(167), Y(466), 16 * S, '#8affc0');
    if (g.wait) { const k = Math.sin(T * 5) * 3; otext(chg == null ? '按住螢幕，放開發射' : '放開！', X(167), Y(352) + k, 22 * S, '#ffd34a') }
    else if (msg && msg.t > 0) { cx.globalAlpha = Math.min(1, msg.t * 2); otext(msg.s, X(167), Y(352), Math.min(24, 250 / msg.s.length) * S, msg.c); cx.globalAlpha = 1 }
    for (const f of fl) { cx.globalAlpha = Math.min(1, f.t * 2.5); otext(f.s, X(Math.max(40, Math.min(290, f.x))), Y(f.y - (1 - f.t) * 34), (f.b ? 22 : 15) * S, f.b ? '#ffd34a' : '#fff') } cx.globalAlpha = 1 }
}

/* ---------- 流程 ---------- */
const say = (s, c = '#ffd34a', t = 1.6) => { msg = { s, c, t } }, tone = (f, d, v = .1, k = 'triangle') => J.tone(f, d, k, v);
const spark = (x, y, n, c) => { for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 40 + Math.random() * 120; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .25 + Math.random() * .35, c }) } };
function events() {
  for (const e of g.events) {
    if (e.pts) fl.push({ x: e.x, y: e.y - 14, s: '+' + e.pts, t: 1, b: e.pts >= 50 });
    if (e.k === 'flip') tone(180, .04, .08, 'square'); else if (e.k === 'bump') { tone(520 + Math.random() * 260, .09, .13); spark(e.x, e.y, 6, '#ffe07a'); J.buzz(8) } else if (e.k === 'sling') { tone(340, .07, .1, 'square'); spark(e.x, e.y, 4, '#ff9a70') }
    else if (e.k === 'lamp') { tone(880, .14, .14); tone(1320, .18, .08); spark(e.x, e.y, 10, '#ffc83a'); J.buzz(15); const n = g.board.lamps.filter(l => l.on).length; if (n < 6) say(`還差 ${6 - n} 個燈籠`, '#ffe7b8', 1) }
    else if (e.k === 'lane') tone(990, .1, .12); else if (e.k === 'lanes') { J.sfx('good'); say('發大財！分數加倍', '#8affc0') } else if (e.k === 'party') { J.sfx('win'); J.buzz([30, 40, 30, 40, 60]); shk = .4; say('燈籠全亮！三珠齊發', '#ffd34a', 2.2) }
    else if (e.k === 'kick') { J.sfx('good'); say('彈簧救回來了', '#8affc0', 1); spark(e.x, e.y, 10, '#4ad08a') } else if (e.k === 'saved') { J.sfx('good'); say('太快掉了，再送你一次', '#8affc0') } else if (e.k === 'launch') { tone(260, .16, .12, 'sawtooth'); if (!ls.get('pc.how')) { say('左邊按左桿，右邊按右桿', '#ffe7b8', 5); ls.set('pc.how', 1) } }
    else if (e.k === 'drain' && !g.balls.length) { J.sfx('bad'); shk = .2 } else if (e.k === 'next') { ptrs.clear(); P.press(g, 0, false); P.press(g, 1, false) } else if (e.k === 'over') setTimeout(end, 700, g)
  }
  g.events.length = 0
}
function tick(dt) {
  T += dt; if (chg != null) { chg += dt; pow = Math.min(1, chg / .9) } P.step(g, dt); events();
  for (const b of g.balls) { (b.tr = b.tr || []).push([b.x, b.y]); if (b.tr.length > 6) b.tr.shift() }
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt } parts = parts.filter(p => p.life > 0); for (const f of fl) f.t -= dt * 1.2; fl = fl.filter(f => f.t > 0); if (msg) msg.t -= dt; if (shk > 0) shk -= dt;
  $('#hS').textContent = g.score; $('#hB').textContent = '●'.repeat(g.left + (g.balls.length ? 1 : 0)) || '—'
}
function loop(now) { requestAnimationFrame(loop); const dt = Math.max(0, Math.min(.05, (now - last) / 1000 || 0)); last = now; if (!playing || paused) return; tick(dt); draw() }
function start(m) { mode = m; g = P.newGame(m === 'daily' ? 'pachi-' + P.twDate() : 'free-' + Date.now()); fl = []; parts = []; msg = null; chg = null; pow = 0; ptrs.clear(); playing = true; paused = false; $('#title').hidden = $('#over').hidden = $('#pause').hidden = true; $('#game').hidden = false; resize(); last = performance.now(); J.sfx('tap') }
function home() { playing = false; $('#over').hidden = $('#pause').hidden = true; $('#game').hidden = true; $('#title').hidden = false; showBest() }
function showBest() { const b = ls.get('pc.best3') || 0, d = ls.get('pc.dbest3'); $('#tBest').textContent = (b ? '最高 ' + b + ' 分' : '') + (d && d.d === P.twDate() ? '　今日 ' + d.s + ' 分' : '') }
function end(me) {
  if (me !== g || !playing) return; const s = g.score, z = P.prize(s), top = s > (ls.get('pc.best3') || 0); J.sfx('win'); $('#oS').textContent = s + ' 分'; $('#oP').textContent = z.name; $('#oN').textContent = z.next ? `再 ${z.next[0] - s} 分換「${z.next[1]}」` : '全部獎品都拿到了！';
  if (top) ls.set('pc.best3', s); if (mode === 'daily') { const d = ls.get('pc.dbest3'); if (!d || d.d !== P.twDate() || s > d.s) ls.set('pc.dbest3', { d: P.twDate(), s }) }
  $('#oB').textContent = `點亮燈籠 ${g.hits.lamp || 0} 個・打中包子 ${g.hits.bump || 0} 次${top && s ? '・新紀錄！' : ''}`; $('#oSub').innerHTML = ''; $('#over').hidden = false;
  try { window.PGBoard && (mode === 'daily' ? PGBoard.submitDaily('pachi', s, $('#oSub')) : PGBoard.submit('pachi', s, $('#oSub'))) } catch (e) { }
}

/* ---------- 操作 ---------- */
const side = (s, on) => { P.press(g, s, on); $(s ? '#kR' : '#kL').classList.toggle('on', on) };
function down(id, s) { if (!playing || paused || g.over) return; if (g.wait) { if (chg == null) { chg = 0; pow = 0; ptrs.set(id, 'c') } return } ptrs.set(id, s); side(s, true) }
function up(id) { const s = ptrs.get(id); if (s == null) return; ptrs.delete(id); if (s === 'c') { if (chg != null) { P.launch(g, pow); chg = null; pow = 0 } } else if (![...ptrs.values()].includes(s)) side(s, false) }
function let0() { for (const id of [...ptrs.keys()]) { if (ptrs.get(id) === 'c') { ptrs.delete(id); chg = null; pow = 0 } else up(id) } side(0, false); side(1, false) }
$('#game').addEventListener('pointerdown', e => { if (e.target.closest('button')) return; e.preventDefault(); down(e.pointerId, e.clientX < innerWidth / 2 ? 0 : 1) });
addEventListener('pointerup', e => up(e.pointerId)); addEventListener('pointercancel', e => up(e.pointerId)); addEventListener('contextmenu', e => { if (playing) e.preventDefault() });
const KEY = { ArrowLeft: 0, KeyZ: 0, KeyA: 0, ArrowRight: 1, Slash: 1, KeyD: 1 };
addEventListener('keydown', e => { if (!playing || e.repeat) return; if (e.code === 'Space') { e.preventDefault(); if (g.wait) down('k', 0) } else if (e.code in KEY) { e.preventDefault(); down(e.code, KEY[e.code]) } }); addEventListener('keyup', e => up(e.code === 'Space' ? 'k' : e.code));
function pause() { if (!playing || paused || g.over) return; let0(); paused = true; $('#pause').hidden = false } $('#bPause').onclick = pause; document.addEventListener('visibilitychange', () => { if (document.hidden) pause() });
$('#pGo').onclick = () => { paused = false; last = performance.now(); $('#pause').hidden = true }; $('#pQuit').onclick = $('#oHome').onclick = home;
$('#bDaily').onclick = () => start('daily'); $('#bFree').onclick = () => start('free'); $('#bBoard').onclick = () => window.PGBoard && PGBoard.open('pachi'); $('#oAgain').onclick = () => start(mode);

/* 分享圖：這一局的檯面 */
function pic() { const c = document.createElement('canvas'); c.width = c.height = 720; const x = c.getContext('2d'); x.fillStyle = '#2a0f2e'; x.fillRect(0, 0, 720, 720); x.imageSmoothingEnabled = false; const bx = Math.round(ox / S / 2), by = Math.round(oy / S / 2); x.drawImage(buf, bx, by + 60, 180, 180, 0, 0, 720, 720); const t = (s, y, z, k) => { x.font = `900 ${z}px ${FONT}`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = 16; x.strokeStyle = '#1a0c18'; x.strokeText(s, 360, y); x.fillStyle = k; x.fillText(s, 360, y) }; t(g.score + ' 分', 400, 120, '#ffd34a'); t('換到' + P.prize(g.score).name, 500, 40, '#fff3dc'); t('夜市彈珠台', 680, 36, '#ffe7b8'); return c }
addEventListener('load', () => { if (window.PGBoard && PGBoard.pics) PGBoard.pics.pachi = pic });
// 選單上的檯面小圖
function titlePic() { draw(); const c = $('#tc'), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, 180, 108); x.drawImage(buf, Math.round(ox / S / 2), Math.round(oy / S / 2) + 72, 180, 108, 0, 0, 180, 108) }
resize(); showBest(); titlePic(); requestAnimationFrame(loop);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
