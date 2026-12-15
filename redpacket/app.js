// 搶紅包：畫面、滑動、音效、存檔、排行榜
const ls = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) { } } };
const $ = id => document.getElementById(id), cv = $('game'), cx = cv.getContext('2d');
let G = null, S = 1, OX = 0, OY = 0, last = 0, trail = [], prev = null, bits = [], quake = 0;
const best = () => +ls.get('rp.best') || 0;
function fit() {
  const d = devicePixelRatio || 1, w = innerWidth, h = innerHeight; cv.width = w * d; cv.height = h * d;
  S = Math.min(w / W, h / H); OX = (w - W * S) / 2; OY = (h - H * S) / 2; cx.setTransform(d * S, 0, 0, d * S, d * OX, d * OY);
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

function packet(o) {
  cx.save(); cx.translate(o.x, o.y); cx.rotate(o.rot || 0);
  const w = o.r * 1.3, h = o.r * 1.8, gold = o.val >= 1200;
  cx.fillStyle = gold ? '#f4b400' : '#e0262f'; cx.strokeStyle = gold ? '#fff2b0' : '#ffd25a'; cx.lineWidth = 2.5;
  cx.beginPath(); cx.roundRect(-w / 2, -h / 2, w, h, 6); cx.fill(); cx.stroke();
  cx.fillStyle = gold ? '#c88a00' : '#b81820'; cx.beginPath(); cx.moveTo(-w / 2, -h / 2 + 2); cx.lineTo(0, -h / 2 + h * .3); cx.lineTo(w / 2, -h / 2 + 2); cx.fill();
  if (!o.empty) { cx.fillStyle = gold ? '#e0262f' : '#ffd25a'; cx.beginPath(); cx.arc(0, -h / 2 + h * .3, o.r * .3, 0, 7); cx.fill() }
  cx.fillStyle = gold ? '#7a0f14' : '#ffe9a8'; cx.font = `900 ${o.r * .5}px "Noto Sans TC"`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  cx.fillText(o.empty ? '???' : o.val, 0, h * .22); cx.restore();
}
function god(o) {
  cx.save(); cx.translate(o.x, o.y); cx.rotate(Math.sin(performance.now() / 150) * .15);
  const gl = cx.createRadialGradient(0, 0, 4, 0, 0, o.r * 1.5); gl.addColorStop(0, 'rgba(255,240,150,.9)'); gl.addColorStop(1, 'rgba(255,200,40,0)');
  cx.fillStyle = gl; cx.beginPath(); cx.arc(0, 0, o.r * 1.5, 0, 7); cx.fill();
  cx.font = `${o.r * 1.4}px system-ui`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('🧧', 0, 2);
  cx.fillStyle = '#7a0f14'; cx.font = '900 13px "Noto Sans TC"'; cx.fillText('財神爺', 0, o.r + 8); cx.restore();
}
function mom(o) {
  cx.save(); cx.translate(o.x, o.y);
  cx.fillStyle = '#fbe3c8'; cx.strokeStyle = '#7a3b1a'; cx.lineWidth = 2; cx.beginPath(); cx.ellipse(0, 0, o.r * 1.4, o.r * .75, 0, 0, 7); cx.fill(); cx.stroke();
  cx.fillStyle = '#5a2a10'; cx.font = '700 13px "Noto Sans TC"'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  cx.fillText('🫳 媽幫你收著', 0, 0); cx.restore();
}
function bubble(o) {
  cx.save(); cx.translate(o.x, o.y);
  cx.fillStyle = '#f4f1ea'; cx.strokeStyle = '#555'; cx.lineWidth = 2;
  cx.beginPath(); cx.ellipse(0, 0, o.r * 1.6, o.r * .8, 0, 0, 7); cx.fill(); cx.stroke();
  cx.beginPath(); cx.moveTo(-10, o.r * .7); cx.lineTo(-22, o.r * 1.15); cx.lineTo(4, o.r * .76); cx.fill();
  cx.fillStyle = '#333'; cx.font = '700 14px "Noto Sans TC"'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  cx.fillText('👵 ' + o.text, 0, 0); cx.restore();
}
function draw() {
  const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#a3161d'); g.addColorStop(1, '#5e0a0e');
  cx.fillStyle = '#5e0a0e'; cx.fillRect(-OX / S, -OY / S, innerWidth / S, innerHeight / S); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  cx.fillStyle = 'rgba(255,210,90,.08)'; cx.font = '900 150px "Noto Sans TC"'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('福', W / 2, H / 2);
  if (!G) return;
  if (G.rain > 0) { cx.fillStyle = `rgba(255,200,40,${.18 + .08 * Math.sin(performance.now() / 80)})`; cx.fillRect(0, 0, W, H); cx.fillStyle = '#fff2b0'; cx.font = '900 34px "Noto Sans TC"'; cx.textAlign = 'center'; cx.fillText('財神爺來了！', W / 2, 140) }
  cx.save(); if (quake > 0) cx.translate((Math.random() - .5) * 14 * quake / .3, (Math.random() - .5) * 10 * quake / .3);
  for (const o of G.objs) o.kind === 'q' ? bubble(o) : o.kind === 'god' ? god(o) : o.kind === 'mom' ? mom(o) : packet(o);
  for (const b of bits) { cx.globalAlpha = Math.max(0, 1 - b.t / .6); cx.fillStyle = b.c; cx.fillRect(b.x - b.s / 2, b.y - b.s / 2, b.s, b.s) }
  cx.textAlign = 'center';
  for (const f of G.fx) { cx.globalAlpha = 1 - f.t / .8; const neg = f.val <= 0; cx.fillStyle = neg ? '#ffb3b3' : '#ffd25a'; cx.font = `900 ${neg ? 20 : 22 + Math.min(f.val / 200, 14)}px "Noto Sans TC"`; cx.fillText(f.val < 0 ? '媽收走 ' + (-f.val) : f.val === 0 ? '空的！' : '+' + f.val, f.x, f.y - f.t * 60) } cx.globalAlpha = 1;
  cx.restore();
  const now = performance.now(); trail = trail.filter(p => now - p[2] < 160);
  if (trail.length > 1) { cx.strokeStyle = 'rgba(255,240,190,.85)'; cx.lineWidth = 6; cx.lineCap = 'round'; cx.beginPath(); trail.forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1])); cx.stroke() }
  // HUD
  const top = 46;
  cx.textAlign = 'left'; cx.fillStyle = '#ffd25a'; cx.font = '900 30px "Noto Sans TC"'; cx.fillText('$' + G.money.toLocaleString(), 14, top);
  cx.textAlign = 'right'; cx.fillStyle = G.left < 10 ? '#fff' : '#ffd9c9'; cx.font = '900 26px "Noto Sans TC"'; cx.fillText(Math.ceil(G.left) + ' 秒', W - 14, top);
  if (G.combo > 1 && G.t - G.last < 1.2) { cx.textAlign = 'center'; cx.fillStyle = '#fff2b0'; cx.font = '900 20px "Noto Sans TC"'; cx.fillText(G.combo + ' 連搶！×' + (1 + Math.min(G.combo - 1, 10) / 10).toFixed(1), W / 2, top + 34) }
  cx.fillStyle = 'rgba(255,255,255,.2)'; cx.fillRect(14, top + 14, W - 28, 5); cx.fillStyle = '#ffd25a'; cx.fillRect(14, top + 14, (W - 28) * G.left / TIME, 5);
  if (G.stun > 0) {
    cx.fillStyle = `rgba(30,30,40,${.55 * Math.min(1, G.stun * 2)})`; cx.fillRect(0, 0, W, H);
    cx.save(); cx.translate(W / 2, H / 2); cx.scale(1.4, 1.4); cx.fillStyle = '#f4f1ea'; cx.beginPath(); cx.ellipse(0, 0, 110, 46, 0, 0, 7); cx.fill();
    cx.fillStyle = '#333'; cx.textAlign = 'center'; cx.font = '700 16px "Noto Sans TC"'; cx.fillText('👵 ' + G.stunText, 0, -6); cx.fillStyle = '#a3161d'; cx.font = '700 12px "Noto Sans TC"'; cx.fillText('（被問住了…）', 0, 18); cx.restore();
  }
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
  const pic = window.RPPic ? RPPic(G, nb) : null; if (pic) { $('oPic').src = pic.toDataURL('image/png'); $('oPic').hidden = false; if (window.PGBoard && PGBoard.pics) PGBoard.pics.redpacket = () => pic }
  try { window.PGBoard && PGBoard.submit('redpacket', Math.min(m, MAX_SCORE), $('oSub')) } catch (e) { }
}
$('go').onclick = start; $('again').onclick = start;
if (J.muteButton) { const m = J.muteButton(); m.id = 'mute'; m.className += ' mute'; document.body.append(m) }
$('best').textContent = best() ? '最佳紀錄 $' + best().toLocaleString() : '';
window.__rp = { get G() { return G }, start };
requestAnimationFrame(loop);
