/* 海底大胃王：畫面、操作、聲音。規則在 core.js（BF），外殼在 ../pg-arcade.js。 */
(function () {
  'use strict';
  const B = BF, J = window.PGJuice, TAU = Math.PI * 2, F = 'Arial,"PingFang TC","Noto Sans TC",sans-serif', O = '#0c2a44';
  let g, W = 0, H = 0, SF = 0, HUD = 84, pops = [], banner = null, bub = [], down = null, keys = {}, shake = 0;
  // 每一級魚的配色：身體、肚子、條紋、鰭
  const PAL = [['#c8c0a0', '#f0ecd8', '#6a6450', '#a89870'], ['#ffd23a', '#fff4b0', '#e08a10', '#f0a020'], ['#ff5a48', '#ffc0a8', '#a81c20', '#e83a30'], ['#7a8ca0', '#dce6ee', '#4a5a6c', '#5c6e84']], ME = ['#ff8a1e', '#ffe0a0', '#2a5ad8', '#ffb43a'];
  const sfx = (f, d, ty = 'triangle', v = .1, to) => { try { J.tone(f, d, ty, v, 0, to) } catch (e) { } };
  const P = (c, f, w = 0, s = O) => { g.beginPath(); f(); if (c) { g.fillStyle = c; g.fill() } if (w) { g.strokeStyle = s; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke() } };
  const el = (x, y, a, b, c, w, s) => P(c, () => g.ellipse(x, y, Math.max(.1, a), Math.max(.1, b), 0, 0, TAU), w, s);
  const T = (s, x, y, z, c, al = 'center', o = 0, oc = O, it = '') => { g.font = `${it} 900 ${z}px ${F}`; g.textAlign = al; g.textBaseline = 'middle'; if (o) { g.lineWidth = o; g.strokeStyle = oc; g.lineJoin = 'round'; g.strokeText(s, x, y) } g.fillStyle = c; g.fillText(s, x, y) };
  // 魚：中心 (x,y)、半徑 r、朝向 f（1 右 -1 左）；k＝級數（3 是鯊）、me＝自己
  function fish(x, y, r, f, k, t, me, open) {
    const c = me ? ME : PAL[k], w = Math.sin(t * 10) * .18;
    g.save(); g.translate(x, y); g.scale(f, 1); const lw = Math.max(1.2, r * .07);
    if (k === 3 && !me) { // 大鯊：細長、背鰭高
      P(c[3], () => { g.moveTo(-r * .9, 0); g.lineTo(-r * 1.6, -r * (.6 + w)); g.lineTo(-r * 1.4, 0); g.lineTo(-r * 1.6, r * (.5 - w)); g.closePath() }, lw);
      P(c[3], () => { g.moveTo(-r * .2, -r * .3); g.lineTo(r * .05, -r * .85); g.lineTo(r * .3, -r * .3) }, lw);
      P(c[0], () => g.ellipse(0, 0, r * 1.15, r * .42, 0, 0, TAU), lw); P(c[1], () => g.ellipse(r * .15, r * .16, r * .85, r * .2, 0, 0, TAU));
      for (let i = 0; i < 3; i++) P(null, () => { g.moveTo(r * (.42 - i * .1), -r * .15); g.lineTo(r * (.38 - i * .1), r * .1) }, lw * .8);
      el(r * .72, -r * .1, r * .07, r * .07, '#fff'); el(r * .73, -r * .1, r * .035, r * .05, O);
      P(open ? '#5a1020' : null, () => { g.moveTo(r * 1.1, r * .1); g.quadraticCurveTo(r * .8, r * (open ? .4 : .2), r * .55, r * .14) }, lw); if (open) for (let i = 0; i < 4; i++) P('#fff', () => { g.moveTo(r * (.62 + i * .11), r * .17); g.lineTo(r * (.67 + i * .11), r * .27); g.lineTo(r * (.72 + i * .11), r * .17) })
      g.restore(); return
    }
    P(c[3], () => { g.moveTo(-r * .7, 0); g.quadraticCurveTo(-r * 1.15, -r * (.8 + w), -r * 1.35, -r * (.75 + w)); g.quadraticCurveTo(-r * 1.1, 0, -r * 1.35, r * (.75 - w)); g.quadraticCurveTo(-r * 1.15, r * (.8 - w), -r * .7, 0) }, lw);
    P(c[3], () => { g.moveTo(-r * .45, -r * .55); g.quadraticCurveTo(-r * .1, -r * 1.15, r * .35, -r * .6) }, lw);
    const q = g.createLinearGradient(0, -r * .7, 0, r * .7); q.addColorStop(0, c[0]); q.addColorStop(.62, c[0]); q.addColorStop(1, c[1]);
    P(q, () => g.ellipse(0, 0, r, r * (me ? .78 : .62), 0, 0, TAU), lw);
    g.save(); g.beginPath(); g.ellipse(0, 0, r, r * (me ? .78 : .62), 0, 0, TAU); g.clip(); for (let i = 0; i < (me ? 3 : 2); i++) { g.fillStyle = c[2]; g.globalAlpha = .8; g.beginPath(); g.ellipse(-r * .55 + i * r * .42, 0, r * .1, r, 0, 0, TAU); g.fill() } g.restore(); g.globalAlpha = 1;
    P(c[3], () => { g.moveTo(-r * .05, r * .2); g.quadraticCurveTo(-r * .3, r * (.5 + w), -r * .45, r * .35) }, lw);
    el(r * .52, -r * .16, r * .2, r * .2, '#fff', lw * .7); el(r * .58, -r * .14, r * .1, r * .12, O); el(r * .6, -r * .19, r * .035, r * .035, '#fff');
    if (open) el(r * .9, r * .2, r * .16, r * .2, '#5a1020', lw * .8); else P(null, () => { g.moveTo(r * .98, r * .14); g.quadraticCurveTo(r * .85, r * .26, r * .7, r * .2) }, lw * .9);
    g.restore();
  }
  function sea(t) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#3ab4e8'); q.addColorStop(.45, '#1a78c0'); q.addColorStop(1, '#0c3c78'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    g.save(); g.globalAlpha = .1; g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { const x = (i * .23 + .05) * W + Math.sin(t * .3 + i) * 20; g.beginPath(); g.moveTo(x, HUD); g.lineTo(x + 40, HUD); g.lineTo(x + 160, H); g.lineTo(x + 60, H); g.fill() } g.restore();
    g.fillStyle = '#16508e'; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 30; x += 30) g.lineTo(x, H - 40 - Math.sin(x * .013) * 22 - Math.sin(x * .041) * 10); g.lineTo(W, H); g.fill();
    for (let i = 0; i < W / 70; i++) { const x = i * 70 + 20, hh = 40 + (i * 37 % 50); g.strokeStyle = i % 3 ? '#2ea860' : '#3cc070'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + Math.sin(t * 1.5 + i) * 12, H - hh * .6, x + Math.sin(t * 1.5 + i + 1) * 16, H - hh); g.stroke() }
    for (let i = 0; i < W / 160; i++) { const x = i * 160 + 90; el(x, H - 18, 34, 16, i % 2 ? '#e86a8a' : '#f09a3a', 2, '#7a2a40'); el(x - 10, H - 26, 8, 5, 'rgba(255,255,255,.35)') }
    if (bub.length < 24) bub.push({ x: Math.random() * W, y: H + 10, r: 1.5 + Math.random() * 4, v: 30 + Math.random() * 40 });
    for (const b of bub) { b.y -= b.v / 60; b.x += Math.sin(b.y * .05) * .3; el(b.x, b.y, b.r, b.r, 'rgba(255,255,255,.12)', 1, 'rgba(255,255,255,.55)') } bub = bub.filter(b => b.y > HUD);
  }
  // 上方介面：照原作，左＝可吃魚三格＋成長條，右＝分數、倍數、能量、命
  function hud(s, t) {
    const y0 = SF, wide = W >= 560;
    const q = g.createLinearGradient(0, 0, 0, HUD); q.addColorStop(0, '#5ac8c0'); q.addColorStop(1, '#2a9a98'); g.fillStyle = q; g.fillRect(0, 0, W, HUD); g.fillStyle = O; g.fillRect(0, HUD - 3, W, 3);
    const lx = 10, rowA = y0 + 26, rowB = y0 + 62;
    for (let k = 0; k < 3; k++) { const x = lx + 26 + k * 50, ok = s ? k <= s.tier : k === 0; if (!ok) { el(x, rowA, 22, 15, 'rgba(255,255,255,.25)', 2, 'rgba(255,255,255,.6)'); g.globalAlpha = .45 } fish(x, rowA, k ? 13 : 10, 1, k, t, false); g.globalAlpha = 1 }
    const gx = lx, gw = Math.min(wide ? W * .42 : W - 150, 360), gh = 10, by = rowB - gh / 2; T('成長', gx, rowB - 15, 11, '#fff', 'left', 3);
    g.fillStyle = O; g.fillRect(gx, by, gw, gh); if (s) { g.fillStyle = '#ffe23a'; g.fillRect(gx + 2, by + 2, (gw - 4) * s.g / B.goal(s.lv), gh - 4); for (const m of B.mark(s.lv)) { const x = gx + gw * m / B.goal(s.lv); P('#d8201c', () => { g.moveTo(x, by + gh - 1); g.lineTo(x - 6, by + gh + 8); g.lineTo(x + 6, by + gh + 8); g.closePath() }, 1.2) } }
    const rx = W - 10, sw = Math.min(150, W * .38), sx = rx - sw - 44, sy = rowB - 13;
    P(O, () => g.roundRect(sx, sy, sw, 26, 6)); T(s ? s.score.toLocaleString() : '0', sx + sw - 8, rowB, 18, '#fff', 'right');
    const m = s ? s.mult : 1; T(m + 'X', rx - 20, rowB, 24, m > 1 ? '#3cff4a' : '#fff', 'center', 4, O, 'italic');
    // 第一排右邊留給暫停／音量鈕：命數、能量條放在分數框左邊（窄畫面放成長條下方）
    const ax = wide ? sx - 120 : sx + sw - 110, ay = wide ? rowB : rowB + 22; if (s) { const p = s.p, k = 1 - p.dcd / B.DCD; g.fillStyle = O; g.fillRect(ax, ay - 3, 64, 6); g.fillStyle = k >= 1 ? '#ff4a3a' : '#a83a3a'; g.fillRect(ax + 1, ay - 2, 62 * k, 4) }
    if (wide) T('衝刺', ax - 4, ay, 11, '#fff', 'right', 3); fish(ax + 84, ay, 7, 1, 0, 0, true); T('×' + (s ? s.lives : 3), ax + 96, ay, 14, '#fff', 'left', 3);
    if (!s) return; const n = Math.min(6, s.chain % 6 + (s.chain >= 6 && s.chain % 6 === 0 ? 6 : 0)), L = 'FRENZY!', fx = W / 2 - 66, fy = HUD + 22;
    if (s.chain) for (let i = 0; i < 7; i++) T(L[i], fx + i * 20, fy, 24, i < (s.mult > 1 && s.chain % 6 === 0 ? 7 : n) || s.mult === 3 ? '#ff3a2a' : 'rgba(120,255,140,.55)', 'center', 4, O, 'italic');
    if (s.mult === 3) T('DOUBLE', W / 2, fy + 24, 15, '#ffe23a', 'center', 4, O, 'italic');
  }
  function draw(gg, w, h, s, t, safe) {
    g = gg; W = w; H = h; SF = safe; HUD = safe + (w >= 560 ? 78 : 98); sea(t);
    if (!s) { [[.2, .6, 0, 1], [.75, .72, 1, -1], [.45, .82, 2, 1]].forEach(([a, b, k, f]) => fish(a * w + Math.sin(t + k) * 20, b * h, B.FR[k] * 1.4, f, k, t)); fish(w * .55, h * .62, 28, -1, 0, t, true); return }
    if (s.w !== w || s.h !== h || s.top !== HUD) B.resize(s, w, h, HUD);
    g.save(); if (shake > 0) { shake -= 1 / 60; g.translate((Math.random() - .5) * 8, (Math.random() - .5) * 8) }
    for (const hz of s.haz) { if (hz.k === 'jelly') { const x = hz.x, y = hz.y, p = Math.sin(hz.ph) * .12; g.globalAlpha = .85; P('rgba(240,150,230,.8)', () => { g.ellipse(x, y, 16 * (1 + p), 12 * (1 - p), 0, Math.PI, 0) }, 1.5, '#a83a98'); for (let i = 0; i < 5; i++) { g.strokeStyle = 'rgba(240,160,230,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 12 + i * 6, y); g.quadraticCurveTo(x - 12 + i * 6 + Math.sin(hz.ph + i) * 5, y + 12, x - 12 + i * 6, y + 24); g.stroke() } g.globalAlpha = 1 } else { const x = hz.x, y = hz.y; for (let i = 0; i < 8; i++) { const a = i * TAU / 8; P(null, () => { g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 19, y + Math.sin(a) * 19) }, 3, '#222') } el(x, y, 14, 14, '#3a3a44', 2, '#111'); el(x - 4, y - 5, 4, 3, 'rgba(255,255,255,.4)'); el(x, y - 15, 2, 6, '#e8302a'); g.strokeStyle = '#555'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y - 20); g.lineTo(x, y - 60); g.stroke() } }
    const p = s.p, pr = B.PR[s.tier];
    for (const f of s.fish) { const near = !B.edible(s, f) && Math.hypot(f.x - p.x, f.y - p.y) < f.r * 2.4 + pr; fish(f.x, f.y, f.r, f.vx >= 0 ? 1 : -1, f.k, t + f.ph, false, near) }
    if (!(p.inv > 0 && Math.floor(t * 10) % 2)) { if (p.stun > 0) { g.globalAlpha = .7 } fish(p.x, p.y, pr, p.face, 0, t * (p.dash > 0 ? 2 : 1), true, s.fish.some(f => B.edible(s, f) && Math.hypot(f.x - p.x, f.y - p.y) < pr * 2.2)); g.globalAlpha = 1; if (p.stun > 0) for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; T('⚡', p.x + Math.cos(a) * pr, p.y - pr * .9 + Math.sin(a) * 6, 14, '#ffe23a') } }
    if (p.dash > 0) for (let i = 1; i < 4; i++) el(p.x - p.face * pr * (1 + i * .5), p.y, 3, 2, 'rgba(255,255,255,.6)');
    for (const e of s.ev) {
      if (e.k === 'eat') { pops.push({ x: e.x, y: e.y, s: '+' + e.pts, t: 0 }); if (Math.random() < .25) pops.push({ x: e.x, y: e.y - 22, s: ['好吃！', '啊嗚！', '讚！'][Math.random() * 3 | 0], t: 0, big: 1 }); sfx(300 + e.fk * 60, .07, 'square', .07, 600) }
      if (e.k === 'grow') { banner = { s: '變大了！', t: 1.2 }; J.sfx('good') } if (e.k === 'frenzy') { banner = { s: e.m === 3 ? 'DOUBLE FRENZY!' : 'FRENZY!', t: 1 }; sfx(700, .2, 'triangle', .1, 1200) }
      if (e.k === 'clear') { banner = { s: '過關！', t: 2 }; J.sfx('win') } if (e.k === 'level') banner = { s: `第 ${e.lv} 關`, t: 1.4 }
      if (e.k === 'die') { shake = .3; sfx(180, .35, 'sawtooth', .1, 60); J.buzz([40, 30, 60]) } if (e.k === 'zap') { sfx(900, .25, 'square', .06, 200); J.buzz(30) } if (e.k === 'boom') { pops.push({ x: e.x, y: e.y, s: '轟！', t: 0, big: 1 }); shake = .4 } if (e.k === 'dash') sfx(500, .1, 'sine', .08, 900)
    }
    s.ev = []; pops = pops.filter(q => (q.t += 1 / 60) < .9);
    for (const q of pops) { g.globalAlpha = 1 - q.t / .9; T(q.s, q.x, q.y - q.t * 40, q.big ? 18 : 15, q.big ? '#ffe23a' : '#fff', 'center', 3.5, O, 'italic') } g.globalAlpha = 1;
    g.restore(); if (A.run) hud(s, t);
    if (banner && (banner.t -= 1 / 60) > 0) { g.globalAlpha = Math.min(1, banner.t * 2); T(banner.s, W / 2, H * .45, Math.min(46, W / 9), '#ffe23a', 'center', 7, O, 'italic'); g.globalAlpha = 1 }
  }
  const A = PGArcade({
    id: 'bigfish',
    start() { pops = []; banner = null; shake = 0; down = null; return B.newGame({ seed: Math.random() * 1e9 | 0, w: innerWidth, h: innerHeight, top: HUD }) },
    tick(dt, s) { if (keys.x || keys.y) B.point(s, s.p.x + keys.x * 90, s.p.y + keys.y * 90); B.step(s, dt); if (s.over) A.end(1.4) },
    draw,
    down(x, y, id) { const s = A.S; if (!s || down) return; down = { id, x, y, t: performance.now(), m: 0 }; B.point(s, x, y) },
    move(x, y, id) { const s = A.S; if (!s || !down || down.id !== id) return; down.m = Math.max(down.m, Math.hypot(x - down.x, y - down.y)); B.point(s, x, y) },
    up(id) { const s = A.S; if (!down || down.id !== id) return; if (s && performance.now() - down.t < 220 && down.m < 14) B.dash(s); down = null },
    key(c, on) { const v = on ? 1 : 0; if (c === 'ArrowLeft') keys.l = v; if (c === 'ArrowRight') keys.r = v; if (c === 'ArrowUp') keys.u = v; if (c === 'ArrowDown') keys.d = v; keys.x = (keys.r || 0) - (keys.l || 0); keys.y = (keys.d || 0) - (keys.u || 0); if (on && c === 'Space' && A.S) B.dash(A.S) },
    lift() { down = null; keys = {} },
    over(s) { const [b, nw] = PGArcade.best('bigfish', s.score); return { t: '魚生結束', d: s.score.toLocaleString() + ' 分', p: `打到第 ${s.lv} 關・吃了 ${s.eaten} 隻・` + (nw ? '個人新紀錄' : `個人最佳 ${b.toLocaleString()} 分`), score: s.score || null, submit: (v, e) => PGBoard.submit('bigfish', v, e) } }
  });
  window.__icon = (c, m) => { g = c; const q = c.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#3ab4e8'); q.addColorStop(1, '#0c3c78'); c.fillStyle = q; c.fillRect(0, 0, 512, 512); const z = m ? .78 : 1; fish(150, 330, 46 * z, -1, 0, 0, false); fish(300, 250, 130 * z, -1, 0, 0, true, true) };
})();
