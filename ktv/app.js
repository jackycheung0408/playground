// KTV 點歌王：畫面、Web Audio 伴奏、點擊判定
(function () {
  'use strict';
  const $ = s => document.querySelector(s), cv = $('#game'), g = cv.getContext('2d');
  const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
  const today = () => KTV.twDate();
  let hype = 50, hypeMax = 50, flash = 0, shout = null, ac, master, noiseBuf, chart, sc, t0, playing = false, fx = [], song, isDaily;
  // ---------- 標題 ----------
  try { $('#nick').value = localStorage.getItem('pg.nick') || '' } catch (e) { }
  $('#nick').onchange = () => { try { localStorage.setItem('pg.nick', $('#nick').value.trim().slice(0, 12)) } catch (e) { } };
  function renderSongs() {
    const d = KTV.dailySong(today()), best = LS.get('ktv.best', {}), box = $('#songs'); box.textContent = '';
    [d, ...KTV.SONGS.filter(s => s !== d)].forEach(s => {
      const b = document.createElement('button'); b.className = 'song' + (s === d ? ' today' : ''); b.style.setProperty('--c', s.color);
      const l = document.createElement('span'), nm = document.createElement('b'), sm = document.createElement('small');
      nm.textContent = s.name; sm.textContent = s.bpm + ' BPM・' + s.lines[0][0] + '…'; l.append(nm, sm);
      const tg = document.createElement('span'); tg.className = 'tag';
      tg.textContent = s === d ? '今日點播 🏆' + (best.date === today() ? ' ' + best.score : '') : '自由點歌 🏆';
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
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = .55; master.connect(ac.destination);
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
  const cheer = () => { const t = ac.currentTime; noise(t, .7, .25, 1200, 'bandpass'); noise(t + .05, .5, .12, 3000, 'bandpass'); for (let i = 0; i < 6; i++) jingle(t + i * .07, .18) };
  const bump = d => { hype = Math.max(0, Math.min(100, hype + d)); hypeMax = Math.max(hypeMax, hype) };
  const SHOUT = { 10: '包廂熱起來了！', 30: '全場跟著搖鈴！', 50: '隔壁包廂在偷聽！', 80: '歌神附身！' };
  const nodes = [];
  function schedule() {
    const s = chart.song, e8 = chart.e8, bar = e8 * 8;
    for (let b = 0; b < chart.bars; b++) {
      const tb = t0 + b * bar, deg = s.prog[b % 4], ch = KTV.chordOf(s.key, deg), inBell = chart.sections.some(x => tb - t0 >= x.start - 1e-6 && tb - t0 < x.end - 1e-6);
      for (let i = 0; i < 8; i++) { const t = tb + i * e8;
        if (i % 4 === 0) kick(t); if (i % 4 === 2) noise(t, .16, .35, 1800, 'bandpass'); noise(t, .04, i % 2 ? .08 : .14, 8000);
        tone(t, ch[0] - 12, e8 * .9, 'triangle', .22);
        if (b >= 2 && i % 2 === 0) ch.forEach(m => tone(t, m + 12, e8 * 1.6, 'sawtooth', .022));
        if (inBell && i % 2 === 1) jingle(t, .12);
      }
      if (b < 2) [0, 2, 4, 6].forEach(i => tone(tb + i * e8, b ? 84 : 79, .05, 'square', .12));
    }
    // 導唱旋律（小聲）
    for (const n of chart.notes) if (n.kind === 'lyric') tone(t0 + n.t, KTV.midiOf(s.key, n.deg) + 12, Math.min(n.len, .9), 'square', .045);
  }
  // ---------- 遊戲 ----------
  let W, H, dpr;
  function resize() { dpr = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0) }
  addEventListener('resize', resize); resize();
  const now = () => ac.currentTime - t0 - (ac.outputLatency || ac.baseLatency || 0);
  function start(s) {
    initAudio(); stop(); song = s; isDaily = s === KTV.dailySong(today());
    chart = KTV.buildChart(s); chart.notes.sort((a, b) => a.t - b.t); sc = KTV.scorer(); fx = []; hype = hypeMax = 50; flash = 0; shout = null;
    $('#title').hidden = true; $('#res').hidden = true; cv.hidden = false; $('#quit').hidden = false;
    t0 = ac.currentTime + .4; master.gain.cancelScheduledValues(0); master.gain.value = window.PGJuice && PGJuice.muted ? 0 : .55; schedule(); playing = true; requestAnimationFrame(loop);
  }
  function stop() { if (!ac) return; playing = false; cv.hidden = true; $('#quit').hidden = true;
    master.disconnect(); master = ac.createGain(); master.gain.value = .55; master.connect(ac.destination) }
  const LANE = () => H * .7, TX = () => W * .2, SPEED = () => W * .5;
  cv.addEventListener('pointerdown', e => { e.preventDefault(); if (!playing) return; const t = now(), n = KTV.nearest(chart.notes, t), gr = n && KTV.judge(t - n.t);
    if (gr) { n.done = true; const add = sc.hit(n.kind, gr); n.kind === 'bell' ? jingle(ac.currentTime, .4) : tone(ac.currentTime, 96, .08, 'sine', .12);
      fx.push({ t, txt: (gr === 'perfect' ? '完美' : '不錯') + ' +' + add, c: gr === 'perfect' ? '#ffd23f' : '#7fe3ff', x: TX(), y: LANE() - 50 }); ring(n);
      bump(n.kind === 'bell' ? 5 : gr === 'perfect' ? 4 : 2); if (gr === 'perfect') flash = t; if (window.PGJuice) PGJuice.buzz(gr === 'perfect' ? 12 : 6);
      if (SHOUT[sc.combo]) { shout = { t, txt: SHOUT[sc.combo] }; cheer(); if (window.PGJuice) PGJuice.buzz([20, 40, 20]) } }
    else { sc.strayTap(); fx.push({ t, txt: '走音 -20', c: '#ff6b6b', x: e.clientX, y: e.clientY - 30 }); tone(ac.currentTime, 50, .12, 'sawtooth', .08); bump(-5); if (window.PGJuice) PGJuice.buzz(30) } });
  const rings = []; function ring(n) { rings.push({ t: now(), c: n.kind === 'bell' ? '#ffd23f' : song.color }) }
  function loop() {
    if (!playing) return; const t = now();
    for (const n of chart.notes) { if (n.t > t) break; if (!n.done && t - n.t > KTV.GOOD) { n.done = n.missed = true; sc.missed(); bump(-8); fx.push({ t, txt: '漏拍', c: '#aaa', x: TX(), y: LANE() - 50 }) } }
    draw(t); if (t > chart.total) return finish(); requestAnimationFrame(loop);
  }
  const PAL = { y: '#ffd23f', o: '#ff8a00', k: '#2a2320' }, BELL = ['....y....', '...yyy...', '..yyyyy..', '..yyyyy..', '.yyyyyyy.', '.yyyyyyy.', 'yyyyyyyyy', '....o....', '...ooo...'];
  function spr(rows, x, y, s, dim) { const w = rows[0].length, x0 = Math.round(x - w * s / 2), y0 = Math.round(y - rows.length * s / 2);
    [[-s / 2, 0], [s / 2, 0], [0, -s / 2], [0, s / 2], [0, 0]].forEach(([dx, dy], p) => rows.forEach((r, j) => [...r].forEach((c, i) => { if (c === '.') return; g.fillStyle = p < 4 ? PAL.k : (dim ? '#8a7aa0' : PAL[c]); g.fillRect(x0 + i * s + dx, y0 + j * s + dy, s, s) }))) }
  function draw(t) {
    const beat = t / (chart.e8 * 2), pulse = Math.max(0, 1 - (beat - Math.floor(beat)) * 2.5), heat = hype / 100;
    g.fillStyle = '#1a0b2e'; g.fillRect(0, 0, W, H);
    // 包廂燈光
    const BC = heat > .8 ? ['#6a2a6a', '#2a5a7a', '#7a6a2a', '#4a3a8a'] : heat > .5 ? ['#4a2058', '#244a60', '#5a5026', '#3a2e6a'] : ['#2a1442', '#1e2c4a', '#34301f', '#2a2050'];
    for (let i = 0; i < 4; i++) { const a = t * (.4 + heat * 1.2) + i * 1.6, x = W * (.15 + .7 * i / 3); g.fillStyle = BC[i];
      for (let y = 0; y < H; y += 16) { const k = y / H, cx = Math.round((x + Math.sin(a) * W * .6 * k) / 16) * 16, hw = 8 + k * 40; g.fillRect(cx - hw, y, hw * 2, 16) } }
    // 電視框
    const sy = H * .14, sh = H * .38; g.fillStyle = '#0a0414'; g.strokeStyle = song.color; g.lineWidth = pulse > .5 ? 6 : 4;
    g.fillRect(12, sy, W - 24, sh); g.strokeRect(12, sy, W - 24, sh);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#d7b8f0'; g.font = '700 14px "Cubic11","Noto Sans TC"'; g.fillText('♪ ' + song.name + (isDaily ? '・今日點播' : ''), W / 2, sy + 20);
    // 歌詞
    const li = chart.lines.findIndex(l => t < l.end), cur = chart.lines[li], bell = chart.sections.find(s => t >= s.start - 1 && t < s.end);
    if (bell && (!cur || t < cur.start - .5 || li < 0)) { g.font = '900 30px "Cubic11","Noto Sans TC"'; g.fillStyle = '#ffd23f'; g.fillText('搖鈴時間！跟拍點', W / 2, sy + sh * .45); spr(BELL, W / 2 - 112, sy + sh * .45, 3); spr(BELL, W / 2 + 112, sy + sh * .45, 3); const bn = Math.min(8, sc.bells % 9 || (sc.bells ? 8 : 0)); for (let i = 0; i < bn; i++) { g.fillStyle = '#2a2320'; g.fillRect(W / 2 - 80 + i * 20 - 1, sy + sh * .7 - 9, 18, 18); g.fillStyle = '#ff4fa3'; g.fillRect(W / 2 - 80 + i * 20 + 2, sy + sh * .7 - 6, 12, 12) } }
    else if (cur) { lyric(cur, t, sy + sh * .45, Math.min(34, (W - 48) / [...cur.text].length)); const nx = chart.lines[li + 1]; if (nx) { g.globalAlpha = .5; g.font = '700 18px "Cubic11","Noto Sans TC"'; g.fillStyle = '#fff'; g.fillText(nx.text, W / 2, sy + sh * .78); g.globalAlpha = 1 } }
    if (t < chart.lines[0].start) { const c = Math.ceil((chart.lines[0].start - t) / (chart.e8 * 2)); if (c <= 4) { g.font = '900 30px "Cubic11","Noto Sans TC"'; g.fillStyle = '#ff4fa3'; g.fillText('●'.repeat(c), W / 2, sy + sh * .78) } }
    // 包廂氣氛條（只是畫面回饋，不算分）
    const mx = 16, my = H * .555, mw = W * .5; g.fillStyle = '#2a2320'; g.fillRect(mx + 50, my - 9, mw + 4, 18);
    g.fillStyle = heat > .8 ? '#ffd23f' : heat > .4 ? '#ff4fa3' : '#7a5a9a'; { const seg = Math.max(1, Math.round(heat * 10)); for (let i = 0; i < seg; i++) g.fillRect(mx + 54 + i * (mw / 10), my - 6, mw / 10 - 3, 12) }
    g.textAlign = 'left'; g.font = '700 13px "Cubic11","Noto Sans TC"'; g.fillStyle = '#d7b8f0'; g.fillText(heat > .8 ? '氣氛沸騰' : heat > .4 ? '氣氛熱' : '氣氛冷', mx, my);
    if (t - flash < .15) { g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(16, sy + 4, W - 32, sh - 8) }
    if (shout && t - shout.t < 1.4) { const a = t - shout.t, s2 = 1 + Math.max(0, .3 - a) * 1.5; g.save(); g.translate(W / 2, sy + sh + 4); g.scale(s2, s2); g.globalAlpha = Math.min(1, (1.4 - a) * 3);
      g.textAlign = 'center'; g.font = '900 26px "Cubic11","Noto Sans TC"'; g.lineWidth = 6; g.strokeStyle = '#8a1450'; g.strokeText(shout.txt, 0, 0); g.fillStyle = '#ffd23f'; g.fillText(shout.txt, 0, 0); g.restore(); g.globalAlpha = 1 }
    // HUD
    g.textAlign = 'left'; g.font = '900 22px "Cubic11","Noto Sans TC"'; g.fillStyle = '#fff'; g.fillText(sc.score.toLocaleString(), 16, H * .08 + 8);
    g.textAlign = 'right'; g.fillStyle = sc.combo >= 10 ? '#ffd23f' : '#fff'; g.fillText(sc.combo ? sc.combo + ' 連擊' : '', W - 16, H * .58);
    // 軌道
    const ly = LANE(), tx = TX(), sp = SPEED(); g.fillStyle = '#2a1648'; g.fillRect(0, ly - 34, W, 68);
    g.strokeStyle = '#fff'; g.lineWidth = 4; { const r = 28 + Math.round(pulse * 2) * 2; g.strokeRect(tx - r, ly - r, r * 2, r * 2) }
    for (const r of rings) { const a = t - r.t; if (a < .35) { g.strokeStyle = r.c; g.globalAlpha = 1 - a / .35; g.lineWidth = 4; { const r = Math.round((30 + a * 120) / 4) * 4; g.strokeRect(tx - r, ly - r, r * 2, r * 2) } g.globalAlpha = 1 } }
    g.textAlign = 'center'; g.font = '900 20px "Cubic11","Noto Sans TC"';
    for (const n of chart.notes) { const x = tx + (n.t - t) * sp; if (x > W + 40) break; if (x < -40 || (n.done && !n.missed)) continue;
      g.globalAlpha = n.missed ? .3 : 1; const nx = Math.round(x / 4) * 4;
      if (n.kind === 'bell') spr(BELL, nx, ly, 5, n.missed); else { g.fillStyle = '#2a2320'; g.fillRect(nx - 27, ly - 27, 54, 54); g.fillStyle = song.color; g.fillRect(nx - 23, ly - 23, 46, 46); g.fillStyle = '#fff'; g.fillText(n.ch, nx, ly + 1) } g.globalAlpha = 1 }
    g.fillStyle = '#b79fd0'; g.font = '14px "Cubic11","Noto Sans TC"'; g.fillText('圓圈到白框時，點畫面任何地方', W / 2, ly + 62);
    // 判定字
    fx = fx.filter(f => t - f.t < .6); for (const f of fx) { g.globalAlpha = 1 - (t - f.t) / .6; g.fillStyle = f.c; g.font = '900 20px "Cubic11","Noto Sans TC"'; g.fillText(f.txt, f.x, f.y - (t - f.t) * 40) } g.globalAlpha = 1;
    // 進度
    g.fillStyle = song.color; g.fillRect(0, H - 4, W * Math.min(1, t / chart.total), 4);
  }
  function lyric(l, t, y, size) {
    g.font = '900 ' + size + 'px "Cubic11","Noto Sans TC"'; const chars = [...l.text], w = size * 1.05, x0 = W / 2 - w * chars.length / 2 + w / 2;
    chars.forEach((c, i) => { const n = l.notes[i], p = Math.max(0, Math.min(1, (t - n.t) / Math.min(n.len, .4))), x = x0 + i * w;
      g.lineWidth = 5; g.strokeStyle = '#000'; g.strokeText(c, x, y); g.fillStyle = '#fff'; g.fillText(c, x, y);
      if (p > 0) { g.save(); g.beginPath(); g.rect(x - w / 2, y - size, w * p, size * 2); g.clip(); g.fillStyle = n.missed ? '#8a7aa0' : song.color; g.fillText(c, x, y); g.restore() } });
  }
  function finish() {
    playing = false; cv.hidden = true; $('#quit').hidden = true; const mx = KTV.maxScore(chart), rk = KTV.rank(sc.score, mx);
    $('#rSong').textContent = '♪ ' + song.name + (isDaily ? '・今日點播' : '・自由點歌'); $('#rRank').textContent = rk; $('#rScore').textContent = sc.score.toLocaleString() + ' 分';
    const st = $('#rStats'); st.textContent = '';
    [['完美', sc.perfect], ['不錯', sc.good], ['漏拍', sc.miss], ['最高連擊', sc.maxCombo], ['走音', sc.stray], ['搖鈴', sc.bells + '/16']].forEach(([k, v]) => { const d = document.createElement('div'), b = document.createElement('b'); b.textContent = v; d.append(b, k); st.append(d) });
    let msg = '';
    if (isDaily) { const best = LS.get('ktv.best', {}); if (best.date !== today() || sc.score > best.score) { LS.set('ktv.best', { date: today(), score: sc.score }); msg = '今日新紀錄！' } else msg = '今日最佳 ' + best.score.toLocaleString() }
    else { const fb = LS.get('ktv.free', 0); if (sc.score > fb) { LS.set('ktv.free', sc.score); msg = '自由點歌新紀錄！' } else msg = '自由點歌最佳 ' + fb.toLocaleString() }
    $('#rBest').textContent = msg;
    const pct = Math.round(sc.score / mx * 100), P = window.KTVPic && KTVPic.draw({ song: song.name, color: song.color, daily: isDaily, pct, score: sc.score, rank: rk, perfect: sc.perfect, good: sc.good, miss: sc.miss, maxCombo: sc.maxCombo, bells: sc.bells, hype: hypeMax });
    if (P) { $('#pic').src = P.canvas.toDataURL('image/jpeg', .85); $('#pic').alt = pct + ' 分・' + P.verdict.title + '：' + P.verdict.say; $('#pic').hidden = false; if (window.PGBoard && PGBoard.pics) PGBoard.pics.ktv = () => P.canvas }
    if (window.PGJuice) { PGJuice.sfx(pct >= 55 ? 'win' : 'bad'); setTimeout(() => PGJuice.pop($('#rRank')), 50) } $('#board').textContent = ''; $('#res').hidden = false; $('#res').scrollTop = 0;
    if (window.PGBoard) try { const v = KTV.validScore(sc.score) ? sc.score : null; if (isDaily) PGBoard.submitDaily('ktv', v, $('#board')); else PGBoard.submit('ktv', v, $('#board')) } catch (e) { }
  }
  document.addEventListener('visibilitychange', () => { if (!ac || !playing) return; document.hidden ? ac.suspend() : ac.resume() });
  window.__ktv = { get chart() { return chart }, get sc() { return sc }, now: () => now(), start };
})();
