// 蛇的進化：畫面與操作
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const ls = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) { } } };
  const CC = { r: '#ff6b6b', g: '#7cf0a0', b: '#6bb8ff', y: '#ffd84a' };
  const cv = $('#cv'), cx = cv.getContext('2d');
  let S = null, daily = false, acc = 0, lastT = 0, raf = 0, paused = false, cs = 20;

  $('#daily').onclick = () => start(true); $('#free').onclick = () => start(false);
  $('#again').onclick = () => start(daily);
  $('#back').onclick = () => { $('#end').hidden = true; $('#game').hidden = true; $('#title').hidden = false; $('.home').hidden = false; showBest() };
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('snakeevo') };
  $('#pause').onclick = () => { if (S && !S.dead && !S.choice) { paused = true; $('#pz').hidden = false } };
  $('#resume').onclick = () => { paused = false; $('#pz').hidden = true; lastT = performance.now() };
  $('#quit').onclick = () => { $('#pz').hidden = true; paused = false; S.dead = true; end() };
  $('#opts').onclick = e => { const b = e.target.closest('.opt'); if (!b || !S) return; SE.choose(S, b.dataset.m); $('#pick').hidden = true; toast('第 ' + S.floor + ' 層'); hud(); lastT = performance.now() };

  let tt = 0;
  function toast(t, ms) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), ms || 900) }
  // 聲音：全站 PGJuice（pg.mute）；原本沒有靜音設定
  const J = window.PGJuice, sfx = n => { if (J) J.sfx(n) }, fx = (f, el, t, c) => { if (J) J[f](el, t, c) };
  const vib = () => { };

  // 滑動：移動超過 18px 就轉，手指不放可以連續轉
  let sx = 0, sy = 0, on = false;
  addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; on = true }, { passive: true });
  addEventListener('pointermove', e => {
    if (!on || !S || $('#game').hidden) return; const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
    SE.turn(S, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0)); sx = e.clientX; sy = e.clientY;
  }, { passive: true });
  addEventListener('pointerup', () => on = false); addEventListener('pointercancel', () => on = false);
  addEventListener('keydown', e => { const d = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3 }[e.key]; if (d != null && S) { SE.turn(S, d); e.preventDefault() } });

  function start(dl) {
    daily = dl; const day = SE.twDate();
    S = SE.newRun(dl ? 'day-' + day : 'free-' + Math.random());
    $('#title').hidden = true; $('.home').hidden = true; $('#end').hidden = true; $('#game').hidden = false;
    fit(); hud(); acc = 0; lastT = performance.now(); paused = false;
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    toast(dl ? '今日之塔 ' + day : '自由爬塔');
  }
  function fit() { const r = $('#wrap').getBoundingClientRect(), dpr = devicePixelRatio || 1; cs = Math.floor(Math.min(r.width / SE.W, r.height / SE.H)); const w = cs * SE.W, h = cs * SE.H; cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.width = w * dpr; cv.height = h * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0) }
  addEventListener('resize', () => { if (S) fit() });

  function loop(t) {
    raf = requestAnimationFrame(loop);
    if (!S) return;
    const dt = Math.min(250, t - lastT); lastT = t;
    if (!paused && !S.choice && !S.dead) {
      acc += dt; const ms = SE.tickMs(S);
      while (acc >= ms && !S.choice && !S.dead) { acc -= ms; SE.step(S); events() }
      if (S.choice) showPick(); if (S.dead) end();
    }
    draw(t);
  }
  function events() {
    for (const ev of S.log) {
      if (ev === 'eat') sfx('tick');
      else if (ev === 'combo') { sfx('coin'); fx('pop', $('#sc')); toast('同色連擊！') }
      else if (ev === 'kill') { sfx('good'); fx('pop', $('#sc')); fx('float', $('#sc'), '擊倒'); toast('敵蛇陣亡') }
      else if (ev === 'boss') { sfx('win'); fx('float', $('#sc'), '王蛇倒了'); toast('王蛇倒了！', 1400) }
      else if (ev === 'bite') sfx('tap')
      else if (ev === 'cut') { sfx('bad'); fx('shake', $('#wrap')); toast('被咬斷了') }
      else if (ev === 'shield') { sfx('put'); toast('硬頭擋下！') }
      else if (ev === 'phase') sfx('tick');
      else if (ev === 'exit') { sfx('good'); toast('出口開了！') }
      else if (ev === 'dead') { sfx('bad'); fx('shake', $('#wrap')) }
    }
    S.log.length = 0; hud();
  }
  function hud() {
    $('#fl').textContent = '第 ' + S.floor + ' 層'; $('#sc').textContent = S.score;
    $('#sh').textContent = (S.shield ? '🛡' + S.shield + ' ' : '') + (S.phase ? '👻' + S.phase : '');
    $('#pg').style.width = Math.min(100, S.eaten / S.need * 100) + '%';
    $('#muts').innerHTML = Object.entries(S.muts).map(([m, l]) => `<span style="color:${CC[SE.MUTS[m].c]}">${SE.MUTS[m].n}${l > 1 ? ' ' + l : ''}</span>`).join('');
  }
  function showPick() {
    if (!$('#pick').hidden) return;
    $('#pickT').textContent = '第 ' + S.floor + ' 層通過！選一個突變';
    $('#opts').innerHTML = S.choice.map(m => { const M = SE.MUTS[m], l = S.muts[m] || 0; return `<button class="opt" data-m="${m}"><b><span class="dot" style="background:${CC[M.c]}"></span>${M.n}${l ? ' → ' + (l + 1) + ' 級' : ''}</b><small>${M.d[l]}</small></button>` }).join('');
    $('#pick').hidden = false; sfx('win');
  }
  function end() {
    const tot = SE.total(S);
    $('#endF').textContent = '爬到第 ' + S.floor + ' 層'; $('#endS').textContent = S.score + ' 分 · 擊倒 ' + S.kills + ' 條 · 突變 ' + Object.values(S.muts).reduce((a, b) => a + b, 0) + ' 個';
    $('#board').innerHTML = ''; $('#end').hidden = false; fx('pop', $('#endF'));
    const k = daily ? 'se.bestDaily.' + SE.twDate() : 'se.best';
    if (tot > +(ls.get(k) || 0)) ls.set(k, tot);
    if (window.PGBoard) try { daily ? PGBoard.submitDaily('snakeevo', SE.validScore(tot) ? tot : null, $('#board')) : PGBoard.submit('snakeevo', SE.validScore(tot) ? tot : null, $('#board')) } catch (e) { }
  }
  function showBest() { const b = +(ls.get('se.best') || 0), d = +(ls.get('se.bestDaily.' + SE.twDate()) || 0); $('#best').textContent = [d && '今日：第 ' + Math.floor(d / 1e5) + ' 層 ' + d % 1e5 + ' 分', b && '自由最佳：第 ' + Math.floor(b / 1e5) + ' 層'].filter(Boolean).join('　') }
  showBest();
  if (J) { const mb = J.muteButton(); mb.id = 'mute'; document.body.appendChild(mb) }
  // 成品圖：標題＋最後畫面＋層數分數
  function pic() {
    const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.fillStyle = '#1a2c40'; g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.fillStyle = '#7cf0a0'; g.font = '900 96px system-ui,sans-serif'; g.fillText('蛇的進化', W / 2, 140);
    const sw = cv.width, sh = cv.height, sc = Math.min(760 / sw, 760 / sh), dw = sw * sc, dh = sh * sc;
    g.imageSmoothingEnabled = false; try { g.drawImage(cv, (W - dw) / 2, 200, dw, dh) } catch (e) { }
    g.fillStyle = '#7cf0a0'; g.font = '900 120px system-ui,sans-serif'; g.fillText($('#endF').textContent, W / 2, 1100);
    g.fillStyle = '#cde'; g.font = '700 40px system-ui,sans-serif'; g.fillText($('#endS').textContent, W / 2, 1180);
    return c;
  }
  const setPic = () => { if (window.PGBoard) PGBoard.pics.snakeevo = pic }; setPic(); addEventListener('load', setPic);

  // 場景畫在低解析畫布（一格 8 點）再不平滑放大成方塊像素
  const P = 8, lo = document.createElement('canvas'), lx = lo.getContext('2d');
  lo.width = SE.W * P; lo.height = SE.H * P;
  function rr(x, y, w, h) { lx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)) }
  const SWIRL = ['..wwww..', '.w....w.', 'w..ww..w', 'w.w..w.w', 'w.w.ww.w', 'w..w...w', '.w....w.', '..wwww..'];
  function draw(t) {
    const W = SE.W, H = SE.H; lx.clearRect(0, 0, W * P, H * P);
    lx.fillStyle = '#0b111c'; lx.fillRect(0, 0, W * P, H * P);
    lx.fillStyle = '#0f1724'; for (let y = 0; y < H; y++) for (let x = (y % 2); x < W; x += 2) lx.fillRect(x * P, y * P, P, P);
    if (S.muts.wrap) { lx.fillStyle = '#6bb8ff'; for (let i = 0; i < W * P; i += 4) { lx.fillRect(i, 0, 2, 1); lx.fillRect(i, H * P - 1, 2, 1) } for (let i = 0; i < H * P; i += 4) { lx.fillRect(0, i, 1, 2); lx.fillRect(W * P - 1, i, 1, 2) } }
    for (const k of S.walls) { const X = (k % W) * P, Y = Math.floor(k / W) * P; lx.fillStyle = '#1e2838'; lx.fillRect(X, Y, P, P); lx.fillStyle = '#4a5c78'; lx.fillRect(X, Y, P - 1, P - 1); lx.fillStyle = '#3a4a60'; lx.fillRect(X + 1, Y + 1, P - 3, P - 3) }
    for (const [k, v] of S.tmp) { const X = (k % W) * P, Y = Math.floor(k / W) * P; lx.fillStyle = v > 5 ? '#ff6b6b' : '#a84a4a'; lx.fillRect(X + 1, Y + 1, P - 2, P - 2); lx.fillStyle = '#5a2020'; lx.fillRect(X + 3, Y + 3, 2, 2) }
    if (S.exit) { const on = Math.sin(t / 150) > 0, X = S.exit.x * P, Y = S.exit.y * P; lx.fillStyle = '#2a2320'; lx.fillRect(X, Y, P, P); for (let j = 0; j < 8; j++)for (let i = 0; i < 8; i++) if (SWIRL[j][i] == 'w') { lx.fillStyle = on ? '#ffffff' : '#9fe8f0'; lx.fillRect(X + i, Y + j, 1, 1) } }
    for (const f of S.foods) { const X = f.x * P, Y = f.y * P; lx.fillStyle = '#2a2320'; lx.fillRect(X + 1, Y + 1, 6, 6); lx.fillStyle = CC[f.c]; lx.fillRect(X + 2, Y + 2, 4, 4); lx.fillStyle = '#ffffff'; lx.fillRect(X + 2, Y + 2, 1, 1) }
    for (const e of S.enemies) snake(e.body, e.boss ? '#c04ae0' : '#e08a3a', e.dir, e.boss);
    if (S.ghost) { lx.globalAlpha = .4; snake(S.ghost, '#bbffee', S.dir); lx.globalAlpha = 1 }
    snake(S.snake, S.shield ? '#a8ffd0' : '#4fdc84', S.dir, false, true);
    cx.imageSmoothingEnabled = false; cx.clearRect(0, 0, W * cs, H * cs); cx.drawImage(lo, 0, 0, W * cs, H * cs);
  }
  function dark(col) { const n = parseInt(col.slice(1, 7), 16); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => ('0' + (v * .6 | 0).toString(16)).slice(-2)).join('') }
  function snake(b, col, dir, boss, me) {
    const dk = dark(col);
    for (let i = b.length - 1; i >= 0; i--) {
      const p = b[i], X = p.x * P, Y = p.y * P, ins = i === 0 || boss ? 0 : 1;
      lx.fillStyle = '#2a2320'; lx.fillRect(X + ins, Y + ins, P - ins * 2, P - ins * 2);
      lx.fillStyle = i === 0 ? col : (i % 2 ? col : dk); lx.fillRect(X + ins + 1, Y + ins + 1, P - ins * 2 - 2, P - ins * 2 - 2);
    }
    if (me && S.muts.venom) { lx.fillStyle = '#ff6b6b'; for (let i = 2; i < b.length; i += 2) { const p = b[i]; lx.fillRect(p.x * P + 3, p.y * P + 3, 2, 2) } }
    const h = b[0], [dx, dy] = SE.DIRS[dir]; lx.fillStyle = '#000';
    for (const s of [-1, 1]) lx.fillRect(Math.round(h.x * P + 3 + dx * 2 - dy * s * 2), Math.round(h.y * P + 3 + dy * 2 + dx * s * 2), 2, 2);
  }
})();
