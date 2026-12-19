// 重力迷宮：畫面與操作
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const ls = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) { } } };
  const cv = $('#cv'), ctx = cv.getContext('2d');
  const DOORC = ['#4fc3f7', '#ff7ab8', '#9be15d'];
  let S = null, cur = null, raf = 0, last = 0, ts = 30;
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
  $('#quit').onclick = $('#back').onclick = () => { stop(); S = null; $('#end').hidden = true; $('#game').hidden = true; $('#title').hidden = false; $('.home').hidden = false; menu() };
  $('#again').onclick = () => begin(cur);
  $('#next').onclick = () => begin(cur === 'd' || cur === 'r' ? cur : Math.min(11, cur + 1));
  let rush = null; const rseed = () => (Math.random() * 4294967296) >>> 0;
  $('#cal').onclick = () => { base = gyro ? { ...gyro } : null; toast('已歸零') };

  let tt = 0;
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 900) }
  // 聲音：全站 PGJuice（pg.mute）；沒有舊的靜音設定
  const SFX = { 160: 'bad', 500: 'bad', 700: 'tap', 880: 'coin', 220: 'tick', 990: 'good' };
  function beep(f) { if (window.PGJuice) PGJuice.sfx(SFX[f] || 'tap') }
  function vib() { }

  addEventListener('deviceorientation', e => {
    if (e.beta == null) return; gotGyro = true; gyro = { b: e.beta, g: e.gamma };
    if (!base) base = { ...gyro };
  });
  async function askGyro() {
    const D = window.DeviceOrientationEvent;
    if (D && typeof D.requestPermission === 'function') { try { const r = await D.requestPermission(); if (r !== 'granted') { mode = 'drag'; toast('沒開陀螺儀，改用拖曳') } } catch (e) { mode = 'drag' } }
  }
  // 拖曳：從按下的地方往哪拉，就往哪傾
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; try { cv.setPointerCapture(e.pointerId) } catch (er) { } });
  cv.addEventListener('pointermove', e => { if (drag) { drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y } });
  const up = () => drag = null; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  addEventListener('keydown', e => keys[e.key] = 1); addEventListener('keyup', e => keys[e.key] = 0);
  const cl = v => Math.max(-1, Math.min(1, v));
  function readTilt() {
    let x = 0, y = 0;
    if (mode === 'tilt' && gyro && base) {
      let dg = gyro.g - base.g, db = gyro.b - base.b;
      const o = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
      if (o == 90) [dg, db] = [db, -dg]; else if (o == -90 || o == 270) [dg, db] = [-db, dg];
      x = cl(dg / 22); y = cl(db / 22);
    } else if (drag) { x = cl(drag.dx / 70); y = cl(drag.dy / 70) }
    if (keys.ArrowLeft) x = -1; if (keys.ArrowRight) x = 1; if (keys.ArrowUp) y = -1; if (keys.ArrowDown) y = 1;
    if (window.__tmTilt) { x = __tmTilt.x; y = __tmTilt.y }
    tilt.x = x; tilt.y = y;
  }

  async function begin(which) {
    if (mode === 'tilt') await askGyro();
    cur = which; const day = TM.twDate();
    rush = which === 'r' ? { n: 0, left: TM.RUSH_T } : null;
    const L = which === 'r' ? TM.rush(0, rseed()) : which === 'd' ? TM.daily(day) : TM.level(which);
    $('#skip').hidden = !rush;
    load(L); S.day = day; base = gyro ? { ...gyro } : null;
    $('#title').hidden = true; $('.home').hidden = true; $('#end').hidden = true; $('#game').hidden = false; fit();
    $('#hint').textContent = mode === 'tilt' ? '轉動手機滾珠子；拿不平就按「歸零」' : '手指按住往想滾的方向拉';
    stop(); last = performance.now(); raf = requestAnimationFrame(loop);
    setTimeout(() => { if (S && mode === 'tilt' && !gotGyro) { mode = 'drag'; $('#hint').textContent = '這台沒有陀螺儀，改用拖曳：按住往方向拉' } }, 1500);
  }
  function load(L) {
    S = TM.newState(L); shrink = 0;
    $('#lvn').textContent = cur === 'r' ? `已解 ${rush.n} 題・${L.name}` : cur === 'd' ? '每日一關 ' + TM.twDate().slice(5) : `第 ${cur + 1} 關・${L.name}`;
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
    $('#end').hidden = false;
  }
  function stop() { cancelAnimationFrame(raf) }
  function fit() {
    const w = $('#wrap').clientWidth, h = $('#wrap').clientHeight, L = S.L;
    ts = Math.floor(Math.min(w / L.W, h / L.H)); const dpr = devicePixelRatio || 1;
    cv.style.width = ts * L.W + 'px'; cv.style.height = ts * L.H + 'px'; cv.width = ts * L.W * dpr; cv.height = ts * L.H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  addEventListener('resize', () => S && fit());
  let shrink = 0;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    readTilt();
    if (rush) { rush.left -= dt; if (rush.left <= 0) return rushEnd() }
    if (shrink > 0) { shrink -= dt; S.t += dt; draw(); return }
    const n = Math.max(1, Math.ceil(dt * 120));
    for (let i = 0; i < n && !S.done; i++) {
      TM.step(S, tilt.x, tilt.y, dt / n);
      for (const e of S.ev) {
        if (e === 'fall') { shrink = .45; beep(160); if (window.PGJuice) PGJuice.shake($('#wrap')); toast('掉下去了！') }
        else if (e === 'spring') { beep(700) }
        else if (e === 'switch') { beep(880); toast('門打開了') }
        else if (e === 'bump') beep(220);
      }
      if (shrink > 0) break;
    }
    $('#time').textContent = rush ? Math.max(0, rush.left).toFixed(1) : S.t.toFixed(2);
    draw();
    if (S.done) finish();
  }
  function finish() {
    if (rush) { rush.n++; beep(990); if (window.PGJuice) { PGJuice.pop($('#lvn')); PGJuice.float($('#lvn'), '+1', '#ffd166') } toast(`第 ${rush.n} 題！`); load(TM.rush(rush.n, rseed())); return }
    stop(); if (window.PGJuice) PGJuice.sfx('win');
    const ms = Math.round(S.t * 1000);
    $('#endT').textContent = fmt(ms) + ' 秒'; $('#endS').textContent = `掉洞 ${S.falls} 次`;
    $('#board').innerHTML = '';
    if (cur === 'd') {
      $('#endN').textContent = '每日一關完成！'; $('#next').hidden = true;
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
    $('#end').hidden = false;
  }

  function draw() {
    const L = S.L, g = L.g, T = ts;
    ctx.fillStyle = '#2a3e56'; ctx.fillRect(0, 0, T * L.W, T * L.H);
    for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) {
      const c = g[y][x], X = x * T, Y = y * T, cx = X + T / 2, cy = Y + T / 2;
      if (c === '#') { ctx.fillStyle = '#0d1622'; ctx.fillRect(X, Y, T, T); ctx.fillStyle = '#1d2b3c'; ctx.fillRect(X, Y, T, T * .82); continue }
      ctx.fillStyle = (x + y) % 2 ? '#c9a46a' : '#c29b60'; ctx.fillRect(X, Y, T, T);
      if (c === '~') { ctx.fillStyle = '#05080c'; ctx.fillRect(X + 1, Y + 1, T - 2, T - 2) }
      else if (c === 'O') { ctx.fillStyle = '#2a2320'; circ(cx, cy, T * .45); ctx.fillStyle = '#000'; circ(cx, cy, T * .35) }
      else if (c === 'G') { ctx.fillStyle = '#2a2320'; circ(cx, cy, T * .45); ctx.fillStyle = '#ffd166'; circ(cx, cy, T * .38); ctx.fillStyle = '#7a4a00'; circ(cx, cy, T * .26); ctx.fillStyle = '#ffe9a8'; const q = Math.max(3, Math.round(T * .16)); ctx.fillRect(Math.round(cx - q / 2), Math.round(cy - q / 2), q, q) }
      else if (c === 'S') { const q = Math.max(3, Math.round(T * .12)); for (let k = 0; k < 3; k++) { ctx.fillStyle = '#2a2320'; ctx.fillRect(Math.round(X + T * .22), Math.round(Y + T * (.24 + k * .24)), Math.round(T * .56), q + 2); ctx.fillStyle = k % 2 ? '#e8e8e8' : '#9ab0c8'; ctx.fillRect(Math.round(X + T * .26), Math.round(Y + T * (.24 + k * .24)) + 1, Math.round(T * .48), q) } }
      else if (c === 'J') { ctx.fillStyle = '#2a2320'; circ(cx, cy + 2, T * .4); ctx.fillStyle = '#7a1020'; circ(cx, cy + 2, T * .34); ctx.fillStyle = '#ff4d6d'; circ(cx, cy, T * .34); ctx.fillStyle = '#ffc2cc'; circ(cx, cy, T * .14) }
      else if (c === 'M') { const w = Math.max(3, Math.round(T * .16)), x1 = Math.round(X + T * .22), x2 = Math.round(X + T * .78 - w), y1 = Math.round(Y + T * .22); ctx.fillStyle = '#2a2320'; ctx.fillRect(x1 - 2, y1 - 2, x2 - x1 + w + 4, w + 4); ctx.fillRect(x1 - 2, y1 - 2, w + 4, Math.round(T * .56) + 4); ctx.fillRect(x2 - 2, y1 - 2, w + 4, Math.round(T * .56) + 4); ctx.fillStyle = '#d33'; ctx.fillRect(x1, y1, x2 - x1 + w, w); ctx.fillRect(x1, y1, w, Math.round(T * .3)); ctx.fillRect(x2, y1, w, Math.round(T * .3)); ctx.fillStyle = '#ddd'; ctx.fillRect(x1, y1 + Math.round(T * .3), w, Math.round(T * .26)); ctx.fillRect(x2, y1 + Math.round(T * .3), w, Math.round(T * .26)) }
      else if (c === 'K') { const id = L.sw[x + ',' + y], on = S.open.has(id); ctx.fillStyle = '#2a2320'; circ(cx, cy, T * .4); ctx.fillStyle = '#555'; circ(cx, cy, T * .34); ctx.fillStyle = on ? '#777' : DOORC[id]; circ(cx, cy + (on ? 2 : 0), T * .24) }
      else if (c === 'D') { const id = L.door[x + ',' + y]; if (!S.open.has(id)) { ctx.fillStyle = DOORC[id]; ctx.fillRect(X + 2, Y + 2, T - 4, T - 4); ctx.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 1; i < 4; i++) ctx.fillRect(X + i * T / 4 - 1, Y + 2, 2, T - 4); ctx.strokeStyle = '#2a2320'; ctx.lineWidth = 2; ctx.strokeRect(X + 2, Y + 2, T - 4, T - 4) } else { ctx.strokeStyle = DOORC[id]; ctx.lineWidth = 2; ctx.strokeRect(X + 3, Y + 3, T - 6, T - 6) } }
    }
    for (const p of L.plats) { const q = TM.platPos(p, S.t); ctx.fillStyle = '#8a5a2a'; ctx.fillRect((q.x - .48) * T, (q.y - .48) * T, T * .96, T * .96); ctx.strokeStyle = '#d9a56a'; ctx.lineWidth = 2; ctx.strokeRect((q.x - .42) * T, (q.y - .42) * T, T * .84, T * .84) }
    const k = shrink > 0 ? shrink / .45 : 1, r = TM.BR * T * k, bx = S.x * T, by = S.y * T;
    ctx.fillStyle = '#6a4a20'; circ(bx + 3, by + 3, r + 2);
    ctx.fillStyle = '#2a2320'; circ(bx, by, r + 2); ctx.fillStyle = '#c8d2dc'; circ(bx, by, r); ctx.fillStyle = '#fff'; circ(bx - r * .35, by - r * .35, r * .35);
    if (Math.hypot(tilt.x, tilt.y) > .05) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + tilt.x * T * .8, by + tilt.y * T * .8); ctx.stroke() }
  }
  function circ(x, y, r) { // 像素圓：方塊拼成
    if (r <= 0) return; const u = Math.max(2, Math.round(r / 3.2)), n = Math.ceil(r / u);
    for (let j = -n; j < n; j++) for (let i = -n; i < n; i++) { const dx = (i + .5) * u, dy = (j + .5) * u; if (dx * dx + dy * dy <= r * r) ctx.fillRect(Math.round(x + i * u), Math.round(y + j * u), u, u) }
  }
  window.__tmS = () => S;
  // 靜音鈕（全站 pg.mute）
  if (window.PGJuice) { const mb = PGJuice.muteButton(); mb.id = 'mute'; $('#hud').insertBefore(mb, $('#cal').nextSibling);
    const mt = PGJuice.muteButton(); mt.id = 'mute2'; $('#title .box').appendChild(mt); }
  // 成品圖：標題＋最後一個畫面＋成績
  function pic() {
    const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.fillStyle = '#1d3248'; g.fillRect(0, 0, W, H); g.fillStyle = '#2a2320'; g.fillRect(0, 0, W, 16); g.fillRect(0, H - 16, W, 16);
    g.textAlign = 'center'; g.fillStyle = '#ffe08a'; g.font = '900 84px Cubic11,system-ui,sans-serif'; g.fillText('重力迷宮', W / 2, 130);
    g.fillStyle = '#b8cce0'; g.font = '700 40px Cubic11,system-ui,sans-serif'; g.fillText($('#endN').textContent || '', W / 2, 200);
    const sw = cv.width, sh = cv.height, sc = Math.min(900 / sw, 640 / sh), dw = sw * sc, dh = sh * sc;
    try { g.drawImage(cv, (W - dw) / 2, 250, dw, dh) } catch (e) { }
    g.fillStyle = '#ffd166'; g.font = '900 150px Cubic11,system-ui,sans-serif'; g.fillText($('#endT').textContent || '', W / 2, 1060);
    g.fillStyle = '#d0e0f0'; g.font = '700 44px Cubic11,system-ui,sans-serif'; g.fillText($('#endS').textContent || '', W / 2, 1140);
    return c;
  }
  const setPic = () => { if (window.PGBoard) PGBoard.pics.tiltmaze = pic }; setPic(); addEventListener('load', setPic);
  menu();
})();
