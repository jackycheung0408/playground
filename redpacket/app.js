// 搶紅包：畫面、滑動、音效、存檔、排行榜
const ls = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) { } } };
const $ = id => document.getElementById(id), cv = $('game'), hx = cv.getContext('2d'), lo = document.createElement('canvas'), lx = lo.getContext('2d'), PS = 3; let cx = lx;
let G = null, S = 1, OX = 0, OY = 0, last = 0, trail = [], prev = null, bits = [], quake = 0;
const best = () => +ls.get('rp.best') || 0;
function fit() {
  const d = devicePixelRatio || 1, w = innerWidth, h = innerHeight; cv.width = w * d; cv.height = h * d;
  S = Math.min(w / W, h / H); OX = (w - W * S) / 2; OY = (h - H * S) / 2; lo.width = Math.ceil(w / PS); lo.height = Math.ceil(h / PS);
}
addEventListener('resize', fit); fit();
const J = window.PGJuice || { sfx() { }, tone() { }, buzz() { } };
// 撕開紅包噴金幣／碎紙
function burst(x, y, n, colors, sp = 220) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = sp * (.4 + Math.random() * .8); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, t: 0, c: colors[i % colors.length], s: 3 + Math.random() * 4 }) } }
const toW = e => [(e.clientX - OX) / S, (e.clientY - OY) / S];
cv.addEventListener('pointerdown', e => { prev = toW(e); trail = [[...prev, performance.now()]]; cv.setPointerCapture(e.pointerId) });
cv.addEventListener('pointermove', e => {
  if (!prev || !G || G.over) return; const p = toW(e);
  for (const ev of swipe(G, prev[0], prev[1], p[0], p[1])) {
    const o = ev.o;
    if (ev.type === 'grab') {
      J.tone(700 + Math.min(G.combo, 10) * 70, .07, 'triangle', .12); if (o.val >= 1200) J.sfx('coin'); else J.buzz(8);
      burst(o.x, o.y, o.val >= 1200 ? 18 : 10, o.val >= 1200 ? ['#ffe28a', '#f4b400', '#fff'] : ['#ffd25a', '#e0262f', '#fff2b0']);
    } else if (ev.type === 'god') { J.sfx('win'); burst(o.x, o.y, 30, ['#ffe28a', '#f4b400', '#fff']); quake = .25 }
    else if (ev.type === 'empty') { J.tone(300, .15, 'square', .06, 0, 180); J.buzz(20); burst(o.x, o.y, 6, ['#e0262f', '#b81820']) }
    else if (ev.type === 'mom') { J.sfx('bad'); quake = .35; burst(o.x, o.y, 8, ['#ffd25a']) }
    else { J.sfx('bad'); quake = .3 }
  }
  prev = p; trail.push([...p, performance.now()]);
});
const up = () => { prev = null }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

