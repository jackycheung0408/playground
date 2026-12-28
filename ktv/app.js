// 節奏舞王：畫面、Web Audio 音樂、按鍵判定
(function () {
  'use strict';
  const $ = s => document.querySelector(s), cv = $('#game'), g = cv.getContext('2d');
  const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
  const today = () => KTV.twDate();
  let ac, master, noiseBuf, chart, turns, sc, t0, playing = false, fx = [], song, isDaily, turn = -1, seq = [], pos = 0, done = false, pose = 'idle', poseAt = 0;
  // ---------- 標題 ----------
  try { $('#nick').value = localStorage.getItem('pg.nick') || '' } catch (e) { }
  $('#nick').onchange = () => { try { localStorage.setItem('pg.nick', $('#nick').value.trim().slice(0, 12)) } catch (e) { } };
  function renderSongs() {
    const d = KTV.dailySong(today()), best = LS.get('ktv.best', {}), box = $('#songs'); box.textContent = '';
    [d, ...KTV.SONGS.filter(s => s !== d)].forEach(s => {
      const b = document.createElement('button'); b.className = 'song' + (s === d ? ' today' : ''); b.style.setProperty('--c', s.color);
      const l = document.createElement('span'), nm = document.createElement('b'), sm = document.createElement('small');
      nm.textContent = s.name; sm.textContent = s.bpm + ' BPM'; l.append(nm, sm);
      const tg = document.createElement('span'); tg.className = 'tag';
      tg.textContent = s === d ? '今日挑戰' + (best.date === today() ? ' ' + best.score : '') : '';
      b.append(l, tg); b.onclick = () => start(s); box.append(b);
    });
  }
  renderSongs();
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('ktv') };
  $('#again').onclick = () => start(song);
  $('#back').onclick = () => { $('#res').hidden = true; $('#title').hidden = false; renderSongs() };
  $('#quit').onclick = () => { stop(); $('#title').hidden = false; renderSongs() };
  // ---------- 聲音 ----------
  function initAudio() {
    if (!ac) { ac = (window.PGJuice&&PGJuice.ctx&&PGJuice.ctx()||new (window.AudioContext||window.webkitAudioContext)()); master = ac.createGain(); master.gain.value = .55; master.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 }
    if (ac.state !== 'running') ac.resume();
  }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  function tone(t, m, len, type, vol, out = master) { const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.value = hz(m);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + .01); v.gain.setValueAtTime(vol, t + Math.max(.02, len - .06)); v.gain.linearRampToValueAtTime(0, t + len);
    o.connect(v); v.connect(out); o.start(t); o.stop(t + len + .02); return o }
  function noise(t, len, vol, freq, type = 'highpass') { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noiseBuf; f.type = type; f.frequency.value = freq;
    v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f); f.connect(v); v.connect(master); s.start(t); s.stop(t + len + .02) }
  function kick(t) { const o = ac.createOscillator(), v = ac.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + .12);
    v.gain.setValueAtTime(.9, t); v.gain.exponentialRampToValueAtTime(.001, t + .25); o.connect(v); v.connect(master); o.start(t); o.stop(t + .3) }
  const jingle = (t, vol = .35) => { for (let i = 0; i < 3; i++) noise(t + i * .025, .09, vol * (1 - i * .25), 7000) };
  const nodes = [];
  function schedule() {
    const s = chart.song, e8 = chart.e8, bar = e8 * 8;
    for (let b = 0; b < chart.bars; b++) {
      const tb = t0 + b * bar, deg = s.prog[b % 4], ch = KTV.chordOf(s.key, deg);
      for (let i = 0; i < 8; i++) { const t = tb + i * e8;
        if (i % 4 === 0) kick(t); if (i % 4 === 2) noise(t, .16, .35, 1800, 'bandpass'); noise(t, .04, i % 2 ? .08 : .14, 8000);
        tone(t, ch[0] - 12, e8 * .9, 'triangle', .22);
        if (b >= 2 && i % 2 === 0) ch.forEach(m => tone(t, m + 12, e8 * 1.6, 'sawtooth', .022));
      }
      if (b < 2) [0, 2, 4, 6].forEach(i => tone(tb + i * e8, b ? 84 : 79, .05, 'square', .12));
    }
    // 旋律（小聲），節拍點加一聲鈴提示
    for (const n of chart.notes) if (n.kind === 'lyric') tone(t0 + n.t, KTV.midiOf(s.key, n.deg) + 12, Math.min(n.len, .9), 'square', .045);
    for (const u of turns) jingle(t0 + u.hit, .3);
  }
  // ---------- 遊戲 ----------
  let W, H, dpr;
  function resize() { dpr = Math.min(3, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0) }
  addEventListener('resize', resize); resize();
  const now = () => ac.currentTime - t0 - (ac.outputLatency || ac.baseLatency || 0);
  function start(s) {
    initAudio(); stop(); song = s; isDaily = s === KTV.dailySong(today());
    chart = KTV.buildChart(s); turns = KTV.buildTurns(chart); sc = KTV.scorer(); fx = []; turn = -1; seq = []; pos = 0; done = false; pose = 'idle';
    $('#title').hidden = true; $('#res').hidden = true; cv.hidden = false; $('#quit').hidden = false; $('#pad').hidden = false;
    t0 = ac.currentTime + .4; master.gain.cancelScheduledValues(0); master.gain.value = window.PGJuice && PGJuice.muted ? 0 : .55; schedule(); playing = true; requestAnimationFrame(loop);
  }
  function stop() { if (!ac) return; playing = false; cv.hidden = true; $('#quit').hidden = true; $('#pad').hidden = true;
    master.disconnect(); master = ac.createGain(); master.gain.value = .55; master.connect(ac.destination) }
  const say = (txt, c) => fx.push({ t: now(), txt, c });
  const move = p => { pose = p; poseAt = now() };
  function press(d) {
    if (!playing || turn < 0 || done) return;
    if (seq[pos] === d) { pos++; move(d); tone(ac.currentTime, 84 + KTV.DIRS.indexOf(d) * 2, .07, 'square', .08) }
    else { pos = 0; tone(ac.currentTime, 46, .1, 'sawtooth', .08); if (window.PGJuice) PGJuice.buzz(30) }
  }
  function beat() {
    if (!playing || turn < 0 || done) return;
    const gr = pos === seq.length ? KTV.judge(now() - turns[turn].hit) : null;
    done = true;
    if (!gr) { sc.missed(); say('MISS', '#8a9ac0'); move('fall'); if (window.PGJuice) PGJuice.buzz([20, 40, 20]); return }
    const add = sc.hit(gr); say({ perfect: '完美', great: '很棒', good: '不錯' }[gr] + ' +' + add, { perfect: '#ffd23f', great: '#7be08a', good: '#7fe3ff' }[gr]); move('jump');
    jingle(ac.currentTime, .4); if (window.PGJuice) PGJuice.buzz(gr === 'perfect' ? 15 : 8);
  }
  document.querySelectorAll('#pad [data-d]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); press(b.dataset.d) }));
  $('#hit').addEventListener('pointerdown', e => { e.preventDefault(); beat() });
  addEventListener('keydown', e => { const d = { ArrowLeft: 'L', ArrowDown: 'D', ArrowUp: 'U', ArrowRight: 'R' }[e.key];
    if (d) { e.preventDefault(); press(d) } else if (e.code === 'Space' && playing) { e.preventDefault(); beat() } });
  function loop() {
    if (!playing) return; const t = now();
    // 上一回合沒按「拍」就算失誤；換下一回合
    if (turn >= 0 && !done && t > turns[turn].hit + KTV.GOOD) { done = true; sc.missed(); say('MISS', '#8a9ac0'); move('fall') }
    if (turn + 1 < turns.length && t >= turns[turn + 1].start) { turn++; seq = KTV.arrows(sc.lv); pos = 0; done = false }
    draw(t); if (t > chart.total) return finish(); requestAnimationFrame(loop);
  }
  const GLYPH = { L: '←', D: '↓', U: '↑', R: '→' };
  const F = px => '900 ' + px + 'px "Cubic11","Noto Sans TC"';
  // 舞者：每個姿勢是一組關節位置，換姿勢時平滑過去。單位 u；(0,0)＝胸口，腳底約在 y=11
  const POSE = { // 頭, 手肘L, 手L, 手肘R, 手R, 臀, 膝L, 腳L, 膝R, 腳R
    idle: [0, -8.6, -4.6, -.6, -3.6, 2.6, 4.6, -.6, 3.6, 2.6, 0, 2, -2.4, 6, -3, 10.6, 2.4, 6, 3, 10.6],
    L: [-1.2, -8.4, -5.6, -5, -10, -5.6, 4.4, -1, 1.8, 1, .8, 2, -4, 5.4, -7.4, 10.4, 2.6, 6.2, 4, 10.6],
    R: [1.2, -8.4, -4.4, -1, -1.8, 1, 5.6, -5, 10, -5.6, -.8, 2, -2.6, 6.2, -4, 10.6, 4, 5.4, 7.4, 10.4],
    U: [0, -8.8, -5, -7.4, -3.4, -12.6, 5, -7.4, 3.4, -12.6, 0, 1.6, -1.8, 6, -2, 10.6, 1.8, 6, 2, 10.6],
    D: [0, -5.4, -5.8, 1, -4.6, 5.4, 5.8, 1, 4.6, 5.4, 0, 5, -5.6, 6, -4.8, 10.6, 5.6, 6, 4.8, 10.6],
    jump: [0, -12, -6, -10, -7.6, -14.8, 6, -10, 7.6, -14.8, 0, -1.6, -4.8, 1.4, -6.6, 5.4, 4.8, 1.4, 6.6, 5.4],
    fall: [-7.6, 7.4, -4, 9.6, -7.4, 10.4, 1, 6, 4, 9.6, 1.6, 9, 5, 5.6, 8, 10.2, 6, 9.8, 10.4, 10.2] };
  let J = POSE.idle.slice(), jt = 0;
  function dancer(x, y, u, t) {
    const age = t - poseAt, p = age < (pose === 'fall' ? .8 : .5) ? pose : 'idle', dt = Math.max(0, Math.min(.05, t - jt)); jt = t; const k = 1 - Math.pow(1e-7, dt), beatF = t / (chart.e8 * 2) % 1, bob = p === 'idle' ? Math.abs(Math.sin(beatF * Math.PI)) * 1.1 : 0, sway = p === 'idle' ? Math.sin(t / (chart.e8 * 2) * Math.PI) * .8 : 0;
    J = J.map((v, i) => v + (POSE[p][i] - v) * k); const q = i => [J[i * 2] + (i < 6 ? sway : 0), J[i * 2 + 1] + (i < 6 ? bob : 0)], [hd, eL, hL, eR, hR, hip, kL, fL, kR, fR] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(q), nx = hd[0] * .55 + hip[0] * .45, dx = hd[0] - hip[0], dy = hd[1] - hip[1], dl = Math.hypot(dx, dy) || 1, ch = [hip[0] + dx * .62, hip[1] + dy * .62], sx = -dy / dl * 2.7, sy = dx / dl * 2.7;
    g.save(); g.translate(x, y); g.scale(u, u); g.lineCap = g.lineJoin = 'round';
    g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(p === 'fall' ? 1 : 0, 11.6, p === 'jump' ? 5 : p === 'fall' ? 11 : 7.5, 1.1, 0, 0, 7); g.fill();
    const limb = (a, b, c, w, col, hi) => { for (const [W2, C2, o] of [[w + .7, '#1c0f2c', 0], [w, col, 0], [w * .28, hi, -w * .2]]) { g.strokeStyle = C2; g.lineWidth = W2; g.beginPath(); g.moveTo(a[0] + o, a[1]); g.quadraticCurveTo(b[0] * 1.5 - (a[0] + c[0]) * .25 + o, b[1] * 1.5 - (a[1] + c[1]) * .25, c[0] + o, c[1]); g.stroke() } }, SK = '#ffd0a8';
    const shoe = (f, s) => { g.fillStyle = '#1c0f2c'; g.beginPath(); g.ellipse(f[0] + s * .7, f[1] + .3, 2.5, 1.35, 0, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(f[0] + s * .7, f[1] + .1, 2.15, 1, 0, 0, 7); g.fill(); g.fillStyle = song.color; g.fillRect(f[0] + s * .7 - 1.2, f[1] - .25, 2.4, .5) };
    limb([hip[0] - 1.3, hip[1]], kL, fL, 2.3, '#3f52a4', '#7f96e8'); limb([hip[0] + 1.3, hip[1]], kR, fR, 2.3, '#3f52a4', '#7f96e8'); shoe(fL, -1); shoe(fR, 1);
    // 身體：外套＋亮邊
    g.beginPath(); g.moveTo(ch[0] - sx, ch[1] - sy); g.lineTo(ch[0] + sx, ch[1] + sy); g.lineTo(hip[0] + sx * .75, hip[1] + sy * .75); g.lineTo(hip[0] - sx * .75, hip[1] - sy * .75); g.closePath(); g.strokeStyle = '#1c0f2c'; g.lineWidth = 2.3; g.stroke(); const G = g.createLinearGradient(ch[0] - 3, ch[1], ch[0] + 4, hip[1] + 1); G.addColorStop(0, '#ffffff'); G.addColorStop(.25, song.color); G.addColorStop(1, song.color); g.fillStyle = g.strokeStyle = G; g.lineWidth = 1.5; g.fill(); g.stroke(); g.strokeStyle = '#ffd23f'; g.lineWidth = .5; g.beginPath(); g.moveTo(ch[0], ch[1]); g.lineTo(hip[0], hip[1]); g.stroke();
    for (const [s, e, h] of [[-1, eL, hL], [1, eR, hR]]) { const sh = [ch[0] + sx * s * .95, ch[1] + sy * s * .95]; limb(sh, e, h, 1.7, SK, '#fff0e0'); limb(sh, [(sh[0] + e[0]) / 2, (sh[1] + e[1]) / 2], [sh[0] * .4 + e[0] * .6, sh[1] * .4 + e[1] * .6], 2.3, song.color, 'rgba(255,255,255,.6)'); g.fillStyle = '#1c0f2c'; g.beginPath(); g.arc(h[0], h[1], 1.45, 0, 7); g.fill(); g.fillStyle = SK; g.beginPath(); g.arc(h[0], h[1], 1.12, 0, 7); g.fill() }
    // 頭：頭髮、耳機、表情
    g.translate(hd[0], hd[1]); if (p === 'fall') g.rotate(-1.2); else g.rotate(hd[0] * .1); const C = (cx, cy, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill() }; C(0, 0, 3.35, '#1c0f2c'); C(0, 0, 3, SK); g.fillStyle = '#4a2a18'; g.beginPath(); g.moveTo(-3.1, .2); g.bezierCurveTo(-3.8, -4.6, 3.8, -4.6, 3.1, .2); g.quadraticCurveTo(2.3, -1.4, .9, -1.5); g.quadraticCurveTo(-1.4, -1, -3.1, .2); g.fill(); g.strokeStyle = 'rgba(255,220,180,.45)'; g.lineWidth = .4; g.beginPath(); g.arc(0, 0, 2.6, 3.9, 5); g.stroke();
    g.strokeStyle = '#ffd23f'; g.lineWidth = .7; g.beginPath(); g.arc(0, 0, 3.4, Math.PI * 1.03, Math.PI * 1.97); g.stroke(); for (const s of [-1, 1]) { C(s * 3.2, .2, 1.1, '#1c0f2c'); C(s * 3.2, .2, .82, '#ffd23f') }
    g.strokeStyle = '#2a1410'; g.lineWidth = .42; if (p === 'fall') for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 1.2 - .5, .1); g.lineTo(s * 1.2 + .5, 1.1); g.moveTo(s * 1.2 + .5, .1); g.lineTo(s * 1.2 - .5, 1.1); g.stroke() } else if (p === 'jump') for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 1.2, .9, .6, Math.PI, 0); g.stroke() } else for (const s of [-1, 1]) C(s * 1.2, .5, .44, '#2a1410');
    for (const s of [-1, 1]) C(s * 1.95, 1.3, .48, 'rgba(255,120,120,.55)'); g.beginPath(); if (p === 'fall') g.arc(0, 2.3, .5, Math.PI, 0); else g.arc(0, 1.2, .85, .3, 2.84); g.stroke(); g.restore();
  }
  function draw(t) {
    const b = t / (chart.e8 * 2), pulse = Math.max(0, 1 - (b - Math.floor(b)) * 2.5);
    g.fillStyle = '#1a0b2e'; g.fillRect(0, 0, W, H);
    // 舞台燈與地板
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) { const a = t * .8 + i * 1.6, x = W * (.15 + .7 * i / 3); g.fillStyle = ['#ff4fa3', '#3fd0ff', '#ffd23f', '#9b6bff'][i] + (sc.combo >= 5 ? '44' : '22');
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + Math.sin(a) * W * .5 - 40, H * .6); g.lineTo(x + Math.sin(a) * W * .5 + 40, H * .55); g.fill() }
    g.restore();
    const u = Math.max(4, Math.min(W / 50, H / 100)), fy = H * .44;
    // 發光舞池（有透視的格子）
    const ft = fy + 7 * u, fb = Math.min(H * .575, fy + 11 * u + 30); for (let r = 0; r < 3; r++) for (let i = -5; i < 5; i++) { const y0 = ft + (fb - ft) * [0, .26, .58][r], y1 = ft + (fb - ft) * [.26, .58, 1][r], w = y => W / 8 * (.62 + .5 * (y - ft) / (fb - ft)), on = (i + r + Math.floor(b)) & 1; g.beginPath(); g.moveTo(W / 2 + i * w(y0) + 1, y0 + 1); g.lineTo(W / 2 + (i + 1) * w(y0) - 1, y0 + 1); g.lineTo(W / 2 + (i + 1) * w(y1) - 1, y1 - 1); g.lineTo(W / 2 + i * w(y1) + 1, y1 - 1); g.closePath(); g.fillStyle = on ? '#3a2060' : song.color; g.globalAlpha = on ? .85 : .35 + pulse * .5; g.fill(); g.globalAlpha = 1 }
    { const R = Math.min(W * .3, 13 * u), G = g.createRadialGradient(W / 2, fy, 0, W / 2, fy, R * 1.5); G.addColorStop(0, song.color + '55'); G.addColorStop(1, song.color + '00'); g.fillStyle = G; g.fillRect(W / 2 - R * 1.5, fy - R * 1.5, R * 3, R * 3) }
    dancer(W / 2, fy, u, t);
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = F(24); g.fillText(sc.score.toLocaleString(), 16, H * .13);
    g.textAlign = 'right'; g.fillStyle = '#ffd23f'; g.fillText(sc.combo ? sc.combo + ' 連擊' : '', W - 16, H * .13);
    g.textAlign = 'center';
    if (turn < 0) { g.fillStyle = '#fff'; g.font = F(20); g.fillText('1. 照順序按箭頭', W / 2, H * .6); g.fillText('2. 紅點到框裡時按「拍」', W / 2, H * .6 + 34) }
    else {
      const n = seq.length, w = Math.min(44, (W - 24) / n), x0 = W / 2 - w * n / 2;
      seq.forEach((d, i) => { const ok = i < pos; g.fillStyle = ok ? song.color : '#000a'; g.fillRect(x0 + i * w + 2, H * .61 - w / 2, w - 4, w - 4);
        g.fillStyle = ok ? '#fff' : '#d7b8f0'; g.font = F(w * .6); g.fillText(GLYPH[d], x0 + i * w + w / 2, H * .61 - 1) });
      // 節拍條
      const v = turns[turn], bx = 24, bw = W - 48, by = H * .685, k = (v.hit - v.start) / (v.end - v.start), half = KTV.GOOD / (v.end - v.start) * bw;
      g.fillStyle = '#000a'; g.fillRect(bx, by - 8, bw, 16); g.strokeStyle = '#ffd23f'; g.lineWidth = 3; g.strokeRect(bx + bw * k - half, by - 12, half * 2, 24);
      g.fillStyle = '#ff4a4a'; g.fillRect(bx + bw * Math.min(1, (t - v.start) / (v.end - v.start)) - 6, by - 10, 12, 20);
    }
    fx = fx.filter(f => t - f.t < .8); for (const f of fx) { g.globalAlpha = 1 - (t - f.t) / .8; g.fillStyle = f.c; g.font = F(34); g.fillText(f.txt, W / 2, H * .22 - (t - f.t) * 30) } g.globalAlpha = 1;
    g.fillStyle = song.color; g.fillRect(0, H - 4, W * Math.min(1, t / chart.total), 4);
  }
  function finish() {
    playing = false; cv.hidden = true; $('#quit').hidden = true; $('#pad').hidden = true; const mx = KTV.maxScore(chart), rk = KTV.rank(sc.score, mx);
    $('#rSong').textContent = '♪ ' + song.name + (isDaily ? '・今日挑戰' : ''); $('#rRank').textContent = rk; $('#rScore').textContent = sc.score.toLocaleString() + ' 分';
    const st = $('#rStats'); st.textContent = '';
    [['完美', sc.perfect], ['很棒', sc.great], ['不錯', sc.good], ['失誤', sc.miss]].forEach(([k, v]) => { const d = document.createElement('div'), b = document.createElement('b'); b.textContent = v; d.append(b, k); st.append(d) });
    let msg = '';
    if (isDaily) { const best = LS.get('ktv.best', {}); if (best.date !== today() || sc.score > best.score) { LS.set('ktv.best', { date: today(), score: sc.score }); msg = '今日新紀錄！' } else msg = '今日最佳 ' + best.score.toLocaleString() }
    else { const fb = LS.get('ktv.free', 0); if (sc.score > fb) { LS.set('ktv.free', sc.score); msg = '新紀錄！' } else msg = '最佳 ' + fb.toLocaleString() }
    $('#rBest').textContent = msg;
    const pct = Math.round(sc.score / mx * 100), P = window.KTVPic && KTVPic.draw({ song: song.name, color: song.color, daily: isDaily, pct, score: sc.score, rank: rk, perfect: sc.perfect, great: sc.great, good: sc.good, miss: sc.miss, maxCombo: sc.maxCombo });
    if (P) { $('#pic').src = P.canvas.toDataURL('image/jpeg', .85); $('#pic').alt = pct + ' 分・' + P.verdict.title + '：' + P.verdict.say; $('#pic').hidden = false; if (window.PGBoard && PGBoard.pics) PGBoard.pics.ktv = () => P.canvas }
    if (window.PGJuice) { PGJuice.sfx(pct >= 55 ? 'win' : 'bad'); setTimeout(() => PGJuice.pop($('#rRank')), 50) } $('#board').textContent = ''; $('#res').hidden = false; $('#res').scrollTop = 0;
    if (window.PGBoard) try { const v = KTV.validScore(sc.score) ? sc.score : null; if (isDaily) PGBoard.submitDaily('ktv', v, $('#board')); else PGBoard.submit('ktv', v, $('#board')) } catch (e) { }
  }
  document.addEventListener('visibilitychange', () => { if (!ac || !playing) return; document.hidden ? ac.suspend() : ac.resume() });
  window.__ktv = { get chart() { return chart }, get sc() { return sc }, get turns() { return turns }, get turn() { return turn }, get seq() { return seq }, now: () => now(), start, press, beat };
})();
