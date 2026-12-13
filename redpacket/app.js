// 搶紅包：畫面、滑動、音效、存檔、排行榜
const ls = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) { } } };
const $ = id => document.getElementById(id), cv = $('game'), cx = cv.getContext('2d');
let G = null, S = 1, OX = 0, OY = 0, last = 0, trail = [], prev = null, ac = null;
const best = () => +ls.get('rp.best') || 0;
function fit() {
  const d = devicePixelRatio || 1, w = innerWidth, h = innerHeight; cv.width = w * d; cv.height = h * d;
  S = Math.min(w / W, h / H); OX = (w - W * S) / 2; OY = (h - H * S) / 2; cx.setTransform(d * S, 0, 0, d * S, d * OX, d * OY);
}
addEventListener('resize', fit); fit();
function beep(f, t = .08, type = 'triangle', v = .12) {
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + t); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + t) } catch (e) { }
}
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms) } catch (e) { } };
const toW = e => [(e.clientX - OX) / S, (e.clientY - OY) / S];
cv.addEventListener('pointerdown', e => { prev = toW(e); trail = [[...prev, performance.now()]]; cv.setPointerCapture(e.pointerId) });
cv.addEventListener('pointermove', e => {
  if (!prev || !G || G.over) return; const p = toW(e);
  for (const ev of swipe(G, prev[0], prev[1], p[0], p[1])) {
    if (ev.type === 'grab') { beep(700 + Math.min(G.combo, 10) * 60); buzz(8) } else { beep(140, .35, 'sawtooth', .1); buzz([40, 40, 40]) }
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
  cx.fillStyle = gold ? '#e0262f' : '#ffd25a'; cx.beginPath(); cx.arc(0, -h / 2 + h * .3, o.r * .3, 0, 7); cx.fill();
  cx.fillStyle = gold ? '#7a0f14' : '#ffe9a8'; cx.font = `900 ${o.r * .5}px "Noto Sans TC"`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  cx.fillText(o.val, 0, h * .22); cx.restore();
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
  for (const o of G.objs) o.kind === 'q' ? bubble(o) : packet(o);
  for (const f of G.fx) { cx.globalAlpha = 1 - f.t / .8; cx.fillStyle = '#ffd25a'; cx.font = '900 22px "Noto Sans TC"'; cx.fillText('+' + f.val, f.x, f.y - f.t * 60) } cx.globalAlpha = 1;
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
  draw(); requestAnimationFrame(loop);
}
function start() { G = newGame((Date.now() ^ (Math.random() * 1e9)) >>> 0); $('title').hidden = $('over').hidden = true; $('home').hidden = true; beep(880, .15) }
function end() {
  const m = G.money, nb = m > best(); if (nb) ls.set('rp.best', m);
  $('oMoney').textContent = '$' + m.toLocaleString();
  $('oSub').textContent = `搶到 ${G.grabbed} 包・最高 ${G.best} 連搶・被問住 ${G.asked} 次` + (nb ? '・新紀錄！' : `・最佳 $${best().toLocaleString()}`);
  $('over').hidden = false; $('home').hidden = false; beep(523, .2); setTimeout(() => beep(784, .3), 180);
  try { window.PGBoard && PGBoard.submit('redpacket', Math.min(m, MAX_SCORE), $('oSub')) } catch (e) { }
}
$('go').onclick = start; $('again').onclick = start;
$('best').textContent = best() ? '最佳紀錄 $' + best().toLocaleString() : '';
window.__rp = { get G() { return G }, start };
requestAnimationFrame(loop);
