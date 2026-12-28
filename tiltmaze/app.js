// 重力迷宮：畫面與操作
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const ls = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) { } } };
  const cv = $('#cv'), ctx = cv.getContext('2d');
  const { hash, mix, css, rgb } = HD;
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
  // c＝一格幾個實體像素（用螢幕原生解析度畫）
  let c = 16, art = null;
  function fit() {
    const w = $('#wrap').clientWidth - 12, h = $('#wrap').clientHeight - 14, L = S.L, dpr = Math.min(3, devicePixelRatio || 1), t = Math.min(w / L.W, h / L.H) * dpr; if (!(t > 8)) return;
    c = Math.floor(t); cv.width = c * L.W; cv.height = c * L.H; cv.style.width = c / dpr * L.W + 'px'; cv.style.height = c / dpr * L.H + 'px'; art = null; draw();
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

  // ---- 畫面（向量、原生解析度）：地板和牆整張先算好，會動的機關每格另外疊上去 ----
  const THEME = [ // 木盒、石廟、夜市霓虹
    { f: ['#c08a52', '#dcae72', '#e8c08a'], ln: 'rgba(92,48,18,.5)', w: ['#a8602c', '#7c401c'], hi: '#f0b878', fr: ['#5a2c14', '#2e140a'], kind: 0 },
    { f: ['#a8b298', '#bcc6ac', '#ccd4ba'], ln: 'rgba(56,72,58,.55)', w: ['#4c8c7a', '#2c5c50'], hi: '#a8e4cc', fr: ['#1e4038', '#0f221e'], kind: 1 },
    { f: ['#3a3068', '#443a78', '#504488'], ln: 'rgba(150,130,255,.3)', w: ['#d84c86', '#962c60'], hi: '#ffc0d8', fr: ['#5c1840', '#2c0c22'], kind: 2 }];
  const DOORS = [['#0c3c5c', '#1c78b0', '#4fc3f7', '#c0f0ff'], ['#5c1440', '#b03074', '#ff7ab8', '#ffd0e8'], ['#24500c', '#4c9020', '#9be15d', '#e4ffc0']], O = '#1a0e10';
  let sp = {}, spK = '';
  const themeOf = () => THEME[cur === 'd' ? 2 : Math.min(2, (cur === 'r' ? rush.n % 12 : cur) / 4 | 0)];
  const mk = (w, h) => { const k = document.createElement('canvas'); k.width = Math.ceil(w); k.height = Math.ceil(h); return k };
  const stops = (G, cs) => { cs.forEach((q, i) => G.addColorStop(i / (cs.length - 1), css(q))); return G };
  const lin = (g, x0, y0, x1, y1, ...cs) => stops(g.createLinearGradient(x0, y0, x1, y1), cs), rad = (g, x, y, r0, r, ...cs) => stops(g.createRadialGradient(x, y, r0, x, y, r), cs);
  const circ = (g, x, y, r, col) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.fillStyle = col; g.fill() };
  function buildBoard(L, th) {
    const im = mk(c * L.W, c * L.H), g = im.getContext('2d'), G = L.g, at = (x, y) => (G[y] && G[y][x]) || '#', cells = f => { for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) f(at(x, y), x * c, y * c, x, y) }, WW = im.width, HH = im.height, lw = Math.max(1, c * .025);
    // 地板：木板、石磚、霓虹格
    cells((k, X, Y, x, y) => { g.fillStyle = css(mix(th.f[0], th.f[2], hash(x + 3, y + 7))); g.fillRect(X, Y, c, c);
      if (th.kind) { const e = c * .04; g.fillStyle = lin(g, X, Y, X + c, Y + c, 'rgba(255,255,255,.16)', 'rgba(255,255,255,0)', 'rgba(0,0,0,.14)'); g.fillRect(X, Y, c, c); g.strokeStyle = th.ln; g.lineWidth = lw * 1.4; g.strokeRect(X, Y, c, c); g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = lw; g.beginPath(); g.moveTo(X + e, Y + c - e); g.lineTo(X + e, Y + e); g.lineTo(X + c - e, Y + e); g.stroke();
        if (th.kind === 1) for (let i = 0; i < 9; i++) circ(g, X + hash(x * 9 + i, y) * c, Y + hash(y * 9 + i, x + 50) * c, c * (.008 + hash(i, x + y) * .014), 'rgba(60,76,60,.22)') } });
    if (!th.kind) { g.lineCap = 'round'; for (let y = 0; y < L.H; y++) { for (let i = 0; i < 7; i++) { const yy = (y + .1 + i * .125) * c, a = hash(i, y) * 9; g.strokeStyle = `rgba(110,60,24,${.1 + hash(i, y + 9) * .14})`; g.lineWidth = lw * (.6 + hash(y, i)); g.beginPath(); for (let X = 0; X <= WW; X += c / 5) g.lineTo(X, yy + Math.sin(X / c * .9 + a) * c * .03); g.stroke() } g.fillStyle = th.ln; g.fillRect(0, y * c - lw, WW, lw * 1.6); g.fillStyle = 'rgba(255,240,210,.3)'; g.fillRect(0, y * c + lw * .6, WW, lw); for (let x = y % 3; x < L.W; x += 3) { g.fillStyle = th.ln; g.fillRect(x * c, y * c, lw * 1.4, c); for (const q of[-.12, .12]) circ(g, (x + q) * c, (y + .5) * c, c * .03, 'rgba(70,36,14,.6)') } } }
    // 水、洞、起點
    g.save(); g.beginPath(); cells((k, X, Y) => k === '~' && g.rect(X, Y, c, c)); g.clip(); g.fillStyle = lin(g, 0, 0, 0, HH, '#1c6c90', '#0c3c5c'); g.fillRect(0, 0, WW, HH); g.lineCap = 'round'; cells((k, X, Y, x, y) => { if (k === '~') for (let i = 0; i < 3; i++) { const u = X + hash(i, x + y * 7) * c, v = Y + (i + .4) / 3 * c; g.strokeStyle = `rgba(160,226,246,${.18 + hash(x, i) * .25})`; g.lineWidth = c * .035; g.beginPath(); g.moveTo(u - c * .2, v); g.quadraticCurveTo(u - c * .1, v - c * .08, u, v); g.quadraticCurveTo(u + c * .1, v + c * .08, u + c * .2, v); g.stroke() } }); g.restore();
    cells((k, X, Y) => { const x = X + c / 2, y = Y + c / 2;
      if (k === 'O') { circ(g, x, y, c * .43, lin(g, X, Y, X + c, Y + c, 'rgba(0,0,0,.55)', 'rgba(255,255,255,.6)')); circ(g, x, y, c * .385, '#050305'); circ(g, x + c * .03, y + c * .05, c * .35, rad(g, x + c * .1, y + c * .16, 0, c * .36, '#33222a', '#160d12', '#050305')) }
      if (k === 'S') { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = c * .055; g.beginPath(); g.arc(x, y, c * .39, 0, 7); g.stroke(); g.lineWidth = c * .03; g.beginPath(); g.arc(x, y, c * .28, 0, 7); g.stroke() } });
    // 牆：外側圓角、下緣露出側面、柔和影子
    const fh = Math.round(c * .28), r = c * .17, open = (x, y) => at(x, y) !== '#', path = (top, F) => cells((k, X, Y, x, y) => { if (k !== '#') return; const l = open(x - 1, y), R = open(x + 1, y), t = open(x, y - 1), b = open(x, y + 1); g.roundRect(X, Y, c, top && b ? c - fh : c, [t && l ? r : 0, t && R ? r : 0, b && R ? r : 0, b && l ? r : 0]) });
    g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = c * .22; g.shadowOffsetX = c * .1; g.shadowOffsetY = c * .13; g.beginPath(); path(); g.fillStyle = th.fr[1]; g.fill(); g.restore();
    cells((k, X, Y, x, y) => { if (k === '#' && open(x, y + 1)) { g.save(); g.beginPath(); const l = open(x - 1, y), R = open(x + 1, y); g.roundRect(X, Y, c, c, [0, 0, R ? r : 0, l ? r : 0]); g.clip(); g.fillStyle = lin(g, 0, Y + c - fh, 0, Y + c, ...th.fr); g.fillRect(X, Y + c - fh - r, c, fh + r); g.restore() } });
    g.save(); g.beginPath(); path(1); g.fillStyle = lin(g, 0, 0, WW * .3, HH, ...th.w); g.fill(); g.clip();
    if (!th.kind) { for (let y = 0; y < L.H * 7; y++) { g.strokeStyle = `rgba(${y % 2 ? '60,24,8' : '255,190,120'},${.1 + hash(y, 2) * .14})`; g.lineWidth = c * .03; g.beginPath(); for (let X = 0; X <= WW; X += c / 4) g.lineTo(X, y * c / 7 + Math.sin(X / c * .8 + hash(y / 5 | 0, 1) * 6) * c * .09); g.stroke() } }
    else if (th.kind === 1) for (let i = 0; i < L.W * L.H * 10; i++) circ(g, hash(i, 1) * WW, hash(i, 2) * HH, c * (.01 + hash(i, 3) * .025), hash(i, 4) > .5 ? 'rgba(200,255,232,.14)' : 'rgba(6,28,22,.2)');
    else { g.strokeStyle = 'rgba(255,220,236,.13)'; g.lineWidth = c * .07; for (let i = -HH; i < WW; i += c * .5) { g.beginPath(); g.moveTo(i, HH); g.lineTo(i + HH, 0); g.stroke() } }
    g.restore();
    // 亮邊
    g.save(); if (th.kind === 2) { g.shadowColor = '#ff6aa8'; g.shadowBlur = c * .25 } g.strokeStyle = th.hi; g.lineCap = 'round'; g.lineWidth = c * .05; const e = c * .035;
    cells((k, X, Y, x, y) => { if (k !== '#') return; const l = open(x - 1, y), R = open(x + 1, y), t = open(x, y - 1), b = open(x, y + 1), bt = Y + c - (b ? fh : 0); g.beginPath(); if (t) { g.moveTo(X + (l ? r : 0), Y + e); g.lineTo(X + c - (R ? r : 0), Y + e) } if (l) { g.moveTo(X + e, Y + (t ? r : 0)); g.lineTo(X + e, bt - (b ? r : 0)) } if (l && t) { g.moveTo(X + e, Y + r); g.arc(X + r, Y + r, r - e, Math.PI, Math.PI * 1.5) } if (th.kind === 2 && R) { g.moveTo(X + c - e, Y + (t ? r : 0)); g.lineTo(X + c - e, bt - (b ? r : 0)) } g.stroke(); if (b) { g.save(); g.shadowBlur = 0; g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = c * .03; g.beginPath(); g.moveTo(X + (l ? r : 0), bt); g.lineTo(X + c - (R ? r : 0), bt); g.stroke(); g.restore() } }); g.restore();
    return im }
  // 機關：單位＝一格，中心 (0,0)
  function sprite(k, id, st) { const key = k + id + st; if (sp[key]) return sp[key]; const im = sp[key] = mk(c, c), g = im.getContext('2d'), pal = DOORS[id] || DOORS[0]; g.setTransform(c, 0, 0, c, c / 2, c / 2); const D = (r, ...cs) => circ(g, 0, 0, r, cs.length > 1 ? lin(g, -r * .7, -r * .7, r * .7, r * .7, ...cs) : cs[0]), rr = (x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill() } }, sh = () => circ(g, .03, .05, .44, rad(g, .03, .05, .3, .46, 'rgba(0,0,0,.5)', 'rgba(0,0,0,0)'));
    if (k === 'J') { const e = .36 + st * .05; sh(); D(e + .03, '#3a0c06'); D(e, '#ffc070', '#e0602c', '#8a2c10'); D(e - .075, '#5a140a'); D(e - .09, '#ff9a60', '#e0482c', '#a02414'); g.strokeStyle = 'rgba(255,220,180,.5)'; g.lineWidth = .025; g.beginPath(); g.arc(0, 0, e - .14, 3.4, 5.2); g.stroke(); D(.19, '#5a240a'); D(.165, '#fff8c8', '#ffd850', '#d08a18'); circ(g, -.06, -.07, .035, 'rgba(255,255,255,.9)') }
    else if (k === 'M') { const U = (w, f) => { g.beginPath(); g.moveTo(-.25, .34); g.lineTo(-.25, -.04); g.arc(0, -.04, .25, Math.PI, 0); g.lineTo(.25, .34); g.strokeStyle = f; g.lineWidth = w; g.lineCap = 'butt'; g.stroke() }; g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = c * .1; g.shadowOffsetY = c * .05; U(.24, '#4a0a12'); g.restore(); U(.195, lin(g, -.35, -.3, .35, .3, '#ff8a80', '#e03440', '#8a1420')); g.save(); g.beginPath(); g.rect(-.5, .16, 1, .3); g.clip(); U(.195, lin(g, -.35, 0, .35, 0, '#ffffff', '#c0ccd8', '#f4f8fc', '#94a2b0')); g.restore(); g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = .03; g.lineCap = 'round'; g.beginPath(); g.arc(0, -.04, .295, 3.5, 4.7); g.stroke() }
    else if (k === 'K') { if (!st) sh(); D(.4, '#2a323e'); D(.375, '#ffffff', '#a8b4c2', '#626e7e'); D(.29, '#1a2028'); if (st) D(.265, '#262c36', '#3c4452'); else { D(.27, pal[3], pal[2], pal[1]); g.beginPath(); g.ellipse(-.06, -.12, .13, .07, -.4, 0, 7); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill() } }
    else if (k === 'D') { if (st) { for (const [x, y] of [[-.46, -.46], [.3, -.46], [-.46, .3], [.3, .3]]) rr(x, y, .16, .16, .04, pal[1]) } else { rr(-.49, -.49, .98, .98, .1, pal[0]); rr(-.45, -.45, .9, .9, .08, lin(g, 0, -.45, 0, .45, pal[3], pal[2], pal[1])); for (const x of [-.24, 0, .24]) { g.fillStyle = pal[0] + '99'; g.fillRect(x - .012, -.42, .024, .84); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x + .014, -.42, .018, .84) } circ(g, 0, 0, .19, pal[0]); circ(g, 0, 0, .165, lin(g, -.1, -.1, .1, .1, '#fffbe4', '#f0cc60')); circ(g, 0, -.035, .05, O); g.beginPath(); g.moveTo(-.025, -.02); g.lineTo(.025, -.02); g.lineTo(.045, .1); g.lineTo(-.045, .1); g.fill() } }
    else if (k === 'P') { for (let i = 0; i < 4; i++) { const y = -.485 + i * .2425; rr(-.49, y, .98, .235, .035, '#4a2410'); rr(-.475, y + .012, .95, .205, .03, lin(g, 0, y, 0, y + .22, '#ffd89a', mix('#dc9c50', '#c88640', hash(i, 3)), '#9a5e28')); g.strokeStyle = 'rgba(110,60,20,.4)'; g.lineWidth = .012; g.beginPath(); g.moveTo(-.3, y + .09); g.quadraticCurveTo(0, y + .06 + hash(i, 1) * .07, .3, y + .11); g.stroke(); for (const x of [-.37, .37]) { circ(g, x, y + .115, .034, '#6a3a18'); circ(g, x - .006, y + .108, .024, '#ffeab8') } } }
    else { sh(); D(.46, '#5a2c08'); D(.435, '#fff4b0', '#f0b838', '#a86414'); D(.345, '#7a3408'); D(.33, '#f0a040', '#d06a1c', '#8a3a10'); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .125 : .285; g.lineTo(Math.cos(a) * r, Math.sin(a) * r) } g.closePath(); g.lineJoin = 'round'; g.lineWidth = .04; g.strokeStyle = '#fff0b8'; g.stroke(); g.fillStyle = lin(g, 0, -.28, 0, .25, '#ffffff', '#ffe890'); g.fill() }
    return im }
  // 鋼珠：天空反光＋底部地面反光
  function steel() { if (sp.ball) return sp.ball; const im = sp.ball = mk(c * TM.BR * 2 + 4, c * TM.BR * 2 + 4), g = im.getContext('2d'), r = c * TM.BR; g.translate(im.width / 2, im.height / 2); circ(g, 0, 0, r, '#141c2a'); const G = g.createRadialGradient(-r * .35, -r * .42, r * .04, -r * .05, -r * .05, r * .98); stops(G, ['#ffffff', '#e4ecf4', '#a6b6c8', '#64748a', '#2e3a4e', '#4c5a70']); circ(g, 0, 0, r * .965, G); g.beginPath(); g.ellipse(r * .16, r * .62, r * .5, r * .17, -.25, 0, 7); g.fillStyle = 'rgba(255,214,160,.4)'; g.fill(); g.beginPath(); g.ellipse(-r * .36, -r * .46, r * .24, r * .15, -.7, 0, 7); g.fillStyle = '#fff'; g.fill(); return im }
  function puff(x, y, col, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 1 + Math.random() * 3; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: .3 + Math.random() * .3, c: col }) } }
  function draw() {
    if (!S || !cv.width) return; const L = S.L, th = themeOf(), key = c + ',' + THEME.indexOf(th); if (spK !== key) { sp = {}; spK = key; art = null } if (!art) art = buildBoard(L, th);
    const t = performance.now() / 1000, put = (im, x, y) => ctx.drawImage(im, x * c, y * c), ring = (x, y, r, a, col) => { ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = c * .045; ctx.beginPath(); ctx.arc((x + .5) * c, (y + .5) * c, r * c, 0, 7); ctx.stroke(); ctx.globalAlpha = 1 }; ctx.drawImage(art, 0, 0); boing = Math.max(0, boing - .016);
    for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) { const k = L.g[y][x];
      if (k === 'J') put(sprite('J', 0, boing > 0 && Math.hypot(S.x - x - .5, S.y - y - .5) < 2 ? 1 : 0), x, y);
      else if (k === 'M') { const q = t * .9 % 1; ring(x, y, 2.4 - q * 1.9, (1 - q) * .4, '#ff9a90'); put(sprite('M', 0, 0), x, y) }
      else if (k === 'K') { const id = L.sw[x + ',' + y]; put(sprite('K', id, S.open.has(id) ? 1 : 0), x, y) }
      else if (k === 'D') { const id = L.door[x + ',' + y]; put(sprite('D', id, S.open.has(id) ? 1 : 0), x, y) }
      else if (k === 'G') { const q = t * .8 % 1; ring(x, y, .45 + q * .4, 1 - q, '#ffe890'); put(sprite('G', 0, 0), x, y) }
      else if (k === '~') { const a = Math.sin(t * 1.6 + x * 2.1 + y * 3.3); if (a > 0) { ctx.strokeStyle = `rgba(190,240,255,${a * .55})`; ctx.lineWidth = c * .04; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo((x + .3) * c, (y + .5) * c); ctx.quadraticCurveTo((x + .5) * c, (y + .42) * c, (x + .7) * c, (y + .5) * c); ctx.stroke() } } }
    for (const p of L.plats) { const q = TM.platPos(p, S.t); ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = c * .16; ctx.shadowOffsetY = c * .09; put(sprite('P', 0, 0), q.x - .5, q.y - .5); ctx.restore() }
    for (const b of bits) { b.l -= .016; b.x += b.vx * .016; b.y += b.vy * .016; ctx.globalAlpha = Math.max(0, Math.min(1, b.l * 4)); circ(ctx, b.x * c, b.y * c, c * .06, b.c) } ctx.globalAlpha = 1; bits = bits.filter(b => b.l > 0);
    const f = shrink > 0 && fell, k = f ? shrink / .45 : 1, bx = f ? fell[0] + (fell[2] - fell[0]) * k : S.x, by = f ? fell[1] + (fell[3] - fell[1]) * k : S.y, r = Math.max(1, TM.BR * c * k);
    if (!f) { trail.push([bx, by]); if (trail.length > 9) trail.shift(); if (Math.hypot(S.vx, S.vy) > 5) trail.forEach(([x, y], i) => { ctx.globalAlpha = i * .025; circ(ctx, x * c, y * c, r * (.3 + i * .06), '#fff') }); ctx.globalAlpha = 1;
      const sx = bx * c + c * .1, sy = by * c + c * .14; circ(ctx, sx, sy, r * 1.2, rad(ctx, sx, sy, r * .5, r * 1.2, 'rgba(0,0,0,.5)', 'rgba(0,0,0,0)')) } else trail = [];
    const im = steel(), z = im.width * k; ctx.globalAlpha = f ? .3 + k * .7 : 1; ctx.drawImage(im, bx * c - z / 2, by * c - z / 2, z, z); ctx.globalAlpha = 1;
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
    try { g.imageSmoothingQuality = 'high'; g.drawImage(cv, (W - dw) / 2, 250, dw, dh) } catch (e) { }
    g.fillStyle = '#ffd166'; g.font = '900 150px Cubic11,system-ui,sans-serif'; g.fillText($('#endT').textContent || '', W / 2, 1060);
    g.fillStyle = '#d0e0f0'; g.font = '700 44px Cubic11,system-ui,sans-serif'; g.fillText($('#endS').textContent || '', W / 2, 1140);
    return c;
  }
  const setPic = () => { if (window.PGBoard) PGBoard.pics.tiltmaze = pic }; setPic(); addEventListener('load', setPic);
  menu();
})();
