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
  function resize() { dpr = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0) }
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
  // 像素舞者：依最後一次按的方向擺姿勢
  function dancer(x, y, u, t) {
    const age = t - poseAt, p = age < .5 ? pose : 'idle', bob = Math.floor(t / chart.e8) % 2 ? u : 0;
    const R = (cx, cy, w, h, c) => { g.fillStyle = c; g.fillRect(x + cx * u, y + cy * u + (cy < 6 ? bob : 0), w * u, h * u) };
    if (p === 'fall') { R(-7, 8, 4, 4, '#ffd0a8'); R(-3, 9, 8, 3, song.color); R(5, 9, 6, 2, '#3a4a8a'); return }
    const lift = p === 'jump' ? -3 : p === 'U' ? -1 : 0; y += lift * u;
    R(-2, -10, 4, 4, '#ffd0a8'); R(-2, -11, 4, 2, '#3a2410'); R(-3, -6, 6, 7, song.color);
    const armL = p === 'L' ? [-9, -5, 6, 2] : p === 'U' || p === 'jump' ? [-5, -12, 2, 7] : p === 'D' ? [-6, 0, 3, 2] : [-5, -5, 2, 6];
    const armR = p === 'R' ? [3, -5, 6, 2] : p === 'U' || p === 'jump' ? [3, -12, 2, 7] : p === 'D' ? [3, 0, 3, 2] : [3, -5, 2, 6];
    R(...armL, '#ffd0a8'); R(...armR, '#ffd0a8');
    const spread = p === 'L' || p === 'R' || p === 'D' ? 2 : 0;
    R(-3 - spread, 1, 2, 8, '#3a4a8a'); R(1 + spread, 1, 2, 8, '#3a4a8a'); R(-4 - spread, 9, 3, 2, '#fff'); R(1 + spread, 9, 3, 2, '#fff');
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
    for (let i = 0; i < 8; i++) { g.fillStyle = (i + Math.floor(b)) % 2 ? '#3a2060' : song.color + '55'; g.fillRect(i * W / 8, fy + 11 * u, W / 8 - 2, 14 + pulse * 6) }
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
