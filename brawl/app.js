/* 8+9 小英雄：畫面、操作、聲音。規則在 core.js（BR），外殼在 ../pg-arcade.js。
 * 版面照原作：上方藍色面板（頭像、紅血條、藍氣條）、一條黑底字（剩幾人、血、STAGE x-y），下面是可上下走的橫向場地。
 * 手機：左下搖桿、右下 攻／跳／防 三鍵，上面一排招式鈕；鍵盤：方向鍵、Z 攻 X 跳 C 防（也可 J K L）、1 2 3 招式、連按兩下 ←→ 跑。 */
(function () {
  'use strict';
  const B = BR, J = window.PGJuice, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, F = 'Arial,"PingFang TC","Noto Sans TC",sans-serif', $ = q => document.querySelector(q);
  let sub = 0, g, K = 1, camX = 0, FT = 0, FB = 0, PH = 58, land = false, W0 = 0, H0 = 0, acc = 0, parts = [], rings = [], msg = null, shake = 0, hero = PGArcade.ls.get('brawl.hero', 'feng'), foesN = PGArcade.ls.get('brawl.vs', 1);
  const P = (c, f, w = 0, s = '#1a1410') => { g.beginPath(); f(); if (c) { g.fillStyle = c; g.fill() } if (w) { g.strokeStyle = s; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke() } };
  const el = (x, y, a, b, c, w, s) => P(c, () => g.ellipse(x, y, Math.max(.1, a), Math.max(.1, b), 0, 0, TAU), w, s), ci = (x, y, r, c, w, s) => el(x, y, r, r, c, w, s);
  const rad = (x, y, r, ...c) => { const q = g.createRadialGradient(x - r * .3, y - r * .35, r * .05, x, y, r * 1.1); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q }, lin = (y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q };
  const T = (s, x, y, z, c, al = 'center', o = 0, oc = '#000') => { g.font = `900 ${z}px ${F}`; g.textAlign = al; g.textBaseline = 'middle'; if (o) { g.lineWidth = o; g.strokeStyle = oc; g.lineJoin = 'round'; g.strokeText(s, x, y) } g.fillStyle = c; g.fillText(s, x, y) };
  const at = (x, y, r, f, sx = 1, sy = sx) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(sx, sy); f(); g.restore() };
  const dk = (c, k = .7) => { const n = parseInt(c.slice(1), 16); return `rgb(${(n >> 16) * k | 0},${(n >> 8 & 255) * k | 0},${(n & 255) * k | 0})` };
  // 人物、場景的畫法在 art.js
  const fighter = (f, t, x, y, k) => BRArt.fighter(g, f, t, x, y, k);
  // ---------- 飛行物、物品、特效 ----------
  const FX = { qi: ['#e0f4ff', '#58b8ff', '#1a5ad8'], fire: ['#fff6b0', '#ff9a2a', '#d83010'], ice: ['#ffffff', '#b8e8ff', '#58a8e8'], dark: ['#d8b0ff', '#6a2aa8', '#2a0a4a'], wind: ['#fff', '#c8f0ff', '#88c8e8'], hit: ['#fff', '#ffe8a0', '#ffa030'], rock: ['#e8d8b0', '#a88a5a', '#5a4a2a'] };
  function proj(p, sx, sy, s, t) { const d = Math.sign(p.vx) || 1;
    if (p.fx === 'arrow') at(sx, sy, 0, () => { P(null, () => { g.moveTo(-16 * d, 0); g.lineTo(4 * d, 0) }, 1.4 * s, '#a8844a'); P('#e03828', () => { g.moveTo(16 * d, 0); g.lineTo(11 * d, -3); g.lineTo(-1 * d, -3); g.lineTo(-1 * d, 3); g.lineTo(11 * d, 3) }); for (let i = 0; i < 7; i++) { g.globalAlpha = 1 - i / 7; ci((-4 - i * 4) * d, sin(t * 40 + i * 2) * 2.4, 2.6 - i * .3, i % 2 ? '#ffe070' : '#ff8a2a') } g.globalAlpha = 1 }, s);
    else if (p.fx === 'stick') at(sx, sy, t * 14, () => P('#8a5c34', () => g.roundRect(-3, -22, 6, 44, 3), 1.4), s);
    else if (p.fx === 'spike') { if (p.delay > 0) return; const C = FX[p.h.fx === 'ice' ? 'ice' : 'rock'], h = Math.min(1, (14 - p.life) / 3 + .4); at(sx, sy, 0, () => { for (const [ox, hh] of [[-8, 26], [0, 40], [8, 22]]) P(C[1], () => { g.moveTo(ox - 6, 0); g.lineTo(ox, -hh * h); g.lineTo(ox + 6, 0) }, 1.4, C[2]) }, s) }
    else { const C = FX[p.fx] || FX.qi, r = 13; at(sx, sy, 0, () => { g.save(); g.globalCompositeOperation = 'lighter'; const gl = g.createRadialGradient(0, 0, 2, 0, 0, 34); gl.addColorStop(0, C[1] + 'bb'); gl.addColorStop(1, C[1] + '00'); ci(0, 0, 34, gl); g.restore(); g.globalAlpha = .5; for (let i = 1; i < 4; i++) ci(-d * i * 8, 0, r * (1 - i * .2), C[1]); g.globalAlpha = 1; if (p.fx === 'fire') P(rad(0, 0, r, ...C), () => { g.moveTo(r, 0); g.quadraticCurveTo(0, -r * 1.4, -d * r * 1.8, -r * .2); g.quadraticCurveTo(0, r * 1.4, r, 0) }); else if (p.fx === 'ice') P(rad(0, 0, r, ...C), () => { g.moveTo(r, 0); g.lineTo(0, -r); g.lineTo(-r, 0); g.lineTo(0, r); g.closePath() }, 1.4, C[2]); else ci(0, 0, r * (1 + sin(t * 30) * .08), rad(0, 0, r, ...C)) }, s) } }
  function item(q, sx, sy, s) { at(sx, sy, 0, () => { if (q.k === 'stick') at(0, -4, 1.45, () => P('#8a5c34', () => g.roundRect(-3, -22, 6, 44, 3), 1.4)); else { el(0, 1, 11, 3, 'rgba(0,0,0,.4)'); const hl = g.createLinearGradient(-7, 0, 7, 0); (q.k === 'milk' ? ['#b8c0c8', '#ffffff', '#a0a8b4'] : ['#2e1606', '#b8702a', '#2a1204']).forEach((k, i) => hl.addColorStop(i / 2, k)); P(hl, () => { g.roundRect(-7, -22, 14, 22, 4); g.rect(-3, -30, 6, 8) }, 1.4); P(q.k === 'milk' ? '#3a78b0' : '#c8a860', () => g.rect(-7, -16, 14, 7)); P('rgba(255,255,255,.55)', () => g.rect(-4.6, -20, 1.6, 17)) } }, s) }
  const burst = (x, y, C, n = 8, v = 6) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = v * (.4 + Math.random()); parts.push({ x, y, vx: cos(a) * q, vy: sin(a) * q - 2, t: 12 + Math.random() * 8, c: C[i % C.length], r: 2 + Math.random() * 3 }) } };
  const tn = (...a) => J.tone(...a);
  function fx(S) { for (const e of S.ev) switch (e.k) {
    case 'hit': { const C = FX[e.fx] || FX.hit; burst(e.x, e.z + e.y - 50, C, e.big ? 12 : 6, e.big ? 8 : 5); rings.push({ x: e.x, y: e.z + e.y - 50, t: 6, c: C[0], r: e.big ? 26 : 16 }); tn(e.big ? 110 : 180, e.big ? .14 : .07, 'square', .1, 0, 60); if (e.big) { J.buzz(25); shake = Math.max(shake, 4) } else J.buzz(8); break }
    case 'block': tn(900, .04, 'square', .05); rings.push({ x: e.x, y: e.z - 50, t: 5, c: '#cfe8ff', r: 14 }); break;
    case 'cast': tn(e.fx === 'fire' ? 160 : e.fx === 'ice' ? 900 : 440, .2, 'sawtooth', .07, 0, e.fx === 'ice' ? 1400 : 880); break;
    case 'aoe': rings.push({ x: e.x, y: e.z, t: 14, c: (FX[e.fx] || FX.hit)[1], r: e.r, flat: 1 }); burst(e.x, e.z - 10, FX[e.fx] || FX.hit, 24, 9); shake = 6; tn(70, .3, 'sawtooth', .14, 0, 40); J.buzz([30, 20, 30]); break;
    case 'thud': tn(90, .08, 'triangle', .1); break; case 'throw': tn(300, .1, 'triangle', .08, 0, 120); break;
    case 'pick': J.sfx('put'); break; case 'drink': J.sfx('good'); break;
    case 'wave': msg = { s: e.boss ? `STAGE ${e.s}-${e.w}　老大來了` : `STAGE ${e.s}-${e.w}`, t: 1.6 }; break;
    case 'clear': J.sfx(e.boss ? 'win' : 'good'); break; case 'stage': msg = { s: `第 ${e.n} 關`, t: 2 }; break;
    case 'over': if (e.win) J.sfx('win'); else J.sfx('bad'); break } }
  // ---------- 版面 ----------
  const touch0 = matchMedia('(pointer:coarse)').matches; let touch = touch0;
  function layout(W, H, safe) { land = W > H * 1.15; PH = land ? 46 : 54; const top = safe + PH + 18, ctl = land || !touch ? 0 : Math.max(206, Math.min(236, H * .35)); const fh = H - top - ctl; K = Math.min(fh / (land ? 262 : 250), W / Math.max(345, Math.min(800, W / 1.25))); FB = H - ctl; FT = FB - B.DEPTH * K - 24 * K; return top }
  const vw = () => W0 / K, sx = x => (x - camX) * K, sy = z => FT + 14 * K + z * K;
  const bar = (x, y, w, h, v, c, pot) => { P('#0a080c', () => g.roundRect(x - 2, y - 2, w + 4, h + 4, 3), 1, 'rgba(240,214,176,.4)'); if (pot > 0) { g.fillStyle = '#7a2020'; g.fillRect(x, y, w * Math.min(1, pot), h) } if (v > 0) { g.fillStyle = lin(y, y + h, ...c); g.fillRect(x, y, w * Math.min(1, v), h); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x, y + 1, w * Math.min(1, v), h * .28) } };
  function hud(S, W, safe) { // 上方藍色面板（頭像、紅血條、藍氣條）＋黑字條；魔王血條在下面
    const y0 = safe, m = S.me; g.fillStyle = lin(0, y0 + PH, '#3a343c', '#17141a'); g.fillRect(0, 0, W, y0 + PH); g.fillStyle = '#b8401f'; g.fillRect(0, y0 + PH - 2, W, 2);
    const r = PH * .43; ci(r + 8, y0 + PH / 2, r, lin(y0, y0 + PH, '#8a5a40', '#2a1a18'), 2, '#d8a860'); g.save(); g.beginPath(); g.arc(r + 8, y0 + PH / 2, r - 1, 0, TAU); g.clip(); BRArt.head(g, m.ch, r + 7, y0 + PH / 2 + r * .25, r / 19); g.restore();
    const bx = r * 2 + 18, bw = Math.min(330, W - bx - 116), h1 = PH * .24, h2 = PH * .16; T(m.c.n, bx, y0 + PH * .19, 12, '#fff', 'left', 3, '#0a080c'); T(`${Math.max(0, m.hp)}`, bx + bw, y0 + PH * .19, 12, '#ffd8d0', 'right', 3, '#0a080c');
    bar(bx, y0 + PH * .36, bw, h1, m.hp / m.hpMax, ['#e8583a', '#8e1610'], m.pot / m.hpMax); bar(bx, y0 + PH * .72, bw, h2, m.mp / 500, ['#6ab8e0', '#1d4c8a']);
    const sy0 = y0 + PH; g.fillStyle = '#0a0a14'; g.fillRect(0, sy0, W, 18); const left = S.f.filter(f => f.team !== 0 && !f.dead && f.hp > 0).length;
    T(S.mode === 'vs' ? '對戰' : `STAGE ${S.stage}-${S.wave}`, 10, sy0 + 9.5, 12, '#fff', 'left'); T(`剩 ${left} 人`, W / 2, sy0 + 9.5, 12, '#d8c8b0'); if (S.mode !== 'vs') T(S.score.toLocaleString() + ' 分', W - 10, sy0 + 9.5, 12, '#ffd860', 'right');
    const b = S.boss; if (b && !b.dead && b.hp > 0) { const w = Math.min(420, W * .72), x = (W - w) / 2; bar(x, sy0 + 36, w, 9, b.hp / b.hpMax, ['#ffb050', '#d81c2c']); T(b.c.n, W / 2, sy0 + 27, 13, '#ffe0a0', 'center', 4) } }
  // 頭上小血條、畫面外的敵人箭頭
  function marks(S, W) { const me = S.me; for (const f of S.f) { if (f === me || f.dead || f.hp <= 0) continue; const x = sx(f.dx), y = sy(f.dz); if (x < -8 || x > W + 8) { const l = x < 0, ex = l ? 14 : W - 14, ey = y - 46 * K; P('#ff4a3a', () => { g.moveTo(ex + (l ? -9 : 9), ey); g.lineTo(ex + (l ? 6 : -6), ey - 10); g.lineTo(ex + (l ? 6 : -6), ey + 10); g.closePath() }, 2, '#fff'); continue } if (f === S.boss || f.hp >= f.hpMax) continue; const w = 40 * K, yy = y + (f.dy - 116) * K; P('#101020', () => g.roundRect(x - w / 2 - 1.5, yy - 1.5, w + 3, 7, 3)); g.fillStyle = '#ff5a40'; g.fillRect(x - w / 2, yy, w * f.hp / f.hpMax, 4) } }
  // ---------- 操控（手機） ----------
  // 搖桿：推到底會自己跑（附近有人就走路）；攻可按住連打；推著方向按防＝翻滾
  const pad = { id: null, ox: 0, oy: 0, x: 0, y: 0 }, held = {}, BTN = [], PR = 52;
  function ctlLayout(W, H, S) { BTN.length = 0; const c = land ? Math.min(1, H / 380) : 1, X = d => W - (land ? 14 : 0) - d * c, Y = d => H - (land ? 0 : 4) - d * c;
    BTN.push({ k: 'A', n: '攻', x: X(50), y: Y(60), r: 39 * c, c: ['#c8432c', '#5e120c'] }, { k: 'J', n: '跳', x: X(126), y: Y(42), r: 29 * c, c: ['#47789e', '#18304a'] }, { k: 'D', n: '防', x: X(113), y: Y(106), r: 29 * c, c: ['#5c8456', '#213a22'] });
    const sk = S.me.c.sk, C = { qi: ['#4a80b8', '#1a3260'], fire: ['#d8702a', '#6a1e0a'], ice: ['#7ab8d4', '#23506e'], wind: ['#5a9c94', '#1a423e'], hit: ['#c8953a', '#5c3610'], rock: ['#9a7a54', '#3e2a18'] }; sk.forEach((q, i) => BTN.push({ k: 'S' + i, n: q.n, mp: q.mp, sk: i, x: X(34 + (sk.length - 1 - i) * 60), y: Y(172 - (i === sk.length - 1 ? 14 : 0) + (i === 0 && sk.length === 3 ? 0 : 0)), r: 26 * c, c: C[q.fx] || C.hit }));
    return { padX: land ? 96 : Math.min(88, W * .25), padY: H - (land ? 88 : 100) } }
  let CL = null;
  function drawCtl(S, W, H) { CL = ctlLayout(W, H, S); if (!touch) { keysHint(S, W, H); return }
    if (!land) { g.fillStyle = lin(FB, H, '#2a2529', '#0f0d11'); g.fillRect(0, FB, W, H - FB); g.fillStyle = '#b8401f'; g.fillRect(0, FB, W, 2) }
    const a = land ? .72 : 1, px = pad.id != null ? pad.ox : CL.padX, py = pad.id != null ? pad.oy : CL.padY; g.globalAlpha = a; ci(px, py, PR, 'rgba(8,6,10,.55)', 2, 'rgba(240,214,176,.45)');
    for (let i = 0; i < 4; i++) at(px, py, i * Math.PI / 2, () => P('rgba(240,214,176,.5)', () => { g.moveTo(PR - 7, 0); g.lineTo(PR - 15, -6); g.lineTo(PR - 15, 6); g.closePath() })); const run = S.me.st === 'run'; ci(px + pad.x * PR * .7, py + pad.y * PR * .7, 24, rad(px + pad.x * PR * .7, py + pad.y * PR * .7, 24, '#f4ece0', run ? '#f0a63a' : '#8c8480', run ? '#8a3c10' : '#3a3438'), 2, '#0a080c');
    for (const b of BTN) { const on = held[b.k], dim = b.mp != null && S.me.mp < b.mp, r = b.r * (on ? .93 : 1); g.globalAlpha = a; ci(b.x, b.y + 3, b.r, 'rgba(0,0,0,.35)'); ci(b.x, b.y, r, dim ? '#2c282e' : lin(b.y - r, b.y + r, ...b.c), 2, on ? '#ffe0a0' : dim ? '#57505a' : 'rgba(244,222,188,.8)'); ci(b.x, b.y, r - 4, null, 1, 'rgba(255,240,214,.22)');
      if (b.mp != null) { if (dim) { P(null, () => g.arc(b.x, b.y, r, -Math.PI / 2, -Math.PI / 2 + TAU * S.me.mp / b.mp), 3.5, '#6ab8e0') } T(b.n, b.x, b.y + 1, Math.min(14, r * 2 / b.n.length * .94), dim ? '#a89ea4' : '#fff', 'center', 3, 'rgba(10,8,12,.85)') } else T(b.n, b.x, b.y + 1, r * .8, '#fff', 'center', 4, 'rgba(10,8,12,.7)') }
    g.globalAlpha = 1 }
  function keysHint(S, W, H) { const L = [['Z', '攻'], ['X', '跳'], ['C', '防'], ...S.me.c.sk.map((q, i) => [String(i + 1), q.n, q.mp])]; let x = 14; for (const [k, n, mp] of L) { const w = 34 + n.length * 14, dim = mp && S.me.mp < mp; g.globalAlpha = dim ? .5 : .92; P('#1a171d', () => g.roundRect(x, H - 38, w, 28, 4), 1, '#8a7a66'); T(k, x + 13, H - 23.5, 13, '#f0a63a'); T(n, x + 26, H - 23.5, 13, '#fff', 'left'); x += w + 7 } g.globalAlpha = 1 }
  const ptr = {}; let lastTouch = touch0; addEventListener('pointerdown', e => { lastTouch = e.pointerType !== 'mouse' }, true);
  function setPad(S, x, y) { let dx = x - pad.ox, dy = y - pad.oy, d = Math.hypot(dx, dy); if (d > PR * 1.35) { const k = 1 - PR * 1.35 / d; pad.ox += dx * k; pad.oy += dy * k; dx = x - pad.ox; dy = y - pad.oy; d = PR * 1.35 } const k = Math.min(1, d / PR); pad.x = d ? dx / d * k : 0; pad.y = d ? dy / d * k : 0; const me = S.me, on = k > .24, ax = d ? dx / d : 0, ay = d ? dy / d : 0;
    const hx = on && Math.abs(ax) > .38 ? Math.sign(ax) : 0, vz = on && Math.abs(ay) > .42 ? Math.sign(ay) : 0; B.press(me, 'l', hx < 0); B.press(me, 'r', hx > 0); B.press(me, 'u', vz < 0); B.press(me, 'd', vz > 0); me.input.full = k > .8 ? 1 : 0 }
  function bdown(S, b, on) { held[b.k] = on; if (b.sk != null) { if (on) S.me.input.sk = b.sk; return } B.press(S.me, b.k, on) }
  // ---------- 鍵盤 ----------
  const KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', KeyZ: 'A', KeyJ: 'A', KeyX: 'J', KeyK: 'J', Space: 'J', KeyC: 'D', KeyL: 'D' }; const kt = { l: 0, r: 0 };
  // ---------- 主迴圈 ----------
  const A = PGArcade({ id: 'brawl',
    start(o) { parts = []; rings = []; shake = 0; acc = 0; for (const k in held) held[k] = 0; pad.id = null; pad.x = pad.y = 0; const S = B.newGame({ hero, vs: o.vs ? foesN : 0 }); msg = { s: o.vs ? `1 打 ${foesN}　開打！` : 'STAGE 1-1', t: 1.6 }; camX = S.me.x - 150; sub = 0; S.me.input.full = touch ? 0 : 1; return S },
    tick(dt, S) { acc += dt; while (acc >= 1 / 30) { acc -= 1 / 30; B.step(S); fx(S); for (const p of parts) { p.t--; p.x += p.vx; p.y += p.vy; p.vy += .5 } parts = parts.filter(p => p.t > 0); for (const r of rings) r.t--; rings = rings.filter(r => r.t > 0) }
      sub = acc * 30; shake = Math.max(0, shake - dt * 20); if (msg && (msg.t -= dt) <= 0) msg = null; if (S.over) A.end(1.6) },
    draw(q, W, H, S, t, safe) { g = q; W0 = W; H0 = H; if (!S) { poster(W, H, t); return } const top = layout(W, H, safe), d = S; for (const f of d.f) { const q = S && f.ox != null ? Math.min(1, sub) : 1; f.dx = f.ox == null ? f.x : f.ox + (f.x - f.ox) * q; f.dy = f.oy == null ? f.y : f.oy + (f.y - f.oy) * q; f.dz = f.oz == null ? f.z : f.oz + (f.z - f.oz) * q } const tg = d.me.dx + (S ? d.me.face * 22 : 0) - vw() * (S ? .42 : .5), lo = (d.mode === 'vs' ? 0 : d.x0) - 60, hi = (d.mode === 'vs' ? B.VIEW : d.x0 + B.VIEW * (d.go ? 2 : 1)) + 60 - vw(); camX += ((Math.max(lo, Math.min(Math.max(lo, hi), tg))) - camX) * (S ? .12 : 1);
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.save(); if (shake) g.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); BRArt.scene(g, d.stage, camX, W, top, FT, FB, K, g.canvas.width / W); if (S.go && S.wave === S.waves) BRReal.prep(g, S.stage + 1, top, FT, FB, K, g.canvas.width / W);
      const L = []; for (const f of d.f) L.push([f.z, () => { if (f === d.me && S) { g.globalAlpha = .9; el(sx(f.dx), sy(f.dz) + 1.5 * K, 27 * K, 8 * K, null, 2.4, '#7ad0ff'); g.globalAlpha = 1 } fighter(f, t, sx(f.dx), sy(f.dz), K) }]); for (const q2 of d.items) L.push([q2.z, () => item(q2, sx(q2.x), sy(q2.z) + q2.y * K, K)]); for (const p of d.pj) L.push([p.z + .5, () => proj(p, sx(p.x), sy(p.z) + p.y * K, K, t)]);
      L.sort((a, b) => a[0] - b[0]); for (const [, f] of L) f();
      for (const r of rings) { g.globalAlpha = r.t / 10; if (r.flat) el(sx(r.x), sy(r.y), r.r * K * (1.4 - r.t / 14), r.r * K * .4 * (1.4 - r.t / 14), null, 5, r.c); else { at(sx(r.x), sy(r.y), 0, () => { for (let i = 0; i < 8; i++) at(0, 0, i * .785, () => P(r.c, () => { g.moveTo(0, -3); g.lineTo(r.r * K * (1 - r.t / 10) + 6 * K, 0); g.lineTo(0, 3) })) }) } } g.globalAlpha = 1;
      for (const p of parts) { g.globalAlpha = Math.min(1, p.t / 8); ci(sx(p.x), sy(p.y), p.r * K, p.c) } g.globalAlpha = 1;
      if (S && S.go && (t * 2 | 0) % 2) T('GO ▶', W - 20, FT - 24 * K, 28 * Math.min(1.2, K), '#ffe040', 'right', 5);
      g.restore(); if (!S || !A.run) return; marks(S, W); hud(S, W, safe);
      if (msg) { g.globalAlpha = Math.min(1, msg.t * 3); T(msg.s, W / 2, FT - 96 * K, Math.min(34, W / (msg.s.length + 2)), '#fff', 'center', 6); g.globalAlpha = 1 }
      drawCtl(S, W, H) },
    down(x, y, id) { const S = A.S; if (!touch) { if (!lastTouch) return; touch = true } let hit = null, hd = 1.4; for (const b of BTN) { const q = Math.hypot(x - b.x, y - b.y) / b.r; if (q < hd) { hd = q; hit = b } } if (hit) { ptr[id] = hit; bdown(S, hit, 1); return } if (x < W0 * .5) { pad.id = id; pad.ox = x; pad.oy = y; setPad(S, x, y); ptr[id] = 'pad' } },
    move(x, y, id) { const S = A.S; if (!S) return; if (ptr[id] === 'pad') setPad(S, x, y); else if (ptr[id] && ptr[id].k) { const b = ptr[id]; if (Math.hypot(x - b.x, y - b.y) > b.r * 1.5) { const n = BTN.find(q => q.k !== b.k && q.sk == null && Math.hypot(x - q.x, y - q.y) < q.r); if (n) { bdown(S, b, 0); ptr[id] = n; bdown(S, n, 1) } } } },
    up(id) { const S = A.S, p = ptr[id]; delete ptr[id]; if (!S) return; if (p === 'pad') { pad.id = null; pad.ox = CL ? CL.padX : 0; pad.oy = CL ? CL.padY : 0; setPad(S, pad.ox, pad.oy) } else if (p) bdown(S, p, 0) },
    lift() { const S = A.S; for (const k in held) held[k] = 0; for (const k in ptr) delete ptr[k]; pad.id = null; pad.x = pad.y = 0; if (S) for (const k of ['l', 'r', 'u', 'd', 'A', 'J', 'D']) B.press(S.me, k, 0) },
    key(c, d) { const S = A.S; if (!S) return; if (/^Digit[123]$/.test(c)) { if (d) S.me.input.sk = +c[5] - 1; return } const k = KEY[c]; if (!k) return; if ((k === 'l' || k === 'r') && d) { const now = performance.now(); S.me.input.run = S.me.input.runH = now - kt[k] < 280 ? 1 : 0; kt[k] = now } if (k === 'l' || k === 'r') S.me.input.full = 1; if ((k === 'l' || k === 'r') && !d) S.me.input.runH = S.me.input.run = 0; B.press(S.me, k, d) },
    over(S) { if (S.mode === 'vs') return { t: S.win ? '你贏了！' : '被打倒了', d: S.win ? `1 打 ${foesN} 勝利` : `1 打 ${foesN} 落敗`, p: `出手 ${S.me.stats.dmg} 傷害・打倒 ${S.me.stats.ko} 人`, score: null };
      const sc = Math.max(1, S.score), [b, nw] = PGArcade.best('brawl', sc); return { t: `打到 STAGE ${S.stage}-${S.wave}`, d: sc.toLocaleString() + ' 分', p: `${S.me.c.n}・打倒 ${S.me.stats.ko} 人・` + (nw ? '個人新紀錄' : '個人最佳 ' + b.toLocaleString() + ' 分'), score: sc, submit: (v, e) => PGBoard.submit('brawl', v, e) } } });
  // 開始畫面：夜街海報，選到的英雄站前面，旁邊兩個站後面
  function poster(W, H, t) { const wide = W > H * 1.15, ft = H * (wide ? .72 : .36), fb = H * (wide ? 1 : .56), k = ft / 250, cx = W * (wide ? .3 : .5), by = H * (wide ? .95 : .475), s = H * (wide ? .82 : .395) / 122, fr = H * (wide ? 1 : .56);
    g.fillStyle = '#0e0c12'; g.fillRect(0, 0, W, H); BRArt.scene(g, 1, 120, W, 0, ft, fb, k, g.canvas.width / W);
    const o = B.HEROES.filter(h => h !== hero), F0 = (h, f) => ({ ch: h, c: B.CH[h], st: 'stand', t: t * 30 | 0, face: f, y: 0, hp: 1, inv: 0 }), gap = Math.min(W * (wide ? .17 : .33), s * 52);
    [[-1, 1], [1, -1]].forEach(([d, f], i) => BRArt.fighter(g, F0(o[i], f), t + i, cx + d * gap, by - H * .035, s * .7));
    g.fillStyle = 'rgba(14,10,16,.2)'; g.fillRect(0, 0, W, fr); BRArt.fighter(g, F0(hero, 1), t, cx - s * 4, by, s);
    const v = g.createLinearGradient(0, H * .4, 0, H * .58); v.addColorStop(0, '#0e0c1200'); v.addColorStop(1, '#0e0c12'); if (!wide) { g.fillStyle = v; g.fillRect(0, H * .4, W, H * .6) } else { const q = g.createLinearGradient(W * .42, 0, W * .72, 0); q.addColorStop(0, '#0e0c1200'); q.addColorStop(1, '#0e0c12e0'); g.fillStyle = q; g.fillRect(0, 0, W, H) } }
  // ---------- 選角（開始畫面） ----------
  function picker() { const box = document.createElement('div'); box.id = 'pick'; $('#modes').before(box);
    const draw = () => { box.innerHTML = ''; const row = document.createElement('div'); row.className = 'hs'; B.HEROES.forEach(h => { const c = B.CH[h], b = document.createElement('button'), cv = document.createElement('canvas'); cv.width = 176; cv.height = 130; b.className = 'h' + (h === hero ? ' on' : ''); b.setAttribute('aria-label', '選' + c.n); b.append(cv); const nm = document.createElement('b'); nm.textContent = c.n; b.append(nm);
        BRArt.head(cv.getContext('2d'), h, 92, 80, 4.1);
        b.onclick = () => { hero = h; PGArcade.ls.set('brawl.hero', h); J.sfx('tap'); draw() }; row.append(b) }); box.append(row); const ds = document.createElement('div'); ds.className = 'ds'; ds.textContent = B.CH[hero].n + '：' + B.CH[hero].desc; box.append(ds);
      const vs = document.createElement('div'); vs.className = 'vs'; vs.innerHTML = '<span>對戰人數</span>'; for (let n = 1; n <= 3; n++) { const b = document.createElement('button'); b.textContent = '1 打 ' + n; b.className = n === foesN ? 'on' : ''; b.onclick = () => { foesN = n; PGArcade.ls.set('brawl.vs', n); draw() }; vs.append(b) } box.append(vs) }; draw() }
  picker();
  // 圖示：阿弟一拳打飛小弟
  window.__icon = (c, m) => { g = c; g.fillStyle = lin(0, 512, '#3a1a24', '#e0702c'); g.fillRect(0, 0, 512, 512); const k = m ? .8 : 1; at(256, 256, 0, () => { for (let i = 0; i < 16; i += 2) P('rgba(255,255,255,.16)', () => { g.moveTo(60, -70); g.lineTo(60 + cos(i * TAU / 16) * 600, -70 + sin(i * TAU / 16) * 600); g.lineTo(60 + cos((i + 1) * TAU / 16) * 600, -70 + sin((i + 1) * TAU / 16) * 600) });
    const f = (ch, o) => Object.assign({ ch, c: B.CH[ch], t: 4, face: 1, y: 0, hp: 1, inv: 0 }, o); BRArt.fighter(g, f('zei', { st: 'hurt', face: -1 }), 0, 140, 226, 3.5); BRArt.fighter(g, f('feng', { st: 'atk', atk: B.ATK.p1 }), 0, -84, 236, 4.1); P('#fff', () => { for (let i = 0; i < 16; i++) { const r = i % 2 ? 26 : 66, a = i * TAU / 16; g[i ? 'lineTo' : 'moveTo'](70 + cos(a) * r, -108 + sin(a) * r) } g.closePath() }, 9, '#ffb020') }, k, k) }
})();
