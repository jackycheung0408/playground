/* 石像彈珠：畫面、操作、聲音。規則在 core.js（MB），外殼在 ../pg-arcade.js。
 * 世界 480×480 縮放到畫面；直式時上方一條石板列（命、關卡、分數、進度條），橫式時放左邊。 */
(function () {
  'use strict';
  const M = MB, J = window.PGJuice, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, F = 'Arial,"PingFang TC","Noto Sans TC",sans-serif';
  // 珠子顏色：紅、藍、綠、黃、紫、白（原作順序）
  const BC = [['#ff9a8a', '#e0281c', '#7a0c08'], ['#9ad4ff', '#2a6ae0', '#0c2a7a'], ['#a8f0a0', '#22a838', '#0a5418'], ['#fff6a0', '#f0c818', '#9a6a00'], ['#e8b0ff', '#9a3ad8', '#4a0c7a'], ['#ffffff', '#d8dce4', '#80889a']];
  const SKIN = [['#d8c8a0', '#b8a478', '#8a7650'], ['#b4bcc8', '#8a94a4', '#5a6474'], ['#d0b090', '#a88460', '#6a4c30'], ['#c4c8b0', '#9aa088', '#646a54'], ['#d4b4a8', '#ae8a7c', '#6e5048'], ['#b8b0c8', '#8e86a4', '#5a5270']];
  let g, K = 1, OX = 0, OY = 0, land = false, parts = [], flt = [], msg = null, shake = 0, aiming = null, keyRot = 0, board = null, bkey = '', mouth = 0, lastS = null, tw = null;
  const P = (c, f, w = 0, s = '#2a2218') => { g.beginPath(); f(); if (c) { g.fillStyle = c; g.fill() } if (w) { g.strokeStyle = s; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke() } };
  const el = (x, y, a, b, c, w, s) => P(c, () => g.ellipse(x, y, a, b, 0, 0, TAU), w, s), ci = (x, y, r, c, w, s) => el(x, y, r, r, c, w, s);
  const rad = (x, y, r, ...c) => { const q = g.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r * 1.1); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q };
  const T = (s, x, y, z, c, al = 'center', o = 0, oc = '#2a1a08') => { g.font = `900 ${z}px ${F}`; g.textAlign = al; g.textBaseline = 'middle'; if (o) { g.lineWidth = o; g.strokeStyle = oc; g.lineJoin = 'round'; g.strokeText(s, x, y) } g.fillStyle = c; g.fillText(s, x, y) };
  const at = (x, y, r, f, s = 1) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); f(); g.restore() };
  // ---------- 珠子：上面刻一個原創的紋（每色不同），跟著滾動轉 ----------
  function ball(x, y, c, rot, r = M.R, p) {
    const C = BC[c]; ci(x, y, r, rad(x, y, r, C[0], C[1], C[2]), 1.2, 'rgba(0,0,0,.55)');
    at(x, y, rot, () => { g.strokeStyle = 'rgba(0,0,0,.33)'; g.lineWidth = r * .14; g.lineCap = 'round'; g.beginPath(); const k = r * .5;
      if (c === 0) { g.arc(0, 0, k, 0, 4.7) } else if (c === 1) { g.moveTo(-k, -k * .3); g.lineTo(0, k * .6); g.lineTo(k, -k * .3) } else if (c === 2) { g.moveTo(-k, 0); g.lineTo(k, 0); g.moveTo(0, -k); g.lineTo(0, k) } else if (c === 3) { for (let i = 0; i < 3; i++) { g.moveTo(-k, (i - 1) * k * .7); g.lineTo(k, (i - 1) * k * .7) } } else if (c === 4) { g.rect(-k * .7, -k * .7, k * 1.4, k * 1.4) } else { g.moveTo(0, -k); g.lineTo(k, k * .7); g.lineTo(-k, k * .7); g.closePath() } g.stroke() });
    el(x - r * .35, y - r * .42, r * .32, r * .2, 'rgba(255,255,255,.6)');
    if (p) { const t = performance.now() / 1000, q = .5 + .5 * sin(t * 8); ci(x, y, r + 2 + q * 2, null, 2.4, `rgba(255,255,220,${.5 + q * .5})`); powIcon(x, y, p, r * .62) }
  }
  function powIcon(x, y, p, s) { at(x, y, 0, () => { g.fillStyle = '#fff'; g.strokeStyle = '#2a1a08'; g.lineWidth = 1.6; g.beginPath();
    if (p === 'back') { g.moveTo(s, -s * .5); g.lineTo(-s * .2, -s * .5); g.lineTo(-s * .2, -s); g.lineTo(-s, 0); g.lineTo(-s * .2, s); g.lineTo(-s * .2, s * .5); g.lineTo(s, s * .5); g.closePath() }
    else if (p === 'slow') { g.moveTo(-s * .7, -s); g.lineTo(s * .7, -s); g.lineTo(0, 0); g.lineTo(s * .7, s); g.lineTo(-s * .7, s); g.lineTo(0, 0); g.closePath() }
    else if (p === 'aim') { g.arc(0, 0, s * .8, 0, TAU); g.moveTo(-s, 0); g.lineTo(s, 0); g.moveTo(0, -s); g.lineTo(0, s); }
    else { for (let i = 0; i < 10; i++) { const a = i * TAU / 10, r = i % 2 ? s * .45 : s; g.lineTo(cos(a) * r, sin(a) * r) } g.closePath(); g.fillStyle = '#ffd040' }
    if (p === 'aim') { g.lineWidth = 3.4; g.strokeStyle = '#2a1a08'; g.stroke(); g.lineWidth = 1.8; g.strokeStyle = '#fff'; g.stroke() } else { g.fill(); g.stroke() } }) }
  // ---------- 底圖：石板、刻出來的溝、入口和洞，換關才重畫 ----------
  function makeBoard(tr, n, dpr) {
    const c = document.createElement('canvas'), s = K * dpr; c.width = Math.ceil(480 * s); c.height = Math.ceil(480 * s); const q = g; g = c.getContext('2d'); g.scale(s, s); const S = SKIN[(n - 1) % SKIN.length];
    g.fillStyle = rad(240, 240, 360, S[0], S[1], S[2]); g.fillRect(0, 0, 480, 480);
    // 石紋
    let h = n * 99; const R = () => (h = (h * 16807) % 2147483647) / 2147483647; g.globalAlpha = .12; for (let i = 0; i < 260; i++) ci(R() * 480, R() * 480, 1 + R() * 3, R() < .5 ? '#fff' : '#000'); g.globalAlpha = .18; for (let i = 0; i < 14; i++) { g.beginPath(); let x = R() * 480, y = R() * 480; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (R() - .5) * 60; y += (R() - .5) * 60; g.lineTo(x, y) } g.strokeStyle = S[2]; g.lineWidth = 1; g.stroke() } g.globalAlpha = 1;
    // 四角刻紋
    for (const [x, y] of [[44, 44], [436, 44], [44, 436], [436, 436]]) { g.globalAlpha = .35; P(null, () => g.roundRect(x - 26, y - 26, 52, 52, 10), 3, S[2]); P(null, () => { g.arc(x, y, 12, 0, 5); g.lineTo(x + 6, y - 2) }, 3, S[2]); g.globalAlpha = 1 }
    // 外框
    g.lineWidth = 10; g.strokeStyle = S[2]; g.strokeRect(5, 5, 470, 470); g.lineWidth = 3; g.strokeStyle = S[0]; g.strokeRect(11, 11, 458, 458);
    // 溝：深色外緣＋暗底＋下緣反光
    const path = () => { g.beginPath(); g.moveTo(tr.X[0], tr.Y[0]); for (let i = 4; i <= tr.L; i += 4) g.lineTo(tr.X[i], tr.Y[i]); g.lineTo(tr.X[tr.L], tr.Y[tr.L]) };
    g.lineJoin = g.lineCap = 'round'; path(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 36; g.translate(1.5, 2); g.stroke(); g.translate(-1.5, -2); path(); g.strokeStyle = S[2]; g.lineWidth = 34; g.stroke(); path(); g.strokeStyle = S[1]; g.lineWidth = 28; g.stroke(); path(); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 14; g.stroke();
    // 入口：石頭拱洞
    ci(tr.X[0], tr.Y[0], 20, '#1a140c', 4, S[2]);
    // 石像底座
    ci(tr.sx, tr.sy, 46, rad(tr.sx, tr.sy, 46, S[0], S[1]), 5, S[2]); ci(tr.sx, tr.sy, 38, null, 2, S[0]);
    g = q; return c
  }
  // 洞：金色太陽輪＋黑井口；珠子越近越紅、張得越開
  function hole(tr, d, t) { const x = tr.X[tr.L], y = tr.Y[tr.L], o = Math.max(0, (d - .7) / .3);
    at(x, y, t * .3, () => { for (let i = 0; i < 12; i++) at(0, 0, i * TAU / 12, () => P('#e8b818', () => { g.moveTo(14, -7); g.lineTo(34, 0); g.lineTo(14, 7) }, 1.6, '#6a4a08')) });
    ci(x, y, 24, rad(x, y, 24, '#fff2a0', '#e8b818', '#8a5a08'), 2, '#6a4a08'); ci(x, y, 13 + o * 5, o > 0 ? `rgb(${80 + o * 150},10,0)` : '#140c04', 2, '#6a4a08'); for (let i = 0; i < 4; i++) at(x, y, i * TAU / 4 + .78, () => P(null, () => { g.moveTo(16 + o * 4, 0); g.lineTo(21, 0) }, 2, '#6a4a08')) }
  // 石像：原創的石獅子頭（不是青蛙），嘴裡含著這顆、背上嵌著下一顆
  function idol(x, y, a, cur, nx, t) {
    at(x, y, a + Math.PI / 2, () => {
      for (let i = 0; i < 14; i++) at(0, 0, i * TAU / 14, () => P(rad(0, -30, 10, '#d8d0c0', '#9a9080'), () => { g.moveTo(-8, -27); g.quadraticCurveTo(0, -42, 8, -27) }, 1.4));
      ci(0, 0, 30, rad(0, -8, 30, '#ece6da', '#b8ae9c', '#6e6656'), 2.2);
      for (const s of [-1, 1]) { el(s * 22, -20, 7, 9, '#a49a88', 1.6); ci(s * 11, -10, 7, '#f4efe4', 1.6); ci(s * 11, -9, 3.4, '#20180c'); P(null, () => { g.moveTo(s * 4, -20); g.quadraticCurveTo(s * 12, -24, s * 19, -18) }, 2.6) }
      el(0, 1, 7, 5, '#6e6656', 1.4); for (const s of [-1, 1]) P(null, () => g.arc(s * 6, 7, 6, s < 0 ? 0 : Math.PI, s < 0 ? Math.PI : 0, s > 0), 1.6);
      // 嘴：往前開，含著目前的珠
      const mo = mouth; P('#3a1a10', () => g.ellipse(0, -26 - mo * 2, 13, 8 + mo * 3, 0, 0, TAU), 2); if (cur != null) ball(0, -30 - mo * 4, cur, 0, M.R * .92);
      for (const s of [-1, 1]) P('#fff', () => { g.moveTo(s * 9, -33); g.lineTo(s * 6, -26); g.lineTo(s * 3, -33) }, 1);
      // 背上的下一顆
      ci(0, 22, 9, '#4a4236', 1.6); if (nx != null) ball(0, 22, nx, 0, 7);
    });
  }
  // ---------- 音效與特效 ----------
  const tn = (...a) => J.tone(...a), burst = (x, y, c, n = 10, v = 140) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = v * (.3 + Math.random()); parts.push({ x, y, vx: cos(a) * q, vy: sin(a) * q, t: .5 + Math.random() * .3, c, r: 2 + Math.random() * 3.5 }) } };
  const say = (s, x, y, c = '#fff', z = 22) => flt.push({ s, x, y, c, z, t: 1.1 });
  function fx(S) { for (const e of S.ev) switch (e.k) {
    case 'shot': tn(300, .07, 'square', .05, 0, 520); mouth = 1; break; case 'swap': tn(500, .05, 'triangle', .07); break; case 'ins': tn(220, .05, 'triangle', .08); break; case 'clack': tn(180, .06, 'square', .06); break;
    case 'pop': { const C = BC[e.c]; burst(e.x, e.y, C[1], 8 + e.n * 2); burst(e.x, e.y, C[0], 6); [660, 880, 1100, 1320].slice(0, 1 + Math.min(3, e.chain)).forEach((f, i) => tn(f, .09, 'triangle', .1, i * .06)); J.buzz(12); say('+' + e.pts, e.x, e.y - 10, C[0], 18 + Math.min(8, e.chain * 3)); if (e.chain) say('連鎖 ×' + (e.chain + 1), e.x, e.y + 16, '#ffe860', 20); break }
    case 'streak': if (e.n % 3 === 0) msg = { s: e.n + ' 連發！', c: '#9affb0', t: .9, z: 26 }; break;
    case 'pow': J.sfx('good'); msg = { s: { back: '倒退！', slow: '減速！', aim: '瞄準！', bomb: '爆炸！' }[e.p], c: '#fff6a0', t: 1, z: 30 }; break;
    case 'bomb': shake = .3; burst(e.x, e.y, '#ffb030', 30, 220); burst(e.x, e.y, '#fff2b0', 14, 120); tn(90, .35, 'sawtooth', .14, 0, 40); J.buzz([30, 20, 40]); break;
    case 'coin': J.sfx('coin'); burst(e.x, e.y, '#ffe060', 16); say('+300', e.x, e.y, '#ffe060', 24); break;
    case 'life': J.sfx('win'); msg = { s: '多一條命！', c: '#9affb0', t: 1.4, z: 30 }; break;
    case 'full': J.sfx('good'); msg = { s: '石像吃飽了！', c: '#ffe860', t: 1.6, z: 32 }; break;
    case 'lose': J.sfx('bad'); J.buzz([60, 40, 80]); shake = .5; break;
    case 'clear': J.sfx('win'); msg = { s: '過關！', c: '#9affb0', t: 2.4, z: 40, p: e.bonus ? '快速過關 +' + e.bonus : '' }; break;
    case 'died': msg = { s: S.lives > 0 ? '掉進洞了…' : '沒命了', c: '#ff9a8a', t: 1.2, z: 34 }; break } }
  // ---------- 版面 ----------
  const HUD = 50;
  function layout(W, H, safe) { land = W > H * 1.15; if (land) { K = Math.min((W - 150) / 480, (H - safe - 12) / 480); OX = 140 + (W - 140 - 480 * K) / 2; OY = safe + (H - safe - 480 * K) / 2 } else { K = Math.min((W - 8) / 480, (H - safe - HUD - 12) / 480); OX = (W - 480 * K) / 2; OY = safe + HUD + 4 + Math.max(0, (H - safe - HUD - 8 - 480 * K) / 2 - 20) } }
  const toW = (x, y) => [(x - OX) / K, (y - OY) / K];
  function hud(S, W, safe, t) {
    const lives = Math.min(S.lives, 6), lvl = `第 ${S.n} 關`, sc = S.score.toLocaleString(), pr = Math.min(1, S.lp / S.L.goal);
    const plate = (x, y, w, h) => { P('#8a7e66', () => g.roundRect(x, y, w, h, 8), 2.4, '#3a3226'); P(null, () => g.roundRect(x + 3, y + 3, w - 6, h - 6, 6), 1.2, '#c8bca0') };
    const bar = (x, y, w, h) => { P('#2a2218', () => g.roundRect(x, y, w, h, h / 2)); if (pr > 0) P(S.full ? '#ffe040' : '#3ad870', () => g.roundRect(x + 2, y + 2, (w - 4) * pr, h - 4, (h - 4) / 2)); if (S.full) T('滿', x + w / 2, y + h / 2 + 1, h - 3, '#5a3a00') };
    const head = (x, y) => at(x, y, 0, () => { ci(0, 0, 8, '#e4dccc', 1.4); for (const s of [-1, 1]) ci(s * 3.4, -1, 1.6, '#20180c'); el(0, 4, 3.6, 2, '#3a1a10') });
    if (land) { const x = 8, w = 124; let y = safe + 8; plate(x, y, w, 222); T(lvl, x + w / 2, y + 22, 20, '#fff6d8', 'center', 4); T(S.tr.name, x + w / 2, y + 46, 13, '#f0e4c0'); T('分數', x + w / 2, y + 74, 13, '#f0e4c0'); T(sc, x + w / 2, y + 96, 22, '#ffe860', 'center', 4); if (S.tw.d) T(S.tw.n, x + w / 2, y + 114, 11, '#ffc890'); for (let i = 0; i < lives; i++) head(x + 22 + i * 20, y + 130); T('進度', x + w / 2, y + 160, 13, '#f0e4c0'); bar(x + 10, y + 174, w - 20, 18); return }
    const y = safe + 4, w = W - 118, x = 6; plate(x, y, w, HUD - 8); for (let i = 0; i < Math.min(lives, 3); i++) head(x + 16 + i * 18, y + 13); if (S.lives > 3) T('+' + (S.lives - 3), x + 66, y + 13, 12, '#fff'); T(lvl, x + 14, y + 31, 13, '#fff6d8', 'left', 3);
    const mx = x + 92, bw = w - 92 - 10; T(sc, S.tw.d ? mx + 4 : mx + bw / 2, y + 13, 17, '#ffe860', S.tw.d ? 'left' : 'center', 4); if (S.tw.d) T(S.tw.n, mx + bw - 2, y + 12, 11, '#ffc890', 'right', 3); bar(mx, y + 25, bw, 14) }
  function draw(q, W, H, S, t, safe) {
    g = q; layout(W, H, safe); const d = S || demo, dpr = q.getTransform().a; g.fillStyle = rad(W / 2, H / 2, Math.max(W, H) * .7, '#5a4c36', '#3a3024', '#1e1810'); g.fillRect(0, 0, W, H);
    const key = d.tr.name + d.tr.L + d.tr.X[9] + d.L.skin + d.n + W + 'x' + H + dpr; if (bkey !== key) { bkey = key; board = makeBoard(d.tr, d.L.skin + 1, dpr) }
    let sx = 0, sy = 0; if (shake > 0) { sx = (Math.random() - .5) * 10 * shake; sy = (Math.random() - .5) * 10 * shake }
    g.save(); g.translate(OX + sx, OY + sy); g.drawImage(board, 0, 0, 480 * K, 480 * K); g.scale(K, K);
    const tr = d.tr, head = d.b.length ? d.b[d.b.length - 1].s / tr.L : 0; hole(tr, head, t);
    if (d.coin) { const c = d.coin, k = c.t < 2 && sin(t * 20) > 0 ? .5 : 1; g.globalAlpha = k; at(c.x, c.y, 0, () => { g.scale(cos(t * 3), 1); ci(0, 0, 13, rad(0, 0, 13, '#fff6b0', '#f0c020', '#9a6a00'), 1.8, '#6a4a08'); P('#6a4a08', () => g.rect(-4, -4, 8, 8)) }); g.globalAlpha = 1 }
    for (const b of d.b) if (b.s > -M.R) { const [x, y] = M.pos(tr, b.s); ball(x, y, b.c, b.s / M.R, M.R, b.p) }
    for (const p of d.shots) ball(p.x, p.y, p.c, 0);
    // 瞄準：手指拖著時畫一小段導線；拿到瞄準珠時畫到底
    if (S && S.phase === 'play' && !S.dying) { const len = S.aimT > 0 ? 700 : aiming ? 90 : 0; if (len) { g.save(); g.globalAlpha = S.aimT > 0 ? .55 : .4; g.setLineDash([6, 8]); g.lineDashOffset = -t * 40; P(null, () => { g.moveTo(tr.sx + cos(d.a) * 44, tr.sy + sin(d.a) * 44); g.lineTo(tr.sx + cos(d.a) * len, tr.sy + sin(d.a) * len) }, 3, S.aimT > 0 ? '#60e0ff' : '#fff'); g.restore() } }
    idol(tr.sx, tr.sy, d.a, d.cur, d.nx, t);
    for (const p of parts) { g.globalAlpha = Math.min(1, p.t * 3); ci(p.x, p.y, p.r, p.c) } g.globalAlpha = 1;
    for (const f of flt) { g.globalAlpha = Math.min(1, f.t * 2.5); T(f.s, f.x, f.y - (1.1 - f.t) * 26, f.z, f.c, 'center', 4) } g.globalAlpha = 1; g.restore();
    if (!S || !A.run) return; hud(S, W, safe, t);
    if (msg) { const z = Math.min(msg.z || 30, (480 * K) / (msg.s.length * 1.1)); g.globalAlpha = Math.min(1, msg.t * 3); const cx = OX + 240 * K, cy = OY + 240 * K - 66 * K; T(msg.s, cx, cy, z, msg.c, 'center', 6); if (msg.p) T(msg.p, cx, cy + z, z * .55, '#fff', 'center', 4); g.globalAlpha = 1 }
    if (tw && S.tw.d) { const a = Math.min(1, tw.t * 3, (2.4 - tw.t) * 5), bw = Math.min(W - 24, 330), bx = (W - bw) / 2, by = OY + 480 * K - 92 * K; g.globalAlpha = a; P('rgba(40,26,10,.86)', () => g.roundRect(bx, by, bw, 58, 12), 2, '#ffc860'); T('本局狀況：' + S.tw.n, W / 2, by + 20, 19, '#ffe070', 'center', 4); T(S.tw.d, W / 2, by + 43, 14, '#fff', 'center', 3); g.globalAlpha = 1 }
    if (S.phase === 'die' || S.dying) { g.fillStyle = 'rgba(80,0,0,.18)'; g.fillRect(0, 0, W, H) }
  }
  // ---------- 操作：手指拖著瞄準、放開發射；點石像換珠 ----------
  const angTo = (x, y) => { const S = A.S, [wx, wy] = toW(x, y); return Math.atan2(wy - S.tr.sy, wx - S.tr.sx) };
  const onIdol = (x, y) => { const S = A.S, [wx, wy] = toW(x, y); return Math.hypot(wx - S.tr.sx, wy - S.tr.sy) < 44 };
  const demo = M.newGame({ seed: 7 }); for (let i = 0; i < 240; i++) M.step(demo, 1 / 60); demo.ev.length = 0;
  const A = PGArcade({ id: 'marble',
    start() { parts = []; flt = []; aiming = null; shake = 0; let last = null; try { last = localStorage.getItem('marble.tw') } catch (e) {} const S = M.newGame({ last }); try { localStorage.setItem('marble.tw', S.tw.id) } catch (e) {} msg = { s: '第 1 關', c: '#fff', t: 1.4, z: 34, p: S.tr.name }; tw = S.tw.d ? { t: 2.4 } : null; lastS = S; return S },
    tick(dt, S) { const n0 = S.n, die = S.phase; if (keyRot) M.aim(S, S.a + keyRot * 2.6 * dt); M.step(S, dt); fx(S); if (S.n !== n0) msg = { s: `第 ${S.n} 關`, c: '#fff', t: 1.6, z: 34, p: S.tr.name };
      mouth = Math.max(0, mouth - dt * 6); shake = Math.max(0, shake - dt); for (const p of parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .96; p.vy *= .96 } parts = parts.filter(p => p.t > 0); for (const f of flt) f.t -= dt; flt = flt.filter(f => f.t > 0); if (msg && (msg.t -= dt) <= 0) msg = null; if (tw && (tw.t -= dt) <= 0) tw = null;
      if (S.phase === 'over') A.end(1.4) },
    draw,
    down(x, y, id) { const S = A.S; if (onIdol(x, y)) { M.swap(S); fx(S); S.ev.length = 0; return } aiming = id; M.aim(S, angTo(x, y)) },
    move(x, y, id) { const S = A.S; if (!S || S.phase !== 'play') return; if (aiming === id || aiming == null && matchMedia('(hover:hover)').matches) M.aim(S, angTo(x, y)) },
    up(id) { if (aiming === id) { aiming = null; const S = A.S; if (S && M.fire(S)) { fx(S); S.ev.length = 0 } } },
    lift() { aiming = null; keyRot = 0 },
    key(c, d) { const S = A.S; if (c === 'ArrowLeft' || c === 'KeyA') keyRot = d ? -1 : keyRot < 0 ? 0 : keyRot; else if (c === 'ArrowRight' || c === 'KeyD') keyRot = d ? 1 : keyRot > 0 ? 0 : keyRot; else if (!d) return; else if (c === 'Space' || c === 'ArrowUp') { if (M.fire(S)) { fx(S); S.ev.length = 0 } } else if (c === 'KeyX' || c === 'ShiftLeft' || c === 'ArrowDown') { M.swap(S); fx(S); S.ev.length = 0 } },
    over(S) { const sc = Math.max(1, S.score), [b, nw] = PGArcade.best('marble', sc); return { t: `到第 ${S.n} 關`, d: sc.toLocaleString() + ' 分', p: (S.tw.d ? S.tw.n + '・' : '') + `消掉 ${S.popped} 顆珠・` + (nw ? '個人新紀錄' : '個人最佳 ' + b.toLocaleString() + ' 分'), score: sc, submit: (v, e) => PGBoard.submit('marble', v, e) } } });
  // 圖示：石獅子含著珠，旁邊一串彩珠
  window.__icon = (c, m) => { g = c; g.fillStyle = rad(256, 256, 380, '#d8c8a0', '#a89468', '#5a4a30'); g.fillRect(0, 0, 512, 512); const k = m ? .78 : 1;
    at(256, 256, 0, () => { g.lineWidth = 60; g.strokeStyle = '#6a5a3c'; g.beginPath(); g.arc(0, 0, 196, .3, 5.3); g.stroke(); for (let i = 0; i < 9; i++) { const a = .5 + i * .52; ball(cos(a) * 196, sin(a) * 196, i % 4, a, 26) } }, k); mouth = .6; at(256, 256, 0, () => idol(0, 0, -Math.PI / 2, 0, 2, 0), k * 2.6); mouth = 0 }
})();
