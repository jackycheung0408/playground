/* 夜市彈珠台：畫面、撥桿操作、音效、存檔（規則和物理在 core.js）。座標單位＝檯面的一半，用裝置原生解析度畫在 buf，工具是 ../pg-hd.js */
'use strict';
const P = PachiCore, J = window.PGJuice, $ = s => document.querySelector(s), { hash, mix, css } = HD, cv = $('#cv'), cx = cv.getContext('2d'), buf = document.createElement('canvas');
const TW = P.W / 2, TH = P.H / 2, FONT = '"Cubic11","Noto Sans TC",sans-serif';
const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
['mT', 'mG'].forEach(i => { const b = J.muteButton(); $('#' + i).append(b); b.addEventListener('pointerdown', e => e.stopPropagation()) });
let g = P.newGame('menu'), mode = 'free', playing = false, paused = false, pow = 0, chg = null, last = 0, T = 0, W, H, S, ox, oy, D, bg = {}, parts = [], fl = [], msg = null, shk = 0;
const ptrs = new Map();

/* ---------- 尺寸 ---------- */
function resize() {
  W = innerWidth; H = innerHeight; D = Math.min(3, devicePixelRatio || 1); cv.width = W * D; cv.height = H * D;
  S = Math.min(W / P.W, (H - 52 - 66) / P.H); ox = (W - P.W * S) / 2; oy = 52 + Math.max(0, (H - 52 - 66 - P.H * S) / 2);
  HD.q = 2 * S * D; buf.width = cv.width; buf.height = cv.height; bg = {};
}
addEventListener('resize', resize);

