/* 敲磚仔：畫面、操作、聲音。規則在 core.js（BRK），外殼在 ../pg-arcade.js。
 * 版面照 80 年代打磚塊的感覺：深色花紋底、三面金屬框、上方兩個門、磚有斜面亮暗邊；圖案與配色自己做（台灣老街夜色、紅柱框）。 */
(function () {
  'use strict';
  const K = BRK, J = window.PGJuice, TAU = Math.PI * 2, F = 'Arial,"PingFang TC","Noto Sans TC",sans-serif', O = '#14141c', W = K.W, H = K.H;
  const COL = { 1: '#e8443c', 2: '#f08c2c', 3: '#f4cc3c', 4: '#4cb85c', 5: '#3c8ce0', 6: '#9a5cd0', 7: '#f07ab0', 8: '#f4f0e4', S: '#b8c0cc', G: '#c8963c' };
  const CAP = { long: ['長', '#3ca85c'], multi: ['多', '#d0409c'], stick: ['黏', '#c8a020'], slow: ['慢', '#2c9ca0'], laser: ['射', '#e8782c'], life: ['命', '#d42c2c'], warp: ['過', '#e8c040'] };
  let g, Lx = 0, Ly = 0, Ks = 1, port = false, fx = [], txt = [], ptrs = new Map(), kb = {}, tgt = W / 2, fire = 0, shake = 0, demo = null, bgc = null;
  const sfx = (f, d, ty = 'square', v = .06, f2) => { try { J.tone(f, d, ty, v, 0, f2) } catch (e) { } };
  const T = (s, x, y, z, c, al = 'center', o = 0, oc = O) => { g.font = `900 ${z}px ${F}`; g.textAlign = al; g.textBaseline = 'middle'; if (o) { g.lineWidth = o; g.strokeStyle = oc; g.lineJoin = 'round'; g.strokeText(s, x, y) } g.fillStyle = c; g.fillText(s, x, y) };
  const shade = (c, k) => { const n = parseInt(c.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v + (k > 0 ? (255 - v) * k : v * k)))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})` };
  function fit(w, h, safe) { port = h > w * 1.15; const top = port ? safe + 54 : safe + 6, ah = h - top - (port ? 14 : 6); Ks = Math.min((w - (port ? 8 : 260)) / (W + 24), ah / (H + 12)); Lx = (w - W * Ks) / 2; Ly = top + 12 * Ks }
  // 底：深藍夜色＋鐵窗花格子
  function backdrop() { if (bgc) return bgc; const c = document.createElement('canvas'), d = 2; c.width = W * d; c.height = H * d; const q = c.getContext('2d'); q.scale(d, d); q.fillStyle = '#141c3c'; q.fillRect(0, 0, W, H); q.strokeStyle = 'rgba(120,150,220,.16)'; q.lineWidth = 1.6;
    for (let y = 0; y < H; y += 32) for (let x = 0; x < W; x += 32) { q.beginPath(); q.arc(x + 16, y + 16, 9, 0, TAU); q.moveTo(x, y + 16); q.quadraticCurveTo(x + 8, y + 8, x + 16, y + 7); q.moveTo(x + 32, y + 16); q.quadraticCurveTo(x + 24, y + 24, x + 16, y + 25); q.stroke() } return bgc = c }
  function brick(b) { const x = b.x + 1, y = b.y + 1, w = K.BW - 2, h = K.BH - 2, c = COL[b.c] || '#888'; g.fillStyle = shade(c, -.45); g.fillRect(x, y, w, h); g.fillStyle = shade(c, .45); g.fillRect(x, y, w - 2, 2); g.fillRect(x, y, 2, h - 2); g.fillStyle = c; g.fillRect(x + 2, y + 2, w - 4, h - 4);
    if (b.c === 'S') { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + 5, y + 4, 10, 2) } if (b.c === 'G') { g.strokeStyle = shade(c, -.5); g.lineWidth = 1.2; g.strokeRect(x + 5, y + 4, w - 10, h - 8) } if (b.flash > 0) { g.fillStyle = `rgba(255,255,255,${b.flash * 4})`; g.fillRect(x, y, w, h) } }
  function frame(s) { // 紅柱框＋上方兩個門
    const P = (x, y, w, h) => { const q = g.createLinearGradient(x, 0, x + w, 0); q.addColorStop(0, '#6a1410'); q.addColorStop(.4, '#e0463a'); q.addColorStop(1, '#5a1010'); g.fillStyle = q; g.fillRect(x, y, w, h) };
    P(-12, K.TOP - 42, 12, H - K.TOP + 42); P(W, K.TOP - 42, 12, H - K.TOP + 42); g.fillStyle = '#7a1c14'; g.fillRect(-12, K.TOP - 42, W + 24, 12); g.fillStyle = '#e8b040'; g.fillRect(-12, K.TOP - 32, W + 24, 2);
    for (const x of [112, W - 112]) { g.fillStyle = '#2a0c08'; g.fillRect(x - 16, K.TOP - 42, 32, 12); g.fillStyle = '#e8b040'; g.fillRect(x - 18, K.TOP - 44, 36, 3) }
    for (let y = K.TOP; y < H; y += 60) for (const x of [-12, W]) { g.fillStyle = '#e8b040'; g.fillRect(x, y, 12, 3) } }
  function paddle(p, eff, t) { const x = p.x - p.w / 2, y = K.PY, w = p.w, h = K.PH; const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#f4f8ff'); q.addColorStop(.5, eff === 'laser' ? '#f0a060' : '#9cb4d0'); q.addColorStop(1, '#4a5a74'); g.fillStyle = q; g.beginPath(); g.roundRect(x + 6, y, w - 12, h, 3); g.fill();
    for (const s of [0, 1]) { const ex = s ? x + w - 10 : x; const r = g.createLinearGradient(0, y, 0, y + h); r.addColorStop(0, '#ffb0a0'); r.addColorStop(.5, '#d8342c'); r.addColorStop(1, '#6a1010'); g.fillStyle = r; g.beginPath(); g.roundRect(ex, y - 1, 10, h + 2, 5); g.fill() }
    if (eff === 'stick') { g.fillStyle = 'rgba(240,210,60,.7)'; g.fillRect(x + 8, y, w - 16, 2.5) } if (eff === 'laser') for (const s of [-1, 1]) { g.fillStyle = '#ffd040'; g.fillRect(p.x + s * (w / 2 - 6) - 1.5, y - 5, 3, 6) } }
  function foe(f, t) { g.save(); g.translate(f.x, f.y); if (f.k === 0) { // 蚊子
      g.fillStyle = 'rgba(220,230,255,.6)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 7, -5, 7, 3.5, s * (.5 + Math.sin(t * 40) * .3), 0, TAU); g.fill() } g.fillStyle = '#3a3040'; g.beginPath(); g.ellipse(0, 0, 4, 7, 0, 0, TAU); g.fill(); g.strokeStyle = '#3a3040'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 6); g.lineTo(0, 12); g.stroke() }
    else if (f.k === 1) { g.rotate(t * 5); for (let i = 0; i < 4; i++) { g.rotate(TAU / 4); g.fillStyle = ['#e8443c', '#f4cc3c', '#3c8ce0', '#4cb85c'][i]; g.beginPath(); g.moveTo(0, 0); g.lineTo(10, -3); g.lineTo(3, -10); g.fill() } g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 2, 0, TAU); g.fill() } // 紙風車
    else { const q = g.createRadialGradient(-3, -3, 1, 0, 0, 10); q.addColorStop(0, '#ffffff'); q.addColorStop(.5, 'rgba(160,220,255,.5)'); q.addColorStop(1, 'rgba(200,140,255,.7)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 9 + Math.sin(t * 6) * .8, 0, TAU); g.fill() } // 泡泡
    g.restore() }
  function draw(q, VW, VH, s, t, safe) {
    g = q; fit(VW, VH, safe); g.fillStyle = '#07091a'; g.fillRect(0, 0, VW, VH); if (!s) { runDemo(); s = demo }
    g.save(); g.translate(Lx, Ly); g.scale(Ks, Ks); if (shake > 0) g.translate((Math.random() - .5) * 4 * shake, (Math.random() - .5) * 4 * shake);
    g.drawImage(backdrop(), 0, K.TOP - 30, W, H - K.TOP + 30); frame(s);
    for (const b of s.br) brick(b);
    for (const f of s.foes) foe(f, t);
    for (const c of s.caps) { const [ch, col] = CAP[c.k]; g.fillStyle = shade(col, -.4); g.beginPath(); g.roundRect(c.x - 15, c.y - 7, 30, 14, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.roundRect(c.x - 14, c.y - 7, 28, 12, 6); g.fill(); T(ch, c.x, c.y - 1, 11, '#fff', 'center', 2.4, shade(col, -.6)) }
    for (const sh of s.shots) { g.fillStyle = '#ffe070'; g.fillRect(sh.x - 1.5, sh.y - 8, 3, 12) }
    if (!s.dying || s.dying > 1.0) paddle(s.pad, s.eff, t); else for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r = (1.4 - s.dying) * 60; g.fillStyle = i % 2 ? '#d8342c' : '#9cb4d0'; g.fillRect(s.pad.x + Math.cos(a) * r - 3, K.PY + Math.sin(a) * r - 3, 6, 6) }
    for (const b of s.balls) { const r = g.createRadialGradient(b.x - 1.5, b.y - 1.5, .5, b.x, b.y, K.BR); r.addColorStop(0, '#ffffff'); r.addColorStop(1, '#a8c0e0'); g.fillStyle = r; g.beginPath(); g.arc(b.x, b.y, K.BR, 0, TAU); g.fill() }
    for (const f of fx) { g.globalAlpha = Math.min(1, f.t * 2); g.fillStyle = f.c; g.fillRect(f.x, f.y, f.s, f.s) } g.globalAlpha = 1;
    if (s !== demo) { if (s.banner > 0) { g.globalAlpha = Math.min(1, s.banner * 2); T(`第 ${s.stage} 關`, W / 2, 330, 30, '#fff', 'center', 6); T(s.mapName + (s.big ? '' : ''), W / 2, 366, 18, s.big ? '#ffd040' : '#c8d8ff', 'center', 4); g.globalAlpha = 1 } else if (s.balls.some(b => b.stuck)) T('點一下發球', W / 2, 400, 16, '#fff', 'center', 4)
      if (s.twT > 0) { const al = Math.min(1, s.twT * 2, (2.4 - s.twT) * 4); g.globalAlpha = al; g.fillStyle = 'rgba(20,12,40,.82)'; g.beginPath(); g.roundRect(W / 2 - 150, 150, 300, 70, 12); g.fill(); g.strokeStyle = '#ffd040'; g.lineWidth = 2; g.stroke(); T('本局：' + s.tw.n, W / 2, 174, 22, '#ffd040', 'center', 4); T(s.tw.d, W / 2, 202, 14, '#fff', 'center', 3); g.globalAlpha = 1 }
      if (s.clear > 0) T('過關！', W / 2, 330, 34, '#ffd040', 'center', 7); for (const m of txt) { g.globalAlpha = Math.min(1, m.t * 2); T(m.s, m.x, m.y - (1 - m.t) * 24, 14, m.c, 'center', 4); g.globalAlpha = 1 } }
    g.restore(); if (s === demo) return;
    // 分數、命、關
    const lives = Math.min(8, s.lives - 1);
    if (port) { const y = safe + 22; T(s.score.toLocaleString(), 12, y, 20, '#fff', 'left', 4); T(`第 ${s.stage} 關・${s.tw.n}`, 12, y + 24, 12, '#ffd040', 'left', 3); for (let i = 0; i < lives; i++) { g.fillStyle = '#d8342c'; g.beginPath(); g.roundRect(VW / 2 - 40 + i * 20, y - 4, 16, 6, 3); g.fill() } }
    else { const x = Lx - 24 * Ks - 12; T('分數', x, Ly + 20, 13, '#ffd040', 'right'); T(s.score.toLocaleString(), x, Ly + 46, 24, '#fff', 'right', 4); T(s.tw.n, x, Ly + 66, 12, '#c8d8ff', 'right', 3); T('關', x, Ly + 86, 13, '#ffd040', 'right'); T(String(s.stage), x, Ly + 106, 24, '#fff', 'right', 4); T('板子', x, Ly + 140, 13, '#ffd040', 'right'); for (let i = 0; i < lives; i++) { g.fillStyle = '#d8342c'; g.beginPath(); g.roundRect(x - 18 - (i % 4) * 22, Ly + 156 + Math.floor(i / 4) * 12, 18, 7, 3.5); g.fill() } }
  }
  function runDemo() { if (!demo || demo.over || demo.t > 60) { demo = K.newGame({ seed: Math.random() * 1e9 | 0, stage: 1 + Math.floor(Math.random() * 20) }); demo.banner = 0 } const b = demo.balls.filter(b => b.vy > 0).sort((a, c) => c.y - a.y)[0]; let x = b ? K.landX(demo, b) : null; if (x == null) x = demo.pad.x; K.step(demo, { px: demo.pad.x + Math.sign(x - demo.pad.x) * Math.min(Math.abs(x - demo.pad.x), 6), fire: 1 }, 1 / 60) }
  function events(s) { for (const e of s.ev) switch (e.k) {
    case 'pad': sfx(440, .05, 'square', .05); break; case 'wall': sfx(300, .03, 'square', .025); break; case 'gold': sfx(900, .06, 'triangle', .05); break; case 'silver': sfx(760, .05, 'triangle', .05, 600); break;
    case 'brick': { sfx(520 + (+e.c || 9) * 40, .05, 'square', .05); for (let i = 0; i < 6; i++) fx.push({ x: e.x + 16, y: e.y + 8, vx: (Math.random() - .5) * 160, vy: (Math.random() - .7) * 160, s: 2 + Math.random() * 3, c: COL[e.c] || '#fff', t: .5 }); break }
    case 'cap': { sfx(660, .1, 'triangle', .07, 990); txt.push({ s: { long: '板子變長', multi: '分身三顆', stick: '黏黏板', slow: '慢下來', laser: '雷射', life: '多一塊板子', warp: '直接過關' }[e.c], x: A.S.pad.x, y: K.PY - 20, c: CAP[e.c][1], t: 1 }); J.buzz(15); break }
    case 'laser': sfx(1200, .05, 'sawtooth', .03, 600); break; case 'foe': sfx(300, .1, 'square', .05, 900); for (let i = 0; i < 8; i++) fx.push({ x: e.x, y: e.y, vx: (Math.random() - .5) * 200, vy: (Math.random() - .5) * 200, s: 2.5, c: '#fff', t: .4 }); break;
    case 'wind': txt.push({ s: e.d > 0 ? '風 →' : '← 風', x: W / 2, y: 300, c: '#c8e8ff', t: .8 }); sfx(180, .3, 'triangle', .03, 120); break;
    case 'launch': sfx(600, .06, 'triangle', .05, 800); break; case 'gate': sfx(200, .2, 'triangle', .03, 300); break;
    case 'lose': sfx(400, .5, 'sawtooth', .07, 80); shake = 1; J.buzz(40); break; case 'clear': J.sfx('coin'); break; case 'over': J.sfx('bad') } }
  const wx = x => (x - Lx) / Ks;
  const A = PGArcade({ id: 'brick',
    start() { fx = []; txt = []; ptrs.clear(); kb = {}; tgt = W / 2; fire = 0; const s = K.newGame({ seed: Math.random() * 1e9 | 0, last: PGArcade.ls.get('brick.tw', '') }); PGArcade.ls.set('brick.tw', s.tw.id); s.twT = s.tw.id === 'normal' ? 0 : 2.4; return s },
    tick(dt, s) { const kv = (kb.ArrowRight || kb.KeyD ? 1 : 0) - (kb.ArrowLeft || kb.KeyA ? 1 : 0); if (kv) tgt += kv * 460 * dt; tgt = Math.max(s.pad.w / 2, Math.min(W - s.pad.w / 2, tgt));
      K.step(s, { px: tgt, fire }, dt); fire = 0; events(s);
      for (const f of fx) { f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 300 * dt } fx = fx.filter(f => f.t > 0); if (s.twT > 0) s.twT -= dt; for (const m of txt) m.t -= dt; txt = txt.filter(m => m.t > 0); shake = Math.max(0, shake - dt * 3); if (s.over) A.end(1) },
    draw,
    // 觸控：任何地方左右拖，板子照手指「位移」走（手指不擋板子）；點一下＝發球／雷射。滑鼠：板子直接跟游標。
    down(x, y, id) { ptrs.set(id, { x, x0: x, y0: y, t: performance.now(), mouse: false }); },
    move(x, y, id) { const p = ptrs.get(id); if (!p) { if (A.S) tgt = wx(x); return } tgt += (x - p.x) / Ks * 1.25; p.x = x },
    up(id) { const p = ptrs.get(id); ptrs.delete(id); if (p && Math.abs(p.x - p.x0) < 12 && performance.now() - p.t < 350) fire = 1 },
    lift() { ptrs.clear(); kb = {} },
    key(c, d) { kb[c] = d; if (d && (c === 'Space' || c === 'ArrowUp' || c === 'KeyW' || c === 'Enter')) fire = 1 },
    over(s) { const [m, nw] = PGArcade.best('brick', s.score); return { t: '板子用完了', d: `${s.score.toLocaleString()} 分`, p: `${s.tw.n}・打到第 ${s.stage} 關・` + (nw ? '個人新紀錄' : `個人最佳 ${m.toLocaleString()} 分`), score: s.score || null, submit: (v, e) => PGBoard.submit('brick', v, e) } } });
  // 滑鼠移動（沒按著）也跟著走
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && A.run && !ptrs.has(e.pointerId)) tgt = wx(e.clientX) });
  window.__icon = (c, m) => { g = c; const z = m ? .78 : 1; g.fillStyle = '#141c3c'; g.fillRect(0, 0, 512, 512); g.save(); g.translate(256, 256); g.scale(z * 1.2, z * 1.2); g.translate(-208, -330); const cols = ['1', '2', '3', '4', '5']; for (let r = 0; r < 5; r++) for (let x = 0; x < 13; x++) if ((x + r) % 4) brick({ x: x * 32, y: 190 + r * 16, c: cols[r], flash: 0 }); paddle({ x: 208, w: 120 }, null, 0); g.fillStyle = '#fff'; g.beginPath(); g.arc(250, 420, 12, 0, TAU); g.fill(); g.restore() };
})();