const OUT = '#2a2320', FONT = '"Cubic11","Noto Sans TC",sans-serif';
let post = [];
// 文字另層（高解析、保持清晰）：座標是遊戲世界座標，rot 為旋轉
function tx(str, x, y, font, col, al, rot) { const a = cx.globalAlpha, qx = qk[0], qy = qk[1]; post.push(() => { hx.save(); hx.globalAlpha = a; hx.translate(x + qx, y + qy); if (rot) hx.rotate(rot); hx.font = font; hx.fillStyle = col; hx.textAlign = al || 'center'; hx.textBaseline = 'middle'; hx.fillText(str, 0, 0); hx.restore() }) }
let qk = [0, 0];
function box(x, y, w, h, fill, line = OUT, t = 3) { cx.fillStyle = line; cx.fillRect(x - w / 2 - t, y - h / 2 - t, w + t * 2, h + t * 2); cx.fillStyle = fill; cx.fillRect(x - w / 2, y - h / 2, w, h) }
function packet(o) {
  cx.save(); cx.translate(o.x, o.y); cx.rotate(o.rot || 0);
  const w = o.r * 1.3, h = o.r * 1.8, gold = o.val >= 1200;
  box(0, 0, w, h, gold ? '#f4b400' : '#e0262f', OUT, 3);
  cx.fillStyle = gold ? '#fff2b0' : '#ffd25a'; cx.fillRect(-w / 2, -h / 2, w, 3); cx.fillRect(-w / 2, h / 2 - 3, w, 3);
  cx.fillStyle = gold ? '#c88a00' : '#b81820'; cx.fillRect(-w / 2, -h / 2 + 3, w, h * .26);
  if (!o.empty) { cx.fillStyle = gold ? '#e0262f' : '#ffd25a'; const q = o.r * .5; cx.fillRect(-q / 2, -h / 2 + h * .3 - q / 2, q, q) }
  cx.restore();
  const c = Math.cos(o.rot || 0), sn = Math.sin(o.rot || 0), ly = o.r * 1.8 * .22; tx(o.empty ? '???' : String(o.val), o.x - sn * ly, o.y + c * ly, `900 ${o.r * .5}px ${FONT}`, gold ? '#7a0f14' : '#ffe9a8', 'center', o.rot || 0);
}
function god(o) {
  cx.save(); cx.translate(o.x, o.y); const k = Math.sin(performance.now() / 150) > 0 ? 1 : -1;
  cx.fillStyle = 'rgba(255,226,138,.35)'; cx.fillRect(-o.r * 1.4, -o.r * 1.4, o.r * 2.8, o.r * 2.8); cx.fillStyle = 'rgba(255,226,138,.35)'; cx.fillRect(-o.r * 1.1, -o.r * 1.7, o.r * 2.2, o.r * 3.4);
  cx.rotate(k * .1); box(0, 0, o.r * 1.5, o.r * 2, '#f4b400', OUT, 3);
  cx.fillStyle = '#e0262f'; cx.fillRect(-o.r * .75, -o.r, o.r * 1.5, o.r * .5); cx.fillStyle = '#fff2b0'; cx.fillRect(-o.r * .25, -o.r * .15, o.r * .5, o.r * .5); cx.restore();
  tx('財神爺', o.x, o.y + o.r * 1.7, `900 14px ${FONT}`, '#fff2b0');
}
function mom(o) {
  cx.save(); cx.translate(o.x, o.y); box(0, 0, o.r * 2.8, o.r * 1.5, '#fbe3c8', '#7a3b1a', 3); cx.restore();
  tx('媽幫你收著', o.x, o.y, `700 13px ${FONT}`, '#5a2a10');
}
function bubble(o) {
  cx.save(); cx.translate(o.x, o.y); box(0, 0, o.r * 3.2, o.r * 1.6, '#f4f1ea', '#555', 3);
  cx.fillStyle = '#555'; cx.fillRect(-22, o.r * .8, 10, 9); cx.fillRect(-18, o.r * .8 + 9, 6, 6); cx.fillStyle = '#f4f1ea'; cx.fillRect(-19, o.r * .8 - 3, 6, 11); cx.restore();
  tx(o.text, o.x, o.y, `700 14px ${FONT}`, '#333');
}
function draw() {
  // 低解析層：背景／物件；文字稍後疊在高解析層
  const d = devicePixelRatio || 1; post = []; qk = [0, 0];
  cx.setTransform(S / PS, 0, 0, S / PS, OX / PS, OY / PS); cx.imageSmoothingEnabled = false;
  cx.fillStyle = '#5e0a0e'; cx.fillRect(-OX / S - 2, -OY / S - 2, innerWidth / S + 4, innerHeight / S + 4);
  cx.fillStyle = '#8a1218'; cx.fillRect(0, 0, W, H); cx.fillStyle = '#7a0f14'; for (let y = 0; y < H; y += 60) cx.fillRect(0, y, W, 4);
  tx('福', W / 2, H / 2, `900 150px ${FONT}`, 'rgba(255,210,90,.1)');
  if (G) {
    if (G.rain > 0) { cx.fillStyle = `rgba(255,200,40,${(Math.sin(performance.now() / 80) > 0 ? .26 : .16)})`; cx.fillRect(0, 0, W, H); tx('財神爺來了！', W / 2, 140, `900 34px ${FONT}`, '#fff2b0') }
    cx.save(); if (quake > 0) { qk = [Math.round((Math.random() - .5) * 14 * quake / .3), Math.round((Math.random() - .5) * 10 * quake / .3)]; cx.translate(qk[0], qk[1]) }
    for (const o of G.objs) o.kind === 'q' ? bubble(o) : o.kind === 'god' ? god(o) : o.kind === 'mom' ? mom(o) : packet(o);
    for (const b of bits) { cx.globalAlpha = Math.max(0, 1 - b.t / .6); cx.fillStyle = b.c; cx.fillRect(b.x - b.s / 2, b.y - b.s / 2, b.s, b.s) }
    cx.globalAlpha = 1;
    for (const f of G.fx) { cx.globalAlpha = 1 - f.t / .8; const neg = f.val <= 0, txt = f.val < 0 ? '媽收走 ' + (-f.val) : f.val === 0 ? '空的！' : '+' + f.val, fs = neg ? 20 : 22 + Math.min(f.val / 200, 14); const fy = f.y - f.t * 60; tx(txt, f.x + 2, fy + 2, `900 ${fs}px ${FONT}`, OUT); tx(txt, f.x, fy, `900 ${fs}px ${FONT}`, neg ? '#ffb3b3' : '#ffd25a') }
    cx.globalAlpha = 1; cx.restore();
    const now = performance.now(); trail = trail.filter(p => now - p[2] < 160);
    if (trail.length > 1) { cx.strokeStyle = '#fff2b0'; cx.lineWidth = 7; cx.lineCap = 'square'; cx.lineJoin = 'miter'; cx.beginPath(); trail.forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1])); cx.stroke() }
    const top = 46;
    tx('$' + G.money.toLocaleString(), 16, top + 2, `900 30px ${FONT}`, OUT, 'left'); tx('$' + G.money.toLocaleString(), 14, top, `900 30px ${FONT}`, '#ffd25a', 'left');
    const tm = Math.ceil(G.left) + ' 秒'; tx(tm, W - 12, top + 2, `900 26px ${FONT}`, OUT, 'right'); tx(tm, W - 14, top, `900 26px ${FONT}`, G.left < 10 ? '#fff' : '#ffd9c9', 'right');
    if (G.combo > 1 && G.t - G.last < 1.2) { const cs = G.combo + ' 連搶！×' + (1 + Math.min(G.combo - 1, 10) / 10).toFixed(1); tx(cs, W / 2 + 2, top + 36, `900 20px ${FONT}`, OUT); tx(cs, W / 2, top + 34, `900 20px ${FONT}`, '#fff2b0') }
    cx.fillStyle = OUT; cx.fillRect(11, top + 11, W - 22, 11); cx.fillStyle = '#5e0a0e'; cx.fillRect(14, top + 14, W - 28, 5); cx.fillStyle = '#ffd25a'; cx.fillRect(14, top + 14, (W - 28) * G.left / TIME, 5);
    if (G.stun > 0) {
      cx.fillStyle = `rgba(30,30,40,${.55 * Math.min(1, G.stun * 2)})`; cx.fillRect(-OX / S, -OY / S, innerWidth / S, innerHeight / S);
      box(W / 2, H / 2, 300, 100, '#f4f1ea', OUT, 3);
      tx(G.stunText, W / 2, H / 2 - 10, `700 22px ${FONT}`, '#333'); tx('（被問住了…）', W / 2, H / 2 + 24, `700 16px ${FONT}`, '#a3161d');
    }
  }
  hx.setTransform(1, 0, 0, 1, 0, 0); hx.imageSmoothingEnabled = false; hx.clearRect(0, 0, cv.width, cv.height);
  hx.drawImage(lo, 0, 0, lo.width, lo.height, 0, 0, lo.width * PS * d, lo.height * PS * d);
  hx.setTransform(d * S, 0, 0, d * S, d * OX, d * OY); for (const f of post) f(); hx.setTransform(1, 0, 0, 1, 0, 0);
}
function loop(ts) {
  const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
  if (G && !G.over) { step(G, dt); if (G.over) end() }
  quake = Math.max(0, quake - dt); for (const b of bits) { b.t += dt; b.vy += 600 * dt; b.x += b.vx * dt; b.y += b.vy * dt } bits = bits.filter(b => b.t < .6);
  draw(); requestAnimationFrame(loop);
}
function start() { G = newGame((Date.now() ^ (Math.random() * 1e9)) >>> 0); $('title').hidden = $('over').hidden = true; $('home').hidden = true; $('mute').hidden = true; bits = []; J.sfx('put') }
function end() {
  const m = G.money, nb = m > best(); if (nb) ls.set('rp.best', m);
  $('oMoney').textContent = '$' + m.toLocaleString();
  $('oSub').textContent = `搶到 ${G.grabbed} 包・最高 ${G.best} 連搶・被問住 ${G.asked} 次` + (G.momTaken ? `・媽收走 $${G.momTaken}` : '') + (nb ? '・新紀錄！' : `・最佳 $${best().toLocaleString()}`);
  $('over').hidden = false; $('home').hidden = false; $('mute').hidden = false; J.sfx('win'); J.pop && J.pop($('oMoney'));
  const pic = window.RPPic ? RPPic(G, nb) : null; if (pic) { if (window.PGBoard && PGBoard.pics) PGBoard.pics.redpacket = () => pic }
  try { window.PGBoard && PGBoard.submit('redpacket', Math.min(m, MAX_SCORE), $('oSub')) } catch (e) { }
}
$('go').onclick = start; $('again').onclick = start;
if (J.muteButton) { const m = J.muteButton(); m.id = 'mute'; m.className += ' mute'; document.body.append(m) }
$('best').textContent = best() ? '最佳紀錄 $' + best().toLocaleString() : '';
window.__rp = { get G() { return G }, start };
requestAnimationFrame(loop);