/* ---------- 靜態圖 ---------- */
// f(畫筆) 畫一次存起來；k＝每單位幾個實體像素
function layer(w, h, f, k = 1) { const c = HD.canvas(w, h), G = c.getContext('2d'); G.setTransform(HD.q * k, 0, 0, HD.q * k, 0, 0); f(G, HD.on(G)); return c }
const stops = (g, cs) => { cs.forEach((q, i) => g.addColorStop(i / (cs.length - 1), css(q))); return g }, lin = (G, a, b, c, d, ...cs) => stops(G.createLinearGradient(a, b, c, d), cs), rad = (G, x, y, r, ...cs) => stops(G.createRadialGradient(x, y, 0, x, y, r), cs);
const poly = (G, f, ...q) => { G.beginPath(); q.forEach(a => G.lineTo(a[0], a[1])); G.closePath(); G.fillStyle = f; G.fill() }, bar = (G, s, w, c) => { G.beginPath(); G.moveTo(s.x1, s.y1); G.lineTo(s.x2, s.y2); G.lineCap = 'round'; G.lineWidth = w; G.strokeStyle = c; G.stroke() };
// 檯面外框：上圓下直，e＝往外幾單位
const frame = (G, e) => { G.beginPath(); G.arc(P.CX, P.CY, P.R + e, Math.PI, 0); G.lineTo(P.CX + P.R + e, P.H); G.lineTo(P.CX - P.R - e, P.H); G.closePath() };
function table(B) {
  return layer(TW, TH, (G, Q) => {   // 這張圖用檯面座標（360×660）
    frame(G, 12.5); G.fillStyle = '#1a0c10'; G.fill(); frame(G, 11); G.fillStyle = lin(G, 0, 0, 360, 660, '#fff0b0', '#e6ae38', '#a8701c', '#f0c050', '#8a5a14', '#d89c30'); G.fill(); frame(G, 9.4); G.strokeStyle = 'rgba(255,248,210,.55)'; G.lineWidth = 1; G.stroke(); frame(G, 2.6); G.fillStyle = '#5a340a'; G.fill(); frame(G, 1.4); G.fillStyle = '#12080c'; G.fill();
    for (let y = P.CY + 14; y < P.H; y += 22) for (const x of [P.CX - P.R - 6.4, P.CX + P.R + 6.4]) Q.ball(x, y, 2.1, '#ffe08a', '#6a400c');
    G.save(); frame(G, 0); G.clip();
    // 夜空、月亮、星星、遠方燈火
    G.fillStyle = lin(G, 0, 0, 0, 452, '#0e0c2e', '#1c1a4e', '#3c2668', '#70346e', '#a84c60'); G.fillRect(0, 0, 360, 660); for (let i = 0; i < 90; i++) Q.disc(14 + hash(i, 1) * 334, 20 + hash(i, 2) * 300, .4 + hash(i, 3) * .9, [255, 250, 230, .25 + hash(i, 4) * .6]);
    G.fillStyle = rad(G, 250, 156, 62, 'rgba(255,232,170,.5)', 'rgba(255,220,160,.12)', 'rgba(255,220,160,0)'); G.fillRect(180, 90, 140, 140); Q.ball(250, 156, 20, '#f8e8b8'); for (const [a, b, r] of [[6, -6, 4.4], [-7, 5, 3.6], [3, 8, 2.4], [-5, -8, 2]]) Q.disc(250 + a, 156 + b, r, 'rgba(206,184,126,.5)');
    // 攤位：條紋棚、暖光、櫃台
    for (let n = 0; n < 6; n++) { const x = n * 62, t = 356 + hash(n, 5) * 26, C = [['#e8564a', '#b8302c'], ['#3c94a0', '#246872'], ['#e89a3a', '#b86c1c']][n % 3]; Q.box(x, t + 6, 62, 100, '#241432'); G.fillStyle = rad(G, x + 31, t + 44, 46, '#ffc060', '#c05c2c', '#4a2034'); G.fillRect(x + 4, t + 12, 54, 90);
      for (let i = 0; i < 4; i++) { const u = x + 11 + i * 13; Q.box(u - 2.6, t + 47 - hash(n, i) * 9, 5.2, 20, 'rgba(60,20,30,.55)', 2); Q.disc(u, t + 44 - hash(n, i) * 9, 3, 'rgba(60,20,30,.55)') }
      Q.box(x + 2, 420, 58, 32, '#5a2c3c', 2); Q.box(x + 2, 420, 58, 3, '#d8906a', 1.5); Q.box(x + 3, t, 3, 100, '#3a1c38'); Q.box(x + 56, t, 3, 100, '#3a1c38');
      for (let i = 0; i < 8; i++) { const u = x - 1 + i * 8; G.beginPath(); G.moveTo(u, t); G.lineTo(u + 8, t); G.lineTo(u + 8, t + 15); G.arc(u + 4, t + 15, 4, 0, Math.PI); G.closePath(); G.fillStyle = i % 2 ? lin(G, 0, t, 0, t + 19, ...C) : lin(G, 0, t, 0, t + 19, '#fff4e4', '#d8bcb8'); G.fill() } G.fillStyle = lin(G, 0, t + 19, 0, t + 28, 'rgba(20,6,20,.45)', 'rgba(20,6,20,0)'); G.fillRect(x, t + 19, 62, 9) }
    // 石板路
    G.fillStyle = lin(G, 0, 452, 0, 660, '#5a3c62', '#33254c', '#1e1734'); G.fillRect(0, 452, 360, 210); const Yr = r => 452 + 200 * (r / 9) ** 2, w = y => 22 + (y - 452) / 200 * 50; for (let r = 0; r < 10; r++) { const a = Yr(r), b = Yr(r + 1); for (let k = -10; k < 10; k++) { const o = k + (r % 2) * .5; poly(G, css([255, 220, 230, hash(k + 30, r) * .08]), [167 + o * w(a), a], [167 + (o + 1) * w(a), a], [167 + (o + 1) * w(b), b], [167 + o * w(b), b]); bar(G, { x1: 167 + o * w(a), y1: a, x2: 167 + o * w(b), y2: b }, 1.2, 'rgba(16,10,34,.55)') } bar(G, { x1: 0, y1: a, x2: 360, y2: a }, 1.2, 'rgba(16,10,34,.55)') }
    G.fillStyle = 'rgba(14,10,40,.22)'; G.fillRect(0, 0, 360, 660);
    // 發射道、兩側的溝、斜板、彈板
    G.fillStyle = lin(G, P.RW, 0, 350, 0, '#0a0818', '#2c2652', '#16122e'); G.beginPath(); G.moveTo(P.RW, 190); G.lineTo(338, 123); G.lineTo(360, 123); G.lineTo(360, 660); G.lineTo(P.RW, 660); G.fill();
    for (const m of [x => x, x => 334 - x]) { G.fillStyle = lin(G, 0, 470, 0, 640, 'rgba(18,14,44,.2)', 'rgba(18,14,44,.92)'); G.fillRect(Math.min(m(12), m(44)), 470, 32, 190); poly(G, lin(G, 0, 530, 0, 660, '#d04a3c', '#8a2430', '#4a1020'), [m(44), 530], [m(99), 562], [m(99), 660], [m(44), 660]);
      G.save(); G.beginPath(); G.moveTo(m(66), 470); G.lineTo(m(100), 535); G.lineTo(m(66), 515); G.closePath(); G.fillStyle = '#fff0d0'; G.fill(); G.clip(); for (let y = 440; y < 560; y += 14) poly(G, '#e0463a', [m(60), y], [m(104), y - 13], [m(104), y - 6], [m(60), y + 7]); G.fillStyle = lin(G, m(66), 0, m(100), 0, 'rgba(60,0,0,.3)', 'rgba(255,255,255,.15)'); G.fillRect(60, 460, 220, 90); G.restore() }
    G.restore();
    const seg = B.segs.filter(s => s.lamp == null); G.save(); G.shadowColor = 'rgba(0,0,0,.6)'; G.shadowBlur = 4 * HD.q / 2; G.shadowOffsetY = 2.4 * HD.q / 2; for (const s of seg) bar(G, s, s.r * 2 + 3, '#160c1e'); G.restore();
    for (const s of seg) { const C = s.sling != null ? ['#8a1a14', '#f0503a', '#ffc0a0'] : s.gate ? ['#3c4660', '#7c8aa4', '#c0ccdc'] : ['#5a667e', '#b4c0d2', '#ffffff']; bar(G, s, s.r * 2 + .6, C[0]); bar(G, { x1: s.x1 - .4, y1: s.y1 - .5, x2: s.x2 - .4, y2: s.y2 - .5 }, s.r * 1.45, C[1]); bar(G, { x1: s.x1 - 1, y1: s.y1 - 1.1, x2: s.x2 - 1, y2: s.y2 - 1.1 }, s.r * .5, C[2]) }
  }, .5) }
