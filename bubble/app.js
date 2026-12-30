/* 彈珠泡泡：畫面、操作、聲音。規則在 core.js（BB），外殼在 ../pg-arcade.js。
 * 構圖照原作：中間直式場地（金框＋天花板鐵板），兩側裝飾牆，左上分數，下方發射台（轉盤＋箭頭），NEXT 在左下，ROUND 在框下。 */
(function () {
  'use strict';
  const B = BB, J = window.PGJuice, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, O = '#1a1030', F = 'Arial,"PingFang TC","Noto Sans TC",sans-serif';
  // 八色：紅 藍 黃 綠 紫 橘 銀 黑，各有記號（色弱也分得出）
  const C = [['#ffb0a8', '#f0302a', '#8a0c10'], ['#b8d8ff', '#2a6cf0', '#0c2a8a'], ['#fff6b0', '#f4d018', '#9a7a00'], ['#c8ffb0', '#2cc03a', '#0c6a18'], ['#f0c8ff', '#a04ce0', '#4c1880'], ['#ffd8a8', '#ff8a1a', '#a04800'], ['#ffffff', '#c4ccd8', '#6a7488'], ['#8a8aa0', '#3a3a4c', '#101018']];
  let ban = null, g, K = 40, OX = 0, OY = 0, M = 0.5, parts = [], falls = [], fly = [], msg = null, visD = 0, aimOn = false, keyL = 0, keyR = 0, crank = 0, hold = 0, shake = 0, gray = 0;
  const P = (c, f, w = 0, s = O) => { g.beginPath(); f(); if (c) { g.fillStyle = c; g.fill() } if (w) { g.strokeStyle = s; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke() } };
  const el = (x, y, a, b, c, w, s) => P(c, () => g.ellipse(x, y, a, b, 0, 0, TAU), w, s), ln = (c, w, ...p) => P(null, () => { for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]) }, w, c);
  const rr = (c, x, y, w, h, r, o, s) => P(c, () => g.roundRect(x, y, w, h, r), o, s), at = (x, y, r, f, k = 1) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(k, k); f(); g.restore() };
  const rad = (x, y, r, ...c) => { const q = g.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r * 1.05); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q };
  const lin = (x0, y0, x1, y1, ...c) => { const q = g.createLinearGradient(x0, y0, x1, y1); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q };
  const T = (s, x, y, z, c, al = 'center', o = 0, oc = O) => { g.font = `900 ${z}px ${F}`; g.textAlign = al; g.textBaseline = 'middle'; if (o) { g.lineWidth = o; g.strokeStyle = oc; g.lineJoin = 'round'; g.strokeText(s, x, y) } g.fillStyle = c; g.fillText(s, x, y) };
  function mark(v, r) { g.fillStyle = 'rgba(255,255,255,.88)'; g.strokeStyle = 'rgba(255,255,255,.88)'; g.lineWidth = r * .14; const q = r * .3; g.beginPath();
    if (v === 0) { g.moveTo(0, q); g.bezierCurveTo(-q * 2, -q * .4, -q * .7, -q * 1.6, 0, -q * .5); g.bezierCurveTo(q * .7, -q * 1.6, q * 2, -q * .4, 0, q); g.fill() }
    else if (v === 1) { g.moveTo(0, -q * 1.2); g.lineTo(q, 0); g.lineTo(0, q * 1.2); g.lineTo(-q, 0); g.fill() }
    else if (v === 2) { for (let i = 0; i < 10; i++) { const a = i * TAU / 10 - Math.PI / 2, d = i % 2 ? q * .5 : q * 1.2; g.lineTo(cos(a) * d, sin(a) * d) } g.fill() }
    else if (v === 3) { g.moveTo(0, -q * 1.1); g.lineTo(q * 1.1, q * .8); g.lineTo(-q * 1.1, q * .8); g.fill() }
    else if (v === 4) { g.rect(-q * .85, -q * .85, q * 1.7, q * 1.7); g.fill() }
    else if (v === 5) { g.moveTo(-q, 0); g.lineTo(q, 0); g.moveTo(0, -q); g.lineTo(0, q); g.stroke() }
    else if (v === 6) { g.strokeStyle = 'rgba(90,100,130,.8)'; g.arc(0, 0, q * .9, 0, TAU); g.stroke() }
    else { g.arc(0, 0, q, .6, 5.7); g.arc(q * .5, 0, q * .7, 5.2, 1.1, true); g.fill() } }
  // 泡泡：亮面球＋高光＋記號
  function bub(x, y, v, r = .5, al = 1) { if (v < 0) return; const c = gray ? C[6] : C[v]; g.globalAlpha = al; at(x, y, 0, () => { el(0, 0, r * .97, r * .97, rad(0, 0, r, c[0], c[1], c[2]), r * .06, 'rgba(10,5,30,.7)'); el(-r * .3, -r * .36, r * .26, r * .17, 'rgba(255,255,255,.85)'); el(r * .32, r * .38, r * .14, r * .08, 'rgba(255,255,255,.35)'); if (!gray) mark(v, r) }); g.globalAlpha = 1 }
  // 兩側牆：自己畫的磚塊＋鉚釘（原作是大面積裝飾牆）
  const THEME = [['#3a2a7a', '#5a48b0', '#c0a8ff'], ['#24603a', '#3a8a52', '#b0f0a0'], ['#7a3a20', '#a8582c', '#ffc890'], ['#204a7a', '#2f6cb0', '#a8d8ff'], ['#5a1c4a', '#8a2c70', '#ffb0e0']];
  const th = n => THEME[Math.floor((n - 1) / 4) % THEME.length];
  function walls(W, H, n) { const t = th(n); g.fillStyle = t[0]; g.fillRect(0, 0, W, H); const s = Math.max(28, K * 1.6); g.save(); g.globalAlpha = .55;
    for (let y = -s; y < H + s; y += s) for (let x = -s; x < W + s; x += s) { const o = (Math.floor(y / s) % 2) * s / 2; rr(t[1], x + o + 2, y + 2, s - 4, s - 4, 4); el(x + o + s / 2, y + s / 2, s * .14, s * .14, t[2]) } g.restore() }
  function frame(d, n, t) { const t3 = th(n), L = -.18, R = 8.18, top = -.18, bot = B.LY + .95;
    rr(lin(0, 0, 8, 0, '#2a1a40', '#3a2850', '#2a1a40'), 0, 0, 8, bot, 0); // 場地底
    g.save(); g.beginPath(); g.rect(0, 0, 8, bot); g.clip(); g.globalAlpha = .18; for (let y = 0; y < bot; y += 1) for (let x = 0; x < 8; x += 1) if ((x + y) % 2) g.fillStyle = t3[2], g.fillRect(x, y, 1, 1); g.globalAlpha = 1;
    // 天花板鐵板往下壓
    const ch = visD * B.RH; if (ch > 0) { rr(lin(0, 0, 0, ch, '#8a96a8', '#5a6478'), 0, 0, 8, ch, 0); for (let y = 0; y < ch - .1; y += B.RH) { ln('#3a4050', .05, 0, y + B.RH, 8, y + B.RH); for (let x = .5; x < 8; x += 1) el(x, y + B.RH / 2, .07, .07, '#c8d0dc') } ln('#ffe080', .08, 0, ch, 8, ch) }
    g.restore();
    // 底線（金色橫桿）
    const dl = .5 + (B.ROWS - .5) * B.RH; rr(lin(0, dl - .06, 0, dl + .06, '#fff0a0', '#d89a20', '#8a5a00'), 0, dl - .06, 8, .12, .05);
    // 金框
    P(null, () => { g.rect(L, top, R - L, bot - top) }, .3, '#8a5a10'); P(null, () => { g.rect(L, top, R - L, bot - top) }, .16, '#ffd860');
    for (let y = .6; y < bot; y += 1.2) for (const x of [L, R]) el(x, y, .07, .07, '#fff4c0');
  }
  // 發射台：轉盤、箭頭、兩隻小幫手（左邊搖轉盤的小倉鼠「圓圓」、右邊推泡泡車的小海獅「嘟嘟」）
  function launcher(d, t) { const x = B.SX, y = B.LY;
    at(x, y + .15, 0, () => { el(0, 0, 1.05, 1.05, null, .14, '#8a5a10'); el(0, 0, 1.05, 1.05, null, .07, '#ffd860'); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + crank; ln('#c8901c', .08, cos(a) * .3, sin(a) * .3, cos(a) * 1, sin(a) * 1) } el(0, 0, .3, .3, rad(0, 0, .3, '#fff4c0', '#d8a020', '#7a4a00'), .04) });
    at(x, y, d.a, () => { P(lin(-.1, 0, .1, 0, '#fff', '#d8dce8', '#7a8090'), () => { g.moveTo(-.09, -.3); g.lineTo(-.09, -1.9); g.lineTo(-.24, -1.9); g.lineTo(0, -2.35); g.lineTo(.24, -1.9); g.lineTo(.09, -1.9); g.lineTo(.09, -.3); g.closePath() }, .04) });
    if (!d.ball && d.phase === 'play') bub(x, y, d.cur);
    // 左：圓圓搖把手
    const hx = 2.1, hy = B.LY + .55, bob = sin(crank * 3) * .05;
    at(hx, hy + bob, 0, () => { el(-.26, -.42, .13, .13, '#e8a060', .04); el(.26, -.42, .13, .13, '#e8a060', .04); el(0, 0, .5, .44, rad(0, 0, .5, '#ffe8c8', '#f0a860', '#a85c20'), .05); el(0, .12, .3, .22, '#fff4e0'); el(-.16, -.06, .05, .07, O); el(.16, -.06, .05, .07, O); el(0, .05, .06, .04, '#e05050'); el(-.3, .08, .07, .05, 'rgba(255,120,120,.5)'); el(.3, .08, .07, .05, 'rgba(255,120,120,.5)');
      const ax = .55 + cos(crank * 3) * .12, ay = -.05 + sin(crank * 3) * .12; ln('#a85c20', .12, .35, .05, ax, ay); el(ax, ay, .08, .08, '#f0a860', .03) });
    // 右：嘟嘟推泡泡車，車上放下一顆
    const sx = 6.05, sy = B.LY + .55; at(sx, sy, 0, () => { rr('#c86a2a', -.62, .05, .78, .3, .06, .04); el(-.48, .4, .1, .1, '#444'); el(.02, .4, .1, .1, '#444'); el(.45, -.08, .42, .44, rad(.45, -.08, .45, '#d8f4ff', '#5ab0e0', '#1c5c90'), .05); el(.45, .08, .26, .2, '#eaf8ff'); el(.33, -.16, .05, .06, O); el(.57, -.16, .05, .06, O); el(.45, -.03, .08, .05, '#2a2a3a'); ln('#1c5c90', .12, .1, 0, -.1, .12) });
    T('NEXT', .9, B.LY + .05, .34, '#ffe860', 'center', .1); bub(.9, B.LY + .55, d.nxt, .38);
  }
  function hud(d, W, H) { // 世界座標外：上方分數、下方 ROUND
    T('SCORE', .05, -.7, .34, '#7dff6a', 'left', .1); T(String(d.score).padStart(8, '0'), 1.5, -.7, .42, '#fff', 'left', .12);
    T('ROUND ' + String(d.n).padStart(2, '0'), 4, B.LY + 1.35, .42, '#fff', 'center', .12);
    if (d.tw && d.tw.id !== 'normal' && d !== demo) T(d.tw.n, 7.95, -.7, .32, '#ffb0e0', 'right', .1); else T('HI ' + String(Math.max(best(), d.score)), 7.95, -.7, .3, '#ffd860', 'right', .1);
  }
  const best = () => PGArcade.ls.get('bubble.best', 0);
  // ---------- 音效與特效 ----------
  const tn = (...a) => J.tone(...a);
  function fx(s) { for (const e of s.fx) switch (e.t) {
    case 'fire': tn(520, .06, 'square', .05, 0, 900); break; case 'wall': tn(300, .03, 'square', .03); break; case 'land': tn(200, .05, 'triangle', .06); break;
    case 'pop': { const x = B.cx(e.r, e.c), y = B.cy(s, e.r); for (let i = 0; i < 7; i++) { const a = i * TAU / 7; parts.push({ x, y, vx: cos(a) * 3, vy: sin(a) * 3, t: .35, c: C[e.v][1] }) } parts.push({ x, y, ring: 1, t: .3, c: C[e.v][0] }); break }
    case 'fall': falls.push({ x: B.cx(e.r, e.c), y: B.cy(s, e.r), vx: (Math.random() - .5) * 2, vy: -1 - Math.random() * 2, v: e.v }); break;
    case 'pts': { tn(660, .08, 'square', .06); tn(990, .1, 'square', .05, .05); if (e.dropped) { J.sfx('coin'); J.buzz(20); fly.push({ s: '' + (10 * Math.pow(2, Math.min(e.dropped, 17))), x: B.cx(e.r, e.c), y: B.cy(s, e.r) + 1, t: 1.4, c: '#7dff6a' }) } break }
    case 'ceil': tn(110, .25, 'sawtooth', .12, 0, 60); J.buzz(40); shake = .3; break;
    case 'clear': J.sfx('win'); msg = { s: 'ROUND CLEAR!', sub: e.bonus ? '時間獎勵 ' + e.bonus.toLocaleString() : '', t: 2.2 }; hold = 0; break;
    case 'lose': J.sfx('bad'); gray = 1; break } s.fx = [] }
  function draw(q, W, H, s, t, safe) {
    g = q; const d = s || demo, land = W > H; const top = safe + (land ? 6 : 48), avail = H - top - 6, tw = 8 + 2 * .35, th2 = B.LY + 1.95 + 1.0;
    K = Math.min(W / tw, avail / th2); OX = (W - 8 * K) / 2; OY = top + 1.0 * K;
    walls(W, H, d.n); g.save(); g.translate(OX, OY); g.scale(K, K);
    const warn = d.phase === 'play' ? B.left(d) : 9, sk = shake > 0 ? (Math.random() - .5) * .15 : 0;
    frame(d, d.n, t);
    g.save(); g.beginPath(); g.rect(0, 0, 8, B.LY + .95); g.clip(); g.translate(sk, 0);
    const dy = (visD - d.drop) * B.RH; // 天花板滑下來時泡泡跟著
    for (let r = 0; r < d.g.length; r++) for (let c = 0; c < d.g[r].length; c++) { const v = d.g[r][c]; if (v < 0) continue; let jx = 0; if (warn <= 2) jx = sin(t * (warn === 1 ? 60 : 40) + r) * (warn === 1 ? .06 : .03); bub(B.cx(r, c) + jx, B.cy(d, r) + dy, v) }
    if (s && aimOn && !d.ball && d.phase === 'play') { const tr = B.trace(d, d.a, (d.tw && d.tw.aim) || 3.2); g.setLineDash([.12, .16]); ln('rgba(255,255,255,.75)', .07, ...tr.pts.flat()); g.setLineDash([]) }
    if (d.ball) bub(d.ball.x, d.ball.y, d.ball.c);
    for (const p of parts) { g.globalAlpha = Math.max(0, p.t * 3); if (p.ring) el(p.x, p.y, .5 + (.3 - p.t) * 2, .5 + (.3 - p.t) * 2, null, .08, p.c); else el(p.x, p.y, .09, .09, p.c) } g.globalAlpha = 1;
    for (const f of falls) bub(f.x, f.y, f.v);
    g.restore();
    launcher(d, t); hud(d, W, H);
    for (const f of fly) { g.globalAlpha = Math.min(1, f.t * 2); T(f.s, f.x, f.y - (1.4 - f.t) * .8, .46, f.c, 'center', .12) } g.globalAlpha = 1;
    // 太久沒射：倒數
    if (s && d.phase === 'play' && !d.ball && d.idle > B.IDLE) { const n = Math.ceil(B.IDLE + B.COUNT - d.idle); T(String(n), B.SX, B.LY - 2.6, 1.1, '#ff5040', 'center', .2, '#fff') }
    if (ban) { g.globalAlpha = Math.min(1, ban.t * 3, (2.4 - ban.t) * 4); rr('rgba(20,10,50,.78)', .3, 2.6, 7.4, 1.5, .25, .06, '#ffb0e0'); T(ban.n, 4, 3.05, .55, '#ffb0e0', 'center', .12); T(ban.d, 4, 3.7, .36, '#fff', 'center', .1); g.globalAlpha = 1 }
    if (msg) { g.globalAlpha = Math.min(1, msg.t * 3); T(msg.s, 4, 5, Math.min(.9, 9 / msg.s.length), msg.c || '#ffe860', 'center', .18); if (msg.sub) T(msg.sub, 4, 6, .42, '#fff', 'center', .12); g.globalAlpha = 1 }
    g.restore();
  }
  const demo = B.newGame({ seed: 7 });
  function aimAt(px, py) { const s = A.S, x = (px - OX) / K - B.SX, y = (py - OY) / K - B.LY; let a = Math.atan2(x, -Math.min(y, -.4)); B.aim(s, a) }
  let touchId = null;
  const A = PGArcade({ id: 'bubble',
    start() { parts = []; falls = []; fly = []; gray = 0; visD = 0; hold = 0; aimOn = false; msg = { s: 'ROUND 01', sub: 'READY GO!', t: 1.4 }; const s = B.newGame({ seed: Math.random() * 1e9 | 0, last: PGArcade.ls.get('bubble.tw', '') }); PGArcade.ls.set('bubble.tw', s.tw.id); ban = s.tw.id !== 'normal' ? { n: s.tw.n, d: s.tw.d, t: 2.4 } : null; if (ban) msg = null; return s },
    tick(dt, s) {
      if (keyL || keyR) { B.aim(s, s.a + (keyR - keyL) * 1.7 * dt); crank += (keyR - keyL) * dt * 4 }
      const a0 = s.a; B.step(s, dt); fx(s);
      visD += Math.sign(s.drop - visD) * Math.min(Math.abs(s.drop - visD), dt * 4);
      for (const p of parts) { p.t -= dt; if (!p.ring) { p.x += p.vx * dt; p.y += p.vy * dt } } parts = parts.filter(p => p.t > 0);
      for (const f of falls) { f.vy += 30 * dt; f.x += f.vx * dt; f.y += f.vy * dt } falls = falls.filter(f => f.y < B.LY + 3);
      for (const f of fly) f.t -= dt; fly = fly.filter(f => f.t > 0); if (msg && (msg.t -= dt) <= 0) msg = null; if (ban && (ban.t -= dt) <= 0) ban = null; if (shake > 0) shake -= dt;
      if (s.phase === 'clear' && (hold += dt) > 2.3 && !falls.length) { B.next(s); visD = s.drop; msg = { s: 'ROUND ' + String(s.n).padStart(2, '0'), sub: 'READY GO!', t: 1.4 }; J.sfx('good') }
      if (s.phase === 'lose') A.end(2);
    },
    draw,
    down(x, y, id) { if (A.S.phase !== 'play') return; touchId = id; aimOn = true; aimAt(x, y) },
    move(x, y, id) { if (id !== touchId || !aimOn) return; const a = A.S.a; aimAt(x, y); crank += (A.S.a - a) * 3 },
    up(id) { if (id !== touchId) return; touchId = null; if (aimOn && A.S && A.S.phase === 'play') { B.fire(A.S); fx(A.S) } aimOn = false },
    lift() { keyL = keyR = 0; aimOn = false; touchId = null },
    key(c, d) { if (c === 'ArrowLeft' || c === 'KeyA') keyL = d ? 1 : 0; if (c === 'ArrowRight' || c === 'KeyD') keyR = d ? 1 : 0; if (d && (c === 'Space' || c === 'ArrowUp' || c === 'KeyW') && A.S.phase === 'play') { B.fire(A.S); fx(A.S) } },
    over(s) { const [b, nw] = PGArcade.best('bubble', s.score); return { t: `ROUND ${s.n} 沒守住`, d: s.score.toLocaleString() + ' 分', p: `${s.tw.n}・過了 ${s.cleared} 關・` + (nw ? '個人新紀錄' : '個人最佳 ' + b.toLocaleString()), score: s.score >= 1 ? s.score : null, submit: (v, e) => PGBoard.submit('bubble', v, e) } } });
  window.__icon = (c, m) => { g = c; g.fillStyle = lin(0, 0, 0, 512, '#5a48b0', '#2a1a60'); g.fillRect(0, 0, 512, 512); const k = m ? .76 : 1; at(256, 256, 0, () => { bub(-1, -.9, 0, .5); bub(0, -.9, 1, .5); bub(-.5, 0, 2, .5); bub(.5, 0, 3, .5); bub(1, -.9, 4, .5); at(0, 1.4, -.35, () => { P('#fff', () => { g.moveTo(-.1, .3); g.lineTo(-.1, -.7); g.lineTo(-.28, -.7); g.lineTo(0, -1.15); g.lineTo(.28, -.7); g.lineTo(.1, -.7); g.lineTo(.1, .3); g.closePath() }, .05) }) }, 150 * k) }
})();
