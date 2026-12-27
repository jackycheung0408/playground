// 重力迷宮：畫面與操作
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const ls = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) { } } };
  const cv = $('#cv'), ctx = cv.getContext('2d');
  const { spr, pick, hash, dith } = PXA;
  let S = null, cur = null, raf = 0, last = 0;
  let mode = ls.get('tm.mode') || 'tilt', gyro = null, base = null, gotGyro = false, drag = null, keys = {};
  const tilt = { x: 0, y: 0 };

  function prog() { try { return JSON.parse(ls.get('tm.prog') || '{}') } catch (e) { return {} } }
  const fmt = ms => (ms / 1000).toFixed(2);
  function menu() {
    const p = prog(), un = p.un || 0;
    $('#lvls').innerHTML = TM.LEVELS.map((L, i) => `<button class="lv ${p['b' + i] ? 'done' : ''}" data-i="${i}" ${i > un ? 'disabled' : ''}>${i + 1}<small>${p['b' + i] ? fmt(p['b' + i]) + 's' : L.n}</small></button>`).join('');
    let d = {}; try { d = JSON.parse(ls.get('tm.daily') || '{}') } catch (e) { }
    $('#dbest').textContent = d.day === TM.twDate() ? `今日最佳 ${fmt(d.ms)} 秒` : '今天還沒挑戰';
    $('#rbest').textContent = (+ls.get('tm.rush') || 0) ? `連解最佳 ${ls.get('tm.rush')} 題` : '限時內滾到幾個終點就幾分，跳過扣 20 秒';
    $('#mode').textContent = mode === 'tilt' ? '操作：轉手機（點換成拖曳）' : '操作：手指拖曳（點換成轉手機）';
  }
  $('#lvls').onclick = e => { const b = e.target.closest('.lv'); if (b && !b.disabled) begin(+b.dataset.i) };
  $('#daily').onclick = () => begin('d');
  $('#rush').onclick = () => begin('r');
  $('#skip').onclick = () => { if (!rush || !S) return; rush.left -= TM.RUSH_SKIP; toast('跳過 -' + TM.RUSH_SKIP + ' 秒'); if (rush.left <= 0) return rushEnd(); load(TM.rush(rush.n, rseed())) };
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('tiltmaze') };
  $('#mode').onclick = () => { mode = mode === 'tilt' ? 'drag' : 'tilt'; ls.set('tm.mode', mode); menu() };
  $('#quit').onclick = $('#back').onclick = () => { stop(); S = null; $('#end').hidden = true; $('#game').hidden = true; $('#title').hidden = false; $('.home').hidden = false; unlockScreen(); place(); menu() };
  $('#again').onclick = () => begin(cur);
  $('#next').onclick = () => begin(cur === 'd' || cur === 'r' ? cur : Math.min(11, cur + 1));
  let rush = null; const rseed = () => (Math.random() * 4294967296) >>> 0;
  $('#cal').onclick = () => { base = gyro; toast('已歸零') };

  let tt = 0;
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 900) }
  // 聲音：全站 PGJuice（pg.mute）；沒有舊的靜音設定
  const SFX = { 160: 'bad', 500: 'bad', 700: 'tap', 880: 'coin', 220: 'tick', 990: 'good' };
  function beep(f) { if (window.PGJuice) PGJuice.sfx(SFX[f] || 'tap') }
  function vib() { }

  addEventListener('deviceorientation', e => {
    if (e.beta == null) return; gotGyro = true; gyro = TM.gravity(e.beta, e.gamma);
    if (!base) base = gyro;
  });
  async function askGyro() {
    const D = window.DeviceOrientationEvent;
    if (D && typeof D.requestPermission === 'function') { try { const r = await D.requestPermission(); if (r !== 'granted') { mode = 'drag'; toast('沒開陀螺儀，改用拖曳') } } catch (e) { mode = 'drag' } }
  }
  // ---- 畫面方向：開局時的方向 a0 固定住，系統把網頁轉了就把整個遊戲反向轉回來 ----
  const angle = () => (screen.orientation && screen.orientation.angle != null ? screen.orientation.angle : window.orientation || 0);
  let a0 = 0, rot = 0, seen = '';
  const locked = () => S && !$('#game').hidden && $('#end').hidden && mode === 'tilt';
  function place() {
    rot = locked() ? ((angle() - a0) % 360 + 360) % 360 : 0; seen = angle() + ',' + innerWidth + ',' + innerHeight;
    const st = $('#stage').style, side = rot === 90 || rot === 270;
    st.width = side ? innerHeight + 'px' : ''; st.height = side ? innerWidth + 'px' : ''; st.left = side ? (innerWidth - innerHeight) / 2 + 'px' : ''; st.top = side ? (innerHeight - innerWidth) / 2 + 'px' : '';
    st.transform = rot ? `rotate(${-rot}deg)` : ''; $('#stage').dataset.rot = rot; if (S && !$('#game').hidden) fit();
  }
  for (const [t, e] of [[window, 'resize'], [window, 'orientationchange'], [screen.orientation, 'change']]) if (t && t.addEventListener) t.addEventListener(e, () => place());
  // Android 可以真的鎖住方向（要先全螢幕）；iPhone 不支援，靠上面的反向轉
  let full = false;
  async function lockScreen() { const o = screen.orientation; if (mode !== 'tilt' || !o || !o.lock || !matchMedia('(pointer:coarse)').matches) return;
    try { if (!document.fullscreenElement && !matchMedia('(display-mode:standalone)').matches) { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); full = true } await o.lock(o.type) } catch (e) { } }
  function unlockScreen() { try { screen.orientation && screen.orientation.unlock && screen.orientation.unlock() } catch (e) { } if (full && document.fullscreenElement) document.exitFullscreen().catch(() => { }); full = false }
  // 拖曳：從按下的地方往哪拉，就往哪傾
  $('#wrap').addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; try { $('#wrap').setPointerCapture(e.pointerId) } catch (er) { } });
  $('#wrap').addEventListener('pointermove', e => { if (drag) [drag.dx, drag.dy] = TM.toFrame(e.clientX - drag.x, e.clientY - drag.y, 360 - rot) });
  const up = () => drag = null; $('#wrap').addEventListener('pointerup', up); $('#wrap').addEventListener('pointercancel', up);
  addEventListener('keydown', e => keys[e.key] = 1); addEventListener('keyup', e => keys[e.key] = 0);
  const cl = v => Math.max(-1, Math.min(1, v));
  function readTilt() {
    let x = 0, y = 0;
    if (mode === 'tilt' && gyro && base) {
      const v = TM.relTilt(gyro, base);[x, y] = TM.toFrame(v[0], v[1], a0);
    } else if (drag) { x = cl(drag.dx / 70); y = cl(drag.dy / 70) }
    if (keys.ArrowLeft) x = -1; if (keys.ArrowRight) x = 1; if (keys.ArrowUp) y = -1; if (keys.ArrowDown) y = 1;
    if (window.__tmTilt) { x = __tmTilt.x; y = __tmTilt.y }
    tilt.x = x; tilt.y = y;
  }

  async function begin(which) {
    if (mode === 'tilt') { await askGyro(); await lockScreen() } a0 = angle();
    cur = which; const day = TM.twDate();
    rush = which === 'r' ? { n: 0, left: TM.RUSH_T } : null;
    const L = which === 'r' ? TM.rush(0, rseed()) : which === 'd' ? TM.daily(day) : TM.level(which);
    $('#skip').hidden = !rush;
    load(L); S.day = day; base = gyro;
    $('#title').hidden = true; $('.home').hidden = true; $('#end').hidden = true; $('#game').hidden = false; place();
    $('#hint').textContent = mode === 'tilt' ? '轉動手機滾珠子；拿不平就按「歸零」' : '手指按住往想滾的方向拉';
    stop(); last = performance.now(); raf = requestAnimationFrame(loop);
    setTimeout(() => { if (S && mode === 'tilt' && !gotGyro) { mode = 'drag'; $('#hint').textContent = '這台沒有陀螺儀，改用拖曳：按住往方向拉' } }, 1500);
  }
  function load(L) {
    S = TM.newState(L); shrink = 0; bits = []; trail = [];
    $('#lvn').textContent = cur === 'r' ? `已解 ${rush.n} 題・${L.name}` : cur === 'd' ? '今日挑戰 ' + TM.twDate().slice(5) : `第 ${cur + 1} 關・${L.name}`;
    fit();
  }
  function rushEnd() {
    stop(); rush.left = 0; const n = rush.n; if (window.PGJuice) PGJuice.sfx(n ? 'win' : 'bad');
    $('#endN').textContent = '時間到！限時連解'; $('#endT').textContent = n + ' 題';
    const best = +ls.get('tm.rush') || 0; if (n > best) ls.set('tm.rush', n);
    $('#endS').textContent = n > best && n ? '新紀錄！' : best ? `最佳 ${best} 題` : '';
    $('#next').hidden = true; $('#board').innerHTML = '';
    if (window.PGBoard) try { PGBoard.submit('tiltmaze', TM.validRush(n) ? n : null, $('#board')) } catch (e) { }
    window.__tm = { rush: n };
    $('#end').hidden = false; place();
  }
  function stop() { cancelAnimationFrame(raf) }
  // 一格 c 個美術像素，放大成整數倍的螢幕像素，邊緣才會乾淨
  let c = 16, art = null;
  function fit() {
    const w = $('#wrap').clientWidth - 12, h = $('#wrap').clientHeight - 14, L = S.L, dpr = devicePixelRatio || 1, t = Math.min(w / L.W, h / L.H) * dpr, m = Math.max(1, Math.round(t / 18)); if (!(t > 8)) return;
    c = Math.max(8, Math.floor(t / m)); cv.width = c * L.W; cv.height = c * L.H; cv.style.width = c * m / dpr * L.W + 'px'; cv.style.height = c * m / dpr * L.H + 'px'; art = null; draw();
  }
  let shrink = 0, fell = null, boing = 0, bits = [], trail = []; const lean = { x: 0, y: 0 };
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (seen !== angle() + ',' + innerWidth + ',' + innerHeight) place();
    readTilt(); const k1 = Math.min(1, dt * 12); lean.x += (tilt.x - lean.x) * k1; lean.y += (tilt.y - lean.y) * k1;
    if (rush) { rush.left -= dt; if (rush.left <= 0) return rushEnd() }
    if (shrink > 0) { shrink -= dt; S.t += dt; draw(); return }
    const n = Math.max(1, Math.ceil(dt * 120));
    for (let i = 0; i < n && !S.done; i++) {
      const ox = S.x, oy = S.y;
      TM.step(S, tilt.x, tilt.y, dt / n);
      for (const e of S.ev) {
        if (e === 'fall') { shrink = .45; fell = [Math.floor(ox) + .5, Math.floor(oy) + .5, ox, oy]; beep(160); if (window.PGJuice) PGJuice.shake($('#wrap')); toast('掉下去了！') }
        else if (e === 'spring') { beep(700); boing = .25; puff(S.x, S.y, '#ffd0a0', 8) }
        else if (e === 'switch') { beep(880); toast('門打開了'); puff(S.x, S.y, '#fff0a0', 14) }
        else if (e === 'bump') beep(220);
      }
      if (shrink > 0) break;
    }
    $('#time').textContent = rush ? Math.max(0, rush.left).toFixed(1) : S.t.toFixed(2);
    draw();
    if (S.done) finish();
  }
  function finish() {
    if (rush) { rush.n++; beep(990); if (window.PGJuice) { PGJuice.pop($('#lvn')); } toast(`第 ${rush.n} 題！`); load(TM.rush(rush.n, rseed())); return }
    stop(); if (window.PGJuice) PGJuice.sfx('win');
    const ms = Math.round(S.t * 1000);
    $('#endT').textContent = fmt(ms) + ' 秒'; $('#endS').textContent = `掉洞 ${S.falls} 次`;
    $('#board').innerHTML = '';
    if (cur === 'd') {
      $('#endN').textContent = '今日挑戰完成！'; $('#next').hidden = true;
      let d = {}; try { d = JSON.parse(ls.get('tm.daily') || '{}') } catch (e) { }
      if (d.day !== S.day || ms < d.ms) ls.set('tm.daily', JSON.stringify({ day: S.day, ms }));
      if (window.PGBoard) try { PGBoard.submitDaily('tiltmaze', TM.validScore(ms) ? ms : null, $('#board')) } catch (e) { }
    } else {
      const p = prog(), old = p['b' + cur];
      if (!old || ms < old) p['b' + cur] = ms; p.un = Math.max(p.un || 0, cur + 1); ls.set('tm.prog', JSON.stringify(p));
      $('#endN').textContent = `第 ${cur + 1} 關過關！` + (old && ms < old ? '新紀錄' : old ? `（最佳 ${fmt(old)}）` : '');
      $('#next').hidden = cur >= 11;
    }
    window.__tm = { ms, falls: S.falls, lv: cur };
    $('#end').hidden = false; place();
  }

  // ---- 畫面（像素畫）：地板和牆整張先算好，會動的機關每格另外疊上去 ----
  const THEME = [ // 木盒、石廟、夜市霓虹
    { f: ['#8a5a30', '#b8804a', '#d8a468', '#ecc48c'], w: ['#3a1a10', '#6a3418', '#965024', '#c0743a'], hi: '#e8a864', fr: ['#2a120a', '#4e2410', '#6e3818'], kind: 0 },
    { f: ['#6a7060', '#98a088', '#bcc4a8', '#d8dcc4'], w: ['#1c3430', '#2c5448', '#40786a', '#60a08c'], hi: '#9cd8bc', fr: ['#122420', '#1e3c34', '#2c5448'], kind: 1 },
    { f: ['#2c2450', '#40346c', '#54448a', '#6c5aa8'], w: ['#5a1840', '#922a58', '#c8447a', '#f0709c'], hi: '#ffb0cc', fr: ['#341028', '#5a1840', '#7c2450'], kind: 1 }];
  const DOORS = [['#0c3c5c', '#1c78b0', '#4fc3f7', '#c0f0ff'], ['#5c1440', '#b03074', '#ff7ab8', '#ffd0e8'], ['#24500c', '#4c9020', '#9be15d', '#e4ffc0']], O = '#1a0e10';
  let sp = {}, spK = '';
  const themeOf = () => THEME[cur === 'd' ? 2 : Math.min(2, (cur === 'r' ? rush.n % 12 : cur) / 4 | 0)];
  function buildBoard(L, th) {
    const g = L.g, at = (x, y) => (g[y] && g[y][x]) || '#', W = x => x === '#', fh = Math.round(c * .3), sh = Math.round(c * .24);
    return spr(c * L.W, c * L.H, (X, Y) => { const x = X / c | 0, y = Y / c | 0, u = X % c, v = Y % c, k = at(x, y);
      if (W(k)) { const l = !W(at(x - 1, y)), r = !W(at(x + 1, y)), t = !W(at(x, y - 1)), b = !W(at(x, y + 1));
        if (l && u === 0 || r && u === c - 1 || t && v === 0 || b && v === c - 1) return O;
        if (b && v >= c - fh) { if (v === c - fh) return O; return pick(th.fr, .8 - (v - c + fh) / fh * .6 + (hash(X >> 2, y) - .5) * .25, X, Y) }
        if (t && v === 1 || l && u === 1) return th.hi;
        const n = th.kind ? (hash(X >> 1, Y >> 1) - .5) * .18 : (Math.sin(Y * .9 + Math.sin(X * .13 + y) * 2) * .5) * .3;
        return pick(th.w, .62 - Y / (c * L.H) * .12 + n, X, Y) }
      let s = .7 + (hash(x, y) - .5) * .2; if (W(at(x, y - 1)) && v < sh) s -= .42; if (W(at(x - 1, y)) && u < sh * .8) s -= .34; else if (W(at(x - 1, y - 1)) && u < sh * .8 && v < sh) s -= .34;
      const du = u - (c - 1) / 2, dv = v - (c - 1) / 2, q = Math.hypot(du, dv) / c;
      if (k === '~') { const wv = Math.sin(X * .5 + Math.sin(Y * .35) * 2) * .5; return pick(['#04101c', '#0a2438', '#123c58', '#1c5c7c'], .42 + wv * .25 - (W(at(x, y - 1)) && v < sh ? .3 : 0), X, Y) }
      if (k === 'O') { if (q < .43) return q > .39 ? (du + dv > 0 ? th.f[3] : th.f[0]) : q > .33 ? O : pick(['#000000', '#120a10', '#2a1a20'], .15 + (du + dv) / c * .7, X, Y) }
      if (k === 'S' && (Math.abs(q - .4) < .035 || Math.abs(q - .3) < .02)) return '#ffffff';
      if (th.kind) { if (u === 0 || v === 0) s -= .28; else if (u === 1 || v === 1) s += .14; s += (hash(X, Y) - .5) * .12 } else { if (v === 0 && (y % 1 === 0)) s -= .3; if (u === 0 && (x + y) % 2) s -= .25; s += Math.sin(X * .35 + Math.sin(Y * 1.3 + x) * 1.2 + y * 3) * .09 }
      return pick(th.f, s, X, Y) }) }
  const ball = r => spr(r * 2 + 3, r * 2 + 3, (x, y) => { const d = r + 1, dx = x - d, dy = y - d, q = Math.hypot(dx, dy); if (q > r + .6) return null; if (q > r - .4) return '#141a28'; const h = Math.hypot(dx + r * .38, dy + r * .4) / r; if (h < .24) return '#ffffff'; return pick(['#2c3850', '#5c6c88', '#94a6bc', '#ccd8e4', '#f8fcff'], 1.02 - h * .72 + (dx + dy > r * .75 ? .22 : 0), x, y) });
  function sprite(k, id, st) { const key = k + id + st; if (sp[key]) return sp[key]; const m = (c - 1) / 2, pal = DOORS[id] || DOORS[0], R = (x, y) => Math.hypot(x - m, y - m) / c;
    return sp[key] = spr(c, c, (x, y) => { const q = R(x, y), dx = (x - m) / c, dy = (y - m) / c;
      if (k === 'J') { const e = .36 + st * .05; if (q > e + .06) return null; if (q > e) return O; if (q > e - .07) return dx + dy < 0 ? '#ffb050' : '#a8481c'; if (q > .21) return pick(['#8a1c10', '#e0482c', '#ff8a50'], .7 - (dx + dy) * .9, x, y); if (q > .16) return O; return pick(['#e0a020', '#ffd850', '#fff8c8'], .7 - (dx + dy) * 1.6, x, y) }
      if (k === 'M') { const up = dy < -.02, a = Math.hypot(dx, dy + .02), leg = Math.abs(Math.abs(dx) - .25); const on = up ? Math.abs(a - .25) < .115 : leg < .115 && dy < .36, near = up ? Math.abs(a - .25) < .175 : leg < .175 && dy < .42; if (!near) return null; if (!on) return O; return dy > .18 ? (dx < 0 ? '#ffffff' : '#c8d4e0') : pick(['#8a1420', '#e03440', '#ff8078'], .75 - (dx + dy) * .9, x, y) }
      if (k === 'K') { if (q > .4) return null; if (q > .35) return O; if (q > .27) return dx + dy < 0 ? '#e8ecf0' : '#7a8494'; return st ? pick(['#20242c', '#404854'], .6 - (dx + dy), x, y) : pick(pal, .8 - (dx + dy) * 1.1, x, y) }
      if (k === 'D') { const e = Math.min(x, y, c - 1 - x, c - 1 - y); if (st) return e < 2 && (x < c * .28 || x > c * .72) && (y < c * .28 || y > c * .72) ? pal[1] : null; if (e === 0) return O; if (e === 1) return pal[3]; if (e === c) return O; const br = x % Math.max(4, c / 4 | 0); if (Math.abs(dx) + Math.abs(dy) * .8 < .2) return Math.abs(dx) < .05 && Math.abs(dy) < .1 ? O : '#fff4c0'; return br === 0 ? pal[0] : pick(pal, .55 - dy * .5 + (br === 1 ? .25 : 0), x, y) }
      if (k === 'P') { const e = Math.min(x, y, c - 1 - x, c - 1 - y); if (e === 0) return O; const pl = Math.max(3, c / 4 | 0); if (y % pl === 0) return '#4a2410'; if ((x === 3 || x === c - 4) && y % pl === (pl >> 1)) return '#ffe0a0'; return pick(['#6a3a18', '#a8682c', '#d89c50', '#f4c880'], .72 + (y % pl === 1 ? .2 : 0) - dx * .2 + (hash(x >> 2, y) - .5) * .2, x, y) }
      // 終點：金色圓盤＋星星
      if (q > .46) return null; if (q > .41) return O; if (q > .34) return dx + dy < 0 ? '#fff0a8' : '#c8841c'; const an = Math.atan2(dy, dx) + Math.PI / 2 + .6283, w = ((an % 1.2566) + 1.2566) % 1.2566 - .6283, sr = .13 + .2 * Math.pow(Math.abs(w) / .6283, 1.5); return q < sr ? '#fff8d8' : pick(['#8a3a10', '#c8641c', '#e89030'], .6 - (dx + dy) * .8, x, y) }) }
  function puff(x, y, col, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 1 + Math.random() * 3; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: .3 + Math.random() * .3, c: col }) } }
  function draw() {
    if (!S || !cv.width) return; const L = S.L, th = themeOf(), key = c + ',' + THEME.indexOf(th); if (spK !== key) { sp = {}; spK = key; art = null } if (!art) art = buildBoard(L, th);
    const t = performance.now() / 1000, B = Math.round, put = (im, x, y) => ctx.drawImage(im, B(x * c), B(y * c)); ctx.imageSmoothingEnabled = false; ctx.drawImage(art, 0, 0); boing = Math.max(0, boing - .016);
    for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) { const k = L.g[y][x];
      if (k === 'J') put(sprite('J', 0, boing > 0 && Math.hypot(S.x - x - .5, S.y - y - .5) < 2 ? 1 : 0), x, y);
      else if (k === 'M') { const q = t * .9 % 1; ctx.globalAlpha = (1 - q) * .4; ctx.strokeStyle = '#ff9a90'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc((x + .5) * c, (y + .5) * c, (2.4 - q * 1.9) * c, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; put(sprite('M', 0, 0), x, y) }
      else if (k === 'K') { const id = L.sw[x + ',' + y]; put(sprite('K', id, S.open.has(id) ? 1 : 0), x, y) }
      else if (k === 'D') { const id = L.door[x + ',' + y]; put(sprite('D', id, S.open.has(id) ? 1 : 0), x, y) }
      else if (k === 'G') { const q = t * .8 % 1; ctx.globalAlpha = 1 - q; ctx.strokeStyle = '#ffe890'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc((x + .5) * c, (y + .5) * c, (.45 + q * .4) * c, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; put(sprite('G', 0, 0), x, y) }
      else if (k === '~' && (t * 2 + x * 3 + y * 5 | 0) % 7 === 0) { ctx.fillStyle = '#6cc0dc'; ctx.fillRect(B((x + .3) * c), B((y + .5) * c), B(c * .35), 1) } }
    for (const p of L.plats) { const q = TM.platPos(p, S.t); ctx.globalAlpha = .4; ctx.fillStyle = '#000'; ctx.fillRect(B((q.x - .5) * c) + 1, B((q.y - .5) * c) + 2, c, c); ctx.globalAlpha = 1; put(sprite('P', 0, 0), q.x - .5, q.y - .5) }
    for (const b of bits) { b.l -= .016; b.x += b.vx * .016; b.y += b.vy * .016; ctx.fillStyle = b.c; ctx.fillRect(B(b.x * c), B(b.y * c), 2, 2) } bits = bits.filter(b => b.l > 0);
    const f = shrink > 0 && fell, k = f ? shrink / .45 : 1, bx = f ? fell[0] + (fell[2] - fell[0]) * k : S.x, by = f ? fell[1] + (fell[3] - fell[1]) * k : S.y, r = Math.max(1, B(TM.BR * c * k));
    if (!f) { trail.push([bx, by]); if (trail.length > 9) trail.shift(); if (Math.hypot(S.vx, S.vy) > 5) trail.forEach(([x, y], i) => { ctx.globalAlpha = i * .03; ctx.fillStyle = '#fff'; ctx.fillRect(B(x * c) - (i >> 2), B(y * c) - (i >> 2), 1 + (i >> 1), 1 + (i >> 1)) }); ctx.globalAlpha = 1 } else trail = [];
    const o = B(c * .12) + 1; if (!f) { ctx.globalAlpha = .38; ctx.fillStyle = '#000'; for (let j = -r; j <= r; j++) { const w = Math.sqrt(r * r - j * j) | 0; ctx.fillRect(B(bx * c) - w + o, B(by * c) + j + o, w * 2 + 1, 1) } ctx.globalAlpha = 1 }
    const im = sp['b' + r] || (sp['b' + r] = ball(r)); ctx.drawImage(im, B(bx * c) - r - 1, B(by * c) - r - 1);
    cv.style.transform = `perspective(800px) rotateX(${(-lean.y * 9).toFixed(1)}deg) rotateY(${(lean.x * 9).toFixed(1)}deg)`;
  }
  window.__tmS = () => S;
  // 靜音鈕（全站 pg.mute）
  if (window.PGJuice) { const mb = PGJuice.muteButton(); mb.id = 'mute'; $('#hud').insertBefore(mb, $('#cal').nextSibling);
    const mt = PGJuice.muteButton(); mt.id = 'mute2'; $('#title .box').appendChild(mt); }
  // 成品圖：標題＋最後一個畫面＋成績
  function pic() {
    const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#2c4a6a'); bg.addColorStop(1, '#14202e'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.fillStyle = '#ffe08a'; g.font = '900 84px Cubic11,system-ui,sans-serif'; g.fillText('重力迷宮', W / 2, 130);
    g.fillStyle = '#b8cce0'; g.font = '700 40px Cubic11,system-ui,sans-serif'; g.fillText($('#endN').textContent || '', W / 2, 200);
    const sw = cv.width, sh = cv.height, sc = Math.min(900 / sw, 640 / sh), dw = sw * sc, dh = sh * sc;
    try { g.imageSmoothingEnabled = false; g.drawImage(cv, (W - dw) / 2, 250, dw, dh) } catch (e) { }
    g.fillStyle = '#ffd166'; g.font = '900 150px Cubic11,system-ui,sans-serif'; g.fillText($('#endT').textContent || '', W / 2, 1060);
    g.fillStyle = '#d0e0f0'; g.font = '700 44px Cubic11,system-ui,sans-serif'; g.fillText($('#endS').textContent || '', W / 2, 1140);
    return c;
  }
  const setPic = () => { if (window.PGBoard) PGBoard.pics.tiltmaze = pic }; setPic(); addEventListener('load', setPic);
  menu();
})();