const back = () => layer(W / S / 2, H / S / 2, G => { const w = W / S / 2, h = H / S / 2; G.fillStyle = lin(G, 0, 0, 0, h, '#42183e', '#2a0f2e', '#180818'); G.fillRect(0, 0, w, h); G.strokeStyle = 'rgba(255,170,210,.08)'; G.lineWidth = .5; G.beginPath(); for (let i = -h; i < w; i += 12) { G.moveTo(i, 0); G.lineTo(i + h, h); G.moveTo(i, h); G.lineTo(i + h, 0) } G.stroke() });
// 包子：打到會笑
const bun = hit => layer(28, 28, (G, Q) => {
  G.translate(14, 14); const ln = (w, c, f) => { G.beginPath(); f(); G.lineWidth = w; G.strokeStyle = c; G.lineCap = 'round'; G.stroke() };
  Q.disc(0, 0, 12.6, '#2a0c0c'); G.fillStyle = hit ? lin(G, -9, -9, 9, 9, '#fffbe0', '#ffd34a') : lin(G, -9, -9, 9, 9, '#ff9a78', '#e8442e', '#8f1a16'); G.beginPath(); G.arc(0, 0, 12.1, 0, 7); G.fill(); Q.disc(0, 0, 10, '#5a2418');
  G.fillStyle = stops(G.createRadialGradient(-3.4, -4, .5, 0, 0, 9.8), ['#ffffff', '#fff4e0', hit ? '#ffe4b4' : '#f0cfa0', '#d0a070']); G.beginPath(); G.arc(0, 0, 9.5, 0, 7); G.fill();
  for (let i = -3; i <= 3; i++) ln(.55, 'rgba(176,128,84,.75)', () => { G.moveTo(0, -7.4); G.quadraticCurveTo(i * 1.1, -6.6, i * 1.75, -3.9 - Math.abs(i) * .35) }); Q.disc(0, -7.3, .9, '#d8ae7c');
  for (const x of [-6, 6]) { G.fillStyle = rad(G, x, 2.6, 2.2, 'rgba(255,130,116,.85)', 'rgba(255,130,116,0)'); G.fillRect(x - 2.2, .4, 4.4, 4.4) }
  for (const x of [-3.5, 3.5]) hit ? ln(.95, '#3a1a14', () => G.arc(x, 1.1, 1.4, Math.PI * 1.1, Math.PI * 1.9)) : (Q.disc(x, .3, 1.35, '#3a1a14'), Q.disc(x - .4, -.2, .45, '#fff'));
  if (hit) { G.beginPath(); G.arc(0, 3, 2.3, 0, Math.PI); G.closePath(); G.fillStyle = '#b02a26'; G.fill(); Q.disc(0, 4.7, .9, '#ff8a80') } else ln(.8, '#8a3c24', () => G.arc(0, 3, 1.5, .25, Math.PI - .25))
});

