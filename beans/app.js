/* 小貓偷魚乾：畫面、操作、聲音。規則在 core.js（BN），外殼在 ../pg-arcade.js。
 * 版面照原作街機：黑底、上方 1UP／最高分、下方剩幾條命與水果；迷宮、貓、狗、道具全是原創。 */
(function () {
  'use strict';
  const B = BN, J = window.PGJuice, TAU = Math.PI * 2, F = '"Courier New",Menlo,monospace', FC = 'Arial,"PingFang TC","Noto Sans TC",sans-serif';
  const WALL = [['#19c2a0', '#0b5a4c'], ['#e0488c', '#6a1840'], ['#f08a24', '#6a3608'], ['#7a6cf0', '#2c2470'], ['#3a8cf0', '#123c70'], ['#e0c020', '#5a4a08']];
  const DOG = [['#a8642c', '#6a3a14', '#e8c8a0'], ['#f4f4f0', '#2a2a2a', '#ffffff'], ['#7c8594', '#3c4350', '#d8dde6'], ['#5a8a3a', '#2c4a1a', '#c8e0a0']];   // 棕、白底黑斑、灰、綠項圈黑柴
  let g, u = 10, ox = 0, oy = 0, VW = 0, VH = 0, swipe = null, pops = [], hi = 0, chomp = 0;
  const P = (c, f, w = 0, s = '#000') => { g.beginPath(); f(); if (c) { g.fillStyle = c; g.fill() } if (w) { g.strokeStyle = s; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke() } };
  const el = (x, y, a, b, c, w, s) => P(c, () => g.ellipse(x, y, Math.max(.1, a), Math.max(.1, b), 0, 0, TAU), w, s);
  const T = (s, x, y, z, c, al = 'center', f = F) => { g.font = `900 ${z}px ${f}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y) };
  const X = c => ox + (c + .5) * u, Y = r => oy + (r + 3.5) * u;   // 迷宮上面留 3 格分數
  function fit(w, h, safe) { VW = w; VH = h; u = Math.min(w / 28, (h - safe - 4) / 36); ox = (w - 28 * u) / 2; oy = safe + Math.max(0, (h - safe - 36 * u) / 2) }
  // 牆：每塊牆格朝走道那側畫雙線（像原作的空心管線，但用每關自己的顏色）
  function walls(s, t) {
    const [c1, c2] = WALL[(s.wc || 0) % WALL.length], m = s.g, isW = (c, r) => r < 0 || r > 30 || (c < 0 || c > 27 ? r !== 14 : m[r][c] === '#' || m[r][c] === 'H');
    const fl = s.next && s.pause < 1.6 && Math.floor(t * 6) % 2;
    g.lineCap = 'round'; for (const [lw, col] of [[u * .42, c2], [u * .14, fl ? '#fff' : c1]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath();
      for (let r = 0; r < 31; r++) for (let c = 0; c < 28; c++) { if (!isW(c, r)) continue; const x = X(c), y = Y(r), h = u / 2;
        if (r === 14 && (c < 6 || c > 21)) continue;
        const L = isW(c - 1, r), R = isW(c + 1, r), U = isW(c, r - 1), D = isW(c, r + 1), k = h * .4;
        if (!L) { g.moveTo(x - k, U ? y - h : y - k); g.lineTo(x - k, D ? y + h : y + k) }
        if (!R) { g.moveTo(x + k, U ? y - h : y - k); g.lineTo(x + k, D ? y + h : y + k) }
        if (!U) { g.moveTo(L ? x - h : x - k, y - k); g.lineTo(R ? x + h : x + k, y - k) }
        if (!D) { g.moveTo(L ? x - h : x - k, y + k); g.lineTo(R ? x + h : x + k, y + k) }
        if (L && U && !isW(c - 1, r - 1)) { g.moveTo(x - h, y - k); g.lineTo(x - k, y - k); g.lineTo(x - k, y - h) }
        if (R && U && !isW(c + 1, r - 1)) { g.moveTo(x + h, y - k); g.lineTo(x + k, y - k); g.lineTo(x + k, y - h) }
        if (L && D && !isW(c - 1, r + 1)) { g.moveTo(x - h, y + k); g.lineTo(x - k, y + k); g.lineTo(x - k, y + h) }
        if (R && D && !isW(c + 1, r + 1)) { g.moveTo(x + h, y + k); g.lineTo(x + k, y + k); g.lineTo(x + k, y + h) } }
      g.stroke() }
    for (const c of [13, 14]) P(null, () => { g.moveTo(X(c) - u / 2, Y(11)); g.lineTo(X(c) + u / 2, Y(11)) }, u * .22, '#ffb0d0');   // 狗屋門
  }
  function dots(s, t) {
    for (let r = 0; r < 31; r++) for (let c = 0; c < 28; c++) { const k = s.g[r][c]; if (k === '.') el(X(c), Y(r), u * .13, u * .13, '#ffe6c0');
      else if (k === 'o' && (Math.floor(t * 4) % 2 || s.pause > 0)) leaf(X(c), Y(r), u * .42) }
  }
  // 大力丸＝一片貓薄荷葉
  function leaf(x, y, r) { g.save(); g.translate(x, y); g.rotate(-.6); P('#5ce05c', () => { g.moveTo(0, -r); g.quadraticCurveTo(r * .9, 0, 0, r); g.quadraticCurveTo(-r * .9, 0, 0, -r) }, r * .12, '#1a6a1a'); P(null, () => { g.moveTo(0, -r * .8); g.lineTo(0, r * .9) }, r * .1, '#1a6a1a'); g.restore() }
  // 主角：灰色虎斑小貓頭（有耳朵、鬍鬚，嘴巴一張一合），朝前進方向
  function cat(x, y, d, open, r, die = 0) {
    g.save(); g.translate(x, y); if (d === 1) g.scale(-1, 1); if (d === 0) g.rotate(-Math.PI / 2 * .35); if (d === 2) g.rotate(Math.PI / 2 * .35); if (die) { g.rotate(die * 8); g.scale(1 - die * .8, 1 - die * .8) }
    for (const k of [-1, 1]) P('#9aa0aa', () => { g.moveTo(k * r * .85, -r * .3); g.lineTo(k * r * .75, -r * 1.15); g.lineTo(k * r * .15, -r * .8) }, r * .08, '#3a3e46');
    for (const k of [-1, 1]) P('#ffb0b8', () => { g.moveTo(k * r * .68, -r * .45); g.lineTo(k * r * .68, -r * .95); g.lineTo(k * r * .32, -r * .72) });
    el(0, 0, r, r * .88, '#b4bac4', r * .08, '#3a3e46'); for (const k of [-.35, 0, .35]) P(null, () => { g.moveTo(k * r, -r * .86); g.lineTo(k * r * .8, -r * .5) }, r * .1, '#6a707c');
    el(r * .15, -r * .12, r * .14, r * .2, '#1a1c22'); el(r * .55, -r * .12, r * .14, r * .2, '#1a1c22'); el(r * .19, -r * .18, r * .05, r * .06, '#fff'); el(r * .59, -r * .18, r * .05, r * .06, '#fff');
    el(r * .62, r * .32, r * .3, r * .2 + open * r * .25, '#f4f4f4'); el(r * .65, r * .2, r * .09, r * .07, '#ff7a8a');
    if (open > .1) el(r * .66, r * .38 + open * r * .1, r * .14, open * r * .18, '#7a1c28');
    for (const k of [-1, 1]) P(null, () => { g.moveTo(r * .75, r * .25); g.lineTo(r * 1.25, r * .2 + k * r * .18) }, r * .05, '#2a2c32');
    g.restore();
  }
  // 狗：圓臉、兩隻垂耳、項圈；怕的時候變淡紫、發抖，被吃剩項圈飛回狗屋
  function dog(e, s, t, r) {
    const x = X(e.x), y = Y(e.y), [c1, c2, c3] = DOG[e.i], fr = e.fr && e.st !== 'eaten', end = fr && s.fr < 2 && Math.floor(t * 8) % 2;
    if (e.st === 'eaten' || e.st === 'enter') { P(null, () => g.ellipse(x, y + r * .2, r * .6, r * .35, 0, 0, TAU), r * .22, '#e02a3a'); el(x, y + r * .6, r * .2, r * .2, '#ffd23a'); return }
    const bd = fr ? (end ? '#ffffff' : '#b8a8f0') : c1, dk = fr ? (end ? '#d0d0e0' : '#6a58c0') : c2, sh = fr ? Math.sin(t * 50) * r * .06 : 0;
    g.save(); g.translate(x + sh, y);
    for (const k of [-1, 1]) P(dk, () => g.ellipse(k * r * .82, -r * .05 + (fr ? r * .15 : 0), r * .3, r * .62, k * .35, 0, TAU));
    el(0, 0, r * .82, r * .86, bd, r * .07, '#1a1a1a'); if (e.i === 1 && !fr) { el(-r * .35, -r * .35, r * .22, r * .18, '#222'); el(r * .4, r * .25, r * .14, r * .12, '#222') }
    el(0, r * .3, r * .42, r * .32, fr ? bd : c3); el(0, r * .15, r * .16, r * .11, '#1a1a1a');
    const lx = B.DX[e.d] * r * .14, ly = B.DY[e.d] * r * .12;
    if (fr) { for (const k of [-1, 1]) { P(null, () => { g.moveTo(k * r * .38 - r * .1, -r * .3); g.lineTo(k * r * .38 + r * .1, -r * .22) }, r * .09, '#2a1a5a') } P(null, () => { for (let i = 0; i < 5; i++) g[i ? 'lineTo' : 'moveTo'](-r * .3 + i * r * .15, r * .52 + (i % 2 ? -1 : 1) * r * .05) }, r * .07, '#2a1a5a') }
    else for (const k of [-1, 1]) { el(k * r * .32, -r * .22, r * .17, r * .2, '#fff'); el(k * r * .32 + lx, -r * .22 + ly, r * .09, r * .11, '#1a1a1a') }
    if (!fr) P(null, () => g.ellipse(0, r * .78, r * .5, r * .12, 0, 0, Math.PI), r * .14, ['#2a6ae0', '#e02a3a', '#f0c020', '#f08ac0'][e.i]);
    g.restore();
  }
  // 水果換成原創的貓咪零食
  function snack(k, x, y, r) {
    const n = k % 4; g.save(); g.translate(x, y);
    if (n === 0) { P('#f0a040', () => { g.ellipse(0, 0, r, r * .45, 0, 0, TAU) }, r * .08, '#7a4010'); P('#f0a040', () => { g.moveTo(r * .8, 0); g.lineTo(r * 1.3, -r * .45); g.lineTo(r * 1.3, r * .45) }, r * .08, '#7a4010'); el(-r * .55, -r * .1, r * .1, r * .1, '#1a1a1a') }
    else if (n === 1) { P('#ffffff', () => g.roundRect(-r * .5, -r * .7, r, r * 1.5, r * .2), r * .08, '#6a7080'); P('#4aa0f0', () => g.rect(-r * .5, -r * .1, r, r * .4)); P('#4aa0f0', () => g.rect(-r * .25, -r * .95, r * .5, r * .3)) }
    else if (n === 2) { P('#c8ccd6', () => g.roundRect(-r * .8, -r * .55, r * 1.6, r * 1.1, r * .2), r * .08, '#4a505c'); P('#e04a3a', () => g.rect(-r * .8, -r * .2, r * 1.6, r * .45)); el(0, r * .02, r * .2, r * .12, '#ffffff') }
    else { P('#d06a3a', () => g.ellipse(-r * .2, 0, r * .7, r * .55, -.4, 0, TAU), r * .08, '#6a2a10'); P('#f4f0e6', () => g.roundRect(r * .3, -r * .12, r * .8, r * .24, r * .1)) }
    g.restore();
  }
  function draw(q, w, h, S, t, safe) {
    g = q; if (w !== VW || h !== VH || !u) fit(w, h, safe); g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    const s = S || demo; walls(s, t); dots(s, t);
    if (s.fruit) snack(s.fruit.k, X(13.5), Y(17), u * .7);
    const dead = s.dead && s.pause > 0, cr = u * .78;
    if (!dead || s.pause > 1.2) for (const e of s.gh) dog(e, s, t, cr);
    const p = s.p, op = p.moving && s.pause <= 0 ? Math.abs(Math.sin(chomp)) : .3; if (!(s.over)) cat(X(p.x), Y(p.y), p.d, op, cr, dead ? Math.min(1, (1.8 - s.pause) / 1.4) : 0);
    // 停電夜：貓身邊以外變暗
    if (S && s.tw.id === 'dark' && !s.over) { const R0 = u * 5.5, gr = g.createRadialGradient(X(p.x), Y(p.y), R0 * .5, X(p.x), Y(p.y), R0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.93)'); g.fillStyle = gr; g.fillRect(ox, Y(-.5), 28 * u, 31 * u) }
    for (const o of pops) T(String(o.pts), X(o.x), Y(o.y), u * .9, '#5ef0ff');
    // 上方分數列、下方命與零食
    T('1UP', ox + u * 5, oy + u * .9, u, Math.floor(t * 3) % 2 || !S ? '#fff' : '#000'); T(String(s.score || '00'), ox + u * 7, oy + u * 2, u, '#fff', 'right');
    T('最高分', ox + 14 * u, oy + u * .9, u, '#fff', 'center', FC); T(String(Math.max(hi, s.score) || ''), ox + 16.5 * u, oy + u * 2, u, '#fff', 'right');
    for (let i = 0; i < Math.min(5, s.lives - (S && !s.over && !s.dead ? 1 : 0)); i++) cat(ox + (2.2 + i * 2) * u, oy + 35 * u, 3, .3, u * .7);
    for (let i = 0; i < Math.min(7, s.lv); i++) snack(Math.min(s.lv - i, 13) - 1, ox + (25.5 - i * 2) * u, oy + 35 * u, u * .62);
    if (S && s.pause > 0 && !s.dead && !s.next && s.t < 2.2) T('預備！', X(13.5), Y(17), u * 1.1, '#ffe03a', 'center', FC);
    // 本局狀況：開局橫幅 2 秒（不擋操作），之後在分數旁留小字
    if (S && s.tw) { if (s.t < 2.4 && s.tw.id !== 'normal') { const a = Math.min(1, (2.4 - s.t) * 3), y = Y(5); g.globalAlpha = a; g.fillStyle = 'rgba(10,10,30,.88)'; g.fillRect(ox + u * 2, y - u * 1.6, 24 * u, u * 3.2); g.strokeStyle = '#ffe03a'; g.lineWidth = 2; g.strokeRect(ox + u * 2, y - u * 1.6, 24 * u, u * 3.2); T('本局：' + s.tw.n, X(13.5), y - u * .6, u * 1.15, '#ffe03a', 'center', FC); T(s.tw.d, X(13.5), y + u * .8, u * .85, '#fff', 'center', FC); g.globalAlpha = 1 }
      T(s.tw.n, ox + 27.5 * u, oy + u * 2, u * .8, '#ffe03a', 'right', FC) }
    if (S && s.over) T('遊戲結束', X(13.5), Y(17), u * 1.1, '#ff4040', 'center', FC);
  }
  const demo = B.newGame({ seed: 7 }); demo.pause = 0;
  // 音效：合成（自己的）
  const tn = (f, d, ty = 'square', v = .05, f2) => { try { J.tone(f, d, ty, v, 0, f2) } catch (e) { } }; let tick = 0;
  function sfx(s) { for (const e of s.ev) switch (e.k) {
    case 'dot': tn(tick++ % 2 ? 520 : 390, .05, 'triangle', .05); break; case 'power': tn(300, .25, 'square', .06, 900); J.buzz(15); break;
    case 'bite': tn(200, .3, 'square', .07, 1200); J.buzz(25); pops.push({ pts: e.pts, x: e.x, y: e.y, t: .9 }); break;
    case 'eatfruit': tn(700, .2, 'triangle', .07, 1400); pops.push({ pts: e.pts, x: e.x, y: e.y, t: 1.5 }); break;
    case 'die': tn(700, 1.3, 'sawtooth', .07, 80); J.buzz([40, 40, 80]); break; case 'life': for (let i = 0; i < 4; i++) setTimeout(() => tn(900, .08, 'square', .05), i * 120); break;
    case 'clear': J.sfx && J.sfx('good'); break } }
  // 操作：整個畫面滑動（短短一滑就算，按著繼續滑可以連續換方向）；鍵盤方向鍵／WASD
  const KEYS = { ArrowUp: 0, KeyW: 0, ArrowLeft: 1, KeyA: 1, ArrowDown: 2, KeyS: 2, ArrowRight: 3, KeyD: 3 };
  const A = PGArcade({
    id: 'beans', resize: fit,
    start() { pops = []; swipe = null; hi = PGArcade.ls.get('beans.best', 0); const s = B.newGame({ seed: Math.random() * 1e9 | 0, last: PGArcade.ls.get('beans.tw', '') }); PGArcade.ls.set('beans.tw', s.tw.id); return s },
    tick(dt, s) { let acc = dt; while (acc > 1e-6) { const d = Math.min(acc, 1 / 60); B.step(s, d); sfx(s); acc -= d } if (s.p.moving) chomp += dt * 18; for (const o of pops) o.t -= dt; pops = pops.filter(o => o.t > 0); if (s.over) A.end(1.4) },
    draw,
    down(x, y, id) { swipe = { id, x, y } },
    move(x, y, id) { if (!swipe || swipe.id !== id || !A.S) return; const dx = x - swipe.x, dy = y - swipe.y, L = Math.max(14, u * 1.2); if (Math.abs(dx) < L && Math.abs(dy) < L) return; B.turn(A.S, Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 3) : (dy < 0 ? 0 : 2)); swipe.x = x; swipe.y = y },
    up(id) { if (swipe && swipe.id === id) swipe = null }, lift() { swipe = null },
    key(c, d) { if (d && c in KEYS && A.S) B.turn(A.S, KEYS[c]) },
    over(s) { const [b, nw] = PGArcade.best('beans', s.score); return { t: s.why, d: `${s.score.toLocaleString()} 分`, p: `${s.tw.n}・吃到第 ${s.lv} 關・` + (nw ? '個人新紀錄' : `個人最佳 ${b.toLocaleString()} 分`), score: s.score || null, submit: (v, e) => PGBoard.submit('beans', v, e) } }
  });
  window.__icon = (c, m) => { g = c; c.fillStyle = '#0a0a14'; c.fillRect(0, 0, 512, 512); const z = m ? .78 : 1; P(null, () => g.roundRect(256 - 220 * z, 256 - 220 * z, 440 * z, 440 * z, 60 * z), 26 * z, '#19c2a0'); for (let i = 0; i < 3; i++) { g.fillStyle = '#ffe6c0'; g.beginPath(); g.arc(256 + (60 + i * 55) * z, 300 * z + 256 * (1 - z), 12 * z, 0, TAU); g.fill() } cat(200 * z + 256 * (1 - z), 300 * z + 256 * (1 - z), 3, .7, 110 * z); leaf(380 * z + 256 * (1 - z), 150 * z + 256 * (1 - z), 60 * z) };
})();
