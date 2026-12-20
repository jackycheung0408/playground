(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s) };
  var W = WB.W, H = WB.H;
  var g = null, T = 40, dpr = 1, cv = $('#cv'), ctx = cv.getContext('2d');
  // phase：fall（玩家操作中）／anim（落地、消除、掉落動畫）／pause／over
  var phase = 'idle', acc = 0, lockT = 0, lockN = 0, last = 0, anim = null, hintP = null, hintUntil = 0, paused = false;
  function today() { return WB.twDate() }
  function load(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d } catch (e) { return d } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } }
  function dinfo() {
    var d = load('wb.daily', {}), b = load('wb.best', 0);
    $('#dinfo').textContent = (d.date == today() ? '今日最佳 ' + d.best.toLocaleString() + ' 分' : '今天還沒玩') + (b ? '・無盡最佳 ' + b.toLocaleString() : '');
  }
  dinfo();

  // ---------- 音效（很小聲的嗶） ----------
  var AC = null;
  function beep(f, d, v) { if (window.PGJuice) PGJuice.tone(f, d, 'triangle', (v || .05) * 2.2) }


  // ---------- 版面 ----------
  function fit() {
    var mid = $('#mid'), aw = mid.clientWidth - 70, ah = mid.clientHeight;
    T = Math.max(24, Math.floor(Math.min(aw / W, ah / H)));
    dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = T * W * dpr; cv.height = T * H * dpr; cv.style.width = T * W + 'px'; cv.style.height = T * H + 'px';
    draw();
  }
  window.addEventListener('resize', function () { if (g) fit() });

  // ---------- 畫圖 ----------
  function rr(c, x, y, w, h) { c.beginPath(); c.rect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)) }
  function tile(c, t, px, py, s, o) {
    o = o || {};
    var p = Math.max(1.5, s * .05), r = s * .2;
    c.save(); c.globalAlpha = o.alpha == null ? 1 : o.alpha;
    if (o.ghost) { rr(c, px + p, py + p, s - 2 * p, s - 2 * p, r); c.strokeStyle = 'rgba(255,255,255,.45)'; c.setLineDash([4, 3]); c.lineWidth = 2; c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(255,255,255,.35)'; c.font = '900 ' + (s * .5) + 'px "Cubic11","PingFang TC","Noto Sans TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t.c, px + s / 2, py + s / 2 + 1); c.restore(); return }
    if (o.scale) { c.translate(px + s / 2, py + s / 2); c.scale(o.scale, o.scale); c.translate(-px - s / 2, -py - s / 2) }
    rr(c, px + p + 2, py + p + 2, s - 2 * p, s - 2 * p, r); c.fillStyle = '#2a2320'; c.fill();
    rr(c, px + p, py + p, s - 2 * p, s - 2 * p, r);
    c.fillStyle = o.flash ? '#ffffff' : t.gold ? '#ffd36a' : o.cur ? '#fff4d2' : '#f4ecd8'; c.fill();
    c.lineWidth = Math.max(2, s * .07); c.strokeStyle = o.cur ? '#d2412f' : '#2a2320'; c.stroke();
    if (o.hint) { c.lineWidth = 3; c.strokeStyle = '#7fe0ff'; c.stroke() }
    c.fillStyle = t.gold ? '#5a3500' : '#23180e';
    c.font = '900 ' + (s * .56) + 'px "Cubic11","Cubic11","PingFang TC","Noto Sans TC","Heiti TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(t.c, px + s / 2, py + s / 2 + s * .03);
    c.restore();
  }
  function draw(now) {
    if (!g) return;
    now = now || performance.now();
    var c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, T * W, T * H);
    rr(c, 0, 0, T * W, T * H, 0); c.fillStyle = '#0c2229'; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 1;
    for (var x = 1; x < W; x++) { c.beginPath(); c.moveTo(x * T + .5, 0); c.lineTo(x * T + .5, H * T); c.stroke() }
    for (var y = 1; y < H; y++) { c.beginPath(); c.moveTo(0, y * T + .5); c.lineTo(W * T, y * T + .5); c.stroke() }
    // 危險線：頂兩排
    c.fillStyle = 'rgba(210,65,47,.10)'; c.fillRect(0, 0, W * T, T * 2);
    var cells = anim && anim.cells ? anim.cells : g.cells, k = anim ? Math.min(1, (now - anim.t0) / anim.dur) : 1;
    var fromY = {}, flash = {};
    if (anim && anim.kind == 'fall') anim.falls.forEach(function (m) { fromY[m.to * W + m.x] = m.from });
    if (anim && anim.kind == 'clear') anim.removed.forEach(function (i) { flash[i] = 1 });
    for (var i = 0; i < W * H; i++) {
      var t = cells[i]; if (!t) continue;
      var cx = i % W, cy = Math.floor(i / W), dy = cy;
      if (fromY[i] != null) { var e = k * k; dy = fromY[i] + (cy - fromY[i]) * e }
      var o = {};
      if (flash[i]) { o.flash = Math.floor(k * 6) % 2 == 0; o.scale = 1 + .15 * Math.sin(k * Math.PI); o.alpha = 1 - k * .6 }
      tile(c, t, cx * T, dy * T, T, o);
    }
    if (g.cur && phase != 'anim') {
      var gh = WB.ghost(g), q = WB.pos(gh), p = WB.pos(g.cur);
      if (gh.y != g.cur.y) { tile(c, g.cur.a, q[0][0] * T, q[0][1] * T, T, { ghost: 1 }); tile(c, g.cur.b, q[1][0] * T, q[1][1] * T, T, { ghost: 1 }) }
      if (hintP && now < hintUntil) {
        var hq = WB.pos(hintP);
        c.save(); c.globalAlpha = .55 + .35 * Math.sin(now / 120);
        [[hq[0], g.cur.a], [hq[1], g.cur.b]].forEach(function (z) { rr(c, z[0][0] * T + 2, z[0][1] * T + 2, T - 4, T - 4, T * .2); c.lineWidth = 3; c.strokeStyle = '#7fe0ff'; c.stroke(); c.fillStyle = 'rgba(127,224,255,.25)'; c.fill(); c.fillStyle = '#bff0ff'; c.font = '900 ' + (T * .45) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(z[1].c, z[0][0] * T + T / 2, z[0][1] * T + T / 2) });
        c.restore();
      }
      tile(c, g.cur.a, p[0][0] * T, p[0][1] * T, T, { cur: 1 }); tile(c, g.cur.b, p[1][0] * T, p[1][1] * T, T, { cur: 1 });
    }
  }
  function drawMini(id, pr) {
    var el = $(id), c = el.getContext('2d'); c.clearRect(0, 0, 104, 104);
    if (!pr) return;
    tile(c, pr.a, 4, 28, 48, {}); tile(c, pr.b, 52, 28, 48, {});
    if (pr.idiom) { c.fillStyle = '#ffd36a'; c.font = '700 15px sans-serif'; c.textAlign = 'center'; c.fillText(pr.half == 2 ? '成語後半' : '成語前半', 52, 96) }
  }
  function hud() {
    $('#score').textContent = g.score.toLocaleString();
    $('#lv').textContent = g.level; $('#wn').textContent = g.words; $('#cm').textContent = g.chainMax;
    $('#spdf').style.width = Math.round((g.words % 6) / 6 * 100) + '%';
    $('#hn').textContent = g.hints;
    drawMini('#nx', g.next); drawMini('#hd', g.hold);
    $('#hbox').classList.toggle('used', g.holdUsed);
  }
  function pop(text, x, y, cls) {
    var d = document.createElement('div'); d.className = 'pop ' + (cls || ''); d.textContent = text;
    d.style.left = x + 'px'; d.style.top = y + 'px'; $('#pops').appendChild(d);
    setTimeout(function () { d.remove() }, 1150);
  }
  var feed = [];
  function feedAdd(html) { feed.unshift(html); feed = feed.slice(0, 4); $('#feed').innerHTML = feed.join('　') }

  // ---------- 流程 ----------
  function start(daily) {
    g = daily ? WB.daily(today()) : WB.newGame();
    $('#title').hidden = true; $('#game').hidden = false; document.body.classList.add('playing'); $('#msg').hidden = true;
    $('#mode').textContent = daily ? '今日挑戰 ' + today().slice(5) : '無盡模式';
    feed = []; $('#feed').textContent = '拖曳移動・點一下旋轉・往下滑直接落下';
    phase = 'fall'; acc = 0; lockT = 0; lockN = 0; anim = null; hintP = null; paused = false; $('#bPause').textContent = '暫停';
    fit(); hud(); last = performance.now(); requestAnimationFrame(loop);
  }
  var SPD = [['悠閒', 2], ['輕鬆', 1.4], ['標準', 1]], spd = +localStorage.getItem('wb.spd');
  if (!(spd >= 0 && spd < SPD.length) || localStorage.getItem('wb.spd') === null) spd = 1;
  function spdUi() { var bs = document.querySelectorAll('#spdRow button'); for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', +bs[i].dataset.s === spd) }
  var sb = document.querySelectorAll('#spdRow button'); for (var i = 0; i < sb.length; i++) sb[i].onclick = function () { spd = +this.dataset.s; localStorage.setItem('wb.spd', spd); spdUi() };
  spdUi();
  function loop(now) {
    if (!g || phase == 'over') return;
    var dt = Math.min(100, now - last); last = now;
    if (!paused) {
      if (phase == 'fall' && g.cur) {
        acc += dt;
        var ms = Math.round(WB.dropMs(g.level) * SPD[spd][1]);
        if (acc >= ms) {
          acc -= ms;
          if (WB.step(g)) lockT = 0;
        }
        var gy = WB.ghost(g);
        if (gy && gy.y == g.cur.y) { lockT += dt; if (lockT >= Math.max(260, Math.min(500, ms))) land() }
      } else if (phase == 'anim' && anim && now - anim.t0 >= anim.dur) { var f = anim.next; anim = null; f() }
    }
    draw(now);
    requestAnimationFrame(loop);
  }
  var lastRes = null;
  if (window.PGJuice) $('#bPause').after(PGJuice.muteButton());
  if (window.PGBoard) { PGBoard.pics = PGBoard.pics || {}; PGBoard.pics.wordblock = function () { var R = lastRes || { s: 0, g: { level: 1, words: 0, idioms: 0, chainMax: 0, log: [] } }, G = R.g, c = document.createElement('canvas'); c.width = c.height = 720; var x = c.getContext('2d'); x.fillStyle = '#1b3d48'; x.fillRect(0, 0, 720, 720); x.textAlign = 'center'; x.fillStyle = '#ffd84a'; x.font = '900 44px Cubic11,system-ui,sans-serif'; x.fillText('拼字方塊' + (G.daily ? '・今日挑戰' : ''), 360, 90); x.fillStyle = '#fff'; x.font = '900 150px Cubic11,system-ui,sans-serif'; x.fillText(R.s.toLocaleString(), 360, 280); x.font = '700 34px Cubic11,system-ui,sans-serif'; x.fillStyle = '#cfe2e6'; x.fillText('第 ' + G.level + ' 級・' + G.words + ' 個詞・成語 ' + G.idioms + ' 個・' + G.chainMax + ' 連鎖', 360, 350); var ws = (G.log || []).slice(-8); ws.forEach(function (w, i) { var cx = 360 + (i - (ws.length - 1) / 2) * 0; }); var t = (G.log || []).slice(-6); var tw = t.join('').length; var row = []; t.forEach(function (w) { row.push(w) }); var X = 360 - (row.length * 100) / 2 + 50; row.forEach(function (w, i) { x.fillStyle = '#f3ead2'; x.fillRect(X + i * 100 - 44, 430, 88, 150); x.fillStyle = '#2a2320'; x.font = '900 38px system-ui,sans-serif'; x.fillText(w[0] || '', X + i * 100, 490); x.fillText(w[1] || '', X + i * 100, 545) }); return c } }
  function land() {
    phase = 'anim'; hintP = null;
    var falls = WB.lock(g); beep(220, .06, .04); if (window.PGJuice) PGJuice.buzz(10);
    if (falls.length) { var mx = 0; falls.forEach(function (m) { mx = Math.max(mx, m.to - m.from) }); anim = { kind: 'fall', falls: falls, t0: performance.now(), dur: 60 + mx * 35, next: check } }
    else check();
  }
  function check() {
    var before = g.cells.slice(), lv = g.level, r = WB.resolve(g);
    if (!r) { return next() }
    var rect = cv.getBoundingClientRect();
    r.words.forEach(function (o, j) {
      var sx = 0, sy = 0; o.cells.forEach(function (i) { sx += i % W; sy += Math.floor(i / W) });
      pop(o.w, (sx / o.cells.length + .5) * T, (sy / o.cells.length + .5) * T - j * 4, o.w.length == 4 ? 'big' : '');
      feedAdd('<b>' + o.w + '</b>');
    });
    pop('+' + r.gained + (r.chain > 1 ? '  ' + r.chain + ' 連鎖！' : ''), T * W / 2, T * 2.2, r.chain > 1 ? 'ch' : '');
    beep(520 + r.chain * 120, .14, .06); if (window.PGJuice) { PGJuice.buzz(r.chain > 1 ? [20, 40, 20] : 18); PGJuice.pop($('#score')); if (r.chain > 1 || r.words.some(function (o) { return o.w.length == 4 })) PGJuice.shake($('#wrap')) } if (r.words.some(function (o) { return o.w.length == 4 })) setTimeout(function () { beep(880, .25, .06) }, 120);
    if (r.levelUp) { pop('升到第 ' + g.level + ' 級！更快了', T * W / 2, T * H / 2, 'big'); beep(660, .3, .05) }
    hud();
    anim = { kind: 'clear', cells: before, removed: r.removed, t0: performance.now(), dur: 420, next: function () {
      if (r.falls.length) { var mx = 0; r.falls.forEach(function (m) { mx = Math.max(mx, m.to - m.from) }); anim = { kind: 'fall', falls: r.falls, t0: performance.now(), dur: 60 + mx * 35, next: check } }
      else check();
    } };
  }
  function next() {
    WB.spawn(g); hud();
    if (g.over) return end();
    phase = 'fall'; acc = 0; lockT = 0; lockN = 0;
  }
  function act(f) {
    if (!g || phase != 'fall' || paused || !g.cur) return;
    if (f() && lockN < 12) { lockT = 0; lockN++ }
  }
  function drop() { if (!g || phase != 'fall' || paused || !g.cur) return; while (WB.step(g)); land() }
  function hold() { if (!g || phase != 'fall' || paused) return; if (WB.holdSwap(g)) { acc = 0; lockT = 0; lockN = 0; hintP = null; beep(330, .05) } if (g.over) return end(); hud() }
  function hint() {
    if (!g || phase != 'fall' || paused || !g.cur || g.hints <= 0) return;
    var m = WB.bestMove(g); if (!m) return;
    g.hints--; hintP = { x: m.x, rot: m.rot, y: 0 };
    var gc = Object.assign({}, g.cur, { x: m.x, rot: m.rot, y: Math.max(g.cur.y, m.rot == 3 ? 1 : 0) });
    hintP = WB.ghost(Object.assign({}, g, { cur: gc }));
    hintUntil = performance.now() + 4000; hud();
    if (!m.score) feedAdd('提示：這組沒辦法馬上成詞，先擺低一點');
  }
  function end(quit) {
    phase = 'over'; paused = false; cv.style.filter = ''; $('#bPause').textContent = '暫停'; draw();
    var s = g.score, rec = '';
    if (g.daily) { var d = load('wb.daily', {}); if (d.date != today() || s > d.best) { save('wb.daily', { date: today(), best: s }); rec = '今日新紀錄！' } }
    else { if (s > load('wb.best', 0)) { save('wb.best', s); rec = '無盡新紀錄！' } }
    var m = $('#msg'); m.innerHTML = '';
    var h = document.createElement('h2'); h.textContent = quit ? '這局結束' : '疊到頂了'; m.appendChild(h);
    var st = document.createElement('div'); st.className = 'st'; st.textContent = s.toLocaleString() + ' 分'; m.appendChild(st);
    var p = document.createElement('p'); p.textContent = (rec ? rec + '　' : '') + '第 ' + g.level + ' 級・' + g.words + ' 個詞・成語 ' + g.idioms + ' 個・最多 ' + g.chainMax + ' 連鎖'; m.appendChild(p);
    if (g.best) { var b = document.createElement('p'); b.textContent = '最大一手：' + g.best.w + '（+' + g.best.pts + '）'; m.appendChild(b) }
    if (g.log.length) { var wl = document.createElement('div'); wl.className = 'wl'; wl.textContent = '拼出：' + g.log.slice(-40).join('、'); m.appendChild(wl) }
    var anchor = document.createElement('div'); m.appendChild(anchor); lastRes = { s: s, g: g };
    var again = document.createElement('button'); again.className = 'btn main'; again.textContent = '再玩一次'; var wasDaily = g.daily;
    again.onclick = function () { start(wasDaily) }; m.appendChild(again);
    var back = document.createElement('button'); back.className = 'btn'; back.textContent = '回主選單';
    back.onclick = function () { m.hidden = true; $('#game').hidden = true; $('#title').hidden = false; document.body.classList.remove('playing'); g = null; dinfo() }; m.appendChild(back);
    m.hidden = false;
    if (window.PGBoard) try { var sc = WB.validScore(s) ? s : null; if (g.daily) PGBoard.submitDaily('wordblock', sc, anchor); else PGBoard.submit('wordblock', sc, anchor) } catch (e) { }
    beep(160, .5, .06); if (window.PGJuice) PGJuice.buzz([20, 40, 20, 40, 20]);
  }
  function setPause(v) {
    if (!g || phase == 'over') return;
    paused = v; $('#bPause').textContent = v ? '繼續' : '暫停';
    var m = $('#msg');
    if (v) { m.innerHTML = '<h2>暫停中</h2><p>盤面先蓋起來，回來再繼續</p><button class="btn main" id="bRes">繼續</button><button class="btn" id="bQuit">結束這局</button>'; m.hidden = false; cv.style.filter = 'blur(10px)'; $('#bRes').onclick = function () { setPause(false) }; $('#bQuit').onclick = function () { end(true) } }
    else { m.hidden = true; cv.style.filter = ''; last = performance.now() }
  }

  // ---------- 操作 ----------
  function rep(el, f) {
    var t1 = 0, t2 = 0;
    el.addEventListener('pointerdown', function (e) { e.preventDefault(); f(); t1 = setTimeout(function () { t2 = setInterval(f, 70) }, 220) });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { el.addEventListener(n, function () { clearTimeout(t1); clearInterval(t2) }) });
  }
  rep($('#kL'), function () { act(function () { return WB.move(g, -1) }) });
  rep($('#kR'), function () { act(function () { return WB.move(g, 1) }) });
  $('#kR2').addEventListener('pointerdown', function (e) { e.preventDefault(); act(function () { return WB.rotate(g, 1) }) });
  $('#kD').addEventListener('pointerdown', function (e) { e.preventDefault(); drop() });
  $('#kHold').addEventListener('pointerdown', function (e) { e.preventDefault(); hold() });
  $('#bHint').onclick = hint;
  $('#bPause').onclick = function () { setPause(!paused) };
  // 盤面手勢：左右拖曳＝移動（每格一步）、點一下＝旋轉、快速往下滑＝落下、慢慢往下拖＝加速
  var tp = null;
  cv.addEventListener('pointerdown', function (e) { e.preventDefault(); tp = { x: e.clientX, y: e.clientY, t: performance.now(), mx: 0, my: 0, moved: false }; try { cv.setPointerCapture(e.pointerId) } catch (er) { } });
  cv.addEventListener('pointermove', function (e) {
    if (!tp) return;
    var dx = e.clientX - tp.x, dy = e.clientY - tp.y, step = T * .8;
    while (dx - tp.mx * step > step) { tp.mx++; tp.moved = true; act(function () { return WB.move(g, 1) }) }
    while (dx - tp.mx * step < -step) { tp.mx--; tp.moved = true; act(function () { return WB.move(g, -1) }) }
    while (dy - tp.my * T > T && Math.abs(dy) > Math.abs(dx)) { tp.my++; tp.moved = true; act(function () { return WB.step(g) }) }
  });
  cv.addEventListener('pointerup', function (e) {
    if (!tp) return;
    var dt = performance.now() - tp.t, dy = e.clientY - tp.y, dx = e.clientX - tp.x;
    if (dy > T * 1.2 && dy / dt > .6 && Math.abs(dy) > Math.abs(dx)) drop();
    else if (!tp.moved && Math.abs(dx) < 10 && Math.abs(dy) < 10) act(function () { return WB.rotate(g, 1) });
    tp = null;
  });
  cv.addEventListener('pointercancel', function () { tp = null });
  document.addEventListener('keydown', function (e) {
    if (!g) return; var k = e.key;
    if (k == 'ArrowLeft') act(function () { return WB.move(g, -1) });
    else if (k == 'ArrowRight') act(function () { return WB.move(g, 1) });
    else if (k == 'ArrowUp' || k == 'x') act(function () { return WB.rotate(g, 1) });
    else if (k == 'z') act(function () { return WB.rotate(g, -1) });
    else if (k == 'ArrowDown') act(function () { return WB.step(g) });
    else if (k == ' ') drop();
    else if (k == 'c' || k == 'Shift') hold();
    else if (k == 'p' || k == 'Escape') setPause(!paused);
    else return;
    e.preventDefault();
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && g && phase != 'over' && !paused) setPause(true) });
  $('#bDaily').onclick = function () { start(true) };
  $('#bFree').onclick = function () { start(false) };
  $('#rank').onclick = function () { if (window.PGBoard) PGBoard.open('wordblock') };
  window.__wb = { get g() { return g }, start: start, drop: drop, hint: hint };
})();