/* ---------- 畫 ---------- */
function otext(t, x, y, size, c = '#fff3dc', al = 'center') { cx.font = `900 ${size}px ${FONT}`; cx.textAlign = al; cx.textBaseline = 'middle'; cx.lineJoin = 'round'; cx.lineWidth = Math.max(3, size * .22); cx.strokeStyle = '#1a0c18'; cx.strokeText(t, x, y); cx.fillStyle = c; cx.fillText(t, x, y) }
const X = x => ox + x * S, Y = y => oy + y * S;
const glow = (G, x, y, r, c, a) => { const q = HD.rgb(c); G.fillStyle = rad(G, x, y, r, [...q, a], [...q, a * .35], [...q, 0]); G.fillRect(x - r, y - r, r * 2, r * 2) };
function lampPic(Q, x, y, on, hit) { const G = Q.g, r = hit > 0 ? 6.4 : 5.6; if (on) glow(G, x, y, 17, '#ffb040', .75 + .12 * Math.sin(T * 6 + y)); Q.box(x - .3, y + 6, .6, 5, on ? '#ffc83a' : '#8a5a30'); G.beginPath(); G.ellipse(x, y, r, r * .95, 0, 0, 7); G.fillStyle = on ? rad(G, x, y, r, '#fffbe0', '#ffd34a', '#f08a24') : lin(G, x - r, 0, x + r, 0, '#40141e', '#7a3442', '#3a121c'); G.fill(); G.strokeStyle = on ? '#a84c10' : '#1e0a10'; G.lineWidth = .7; G.stroke(); G.strokeStyle = on ? 'rgba(200,90,20,.6)' : 'rgba(20,6,10,.5)'; G.lineWidth = .4; for (const k of [.3, .68]) { G.beginPath(); G.ellipse(x, y, r * k, r * .95, 0, 0, 7); G.stroke() } for (const d of [-r - .6, r - 1.2]) Q.obox(x - 3, y + d, 6, 1.8, '#e6ae38', '#fff0b0', '#5a340a', .6) }
function flipPic(Q, f) { const t = P.tip(f), G = Q.g, x = f.x / 2, y = f.y / 2, u = t.x / 2, v = t.y / 2, a = Math.atan2(v - y, u - x), hull = (e, c) => { G.beginPath(); G.arc(x, y, 3.8 + e, a + Math.PI / 2, a - Math.PI / 2); G.arc(u, v, 2.8 + e, a - Math.PI / 2, a + Math.PI / 2); G.closePath(); G.fillStyle = c; G.fill() }; G.save(); G.translate(.6, 2); hull(.8, 'rgba(8,4,16,.45)'); G.restore(); hull(.7, '#2a0c0c'); hull(0, lin(G, x, y, u, v, '#c42a1e', '#f0503a', '#f0503a', '#ffd34a', '#ffd34a')); hull(-2.2, 'rgba(255,255,255,.38)'); Q.ball(x, y, 1.9, '#ffe9b0', '#5a240c') }
function draw() {
  const G = buf.getContext('2d'), Q = HD.on(G), B = g.board; G.setTransform(HD.q, 0, 0, HD.q, 0, 0); G.drawImage(bg.back || (bg.back = back()), 0, 0);
  G.translate(ox / S / 2, oy / S / 2);
  if (bg.of !== B) { bg.of = B; bg.table = table(B); bg.bun = [bun(false), bun(true)] } G.drawImage(bg.table, 0, 0);
  // 上方的串燈
  for (let i = 0; i < 15; i++) { const a = Math.PI * (1.08 + i * .06), x = (P.CX + Math.cos(a) * 180) / 2, y = (P.CY + Math.sin(a) * 180) / 2, on = g.multi ? Math.floor(T * 10 + i) % 2 : Math.floor(T * 2 + i) % 3 === 0; if (on) glow(G, x, y, 6, '#ffd060', .7); Q.disc(x, y, 1.6, on ? '#fffbe0' : '#b8482a') }
  for (const l of B.lanes) { const x = l.x / 2, y = l.y / 2; if (l.on) glow(G, x, y, 14, '#ffd34a', .7); Q.disc(x, y, 7, '#150a16'); G.fillStyle = l.on ? lin(G, 0, y - 6, 0, y + 6, '#fff6c0', '#ffc83a') : lin(G, 0, y - 6, 0, y + 6, '#2a2050', '#4c3c7c'); G.beginPath(); G.arc(x, y, 6.2, 0, 7); G.fill() }
  for (const l of B.lamps) lampPic(Q, l.i < 3 ? 9 : 158, l.y / 2, l.on, l.hit);
  for (const p of B.pegs) { Q.disc(p.x / 2 + .5, p.y / 2 + 1.4, 2.9, 'rgba(8,4,16,.4)'); Q.ball(p.x / 2, p.y / 2, 2.4, '#e6ae38', '#4a2608') }
  for (const p of B.bumps) { glow(G, p.x / 2 + 1, p.y / 2 + 3, 16, '#08060f', .9); if (p.hit > 0) glow(G, p.x / 2, p.y / 2, 24, '#ffe07a', .9); G.drawImage(bg.bun[p.hit > 0 ? 1 : 0], p.x / 2 - 14, p.y / 2 - 14 - (p.hit > 0 ? 1 : 0)) }
  for (const s of B.segs) if (s.sling != null && s.hit > 0) { const d = s.sling ? -1 : 1; bar(G, { x1: s.x1 / 2 + d, y1: s.y1 / 2, x2: s.x2 / 2 + d, y2: s.y2 / 2 }, 6, 'rgba(255,220,120,.45)'); bar(G, { x1: s.x1 / 2 + d, y1: s.y1 / 2, x2: s.x2 / 2 + d, y2: s.y2 / 2 }, 3, '#fff6c0') }
  // 兩邊的救珠彈簧、拉桿彈簧
  for (const s of [0, 1]) { const x = s ? 152 : 14.5, on = g.kick[s]; for (let k = 0; k < 3; k++) { const y = 268 + k * 7; G.beginPath(); G.moveTo(x - 3.6, y + 3.4); G.lineTo(x, y); G.lineTo(x + 3.6, y + 3.4); G.lineWidth = 1.7; G.lineCap = G.lineJoin = 'round'; G.strokeStyle = on ? (Math.floor(T * 4) % 3 === 2 - k ? '#f0fff0' : '#4ad08a') : '#3a3260'; G.stroke() } }
  const pl = 311 + (chg != null ? pow * 11 : 0); G.beginPath(); for (let k = 0; k <= 12; k++) G.lineTo(k % 2 ? 171.4 : 163.6, pl + 1 + (329 - pl) * k / 12); G.lineJoin = 'round'; G.lineWidth = 1.6; G.strokeStyle = '#4c566a'; G.stroke(); G.lineWidth = .8; G.strokeStyle = '#d8e2ee'; G.stroke(); Q.obox(162.6, pl - 2.6, 10, 3.4, '#e8442e', '#ff9a88', '#3a0c0a', 1.2);
  for (const f of g.flips) flipPic(Q, f);
  for (const p of parts) { G.globalAlpha = Math.min(1, p.life * 3); Q.disc(p.x / 2, p.y / 2, 1.1, p.c) } G.globalAlpha = 1;
  const balls = g.wait ? [{ x: P.LANE, y: 610 + (chg != null ? pow * 22 : 0) }] : g.balls;
  for (const b of balls) { const x = b.x / 2, y = b.y / 2; if (b.tr) b.tr.forEach((q, i) => { G.globalAlpha = .1 + i * .07; Q.disc(q[0] / 2, q[1] / 2, 1.5 + i * .4, '#bcd0ff') }); G.globalAlpha = 1; Q.disc(x + .7, y + 1.8, 4, 'rgba(6,4,14,.4)'); Q.disc(x, y, 4.3, '#1c2434'); G.fillStyle = stops(G.createRadialGradient(x - 1.4, y - 1.6, .2, x, y, 4), ['#ffffff', '#e4ecf4', '#9cacc0', '#4c5a70', '#74849a']); G.beginPath(); G.arc(x, y, 4, 0, 7); G.fill(); Q.disc(x - 1.5, y - 1.7, .9, '#ffffff') }
  cx.setTransform(D, 0, 0, D, 0, 0); const jx = shk > 0 ? (Math.random() - .5) * 6 : 0; cx.fillStyle = '#1c0a20'; cx.fillRect(0, 0, W, H); cx.drawImage(buf, jx, 0, W, H);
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
function pic() { const c = document.createElement('canvas'); c.width = c.height = 720; const x = c.getContext('2d'); x.fillStyle = '#2a0f2e'; x.fillRect(0, 0, 720, 720); x.imageSmoothingQuality = 'high'; const q = HD.q; x.drawImage(buf, ox * D, oy * D + 60 * q, 180 * q, 180 * q, 0, 0, 720, 720); const t = (s, y, z, k) => { x.font = `900 ${z}px ${FONT}`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = 16; x.strokeStyle = '#1a0c18'; x.strokeText(s, 360, y); x.fillStyle = k; x.fillText(s, 360, y) }; t(g.score + ' 分', 400, 120, '#ffd34a'); t('換到' + P.prize(g.score).name, 500, 40, '#fff3dc'); t('夜市彈珠台', 680, 36, '#ffe7b8'); return c }
addEventListener('load', () => { if (window.PGBoard && PGBoard.pics) PGBoard.pics.pachi = pic });
// 選單上的檯面小圖
function titlePic() { draw(); const c = $('#tc'), x = c.getContext('2d'); const q = HD.q; x.imageSmoothingQuality = 'high'; x.clearRect(0, 0, c.width, c.height); x.drawImage(buf, ox * D, oy * D + 72 * q, 180 * q, 108 * q, 0, 0, c.width, c.height) }
resize(); showBest(); titlePic(); requestAnimationFrame(loop);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
