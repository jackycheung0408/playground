/* 屋頂跑酷：畫面、操作、存檔、排行榜。邏輯都在 core.js（PK）。 */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const cv = $('#cv'), cx = cv.getContext('2d');
  // 場景先畫在低解析畫布（每格 PX 個螢幕像素），再放大成方塊像素
  const PX = 3, lo = document.createElement('canvas'), lc = lo.getContext('2d');
  let D = 1 / PX;
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
  const SKINS = [{ n: '霓虹粉', c: '#ff4fa3', p: 0 }, { n: '青光', c: '#4fe3ff', p: 150 }, { n: '琥珀', c: '#ffb020', p: 300 }, { n: '螢光綠', c: '#7cff6b', p: 500 }, { n: '紫電', c: '#b07cff', p: 800 }];
  const POWN = { shield: '🛡 護盾', feather: '🪶 二段跳', magnet: '🧲 磁鐵', slow: '⏳ 慢動作' };
  let save = { best: ls.get('pk.best', 0), coins: ls.get('pk.coins', 0), own: ls.get('pk.own', [0]), skin: ls.get('pk.skin', 0) };
  let S = null, mode = '', running = false, paused = false, acc = 0, last = 0, camX = 0, camY = 0, shake = 0, deadT = 0, parts = [], stars = [];
  const keys = { j: 0, d: 0 }, ptr = new Map();
  let W = 0, H = 0, DPR = 1, SC = 1;

  // ---------- 小工具 ----------
  const h32 = (a, b) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); return ((h ^ (h >>> 12)) >>> 0) / 4294967296 };
  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    cv.width = W * DPR; cv.height = H * DPR; lo.width = Math.ceil(W / PX); lo.height = Math.ceil(H / PX); SC = Math.min(H / 560, W / 440);
    stars = []; for (let i = 0; i < 90; i++) stars.push([h32(i, 1) * W, h32(i, 2) * H * 0.7, h32(i, 3) * 1.4 + 0.3]);
  }
  addEventListener('resize', resize); resize();

  // ---------- 聲音 ----------
  function beep(f, d, type, vol, slide) { PGJuice.tone(f, d, type || 'square', (vol || 0.05) * 2.5, 0, slide) }
  // 靜音：全站 pg.mute；本款原本沒有靜音設定，舊 key 若有就轉過去
  try { const o = localStorage.getItem('pk.mute'); if (o === '1' && localStorage.getItem('pg.mute') == null) PGJuice.setMuted(true); localStorage.removeItem('pk.mute') } catch (e) { }
  $('#mT').append(PGJuice.muteButton());

  // ---------- 選單 ----------
  function dayInfo() { const d = ls.get('pk.daily', {}); return d.day === PK.twDate() ? d : { day: PK.twDate(), best: 0, tries: 0 } }
  function menu() {
    running = false; $('#title').hidden = false; $('#over').hidden = true; $('#hud').hidden = $('#hint').hidden = $('#pause').hidden = true; $('#home').hidden = false; $('#pows').textContent = '';
    $('#best').textContent = save.best.toLocaleString(); $('#coin').textContent = save.coins.toLocaleString();
    const d = dayInfo(); $('#dbest').textContent = '今日 ' + d.day.slice(5) + (d.best ? '・我的最佳 ' + d.best.toLocaleString() + 'm（跑了 ' + d.tries + ' 次）' : '・還沒跑');
    const box = $('#skins'); box.textContent = '';
    SKINS.forEach((k, i) => {
      const b = document.createElement('button'), own = save.own.includes(i);
      b.className = 'sk' + (save.skin === i ? ' on' : '') + (own ? '' : ' lock');
      const dot = document.createElement('i'); dot.style.background = k.c; b.appendChild(dot);
      b.appendChild(document.createTextNode(own ? k.n : '● ' + k.p));
      b.onclick = () => {
        if (!own) { if (save.coins < k.p) { b.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], 200); return } save.coins -= k.p; save.own.push(i); ls.set('pk.coins', save.coins); ls.set('pk.own', save.own) }
        save.skin = i; ls.set('pk.skin', i); menu();
      };
      box.appendChild(b);
    });
    demo();
  }
  $('#dailyBtn').onclick = () => start('daily');
  $('#freeBtn').onclick = () => start('free');
  $('#again').onclick = () => start(mode);
  $('#menu').onclick = menu;
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('parkour') };
  $('#pause').onclick = () => { paused = !paused; $('#pause').textContent = paused ? '▶' : 'Ⅱ'; last = performance.now() };

  function start(m) {
    mode = m; const seed = m === 'daily' ? PK.dailySeed(PK.twDate()) : (Math.random() * 4294967296) >>> 0;
    S = PK.newState(seed); parts = []; acc = 0; deadT = 0; shake = 0; paused = false; $('#pause').textContent = 'Ⅱ';
    camX = S.x - viewW() * 0.25; camY = S.y - viewH() * 0.62;
    keys.j = keys.d = 0; ptr.clear();
    $('#title').hidden = $('#over').hidden = true; $('#hud').hidden = $('#hint').hidden = $('#pause').hidden = false; $('#home').hidden = true;
    $('#hint').style.opacity = 1; setTimeout(() => $('#hint').style.opacity = 0, 3500);
    running = true; last = performance.now();
  }
  function demo() { // 選單背景：自己跑的示範
    S = PK.newState(12345); mode = ''; camX = S.x - viewW() * 0.25; camY = S.y - viewH() * 0.62; parts = [];
  }

  function gameOver() {
    running = false; const d = PK.dist(S);
    save.coins += S.coins; ls.set('pk.coins', save.coins);
    const nb = d > save.best; if (nb) { save.best = d; ls.set('pk.best', d) }
    let txt = S.why + '・撿到 ' + S.coins + ' 金幣';
    if (mode === 'daily') { const di = dayInfo(); di.tries++; if (d > di.best) di.best = d; ls.set('pk.daily', di); txt += '｜今日最佳 ' + di.best.toLocaleString() + 'm' }
    $('#ot').textContent = nb ? '新紀錄！' : mode === 'daily' ? '今日地圖' : '自由跑';
    $('#od').textContent = d.toLocaleString() + ' m'; $('#op').textContent = txt;
    const bd = $('#board'); bd.textContent = '';
    if (window.PGBoard) try { mode === 'daily' ? PGBoard.submitDaily('parkour', PK.validScore(d) ? d : null, bd) : PGBoard.submit('parkour', PK.validScore(d) ? d : null, bd) } catch (e) { }
    PGJuice.sfx(nb ? 'win' : 'bad'); if (nb) PGJuice.pop($('#od'));
    $('#over').hidden = false; $('#hud').hidden = $('#hint').hidden = $('#pause').hidden = true; $('#home').hidden = false;
  }

  // ---------- 操作：左半滑鏟、右半跳 ----------
  function syncPtr() { let j = 0, d = 0; for (const v of ptr.values()) v ? j = 1 : d = 1; keys.pj = j; keys.pd = d }
  cv.addEventListener('pointerdown', e => { e.preventDefault(); if (!running) return; ptr.set(e.pointerId, e.clientX > W / 2); syncPtr(); try { cv.setPointerCapture(e.pointerId) } catch (er) { } });
  const up = e => { ptr.delete(e.pointerId); syncPtr() };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
  addEventListener('keydown', e => { if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) { keys.j = 1; e.preventDefault() } if (['ArrowDown', 'KeyS'].includes(e.code)) { keys.d = 1; e.preventDefault() } });
  addEventListener('keyup', e => { if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) keys.j = 0; if (['ArrowDown', 'KeyS'].includes(e.code)) keys.d = 0 });
  document.addEventListener('visibilitychange', () => { if (document.hidden && running && !S.dead && !window.__pkAuto) { paused = true; $('#pause').textContent = '▶' } });

  // 示範用的小反射（選單背景）
  function demoInput(s) {
    if (s.wall >= 0) return { j: s.vy < 0 || (s.t * 120 | 0) % 2 === 0 };
    const a = s.x + 22;
    for (const o of s.obs) { if (o.gone || o.x + o.w < s.x || o.x > a + 200) continue; if (o.k === 'sign' && o.x < a + 40 + s.sp * 0.05) return { d: 1 }; if (o.k === 'vent' && o.x < a + s.sp * 0.22 && s.ground) return { j: 1 } }
    const b = PK.support(s, s.x); if (s.ground && b && b.x1 - a < s.sp * 0.08) return { j: 1 };
    return { j: !s.ground && s.vy < 0 };
  }

  // 成品圖：目前畫面加標題與成績
  const pic = () => { const w = 720, ch = Math.round(w * cv.height / cv.width), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = ch + 130;
    g.fillStyle = '#14183a'; g.fillRect(0, 0, w, c.height); g.drawImage(cv, 0, 130, w, ch);
    g.textAlign = 'center'; g.fillStyle = '#ff4fa3'; g.font = '900 46px Cubic11,system-ui,sans-serif'; g.fillText('屋頂跑酷', w / 2, 58);
    g.fillStyle = '#ffd166'; g.font = '900 40px Cubic11,system-ui,sans-serif'; g.fillText($('#od').textContent, w / 2, 112); return c };
  const setPic = () => { if (window.PGBoard) PGBoard.pics.parkour = pic }; setPic(); addEventListener('load', setPic);

  // ---------- 特效 ----------
  function puff(x, y, n, col, sp) { for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - 0.5) * (sp || 160), vy: -Math.random() * (sp || 160) * 0.7, t: 0, l: 0.35 + Math.random() * 0.3, c: col || '#9aa3d8', r: 2 + Math.random() * 2 }) }
  function onEvents() {
    for (const e of S.ev) {
      if (!mode) continue;
      if (e === 'j') beep(420, 0.08, 'square', 0.04, 640);
      else if (e === 'dj') { beep(560, 0.1, 'triangle', 0.05, 900); puff(S.x + 11, S.y, 8, '#fff', 120) }
      else if (e === 'wj') { beep(500, 0.08, 'square', 0.04, 760); puff(S.x + 22, S.y - 20, 6, '#ffd166', 140) }
      else if (e === 'land') puff(S.x + 11, S.y, 5)
      else if (e === 'coin') { beep(1200 + Math.random() * 200, 0.06, 'sine', 0.04, 1800); PGJuice.pop($('#hc')) }
      else if (e.startsWith('pow:')) { beep(660, 0.25, 'triangle', 0.06, 1320); PGJuice.buzz(15); puff(S.x + 11, S.y - 20, 16, '#7ff0ff', 220) }
      else if (e === 'shieldhit' || e === 'rescue') { beep(200, 0.3, 'sawtooth', 0.06, 900); shake = 10; PGJuice.buzz(30); puff(S.x + 11, S.y - 20, 20, '#4fe3ff', 260) }
      else if (e === 'die') { beep(300, 0.5, 'sawtooth', 0.07, 60); shake = 14; puff(S.x + 11, S.y - 20, 24, SKINS[save.skin].c, 300); PGJuice.buzz(120); PGJuice.shake($('#hm')) }
    }
  }

  // ---------- 主迴圈 ----------
  const viewW = () => W / SC, viewH = () => H / SC;
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
    if (paused) { draw(0); return }
    if (S) {
      if (S.dead) { deadT += dt; if (running && deadT > 0.9) gameOver(); if (!mode && deadT > 1.2) demo() }
      else {
        acc += dt;
        while (acc >= PK.DT) {
          acc -= PK.DT;
          const inp = mode && !window.__pkAuto ? { j: keys.j || keys.pj, d: keys.d || keys.pd } : demoInput(S);
          if (!mode || running) PK.step(S, inp);
          onEvents(); if (S.dead) break;
        }
        if (running) {
          $('#hm').textContent = PK.dist(S).toLocaleString() + 'm'; $('#hc').textContent = '● ' + S.coins;
          const p = []; if (S.shield) p.push(POWN.shield); for (const k of ['feather', 'magnet', 'slow']) if (S[k] > 0) p.push(POWN[k] + ' ' + Math.ceil(S[k]));
          const t = p.join('\n'); if ($('#pows').textContent !== t) { $('#pows').textContent = t; $('#pows').style.whiteSpace = 'pre' }
        }
      }
      // 鏡頭
      const tx = S.x - viewW() * 0.2, ty = S.y - viewH() * 0.58;
      camX += (tx - camX) * Math.min(1, dt * 12); camY += (ty - camY) * Math.min(1, dt * 4);
      if (Math.abs(tx - camX) > 300) camX = tx;
    }
    for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt } parts = parts.filter(p => p.t < p.l);
    shake = Math.max(0, shake - dt * 40);
    draw(dt);
  }

  // ---------- 畫圖 ----------
  const NEON = ['#ff4fa3', '#4fe3ff', '#ffd166', '#7cff6b', '#b07cff', '#ff7a4f'];
  function drawWorld() {
    const c = lc; c.setTransform(D, 0, 0, D, 0, 0); c.imageSmoothingEnabled = false;
    [['#0a0e2c', 0], ['#10153a', 0.2], ['#171a48', 0.4], ['#201c52', 0.6], ['#2e2060', 0.78], ['#442668', 0.92]].forEach(([col, y]) => { c.fillStyle = col; c.fillRect(0, y * H, W, H) });
    for (const [x, y, r] of stars) { c.fillStyle = r > 1 ? '#ffffff' : '#9aa3d8'; c.fillRect(x, y, PX, PX) }
    c.fillStyle = '#fff6d8'; { const mx = Math.round(W * 0.78 / PX) * PX, my = Math.round(H * 0.16 / PX) * PX; c.fillRect(mx - 21, my - 9, 42, 18); c.fillRect(mx - 15, my - 21, 30, 42); c.fillRect(mx - 9, my - 27, 18, 54); c.fillStyle = '#e8dcb0'; c.fillRect(mx - 9, my - 6, 9, 9) }
    if (!S) return;
    const sx = shake ? (Math.random() - 0.5) * shake : 0, sy = shake ? (Math.random() - 0.5) * shake : 0;
    // 遠景兩層
    layer(0.15, '#151640', 180, 90, 0.35, 11);
    layer(0.4, '#0f1033', 120, 60, 0.6, 23);
    c.setTransform(D * SC, 0, 0, D * SC, D * (sx - camX * SC), D * (sy - camY * SC));
    const vx0 = camX - 50, vx1 = camX + viewW() + 50, vbot = camY + viewH() + 20;
    // 大樓
    for (const b of S.bld) {
      if (b.x1 < vx0 || b.x0 > vx1) continue;
      c.fillStyle = '#05061a'; c.fillRect(b.x0, b.top, b.x1 - b.x0, vbot - b.top);
      c.fillStyle = '#262a5c'; c.fillRect(b.x0, b.top, b.x1 - b.x0, 4);
      c.fillStyle = '#12143a'; c.fillRect(b.x0, b.top + 4, 3, vbot - b.top); c.fillRect(b.x1 - 3, b.top + 4, 3, vbot - b.top);
      // 窗戶
      const cols = Math.floor((b.x1 - b.x0 - 30) / 34);
      for (let i = 0; i < cols; i++) for (let r = 0; r < 12; r++) {
        const wy = b.top + 30 + r * 42; if (wy > vbot) break; const wx = b.x0 + 18 + i * 34; if (wx < vx0 || wx > vx1) continue;
        const v = h32(b.i * 131 + i, r); if (v < 0.55) continue;
        c.fillStyle = v > 0.93 ? '#ffe9a8' : v > 0.8 ? '#e0a95a' : '#2c3168'; c.fillRect(wx, wy, 14, 20);
      }
      // 屋頂小東西（裝飾）
      if (h32(b.i, 7) > 0.5) { const ax = b.x0 + 30 + h32(b.i, 8) * (b.x1 - b.x0 - 60); c.strokeStyle = '#2a2f62'; c.lineWidth = 2; c.beginPath(); c.moveTo(ax, b.top); c.lineTo(ax, b.top - 50); c.stroke(); c.fillStyle = (S.t * 2 | 0) % 2 ? '#ff3a3a' : '#5a1020'; c.fillRect(ax - 2, b.top - 54, 4, 4) }
      if (b.wall) { c.fillStyle = '#ffd166'; for (let y = b.top + 20; y < b.top + 200; y += 26) c.fillRect(b.x0 - 1, y, 3, 10) }
    }
    // 障礙
    for (const o of S.obs) {
      if (o.gone || o.x + o.w < vx0 || o.x > vx1) continue;
      if (o.k === 'vent') {
        const hgt = o.y1 - o.y0; c.fillStyle = '#2b3266'; c.fillRect(o.x + 3, o.y0 + hgt * 0.6, 3, hgt * 0.4); c.fillRect(o.x + o.w - 6, o.y0 + hgt * 0.6, 3, hgt * 0.4);
        c.fillStyle = '#3c4588'; c.fillRect(o.x, o.y0, o.w, hgt * 0.65);
        c.fillStyle = '#5a66b8'; c.fillRect(o.x + 3, o.y0 + 3, o.w - 6, 3);
      } else {
        const col = NEON[Math.floor(h32(o.x | 0, 3) * NEON.length)];
        c.strokeStyle = '#2a2f62'; c.lineWidth = 3; c.beginPath(); c.moveTo(o.x + 8, o.y0); c.lineTo(o.x + 8, o.y0 - 400); c.moveTo(o.x + o.w - 8, o.y0); c.lineTo(o.x + o.w - 8, o.y0 - 400); c.stroke();
        c.fillStyle = '#0b0c22'; c.fillRect(o.x, o.y0, o.w, o.y1 - o.y0);
         c.strokeStyle = col; c.lineWidth = 3; c.strokeRect(o.x + 3, o.y0 + 3, o.w - 6, o.y1 - o.y0 - 6);
        c.lineWidth = 4; const n = Math.max(1, Math.floor((o.w - 20) / 22)), flick = h32(o.x | 0, S.t * 8 | 0) > 0.04;
        if (flick) for (let k = 0; k < n; k++) { const yy = o.y0 + 18 + h32(o.x | 0, k) * (o.y1 - o.y0 - 36); c.beginPath(); c.moveTo(o.x + 12 + k * 22, yy); c.lineTo(o.x + 24 + k * 22, yy + (h32(k, o.x | 0) - 0.5) * 20); c.stroke() }
        
      }
    }
    // 道具
    for (const it of S.items) {
      if (it.got || it.x < vx0 || it.x > vx1) continue;
      if (it.k === 'coin') { const sw = Math.abs(Math.sin(S.t * 5 + it.x * 0.05)); c.fillStyle = '#ffd166';  const cw = Math.max(PX / SC, Math.round((7 * sw + 1.5) / (PX / SC)) * (PX / SC)); c.fillStyle = '#2a2320'; c.fillRect(it.x - cw - PX / SC, it.y - 8 - PX / SC, cw * 2 + 2 * PX / SC, 16 + 2 * PX / SC); c.fillStyle = '#ffd166'; c.fillRect(it.x - cw, it.y - 8, cw * 2, 16); c.fillStyle = '#fff2b0'; c.fillRect(it.x - cw, it.y - 8, Math.min(cw, PX / SC), 16); c.shadowBlur = 0 }
      else {
        const col = { shield: '#4fe3ff', feather: '#ffffff', magnet: '#ff4f6a', slow: '#b07cff' }[it.k], bob = Math.sin(S.t * 4 + it.x) * 4;
        const u = PX / SC, art = (window.PK_ART || {})[{ shield: '🛡', feather: '🪶', magnet: '🧲', slow: '⏳' }[it.k]];
        c.fillStyle = '#14183a'; c.fillRect(it.x - 15, it.y + bob - 15, 30, 30); c.fillStyle = col; c.fillRect(it.x - 15, it.y + bob - 15, 30, u); c.fillRect(it.x - 15, it.y + bob + 15 - u, 30, u); c.fillRect(it.x - 15, it.y + bob - 15, u, 30); c.fillRect(it.x + 15 - u, it.y + bob - 15, u, 30);
        if (art) { const PAL = { k: '#2a2320', w: '#fff', r: '#e2453c', b: '#4aa3d8', B: '#2f6fa8', p: '#b07be0', P: '#6f3fa8', n: '#8b5a2b', l: '#d6dbe0' }, ox = Math.round(it.x / u) * u - art[0].length * u / 2, oy = Math.round((it.y + bob) / u) * u - art.length * u / 2; art.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] !== '.') { c.fillStyle = PAL[row[x]] || '#fff'; c.fillRect(ox + x * u, oy + y * u, u, u) } }) }
      }
    }
    runner(c);
    for (const p of parts) { c.globalAlpha = 1 - p.t / p.l; c.fillStyle = p.c; c.fillRect(p.x, p.y, p.r, p.r) } c.globalAlpha = 1;
    // 速度線＋慢動作
    c.setTransform(D, 0, 0, D, 0, 0);
    if (S.sp > 470 && !S.dead) { c.strokeStyle = 'rgba(255,255,255,' + Math.min(0.25, (S.sp - 470) / 600) + ')'; c.lineWidth = 1.5; for (let i = 0; i < 8; i++) { const y = h32(i, S.t * 20 | 0) * H, x = h32(S.t * 20 | 0, i) * W; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 80, y); c.stroke() } }
    if (S.slow > 0) { c.fillStyle = 'rgba(120,80,220,.12)'; c.fillRect(0, 0, W, H) }
  }
  function draw() {
    drawWorld();
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.imageSmoothingEnabled = false; cx.drawImage(lo, 0, 0, lo.width, lo.height, 0, 0, lo.width * PX * DPR, lo.height * PX * DPR);
    if (paused) { cx.fillStyle = 'rgba(0,0,0,.5)'; cx.fillRect(0, 0, cv.width, cv.height); cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.fillStyle = '#fff'; cx.font = '900 28px Cubic11,system-ui'; cx.textAlign = 'center'; cx.fillText('暫停中', W / 2, H / 2) }
  }
  function layer(par, col, bw, bh, light, salt) {
    const c = lc, base = H * 0.95, off = camX * SC * par, wdt = bw * SC;
    const i0 = Math.floor(off / wdt) - 1, n = Math.ceil(W / wdt) + 2;
    for (let k = 0; k < n; k++) {
      const i = i0 + k, x = i * wdt - off, hh = (0.35 + h32(i, salt) * 0.6) * H * (par < 0.3 ? 0.55 : 0.4) + bh * SC * 0.2;
      c.fillStyle = col; c.fillRect(x, base - hh, wdt - 6 * SC, hh + H);
      for (let r = 0; r < 10; r++) for (let q = 0; q < 3; q++) if (h32(i * 7 + q, r + salt) > 1 - light * 0.3) { c.fillStyle = 'rgba(255,220,150,' + (light * 0.35) + ')'; c.fillRect(x + (8 + q * 0.28 * bw) * SC, base - hh + (10 + r * 24) * SC, 6 * SC, 9 * SC) }
    }
  }
  function runner(c) {
    const s = S, col = SKINS[save.skin].c, x = s.x + 11, y = s.y, ph = s.x * 0.06;
    c.save(); c.translate(x, y);
    if (s.inv > 0 && (s.t * 20 | 0) % 2) c.globalAlpha = 0.4;
    c.lineCap = 'butt'; c.lineJoin = 'miter';
    let hip, head, l1, l2, a1, a2, lean = 0.25;
    if (s.slide) { hip = [-2, -8]; head = [12, -16]; l1 = [[-12, -4], [-24, -2]]; l2 = [[-10, -6], [-20, -8]]; a1 = [[16, -10], [22, -6]]; a2 = [[4, -10], [-4, -4]] }
    else if (s.wall >= 0) { hip = [0, -18]; head = [4, -36]; l1 = [[8, -10], [10, -2]]; l2 = [[6, -16], [10, -12]]; a1 = [[8, -34], [10, -42]]; a2 = [[8, -28], [11, -36]] }
    else if (!s.ground) { const tk = s.vy < 0 ? 1 : 0.6; hip = [0, -18]; head = [4, -36]; l1 = [[8, -12], [2, -4 * tk]]; l2 = [[-6, -12], [-12, -6]]; a1 = [[10, -32], [16, -38]]; a2 = [[-8, -30], [-14, -26]] }
    else { const a = Math.sin(ph), b2 = Math.cos(ph); hip = [0, -18]; head = [5, -36]; l1 = [[a * 9, -9], [a * 12 - 2, -Math.max(0, b2) * 6]]; l2 = [[-a * 9, -9], [-a * 12 - 2, -Math.max(0, -b2) * 6]]; a1 = [[a * -7 + 4, -26], [a * -10 + 6, -20]]; a2 = [[a * 7 + 4, -26], [a * 10 + 6, -20]] }
    // 圍巾
    const neck = [(hip[0] + head[0]) / 2 + 1, head[1] + 7];
    c.strokeStyle = col; c.lineWidth = 4;  c.beginPath(); c.moveTo(neck[0], neck[1]);
    for (let k = 1; k <= 4; k++) c.lineTo(neck[0] - k * 7, neck[1] + Math.sin(s.t * 18 - k) * 3 + k * (s.vy < 0 ? 2 : -0.5));
    c.stroke();
    // 身體（剪影＋描邊光）
    const limb = (p, q) => { c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0][0], q[0][1]); c.lineTo(q[1][0], q[1][1]); c.stroke() };
    for (const [w, st] of [[8, 'rgba(140,200,255,.55)'], [5.5, '#05050c']]) {
      c.strokeStyle = st; c.lineWidth = w;
      limb(hip, l2); limb(hip, l1);
      const sh = [(hip[0] * 0.3 + head[0] * 0.7), head[1] + 8];
      c.beginPath(); c.moveTo(hip[0], hip[1]); c.lineTo(sh[0], sh[1]); c.stroke();
      limb(sh, a2); limb(sh, a1);
      c.fillStyle = st; { const hr = w === 8 ? 7.5 : 6; c.fillRect(head[0] - hr, head[1] - hr, hr * 2, hr * 2) }
    }
    void lean;
    if (s.shield) { c.strokeStyle = 'rgba(79,227,255,.8)'; c.lineWidth = 2;  c.lineWidth = 3; c.strokeRect(-24, -48, 52, 56); c.shadowBlur = 0 }
    if (s.feather > 0 && s.jumps > 0) { c.fillStyle = '#fff'; c.globalAlpha = 0.7; c.fillRect(-16, -26, 16, 4) }
    c.restore();
  }

  menu();
  requestAnimationFrame(t => { last = t; frame(t) });
  // 測試用掛鉤
  window.__pk = { get S() { return S }, start, keys };
})();
