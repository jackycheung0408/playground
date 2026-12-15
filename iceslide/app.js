/* 滑冰撞牆：畫面、操作、進度、排行榜 */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), LV = window.IS_LEVELS;
  const ld = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d } catch (e) { return d } };
  const sv = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } };
  let prog = ld('is.prog', { best: {} }), dl = ld('is.daily', {});
  const cv = $('#cv'), cx = cv.getContext('2d');
  const J = window.PGJuice || { sfx() { }, tone() { }, buzz() { }, pop() { }, shake() { }, float() { } };
  if (window.PGJuice) document.body.appendChild(PGJuice.muteButton());
  let G = null; // {L, par, name, daily, idx, st, hist, steps, anim, over}

  function unlocked(i) { return i === 0 || prog.best[i - 1] != null || prog.best[i] != null }
  function menu() {
    $('#game').hidden = true; $('#msg').hidden = true; $('#title').hidden = false; document.body.classList.remove('ing'); G = null; RUN = null; clearInterval(runTick);
    const rb = ld('is.runBest', 0); $('#rbest').textContent = rb ? '最佳：' + rb + ' 題（越來越難，跳過扣 20 秒）' : '時間內滑過幾題＝分數，越來越難；跳過扣 20 秒';
    const box = $('#lvls'); box.innerHTML = '';
    let lastT = '';
    LV.forEach((l, i) => {
      if (l.t !== lastT) { lastT = l.t; const d = document.createElement('div'); d.className = 'sec'; d.style.gridColumn = '1/-1'; d.textContent = l.t; box.appendChild(d) }
      const b = document.createElement('button'), bs = prog.best[i];
      b.className = 'lv' + (bs != null ? ' done' : ''); b.disabled = !unlocked(i);
      b.innerHTML = (i + 1) + '<small>' + (bs != null ? '★'.repeat(IS.stars(l.par, bs)) : '') + '</small>';
      b.onclick = () => start(i); box.appendChild(b);
    });
    const today = IS.twDate();
    $('#dbest').textContent = dl.date === today && dl.best ? '今天最佳：' + dl.best + ' 步' : '';
  }
  // 限時連解：4 分鐘，題數＝分數（主榜 iceslide）
  const RUN_SEC = 240, SKIP_SEC = 20; let RUN = null, runTick = null;
  const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  function startRun() { RUN = { k: 0, left: RUN_SEC, seed: String(Date.now()), skips: 0, perfect: 0, bonus: 0, done: false, last: null }; clearInterval(runTick);
    runTick = setInterval(() => { if (!RUN || RUN.done || document.hidden) return; RUN.left--; hud(); if (RUN.left <= 0) endRun() }, 1000); start('run') }
  function skip() { if (!RUN || RUN.done || (G && G.anim)) return; RUN.left -= SKIP_SEC; RUN.skips++; if (RUN.left <= 0) return endRun(); start('run') }
  function endRun() { if (!RUN || RUN.done) return; RUN.done = true; RUN.left = Math.max(0, RUN.left); clearInterval(runTick); if (G) G.over = true;
    RUN.last = snap(); const k = RUN.k, rb = ld('is.runBest', 0), nb = k > rb; if (nb) sv('is.runBest', k);
    $('#board').innerHTML = '';
    J.sfx('win'); show('時間到！', k + ' 題', '解出 ' + k + ' 題' + (nb ? '（新紀錄）' : '') + '｜最少步數 ' + RUN.perfect + ' 題（+' + RUN.bonus + ' 秒）｜跳過 ' + RUN.skips, '回選單', menu);
    $('#board').innerHTML = ''; $('#mretry').textContent = '再來一局'; $('#mretry').onclick = startRun;
    if (window.PGBoard) try { PGBoard.submit('iceslide', k > 0 ? k : null, $('#board')) } catch (e) { } }
  function start(i) {
    let rows, par, name;
    if (i === 'run') { const d = IS.runLevel(RUN.k, RUN.seed + 's' + RUN.skips); rows = d.rows; par = d.par; name = '連解第 ' + (RUN.k + 1) + ' 題' }
    else if (i === 'daily') { const d = IS.daily(IS.twDate()); rows = d.rows; par = d.par; name = '今日一題 ' + IS.twDate().slice(5) }
    else { rows = LV[i].rows; par = LV[i].par; name = '第 ' + (i + 1) + ' 關・' + LV[i].t }
    const L = IS.parse(rows);
    G = { L, par, name, daily: i === 'daily', run: i === 'run', idx: i, st: IS.init(L), hist: [], steps: 0, anim: null, over: false, fell: null };
    $('#title').hidden = true; $('#game').hidden = false; document.body.classList.add('ing'); $('#msg').hidden = true;
    $('#lname').textContent = name; $('#skip').hidden = i !== 'run'; $('#back').textContent = i === 'run' ? '結束' : '選關';
    $('#goal').textContent = L.mode === 'exit' ? '目標：滑進 🚩 出口' : '目標：吃完全部 ' + L.stars.length + ' 顆星星';
    hud(); resize();
  }
  function hud() { if (G) $('#lstat').textContent = G.run && RUN ? '⏱ ' + mmss(Math.max(0, RUN.left)) + '｜已解 ' + RUN.k : G.steps + ' 步｜最少 ' + G.par }
  function move(d) {
    if (!G || G.anim || G.over) return;
    const r = IS.step(G.L, G.st, d);
    if (r.res === 'none') { G.bump = { d, t: performance.now() }; J.tone(140, .06, 'square', .05); J.buzz(10); return }
    G.hist.push(G.st); G.steps++; hud();
    J.tone(520, .12, 'sine', .06, 0, 880);
    G.anim = { gotSeen: G.st.s, d, from: G.st.p, path: r.path, t0: performance.now(), res: r, prevB: G.st.b, prevS: G.st.s };
    G.st = { p: r.p, s: r.s, b: r.b };
  }
  function finishAnim() {
    const r = G.anim.res, d = G.anim.d; G.anim = null;
    if (r.res !== 'win' && r.res !== 'fall' && r.res !== 'loop') { G.squash = { d, t: performance.now() }; J.tone(180, .08, 'triangle', .1); J.buzz(12) }
    if (r.res === 'fall') { J.sfx('bad'); G.over = true; G.fell = r.p; setTimeout(() => show('掉進水裡了', '', '薄冰碎掉之後不能再滑過去。', '悔一步', () => { undo() }), 350) }
    else if (r.res === 'loop') { J.sfx('bad'); G.over = true; show('轉不停', '', '在傳送門之間繞圈圈了。', '悔一步', () => undo()) }
    else if (r.res === 'win') win();
  }
  function undo() { if (!G || G.anim || !G.hist.length) return; G.st = G.hist.pop(); G.steps--; G.over = false; G.fell = null; $('#msg').hidden = true; hud() }
  function reset() { if (!G || G.anim) return; G.st = IS.init(G.L); G.hist = []; G.steps = 0; G.over = false; G.fell = null; $('#msg').hidden = true; hud() }
  function win() {
    G.over = true; const n = G.steps, s = IS.stars(G.par, n);
    $('#board').innerHTML = '';
    if (G.run) { if (!RUN || RUN.done) return; RUN.k++; J.sfx('good');
      if (n <= G.par) { RUN.perfect++; RUN.bonus += 10; RUN.left += 10; J.float($('#lstat'), '最少步數 +10 秒', '#9ee6ff') } else J.float($('#lstat'), '過關！', '#ffd166');
      RUN.last = snap(); hud(); J.pop($('#lstat')); if (RUN.left <= 0) return endRun(); return start('run') }
    J.sfx('win');
    if (G.daily) {
      const today = IS.twDate(); if (dl.date !== today) dl = { date: today };
      if (!dl.best || n < dl.best) dl.best = n; sv('is.daily', dl);
      show('今日一題完成', '★'.repeat(s) + '☆'.repeat(3 - s), n + ' 步（最少 ' + G.par + ' 步）', '回選單', menu);
      if (window.PGBoard) try { PGBoard.submitDaily('iceslide', IS.validScore(n) ? n : null, $('#board')) } catch (e) { }
    } else {
      const i = G.idx; if (prog.best[i] == null || n < prog.best[i]) prog.best[i] = n; sv('is.prog', prog);
      const last = i === LV.length - 1;
      show(s === 3 ? '完美！' : '過關', '★'.repeat(s) + '☆'.repeat(3 - s), n + ' 步（最少 ' + G.par + ' 步）' + (s < 3 ? '，還能更少' : ''), last ? '回選單' : '下一關', last ? menu : () => start(i + 1));
    }
  }
  function show(t, st, p, nextTxt, next) {
    $('#mt').textContent = t; $('#mst').textContent = st; $('#mp').textContent = p;
    $('#mnext').textContent = nextTxt; $('#mnext').onclick = next;
    $('#mretry').textContent = G && G.fell != null ? '重來' : '再玩一次'; $('#mretry').onclick = reset;
    if (!st) $('#board').innerHTML = '';
    $('#msg').hidden = false; J.pop($('#mst').textContent ? $('#mst') : $('#mt'));
  }

  // ── 畫面 ──
  let cs = 30, dpr = 1;
  function resize() {
    if (!G) return; const w = $('#wrap').clientWidth, h = $('#wrap').clientHeight;
    cs = Math.floor(Math.min(w / G.L.w, h / G.L.h)); dpr = window.devicePixelRatio || 1;
    cv.style.width = cs * G.L.w + 'px'; cv.style.height = cs * G.L.h + 'px';
    cv.width = cs * G.L.w * dpr; cv.height = cs * G.L.h * dpr;
  }
  addEventListener('resize', resize);
  let parts = [];
  function burst(x, y, c, n) { const t = performance.now(); for (let k = 0; k < n; k++) { const a = Math.random() * 7, v = 60 + Math.random() * 80; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t, c }) } }
  // 成品圖：連解結算（題數＋最後一題冰面）
  function snap() { try { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); return c } catch (e) { return null } }
  function pic() {
    const W = 720, H = 960, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2f6a92'); gr.addColorStop(1, '#16324a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.fillStyle = '#bfefff'; g.font = '900 56px system-ui,sans-serif'; g.fillText('滑冰撞牆・限時連解', W / 2, 96);
    const R = RUN || { k: 0, perfect: 0, skips: 0 };
    g.fillStyle = '#ffd166'; g.font = '900 150px system-ui,sans-serif'; g.fillText(R.k + ' 題', W / 2, 260);
    g.fillStyle = '#dde9f2'; g.font = '700 32px system-ui,sans-serif'; g.fillText('最少步數 ' + R.perfect + ' 題｜跳過 ' + R.skips + ' 題', W / 2, 320);
    const L = R.last; if (L) { const s = Math.min(600 / L.width, 520 / L.height), w = L.width * s, h = L.height * s; g.drawImage(L, (W - w) / 2, 360 + (520 - h) / 2, w, h) }
    g.fillStyle = '#9fc3dc'; g.font = '600 28px system-ui,sans-serif'; g.fillText('playgroundtw.com/iceslide', W / 2, H - 36);
    return c;
  }
  window.addEventListener('load', () => { if (window.PGBoard && PGBoard.pics) PGBoard.pics.iceslide = pic });
  function star(x, y, r, col) {
    cx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * .45 : r; cx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) }
    cx.closePath(); cx.fillStyle = col; cx.fill(); cx.strokeStyle = '#a8700a'; cx.lineWidth = r * .12; cx.stroke();
  }
  function draw(now) {
    requestAnimationFrame(draw);
    if (!G) return;
    const L = G.L; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let st = G.st, pos = null, broken = st.b, got = st.s;
    if (G.anim) { // 動畫中：用滑到哪一格決定星星／薄冰顯示
      const A = G.anim, sp = 22, k = (now - A.t0) / 1000 * sp, cells = A.path.filter(c => c >= 0);
      const idx = Math.floor(k);
      if (idx >= cells.length) { finishAnim(); pos = null }
      else {
        const prevC = idx === 0 ? A.from : cells[idx - 1], nextC = cells[idx], f = k - idx;
        const tele = A.path.indexOf(nextC) > 0 && A.path[A.path.indexOf(nextC) - 1] === -1;
        const px = c => (c % L.w + .5) * cs, py = c => (Math.floor(c / L.w) + .5) * cs;
        pos = tele ? [px(nextC), py(nextC)] : [px(prevC) + (px(nextC) - px(prevC)) * f, py(prevC) + (py(nextC) - py(prevC)) * f];
        broken = A.prevB; got = A.prevS;
        const passed = [A.from].concat(cells.slice(0, idx));
        for (const c of passed) if (L.tIdx[c] != null) broken |= 1 << L.tIdx[c]; // 離開的薄冰碎掉
        for (const c of cells.slice(0, idx + 1)) if (L.sIdx[c] != null) got |= 1 << L.sIdx[c];
        if (got !== A.gotSeen) { A.gotSeen = got; J.sfx('coin'); burst(pos[0], pos[1], '#ffd23a', 10) }
        if (Math.random() < .6) parts.push({ x: pos[0] - IS.DIRS[A.d][0] * cs * .3, y: pos[1] - IS.DIRS[A.d][1] * cs * .3 + cs * .25, vx: (Math.random() - .5) * 40 - IS.DIRS[A.d][0] * 30, vy: -Math.random() * 30, t: now, c: '#ffffff' });
      }
    }
    for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
      const i = y * L.w + x, c = L.g[i], X = x * cs, Y = y * cs;
      if (c === '#') {
        const edge = x === 0 || y === 0 || x === L.w - 1 || y === L.h - 1;
        cx.fillStyle = edge ? '#2a4d68' : '#5c6f80'; cx.fillRect(X, Y, cs, cs);
        if (!edge) { cx.fillStyle = '#8095a8'; cx.beginPath(); cx.roundRect(X + cs * .1, Y + cs * .12, cs * .8, cs * .72, cs * .25); cx.fill(); cx.fillStyle = '#a9bccc'; cx.beginPath(); cx.ellipse(X + cs * .38, Y + cs * .33, cs * .16, cs * .09, -.4, 0, 7); cx.fill() }
        continue;
      }
      const water = c === '~' && (broken >> L.tIdx[i]) & 1;
      cx.fillStyle = water ? '#123a6a' : c === '_' ? '#f4f8fb' : c === '~' ? '#bfe6f5' : ((x + y) & 1 ? '#cfeffc' : '#c4eafa');
      cx.fillRect(X, Y, cs, cs);
      if (water) { cx.strokeStyle = '#2f6aa8'; cx.lineWidth = 2; for (let k = 0; k < 2; k++) { cx.beginPath(); const yy = Y + cs * (.38 + k * .26); cx.moveTo(X + cs * .15, yy); cx.quadraticCurveTo(X + cs * .33, yy - cs * .1, X + cs * .5, yy); cx.quadraticCurveTo(X + cs * .67, yy + cs * .1, X + cs * .85, yy); cx.stroke() } }
      else if (c === '~') { cx.strokeStyle = '#6aa8c8'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(X + cs * .2, Y + cs * .3); cx.lineTo(X + cs * .45, Y + cs * .5); cx.lineTo(X + cs * .4, Y + cs * .8); cx.moveTo(X + cs * .45, Y + cs * .5); cx.lineTo(X + cs * .8, Y + cs * .4); cx.stroke() }
      else if (c === '_') { cx.fillStyle = '#dfe9f0'; for (const [a, b] of [[.25, .3], [.65, .25], [.45, .65], [.8, .75], [.2, .78]]) { cx.beginPath(); cx.arc(X + cs * a, Y + cs * b, cs * .08, 0, 7); cx.fill() } }
      else { cx.strokeStyle = 'rgba(255,255,255,.7)'; cx.lineWidth = 1.2; cx.beginPath(); cx.moveTo(X + cs * .2, Y + cs * .25); cx.lineTo(X + cs * .38, Y + cs * .15); cx.stroke() }
      if (c === 'E') {
        cx.fillStyle = '#1d4a2a'; cx.beginPath(); cx.ellipse(X + cs / 2, Y + cs * .8, cs * .32, cs * .1, 0, 0, 7); cx.fill();
        cx.fillStyle = '#5a3d22'; cx.fillRect(X + cs * .3, Y + cs * .12, cs * .07, cs * .7);
        cx.fillStyle = '#e8443a'; cx.beginPath(); cx.moveTo(X + cs * .37, Y + cs * .12); cx.lineTo(X + cs * .78, Y + cs * .27); cx.lineTo(X + cs * .37, Y + cs * .42); cx.fill();
      }
      if (c === 'A' || c === 'B') {
        const g = cx.createRadialGradient(X + cs / 2, Y + cs / 2, 1, X + cs / 2, Y + cs / 2, cs * .42);
        g.addColorStop(0, c === 'A' ? '#f0c8ff' : '#ffd6a8'); g.addColorStop(1, c === 'A' ? '#8a3fd1' : '#d1711f');
        cx.fillStyle = g; cx.beginPath(); cx.arc(X + cs / 2, Y + cs / 2, cs * .38, 0, 7); cx.fill();
        cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.beginPath(); cx.arc(X + cs / 2, Y + cs / 2, cs * .22, now / 300, now / 300 + 4.5); cx.stroke();
      }
      if (L.sIdx[i] != null && !((got >> L.sIdx[i]) & 1)) star(X + cs / 2, Y + cs / 2 + Math.sin(now / 300 + i) * cs * .04, cs * .34, '#ffd23a');
    }
    // 企鵝
    let px, py; if (pos) [px, py] = pos; else { px = (st.p % L.w + .5) * cs; py = (Math.floor(st.p / L.w) + .5) * cs }
    if (G.bump && now - G.bump.t < 150) { const [dx, dy] = IS.DIRS[G.bump.d], a = Math.sin((now - G.bump.t) / 150 * Math.PI) * cs * .12; px += dx * a; py += dy * a }
    parts = parts.filter(q => now - q.t < 450);
    for (const q of parts) { const a = (now - q.t) / 1000; cx.globalAlpha = 1 - a / .45; cx.fillStyle = q.c; cx.beginPath(); cx.arc(q.x + q.vx * a, q.y + q.vy * a + 60 * a * a, cs * .06, 0, 7); cx.fill() }
    cx.globalAlpha = 1;
    let sx = 1, sy = 1;
    if (G.squash && now - G.squash.t < 220) { const k = Math.sin((now - G.squash.t) / 220 * Math.PI) * .25, hz = IS.DIRS[G.squash.d][0] !== 0; sx = hz ? 1 - k : 1 + k; sy = hz ? 1 + k : 1 - k; px += IS.DIRS[G.squash.d][0] * k * cs * .3; py += IS.DIRS[G.squash.d][1] * k * cs * .3 }
    const sink = G.fell != null && !G.anim ? .5 : 1;
    cx.save(); cx.translate(px, py); cx.scale(sink * sx, sink * sy); cx.globalAlpha = sink < 1 ? .5 : 1;
    const r = cs * .38;
    cx.fillStyle = 'rgba(0,0,0,.18)'; cx.beginPath(); cx.ellipse(0, r * .9, r * .8, r * .2, 0, 0, 7); cx.fill();
    cx.fillStyle = '#1f2a3a'; cx.beginPath(); cx.ellipse(0, 0, r * .85, r, 0, 0, 7); cx.fill();
    cx.fillStyle = '#fff'; cx.beginPath(); cx.ellipse(0, r * .15, r * .58, r * .75, 0, 0, 7); cx.fill();
    cx.fillStyle = '#1f2a3a'; for (const s of [-1, 1]) { cx.beginPath(); cx.arc(s * r * .25, -r * .25, r * .1, 0, 7); cx.fill() }
    cx.fillStyle = '#f29a1f'; cx.beginPath(); cx.moveTo(-r * .15, -r * .05); cx.lineTo(r * .15, -r * .05); cx.lineTo(0, r * .15); cx.fill();
    cx.fillStyle = '#ff5a5a'; cx.fillRect(-r * .7, r * .38, r * 1.4, r * .14);
    cx.restore();
  }
  requestAnimationFrame(draw);

  // ── 操作 ──
  let t0 = null;
  cv.addEventListener('pointerdown', e => { t0 = [e.clientX, e.clientY] });
  addEventListener('pointerup', e => {
    if (!t0) return; const dx = e.clientX - t0[0], dy = e.clientY - t0[1]; t0 = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0));
  });
  addEventListener('keydown', e => {
    const m = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3 }[e.key];
    if (m != null) { e.preventDefault(); move(m) } else if (e.key === 'z' || e.key === 'Backspace') undo(); else if (e.key === 'r') reset();
  });
  document.querySelectorAll('#pad button').forEach(b => b.onclick = () => move(+b.dataset.d));
  $('#undo').onclick = undo; $('#reset').onclick = reset; $('#back').onclick = () => { if (G && G.run && RUN && !RUN.done) { if (confirm('結束這局限時連解？（以目前題數結算）')) endRun() } else menu() };
  $('#skip').onclick = skip; $('#runBtn').onclick = startRun;
  $('#dailyBtn').onclick = () => start('daily');
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('iceslide') };
  window.__is = { pic, start, move, startRun, endRun, skip, get RUN() { return RUN }, get G() { return G } };
  menu();
})();
