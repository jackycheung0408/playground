/* 胖胖打排球：畫面、操作、聲音。規則在 core.js（VB），外殼在 ../pg-arcade.js。 */
(function () {
  'use strict';
  const V = VB, J = window.PGJuice, sin = Math.sin, cos = Math.cos, TAU = 6.2832, O = '#1c1a2c', F = 'Arial,"PingFang TC","Noto Sans TC",sans-serif', W = V.W, H = V.H, GY = V.PY + V.PH;
  let g, parts = [], trail = [], star = null, ptr = new Map(), kb = {}, btn = [], shake = 0, acc = 0, sq = [0, 0];
  const P = (c, f, w = 1.5, s = O) => { g.beginPath(); f(); if (c) { g.fillStyle = c; g.fill() } if (w) { g.strokeStyle = s; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke() } };
  const el = (x, y, a, b, c, w, r = 0) => P(c, () => g.ellipse(x, y, a, b, r, 0, TAU), w), ln = (c, w, ...p) => P(null, () => { for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]) }, w, c), po = (c, p, w) => P(c, () => { for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); g.closePath() }, w), bx = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h) };
  const lin = (a, b, ...c) => { const q = g.createLinearGradient(0, a, 0, b); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q }, rad = (x, y, r, ...c) => { const q = g.createRadialGradient(x - r * .3, y - r * .4, r * .05, x, y, r * 1.15); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q }, at = (x, y, r, f, sx = 1, sy = sx) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(sx, sy); f(); g.restore() };
  const T = (s, x, y, z, c, al = 'center', it = '', o = 0, oc = O) => { g.font = `${it} 900 ${z}px ${F}`; g.textAlign = al; g.textBaseline = 'middle'; if (o) { g.lineWidth = o; g.strokeStyle = oc; g.lineJoin = 'round'; g.strokeText(s, x, y) } g.fillStyle = c; g.fillText(s, x, y) };
  // 胖胖：0 胖柴、1 胖貓；面向右畫，右邊的鏡射
  const C = [['#ffe6a8', '#f4b04a', '#c47420', '#fff6e0'], ['#f4f6fc', '#b4bccc', '#747e94', '#ffffff']];
  function fatty(p, t, mood) {
    const c = C[p.i], dog = !p.i, run = !p.air && Math.abs(p.vx) > 1, b = run ? Math.abs(sin(t * 14)) * 3 : sin(t * 3 + p.i) * .7, q = sq[p.i], S = p.smash > 0 || p.cool > .25;
    at(p.x, p.y + 27, 0, () => {
      const L = run ? sin(t * 14) * 7 : p.air ? 5 : 0; for (const s of [-1, 1]) el(s * 11 + (p.air ? -4 : s * L * .5), -3 + (p.air ? 3 : -Math.max(0, s * L) * .5), 8, 5, c[2], 1.6);
      at(-20, -20 - b, dog ? sin(t * 9) * .15 : sin(t * 4) * .3, () => { if (dog) P(c[1], () => { g.moveTo(3, 7); g.bezierCurveTo(-17, 6, -15, -16, -3, -13); g.bezierCurveTo(5, -10, -3, -5, -4, -5); g.bezierCurveTo(-5, 0, 0, 1, 5, 0) }); else { P(null, () => { g.moveTo(3, 6); g.bezierCurveTo(-18, 6, -8, -10, -17, -17) }, 8, O); P(null, () => { g.moveTo(3, 6); g.bezierCurveTo(-18, 6, -8, -10, -17, -17) }, 5, c[1]) } });
      at(0, -b, S ? .3 : p.air ? -.12 : 0, () => {
        for (const s of [-1, 1]) { const X = s * 13 + 1; po(c[1], dog ? [X - 8, -44, X + s * 3, -61, X + 8, -44] : [X - 8, -43, X + s * 4, -60, X + 8, -43], 1.6); po(dog ? '#fff0d0' : '#ffb8c4', [X - 4, -45, X + s * 2.4, -55, X + 4, -45], 0) }
        el(0, -26, 26.5, 25, rad(0, -26, 27, ...c.slice(0, 3)), 1.8); el(5, -15, 16, 12.5, c[3], 0); if (dog) for (const s of [-1, 1]) el(7 + s * 11, -27, 7.4, 5.4, c[3], 0); else for (const k of [-6, 0, 6]) ln(c[2], 2.6, k, -50, k * .8, -43);
        const up = S || p.air; for (const s of [-1, 1]) { const ax = s * 21 + 2, hx = S ? (s > 0 ? 32 : -10) : ax + s * (up ? 7 : 2), hy = S ? (s > 0 ? -34 : -52) : up ? -40 : -13; ln(O, 11, ax * .8, -23, hx, hy); ln(c[1], 7.6, ax * .8, -23, hx, hy); el(hx, hy, 5, 5, c[3], 1.4) }
        const E = [[-1, -1], [15, 1]]; if (mood === 'win') for (const [x] of E) P(null, () => g.arc(x, -31, 4, Math.PI, 0), 2.2); else if (mood === 'lose') for (const [x, s] of E) { ln(O, 2.2, x - 3, -34 - s, x + 3, -32 + s, x - 3 * 0, -30); el(x + s * 2, -22 + (t * 14 % 8), 2, 3, '#6ac8ff', .8) } else for (const [x, s] of E) { el(x, -31, 3, S ? 3 : 4, O, 0); el(x + 1, -32.6, 1.2, 1.3, '#fff', 0); if (S) ln(O, 2.4, x - 5, -38 + (s < 0 ? -1 : 3), x + 5, -38 + (s < 0 ? 3 : -1)) }
        el(7, -25, 3, 2.2, dog ? O : '#f08098', dog ? 0 : 1); if (S || mood === 'win') P('#a02c3c', () => { g.moveTo(0, -21); g.quadraticCurveTo(7, -19, 14, -21); g.quadraticCurveTo(12, -11, 7, -11); g.quadraticCurveTo(2, -11, 0, -21) }, 1.4); else if (mood === 'lose') P(null, () => g.arc(7, -15, 4, 3.5, 5.9), 1.8); else P(null, () => { g.moveTo(1, -21); g.quadraticCurveTo(4, -17.6, 7, -21); g.quadraticCurveTo(10, -17.6, 13, -21) }, 1.6); if (!dog) for (const s of [-1, 1]) for (const k of [0, 3.4]) ln('#5a6074', 1, 7 + s * 9, -22 + k, 7 + s * 19, -23.6 + k * 1.7); el(-7, -23, 3.6, 2.2, 'rgba(255,110,110,.5)', 0); el(21, -23, 2.8, 2.2, 'rgba(255,110,110,.5)', 0)
      })
    }, (p.i ? -1 : 1) * (1 + q * .16), 1 - q * .2);
  }
  function ball(x, y, a, r, ghost) { if (ghost) { g.globalAlpha = ghost * .5; el(x, y, r, r, ghost > .5 ? '#5a6aff' : '#a04cff', 0); g.globalAlpha = 1; return } at(x, y, a, () => { el(0, 0, r, r, '#fffdf4', 1.8); const c = ['#ff5a4a', '#fffdf4', '#ffc82a', '#fffdf4', '#3a8cf0', '#fffdf4']; for (let i = 0; i < 6; i++) P(c[i], () => { const p = i * TAU / 6, q = p + TAU / 6; g.moveTo(0, 0); g.quadraticCurveTo(cos(p + .5) * r * .6, sin(p + .5) * r * .6, cos(p) * r, sin(p) * r); g.arc(0, 0, r, p, q); g.quadraticCurveTo(cos(q + .5) * r * .6, sin(q + .5) * r * .6, 0, 0) }, .8); el(0, 0, r * .2, r * .2, '#fffdf4', 1) }); g.globalAlpha = .6; el(x - r * .35, y - r * .45, r * .26, r * .16, '#fff', 0, -.6); g.globalAlpha = 1 }
  // 場地照原作構圖：深藍天＋灰雲、地平線白雲帶與綠山、紅褐帶、沙地上一圈白線、中間細柱網
  const CL = Array.from({ length: 10 }, (_, i) => ({ x: (i * 97) % 432, y: 14 + (i * 53) % 150, v: 1 + (i % 2), z: .8 + (i % 3) * .2 }));
  function field(t, L, Rr, up, dn) {
    bx(lin(-40, 200, '#2c48b0', '#3c64c8', '#5c88dc'), L, -up, Rr - L, 230 + up);
    for (const c of CL) { const w = Rr - L + 120, x = L - 60 + (((c.x + t * c.v * 25) - L + 60) % w + w) % w, z = c.z; for (const [a, b, r] of [[-16, 4, 10], [-4, -3, 13], [10, 1, 11], [21, 5, 8]]) el(x + a * z, y0(c) + b * z + 1.5, r * z, r * z * .7, '#6c7898', 0); for (const [a, b, r] of [[-16, 4, 10], [-4, -3, 13], [10, 1, 11], [21, 5, 8]]) el(x + a * z, y0(c) + b * z, r * z, r * z * .7, '#d4dae8', 0) }
    P('#eef4ff', () => { g.moveTo(L, 232); for (let x = L; x <= Rr + 10; x += 10) g.lineTo(x, 196 - Math.abs(sin(x * .021)) * 12 - sin(x * .07) * 3); g.lineTo(Rr, 232) }, 0);
    P('#3c9a3c', () => { g.moveTo(L, 250); for (let x = L; x <= Rr + 8; x += 8) g.lineTo(x, 228 - Math.max(0, sin((x - 40) * .011)) * 22 - sin(x * .05) * 2); g.lineTo(Rr, 250) }, 0);
    bx('#a8443a', L, 247, Rr - L, 10); bx('#c86a5a', L, 247, Rr - L, 2.5); bx('#d8c4b4', L, 257, Rr - L, 6); bx(lin(263, 304, '#fbe8a0', '#f2d47c'), L, 263, Rr - L, 41 + dn);
    for (let i = 0; i < 120; i++) bx(i % 3 ? '#e8bc60' : '#fff6c8', L + (i * 97.3) % (Rr - L), 266 + (i * 53.7) % (36 + dn), 2.4, 1.4);
    g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.strokeRect(8, 264, W - 16, 14);
  }
  const y0 = c => c.y;
  function post() { const x = V.NET; bx(O, x - 3.6, V.NTOP, 7.2, GY - V.NTOP); bx('#c8786a', x - 2.2, V.NTOP, 4.4, GY - V.NTOP); bx('#f0b0a0', x - 2.2, V.NTOP, 1.4, GY - V.NTOP); el(x, V.NTOP, 5, 5, '#fff4e0', 1.6); el(x, V.NTOP, 1.8, 1.8, '#c8483c', 0) }
  const tn = (...a) => J.tone(...a);
  function fx(s) { for (const e of s.ev) switch (e.k) {
    case 'jump': tn(300, .1, 'square', .04, 0, 560); break; case 'swing': tn(620, .07, 'triangle', .05, 0, 300); break; case 'dive': tn(240, .12, 'triangle', .05, 0, 420); break; case 'land': tn(140, .06, 'square', .04); break;
    case 'hit': tn(420, .07, 'square', .07, 0, 520); sq[e.i] = 1; break; case 'wall': tn(220, .04, 'square', .03); break; case 'net': tn(170, .07, 'square', .05); break; case 'bounce': tn(180, .05, 'square', .04); break;
    case 'smash': tn(880, .16, 'sawtooth', .1, 0, 180); tn(120, .14, 'square', .1); J.buzz(26); star = { x: e.x, y: e.y, t: .3 }; shake = .16; sq[e.i] = 1; break;
    case 'point': { const me = e.w === 0; for (let i = 0; i < 18; i++) parts.push({ x: e.x, y: GY, vx: (Math.random() - .5) * 220, vy: -Math.random() * 180, t: .9, c: i % 2 ? '#fff6c8' : '#e8bc60', r: 2 + Math.random() * 3 }); if (me || s.m === '2p') J.sfx('coin'); else tn(260, .3, 'square', .07, 0, 110); J.buzz(18); break }
    case 'over': J.sfx(s.m !== 'free' && s.sc[0] < s.sc[1] && s.m !== '2p' ? 'bad' : 'win') } }
  // 操作：原作是方向鍵＋一顆殺球鍵（上＝跳）。觸控：左邊一塊八方向圓盤（往上滑＝跳、斜上＝邊跑邊跳、往下＝下扣），右邊「殺」大鈕＋「跳」小鈕（按著跳也算「上」，可以往上殺）
  function layout(w, h, two, land) {
    const q = [], m = 12; if (!two) { const r = land ? 52 : Math.min(62, w * .17), y = h - r - (land ? 14 : Math.max(18, Math.min(60, (h - 60 - w * H / W) * .22))), S = land ? 40 : Math.min(46, w * .125);
      q.push({ i: 0, k: 'pad', x: m + r + 4, y, r }, { i: 0, k: 'hit', x: w - m - S, y: y + r - S, r: S }, { i: 0, k: 'up', x: w - m - S * 2.9, y: y - r * .55, r: S * .72 }) }
    else for (const i of [0, 1]) { const r = land ? 44 : Math.min(46, w * .12), S = r * .72, y = h - r - (land ? 10 : 22), px = m + r, hx = land ? px + r + S + 14 : px + r * .2, hy = land ? y + r - S : y - r - S - 10, f = x => i ? w - x : x; q.push({ i, k: 'pad', x: f(px), y, r }, { i, k: 'hit', x: f(hx), y: hy, r: S }) }
    return q }
  const near = (x, y) => { let b = null, d = 1e9; for (const k of btn) { const q = Math.hypot(k.x - x, k.y - y) / k.r; if (q < d) { d = q; b = k } } return d < 1.5 ? b : null };
  const padDir = (k, x, y) => { const dx = (x - k.x) / k.r, dy = (y - k.y) / k.r; return { x: Math.abs(dx) > .3 ? Math.sign(dx) : 0, y: Math.abs(dy) > .38 ? Math.sign(dy) : 0 } };
  function input(i) { const two = A.S && A.S.m === '2p', K = c => !!kb[c]; let x, y;
    if (i) { x = K('ArrowRight') - K('ArrowLeft'); y = K('ArrowDown') - K('ArrowUp') }
    else { x = (K('KeyD') || K('KeyG') || (!two && K('ArrowRight'))) - (K('KeyA') || (!two && K('ArrowLeft'))); y = (K('KeyS') || K('KeyV') || (!two && K('ArrowDown'))) - (K('KeyW') || K('KeyR') || (!two && K('ArrowUp'))) }
    for (const p of ptr.values()) { if (p.b.i !== i) continue; if (p.b.k === 'pad') { const d = padDir(p.b, p.x, p.y); x = d.x || x; y = d.y || y } else if (p.b.k === 'up') y = -1 }
    const o = { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)), hit: hit[i] }; hit[i] = 0; return o }
  const lerp = (a, b, k) => a + (b - a) * k;
  function draw(q, VW, VH, s, t, safe) {
    g = q; const d = s || demo, port = VH > VW * .95, hud = port ? 44 : 0, K = port ? VW / W : Math.min(VW / W, (VH - safe) / H), X = (VW - W * K) / 2, Y = port ? safe + hud + Math.min(60, Math.max(0, (VH - safe - hud - H * K - 250) * .4)) : VH - H * K, two = d.m === '2p';
    if (!s) { demoAcc += 1 / 60; while (demoAcc > demo.fdt) { demoAcc -= demo.fdt; V.step(demo, [V.ai(demo, 0, .8), V.ai(demo, 1, .8)]); if (demo.over || demo.ph === 'end') { demo.sc = [0, 0]; demo.over = false; demo.ph = 'fade'; demo.pf = 0 } } }
    const k = s ? Math.min(1, acc / d.fdt) : Math.min(1, demoAcc / d.fdt);
    g.save(); g.translate(X, Y); g.scale(K, K); if (shake > 0) g.translate((Math.random() - .5) * 6, (Math.random() - .5) * 6); field(t, -X / K - 6, W + X / K + 6, Y / K + 6, (VH - Y) / K - H + 6); post();
    for (const p of d.p) { const x = lerp(p.px, p.x, k), y = lerp(p.py, p.y, k), feet = y + V.PH, air = p.st >= 1 && p.st <= 3 || y < V.PY - 1, mood = p.st === 5 ? 'win' : p.st === 6 ? 'lose' : '';
      g.globalAlpha = .28; el(x, GY + 2, 26 - (V.PY - y) * .08, 4.6, '#5a3a18', 0); g.globalAlpha = 1;
      const rot = p.st === 3 ? (p.i ? -1 : 1) * 1.1 : p.st === 4 ? (p.dx > 0 ? 1.45 : -1.45) : 0, oy = p.st === 4 ? -8 : 0;
      at(x, feet + oy, rot, () => fatty({ i: p.i, x: 0, y: -27, air, vx: p.st === 0 && Math.abs(p.x - p.px) > 1 ? 6 : 0, smash: p.st === 2 ? 1 : 0, cool: 0 }, t, mood), 1.19) }
    const b = d.b, bxp = lerp(b.px, b.x, k), byp = lerp(b.py, b.y, k); g.globalAlpha = .25; el(bxp, GY + 2, 16 - (V.BY - byp) * .02, 3.6, '#5a3a18', 0); g.globalAlpha = 1;
    trail.forEach((q, i) => ball(q[0], q[1], 0, V.BR * (.6 + i * .06), (i + 1) / trail.length)); ball(bxp, byp, b.spin, V.BR);
    if (star) at(star.x, star.y, star.t * 3, () => { const r = 36 * (1.2 - star.t); for (const [c, k] of [['#ff9a1e', 1.25], ['#fff27a', .85], ['#fff', .4]]) P(c, () => { for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, l = r * k * (i % 2 ? .5 : 1); g[i ? 'lineTo' : 'moveTo'](cos(a) * l, sin(a) * l) } g.closePath() }, 0) });
    for (const p of parts) { g.globalAlpha = Math.min(1, p.t * 3); el(p.x, p.y, p.r, p.r * .8, p.c, 0) } g.globalAlpha = 1;
    // 淡出／淡入：原作得分後慢動作→變黑→READY 閃爍→亮回來
    const fade = d.ph === 'fade' ? (d.pf + k) / 5 : d.ph === 'ready' ? 1 - (d.pf + k) / 30 : 0; if (fade > 0) { g.globalAlpha = Math.min(1, fade); bx('#000', -X / K - 6, -Y / K - 6, W + 2 * X / K + 12, VH / K + 12); g.globalAlpha = 1 }
    if (s || true) { T(d.sc[0], 40, 28, 40, '#ff2a1a', 'center', 'italic', 6, '#4a0a0a'); T(d.sc[1], W - 40, 28, 40, '#ff2a1a', 'center', 'italic', 6, '#4a0a0a') }
    if (s) { if (s.m === 'free') T(`還能掉 ${Math.max(0, 5 - s.sc[1])} 球`, W - 40, 56, 10, '#fff', 'center', '', 3);
      if (s.ph === 'ready' && Math.floor(s.pf / 5) % 2 === 0) T('READY', W / 2, 50, 26, '#ffe03a', 'center', 'italic', 6);
      if (s.ph === 'start') { const a = Math.min(1, s.pf / 8); g.globalAlpha = a; T('比賽開始！', W / 2, 110, 34, '#fff', 'center', 'italic', 8, '#c8281c'); g.globalAlpha = 1 }
      if (s.ph === 'end') { const w = s.sc[0] > s.sc[1] ? 0 : 1; T(s.m === '2p' ? (w ? '右邊勝利' : '左邊勝利') : s.m === 'free' ? '比賽結束' : w ? '輸了…' : '勝利！', W / 2, 110, 34, '#ffe03a', 'center', 'italic', 8, '#c8281c') } }
    g.restore(); if (!s) return;
    btn = layout(VW, VH, two, !port); const held = new Set([...ptr.values()].map(p => p.b));
    for (const b of btn) { const on = held.has(b) || b.hot > t, pl = s.p[b.i]; g.globalAlpha = on ? .95 : port ? .85 : .5;
      if (b.k === 'pad') { el(b.x, b.y + 3, b.r, b.r, 'rgba(0,0,0,.35)', 0); el(b.x, b.y, b.r, b.r, '#fff6d8', 3); const z = b.r * .2; for (const [ax, ay] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) { const cx = b.x + ax * b.r * .66, cy = b.y + ay * b.r * .66; po(O, [cx + ax * z, cy + ay * z, cx - ax * z * .6 - ay * z, cy - ay * z * .6 - ax * z, cx - ax * z * .6 + ay * z, cy - ay * z * .6 + ax * z], 0) }
        T('跳', b.x, b.y - b.r * .38, b.r * .2, O); let kx = b.x, ky = b.y; for (const p of ptr.values()) if (p.b === b) { const dd = padDir(b, p.x, p.y); kx += dd.x * b.r * .4; ky += dd.y * b.r * .4 } el(kx, ky, b.r * .3, b.r * .3, on ? '#ffe03a' : '#ffd060', 2.4) }
      else { el(b.x, b.y + 3, b.r, b.r, 'rgba(0,0,0,.35)', 0); el(b.x, b.y, b.r, b.r, b.k === 'hit' ? (on ? '#ffe03a' : '#ff5a3a') : on ? '#ffe03a' : '#ffb02a', 3); T(b.k === 'hit' ? (pl.st === 0 ? '撲' : '殺') : '跳', b.x, b.y + 1, b.r * .8, b.k === 'hit' ? '#fff' : O, 'center', '', b.k === 'hit' ? 4 : 0) } }
    g.globalAlpha = 1;
  }
  let demoAcc = 0; const demo = V.newGame({ seed: 4, m: '15' }); demo.ph = 'play'; const hit = [0, 0], act = i => { hit[i] = 1; const k = btn.find(b => b.i === i && b.k === 'hit'); if (k) k.hot = A.T + .12 };
  const A = PGArcade({ id: 'volley', start(o) { parts = []; trail = []; star = null; ptr.clear(); kb = {}; acc = 0; hit[0] = hit[1] = 0; return V.newGame({ seed: Math.random() * 1e9 | 0, m: o.m }) },
    tick(dt, s) { acc += dt; while (acc >= s.fdt && !s.over) { acc -= s.fdt; const a = input(0), b = s.m === '2p' ? input(1) : V.ai(s, 1, V.level(s)); V.step(s, [a, b]); fx(s); if (s.b.hot > 0) { trail.push([s.b.x, s.b.y]); if (trail.length > 5) trail.shift() } else trail.shift() }
      for (const p of parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt } parts = parts.filter(p => p.t > 0); if (star && (star.t -= dt) <= 0) star = null; shake = Math.max(0, shake - dt); sq = sq.map(v => Math.max(0, v - dt * 6)); if (s.over) A.end(.6) },
    draw, down(x, y, id) { const k = near(x, y); if (!k) return; ptr.set(id, { b: k, x, y }); if (k.k === 'hit') act(k.i) }, move(x, y, id) { const p = ptr.get(id); if (p) { p.x = x; p.y = y } }, up(id) { ptr.delete(id) }, lift() { ptr.clear(); kb = {} },
    key(c, d) { kb[c] = d; if (!d || !A.S) return; const two = A.S.m === '2p'; if (c === 'KeyZ' || c === 'KeyF' || c === 'Space' || (!two && c === 'Enter')) act(0); else if (two && (c === 'Enter' || c === 'Slash' || c === 'ShiftRight')) act(1) },
    over(s) { const [a, b] = s.sc, w = a > b; if (s.m === '2p') return { t: w ? '左邊的胖柴贏了！' : '右邊的胖貓贏了！', d: `${a}：${b}`, p: `最長來回 ${s.rally} 下` }; if (s.m === '15') return { t: w ? '你贏了！' : '胖貓贏了', d: `${a}：${b}`, p: `最長來回 ${s.rally} 下`, score: null, submit: (v, e) => PGBoard.submit('volley', v, e) }; const [m, nw] = PGArcade.best('vb', a); return { t: '掉了 5 球', d: `${a} 分`, p: `最長來回 ${s.rally} 下・` + (nw ? '個人新紀錄' : `個人最佳 ${m} 分`), score: a || null, submit: (v, e) => PGBoard.submit('volley', v, e) } } });
  window.__vbBtn = () => btn;
  window.__icon = (c, m) => { g = c; g.fillStyle = lin(0, 512, '#2c48b0', '#5c88dc'); g.fillRect(0, 0, 512, 512); bx('#f6dc8a', 0, 400, 512, 112); at(256, 256, 0, () => { at(-60, 220, 0, () => fatty({ i: 0, x: 0, y: -27, air: true, vx: 0, smash: 1, cool: 0 }, 0, ''), 5.4); ball(130, -120, .4, 92) }, m ? .76 : .98) };
})();
