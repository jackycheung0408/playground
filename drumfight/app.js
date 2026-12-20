// 鑼鼓打妖：畫面、Web Audio 鑼鼓、觸控判定
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const panes = ['#title', '#map', '#pick', '#res'];
  const show = id => { for (const p of panes) $(p).hidden = p !== id; cv.hidden = id !== 'game'; $('#quit').hidden = id !== 'game'; document.querySelector('a.home').hidden = id === 'game'; muteB.hidden = id === 'game' };
  const J = window.PGJuice || { buzz() { }, sfx() { }, muted: false, muteButton: () => document.createElement('button') };
  const muteB = J.muteButton(); muteB.id = 'mute'; muteB.addEventListener('click', () => { if (master) master.gain.value = J.muted ? 0 : .6 }); document.body.append(muteB);
  const cv = $('#game'), g = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  function resize() { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0) }
  addEventListener('resize', resize); resize();

  // ── 聲音：自製大鼓、小鼓、鑼、鈸、木魚 ──
  let ac, master, noiseBuf;
  function audio() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); master.gain.value = J.muted ? 0 : .6; return }
    ac = (window.PGJuice&&PGJuice.ctx&&PGJuice.ctx()||new (window.AudioContext||window.webkitAudioContext)()); master = ac.createGain(); master.gain.value = J.muted ? 0 : .6; master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function env(t, v, dur, node) { const gn = ac.createGain(); gn.gain.setValueAtTime(v, t); gn.gain.exponentialRampToValueAtTime(.001, t + dur); node.connect(gn); gn.connect(master); return gn }
  function drum(t, f, v, dur) { const o = ac.createOscillator(); o.frequency.setValueAtTime(f * 2.2, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); env(t, v, dur, o); o.start(t); o.stop(t + dur) }
  function noise(t, v, dur, hp) { const s = ac.createBufferSource(); s.buffer = noiseBuf; const fl = ac.createBiquadFilter(); fl.type = 'highpass'; fl.frequency.value = hp; s.connect(fl); env(t, v, dur, fl); s.start(t); s.stop(t + dur) }
  function gong(t, v = .25) { for (const [f, k] of [[180, 1], [267, .6], [411, .45], [598, .3]]) { const o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f * 1.02, t); o.frequency.linearRampToValueAtTime(f, t + .4); env(t, v * k, 1.6, o); o.start(t); o.stop(t + 1.6) } noise(t, v * .4, .3, 2500) }
  function wood(t, v = .12) { const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = 820; env(t, v, .06, o); o.start(t); o.stop(t + .07) }
  const big = (t, v = .9) => drum(t, 62, v, .45), small = (t, v = .35) => { drum(t, 150, v, .14); noise(t, v * .3, .05, 3000) }, cym = (t, v = .14) => noise(t, v, .35, 6000);
  function playMeasure(m, at) { // 原創「三點鼓」：咚、哐、咚咚哐，每小節換一點變化
    const bt = 60 / m.bpm, k = (m.idx || 0) % 4;
    big(at); cym(at, .1); small(at + bt); big(at + bt * 2, .6); small(at + bt * 2.5, .25); small(at + bt * 3);
    if (k === 1 || k === 3) small(at + bt * 3.5, .25); if (k === 3) cym(at + bt * 3, .12);
    for (let i = 0; i < 8; i++) wood(at + i * bt / 2, i % 2 ? .05 : .08);
    if (m.rest) { gong(at, .22); }
  }

  // ── 狀態 ──
  let spd = localStorage['drumfight.spd'] || 'std', parts = [], flashT = -9, kbT = -9, hpLag = 1, lagFoe = -1;
  let run = null, mode = 'daily', b = null, node = null, t0 = 0, playing = false, ptr = null, fx = [], endAt = 0, shakeT = -9, hurtT = -9, lastKill = 0;
  const now = () => ac.currentTime - t0 - (ac.outputLatency || ac.baseLatency || 0);
  const nick = $('#nick'); nick.value = localStorage['pg.nick'] || ''; nick.onchange = () => { localStorage['pg.nick'] = nick.value.trim().slice(0, 12) };
  const today = DF.twDate(), bestKey = 'drumfight.best';
  function best() { try { const o = JSON.parse(localStorage[bestKey] || '{}'); return o.d === today ? o.s : 0 } catch (e) { return 0 } }
  function showBest() { const s = best(); $('#best').textContent = s ? `今日最佳 ${s.toLocaleString()} 分` : '' }
  showBest();

  function paintSpd() { for (const x of document.querySelectorAll('#spd button')) x.classList.toggle('on', x.dataset.s === spd) }
  for (const x of document.querySelectorAll('#spd button')) x.onclick = () => { spd = x.dataset.s; localStorage['drumfight.spd'] = spd; paintSpd(); J.sfx('tap') }; paintSpd();
  function start(m) { audio(); mode = m; run = DF.newRun(m === 'daily' ? DF.dailySeed(today) : Math.floor(Math.random() * 1e9), m === 'daily' ? 'std' : spd); run.trail = []; renderMap(''); show('#map') }
  $('#daily').onclick = () => start('daily'); $('#free').onclick = () => start('free');
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('drumfight') };
  $('#again').onclick = () => start(mode); $('#back').onclick = () => { showBest(); show('#title') };
  $('#giveup').onclick = () => { if (confirm('放棄這局？')) finish() };
  $('#quit').onclick = () => { if (confirm('放棄這局？')) { playing = false; finish() } };

  const charmText = () => Object.entries(run.charms).map(([k, n]) => DF.CHARMS[k].n + (n > 1 ? '×' + n : '')).join('、') || '還沒有符咒';
  function renderMap(msg) {
    $('#mHp').textContent = `❤️ ${run.hp}/${run.maxHp}`; $('#mFloor').textContent = `第 ${run.floor + 1}/${DF.FLOORS} 層`;
    $('#mCharms').textContent = '🧧 ' + charmText(); $('#mMsg').textContent = msg || '選下一站';
    $('#mTitle').textContent = mode === 'daily' ? `今日廟會 ${today.slice(5)}` : `自由遶境・${DF.SPEEDS[run.spd].n}`;
    const fl = $('#floors'); fl.textContent = '';
    run.map.forEach((row, f) => {
      const r = document.createElement('div'); r.className = 'row' + (f === run.floor ? ' cur' : f < run.floor ? ' done' : '');
      const lv = document.createElement('span'); lv.className = 'lv'; lv.textContent = f === DF.FLOORS - 1 ? '魔' : f + 1; r.append(lv);
      for (const nd of row) {
        const bt = document.createElement('button'); bt.className = 'nd' + (nd.chosen ? ' chosen' : '');
        bt.textContent = nd.type === 'boss' ? '🐲 萬年鼓魔' : DF.NODE[nd.type] + (nd.foes && nd.type !== 'elite' ? '×' + nd.foes.length : '');
        if (f === run.floor) bt.onclick = () => enter(nd); else bt.disabled = true;
        r.append(bt);
      }
      fl.append(r);
    });
  }
  function enter(nd) {
    nd.chosen = true;
    if (nd.type === 'rest') { const h = run.hp; DF.rest(run); run.floor++; renderMap(`喝杯青草茶，補了 ${run.hp - h} 血`); return }
    if (nd.type === 'shrine') { pickCharm('廟裡求到符', '三選一'); return }
    node = nd; battle();
  }
  function pickCharm(title, sub) {
    $('#pTitle').textContent = title; $('#pSub').textContent = sub; const box = $('#cards'); box.textContent = '';
    for (const k of DF.charmOffer(run)) {
      const c = document.createElement('button'); c.className = 'card'; const bb = document.createElement('b'); bb.textContent = '🧧 ' + DF.CHARMS[k].n + (run.charms[k] ? `（已有 ${run.charms[k]}）` : '');
      const sm = document.createElement('small'); sm.textContent = DF.CHARMS[k].d; c.append(bb, sm);
      c.onclick = () => { DF.addCharm(run, k); run.floor++; renderMap('得到 ' + DF.CHARMS[k].n); show('#map') };
      box.append(c);
    }
    show('#pick');
  }

  // ── 戰鬥 ──
  function battle() {
    audio(); b = DF.Battle(run, node); fx = []; parts = []; hpLag = 1; lagFoe = 0; ptr = null; endAt = 0; lastKill = 0;
    t0 = ac.currentTime + .6; playing = true; show('game'); requestAnimationFrame(loop);
  }
  function gen() { while (!b.over && b.cursor < now() + 2.4) { const m = b.gen(); m.idx = b.measures.length; playMeasure(m, t0 + m.start) } }
  const pending = t => { let best = null, bd = 9; for (const n of b.notes) if (!n.done && !n.claimed) { const d = Math.abs(n.t - t); if (d < bd) { bd = d; best = n } } return bd <= DF.GOOD ? best : null };
  const pop = (txt, c, x, y, s = 22) => fx.push({ txt, c, x, y, s, at: performance.now() });
  const ly0 = () => H * .56, laneY = () => H * .56, hitX = () => W * .2, pxs = () => W * .52;
  function applyHit(n, grade, extra) {
    const d = b.hit(n, grade, extra), ex = hitX(), ey = laneY();
    if (grade === 'perfect') ringT = performance.now();
    if (n.type === 'S') { J.buzz(8); burst(ex, ey, 8, '#7fd0ff'); pop(grade === 'perfect' ? '漂亮閃過！' : '閃過', '#7fd0ff', ex + 40, ey - 50); noise(ac.currentTime, .15, .15, 1500) }
    else { flashT = kbT = performance.now(); burst(ex, ey, grade === 'perfect' ? 18 : 10, n.type === 'H' ? '#ffcf3f' : '#ff8a4a'); J.buzz(n.type === 'H' ? 35 : grade === 'perfect' ? 18 : 10); pop((grade === 'perfect' ? '完美 ' : '') + d, n.type === 'H' ? '#ffcf3f' : '#ff8a6a', W / 2 + (Math.random() - .5) * 80, H * .2, n.type === 'H' ? 34 : 24); shakeT = performance.now(); n.type === 'H' ? (big(ac.currentTime, 1), gong(ac.currentTime, .15)) : small(ac.currentTime, .5) }
    afterHit();
  }
  let ringT = -9;
  function burst(x, y, k, c) { for (let i = 0; i < k; i++) { const a = Math.random() * 6.28, v = 2 + Math.random() * 5; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, c, at: performance.now() }) } }
  function applyMiss(n) { const d = b.miss(n); if (d) { hurtT = performance.now(); if (n.type === 'S') J.sfx('bad'); else J.buzz(12); pop(n.type === 'S' ? `被打 -${d}` : `-${d}`, '#ff5a5a', W * .25, H * .72) } else if (n.type === 'S') pop('龜甲擋下', '#9fe08a', W * .25, H * .72); afterHit() }
  function afterHit() { if (b.combo && b.combo % 10 === 0 && b.combo !== afterHit.c) { afterHit.c = b.combo; cym(ac.currentTime, .2); J.buzz([15, 30, 15]); pop(b.combo + ' 連！', '#fff3b0', W / 2, ly0() + 110, 30) } if (!b.combo) afterHit.c = 0;
    if (b.log.length > lastKill) { const f = b.foes[lastKill]; lastKill = b.log.length; run.trail.push(f.e); burst(W / 2, H * .28, 30, '#ffcf3f'); J.buzz([20, 60, 40]); gong(ac.currentTime, .3); pop('收服！', '#ffcf3f', W / 2, H * .3, 40) } if (b.over && !endAt) endAt = performance.now() + 1400 }

  function xy(e) { return [e.clientX, e.clientY] }
  cv.addEventListener('pointerdown', e => {
    if (!playing || !b || b.over) return; audio(); const t = now(); if (ptr) return;
    const n = pending(t); ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, t, n, moved: false, grade: n && DF.judge(t - n.t, run) };
    if (n) n.claimed = true;
    if (n && n.type === 'H') { n.holding = true; pop('蓄力…', '#ffcf3f', hitX() + 30, laneY() - 46, 18) }
    try { cv.setPointerCapture(e.pointerId) } catch (er) { }
  });
  cv.addEventListener('pointermove', e => {
    if (!ptr || ptr.id !== e.pointerId || ptr.moved) return; const [x, y] = xy(e);
    if (Math.hypot(x - ptr.x, y - ptr.y) < 26) return; ptr.moved = true; const n = ptr.n;
    if (n && n.type === 'S') applyHit(n, ptr.grade);
    else if (n && n.type === 'H') { n.holding = false; releaseHold(n, now()) }
    else { if (n) n.claimed = false; b.stray(); pop('亂揮', '#ccc', x, y - 30, 16) }
  });
  function up(e) {
    if (!ptr || ptr.id !== e.pointerId) return; const p = ptr; ptr = null; if (p.moved || !b || b.over) return; const n = p.n;
    if (n && n.type === 'T') applyHit(n, p.grade);
    else if (n && n.type === 'H' && n.holding) { n.holding = false; releaseHold(n, now()) }
    else { if (n) n.claimed = false; b.stray(); pop(n ? '要滑！' : '亂打', '#ccc', e.clientX, e.clientY - 30, 16) }
  }
  function releaseHold(n, t) { const dt = t - n.end; const ex = Math.abs(dt) <= DF.HOLD_REL ? (Math.abs(dt) <= .08 ? 'perfect' : 'good') : 'early'; if (ex === 'early') pop('放太早', '#ccc', hitX() + 40, laneY() - 46, 16); applyHit(n, n.grade0 || ptrGrade(n), ex) }
  const ptrGrade = n => n.g0 || 'good';
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  // 記下蓄力開頭的判定
  cv.addEventListener('pointerdown', () => { if (ptr && ptr.n && ptr.n.type === 'H') ptr.n.g0 = ptr.grade });

  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else if (playing) ac.resume() });

  function loop() {
    if (!playing) return;
    const t = now(); gen();
    for (const n of b.notes) {
      if (b.over) break; if (n.done) continue;
      if (n.holding && t > n.end + DF.HOLD_REL) { n.holding = false; if (ptr && ptr.n === n) ptr = null; applyHit(n, n.g0 || 'good', 'good'); continue }
      if (!n.claimed && t > n.t + DF.GOOD) applyMiss(n);
    }
    draw(t);
    if (endAt && performance.now() > endAt) { playing = false; return done() }
    requestAnimationFrame(loop);
  }
  function done() {
    if (run.dead) return finish();
    if (run.won) return finish();
    const elite = node.type === 'elite';
    if (elite) { run.hp = Math.min(run.maxHp, run.hp + 15) }
    pickCharm(elite ? '精英收服！補 15 血' : '妖怪收服！', '挑一張符咒');
  }

  function draw(t) {
    const pn = performance.now(); g.clearRect(0, 0, W, H);
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#3d0f0a'); bg.addColorStop(.6, '#5a1a0e'); bg.addColorStop(1, '#2a0d0a'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // 拍子閃
    const m = b.measures.find(mm => t >= mm.start && t < mm.start + mm.dur), beat = m ? (t - m.start) / (60 / m.bpm) : 0, pulse = m ? Math.max(0, 1 - (beat % 1) * 3) : 0;
    const cf = b.foes[Math.min(b.i, b.foes.length - 1)], late = cf.boss && cf.hp < cf.max / 2;
    if (late) { g.fillStyle = `rgba(255,30,30,${.08 + pulse * .1})`; g.fillRect(0, 0, W, H) }
    // 廟簷剪影＋燈籠隨拍搖
    g.fillStyle = '#1e0806'; g.beginPath(); g.moveTo(0, 30); g.quadraticCurveTo(W / 2, 58, W, 30); g.lineTo(W, 0); g.lineTo(0, 0); g.fill();
    g.fillStyle = '#8a2a12'; g.fillRect(0, H * .44, W, 3);
    g.strokeStyle = 'rgba(255,207,63,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 46); g.quadraticCurveTo(W / 2, 70, W, 46); g.stroke();
    for (let i = 0; i < 7; i++) { const x = (i + .5) * W / 7, base = 40 + 14 * (1 - Math.pow((x - W / 2) / (W / 2), 2)), sw = Math.sin(beat * Math.PI + i) * 4 * (.4 + pulse), y = base + 16;
      g.save(); g.translate(x, base); g.rotate(sw * .03); g.fillStyle = '#ff3a1a'; g.shadowColor = '#ff8a2a'; g.shadowBlur = 8 + pulse * 14; g.beginPath(); g.ellipse(0, 16, 10, 13, 0, 0, 7); g.fill(); g.shadowBlur = 0; g.fillStyle = '#ffcf3f'; g.fillRect(-4, 2, 8, 3); g.fillRect(-4, 28, 8, 3); g.restore() }
    // 妖怪
    const f = cf, fy = H * .28, sh = pn - shakeT < 150 ? (Math.random() - .5) * 14 : 0, kb = Math.max(0, 1 - (pn - kbT) / 180), fl = Math.max(0, 1 - (pn - flashT) / 120);
    if (lagFoe !== b.i) { lagFoe = b.i; hpLag = 1 } hpLag += (Math.max(0, f.hp) / f.max - hpLag) * .06;
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(W / 2, fy + 66, 60 * (1 - kb * .2), 10, 0, 0, 7); g.fill();
    const soon = b.notes.find(n => !n.done && n.type === 'S' && n.t - t < .55 && n.t - t > -.1);
    g.font = `${Math.min(W * .3, 130) * (1 + pulse * .06) * (soon ? 1.12 : 1)}px Cubic11,system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (soon) { g.shadowColor = '#ff2a2a'; g.shadowBlur = 30 } else if (fl) { g.shadowColor = '#fff'; g.shadowBlur = 40 * fl } else if (late) { g.shadowColor = '#ff2a2a'; g.shadowBlur = 16 }
    g.globalAlpha = b.i >= b.foes.length ? .3 : 1; g.fillText(f.e, W / 2 + sh + kb * 16, fy - kb * 8 + Math.sin(pn / 400) * 3); g.shadowBlur = 0; g.globalAlpha = 1;
    if (soon) { g.fillStyle = '#ff5a5a'; g.font = '900 30px Cubic11,"Noto Sans TC"'; g.fillText('要出招了！', W / 2, fy + 82) }
    g.font = '900 18px Cubic11,"Noto Sans TC"'; g.fillStyle = '#ffe9b0'; g.fillText(`${f.n}${b.foes.length > 1 ? `（${Math.min(b.i + 1, b.foes.length)}/${b.foes.length}）` : ''}`, W / 2, fy - 92);
    bar(W * .2, fy - 74, W * .6, 10, hpLag, '#fff3b0'); g.fillStyle = '#ff5a3a'; g.fillRect(W * .2, fy - 74, W * .6 * Math.max(0, f.hp) / f.max, 10);
    // 譜道
    const ly = laneY(), hx = hitX(), v = pxs();
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, ly - 34, W, 68);
    for (const mm of b.measures) for (let k = 0; k < 4; k++) { const x = hx + (mm.start + k * 60 / mm.bpm - t) * v; if (x > -10 && x < W + 10) { g.fillStyle = k ? 'rgba(255,255,255,.08)' : 'rgba(255,207,63,.25)'; g.fillRect(x - 1, ly - 34, 2, 68) } }
    g.strokeStyle = '#fff'; g.lineWidth = 3 + pulse * 3; g.beginPath(); g.arc(hx, ly, 27, 0, 7); g.stroke();
    const rg = (pn - ringT) / 300; if (rg < 1) { g.strokeStyle = `rgba(255,230,120,${1 - rg})`; g.lineWidth = 4; g.beginPath(); g.arc(hx, ly, 27 + rg * 30, 0, 7); g.stroke() }
    for (let i = b.notes.length - 1; i >= 0; i--) {
      const n = b.notes[i]; if (n.void) continue; if (n.done && !(n.type === 'H')) continue; if (n.done && n.type === 'H' && !n.holding) continue;
      const x = hx + (n.t - t) * v; if (x > W + 40) continue;
      if (n.type === 'H') { const x2 = hx + (n.end - t) * v; if (x2 < -30) continue; g.fillStyle = n.holding ? 'rgba(255,207,63,.9)' : 'rgba(255,207,63,.45)'; g.fillRect(Math.max(n.holding ? hx : x, 0), ly - 10, x2 - Math.max(n.holding ? hx : x, 0), 20); g.beginPath(); g.arc(x2, ly, 12, 0, 7); g.fill() }
      if (x < -30) continue;
      const c = n.type === 'T' ? '#e8402a' : n.type === 'S' ? '#2a8ae8' : '#e8a81a', lab = n.type === 'T' ? '打' : n.type === 'S' ? '閃' : '蓄';
      if (!(n.type === 'H' && n.holding)) { g.fillStyle = c; g.beginPath(); g.arc(x, ly, 24, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#fff'; g.font = '900 20px Cubic11,"Noto Sans TC"'; g.fillText(lab, x, ly + 1) }
    }
    // 玩家
    const py = H * .78, hurt = pn - hurtT < 300;
    g.font = '64px Cubic11,system-ui'; g.globalAlpha = hurt ? .5 : 1; g.fillText('🥁', W * .25 + (hurt ? (Math.random() - .5) * 10 : 0), py); g.globalAlpha = 1;
    g.textAlign = 'left'; g.font = '700 15px Cubic11,"Noto Sans TC"'; g.fillStyle = '#ffe9b0'; g.fillText(`❤️ ${run.hp}/${run.maxHp}`, W * .42, py - 14);
    bar(W * .42, py + 2, W * .48, 10, run.hp / run.maxHp, '#4fd16a');
    if (b.shield) { g.fillText('🐢×' + b.shield, W * .42, py + 30) }
    g.textAlign = 'center';
    if (b.combo >= 3) { g.font = `900 ${26 + Math.min(20, b.combo / 2)}px Cubic11,"Noto Sans TC"`; g.fillStyle = '#ffcf3f'; g.fillText(`${b.combo} 連擊 ×${DF.comboMul(run, b.combo).toFixed(2)}`, W / 2, ly + 66) }
    g.font = '13px Cubic11,"Noto Sans TC"'; g.fillStyle = 'rgba(255,233,176,.6)'; g.fillText('點＝打　滑＝閃　按住＝蓄力', W / 2, H - 24 - (parseInt(getComputedStyle(document.body).paddingBottom) || 0));
    if (m && m.rest && !b.over) { g.font = '900 34px Cubic11,"Noto Sans TC"'; g.fillStyle = '#ffe9b0'; g.fillText(b.measures.length <= 1 ? '鑼響開打！' : '下一隻！', W / 2, H * .45) }
    if (b.over) { g.font = '900 40px Cubic11,"Noto Sans TC"'; g.fillStyle = run.dead ? '#ff5a5a' : '#ffcf3f'; g.fillText(run.dead ? '倒下了…' : '勝利！', W / 2, H * .45) }
    parts = parts.filter(p => pn - p.at < 600);
    for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vy += .25; g.globalAlpha = 1 - (pn - p.at) / 600; g.fillStyle = p.c; g.fillRect(p.x - 2, p.y - 2, 4, 4) } g.globalAlpha = 1;
    fx = fx.filter(p => pn - p.at < 800);
    for (const p of fx) { const a = (pn - p.at) / 800; g.globalAlpha = 1 - a; g.fillStyle = p.c; g.font = `900 ${p.s}px Cubic11,"Noto Sans TC"`; g.fillText(p.txt, p.x, p.y - a * 40) } g.globalAlpha = 1;
  }
  function bar(x, y, w, h, k, c) { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x, y, w, h); g.fillStyle = c; g.fillRect(x, y, w * Math.max(0, Math.min(1, k)), h) }

  function finish() {
    playing = false; const s = DF.score(run);
    $('#rMode').textContent = mode === 'daily' ? `今日廟會 ${today}` : '自由遶境';
    $('#rTitle').textContent = run.won ? '收服鼓魔！' : run.dead ? '倒在第 ' + (run.floor + 1) + ' 層' : '收工';
    $('#rScore').textContent = s.toLocaleString() + ' 分';
    if (mode === 'daily' && s > best()) localStorage[bestKey] = JSON.stringify({ d: today, s });
    $('#rBest').textContent = mode === 'daily' ? `今日最佳 ${best().toLocaleString()} 分` : '';
    const st = $('#rStats'); st.textContent = '';
    for (const [k, v] of [['完美', run.perfect], ['不錯', run.good], ['失誤', run.miss], ['最高連擊', run.bestCombo]]) { const d = document.createElement('div'); const bb = document.createElement('b'); bb.textContent = v; d.append(bb, k); st.append(d) }
    $('#board').textContent = ''; show('#res'); J.sfx(run.won ? 'win' : 'tap');
    if (window.PGBoard) PGBoard.pics = Object.assign(PGBoard.pics || {}, { drumfight: () => card(s) });
    if (window.PGBoard) try { mode === 'daily' ? PGBoard.submitDaily('drumfight', DF.validScore(s) ? s : null, $('#board')) : PGBoard.submit('drumfight', DF.validScore(s) ? s : null, $('#board')) } catch (e) { }
  }
  function card(s) { // 遶境戰報
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1080; const x = c.getContext('2d');
    const gr = x.createRadialGradient(540, 300, 50, 540, 540, 800); gr.addColorStop(0, '#7a2414'); gr.addColorStop(1, '#2a0d0a'); x.fillStyle = gr; x.fillRect(0, 0, 1080, 1080);
    x.fillStyle = '#1e0806'; x.beginPath(); x.moveTo(0, 90); x.quadraticCurveTo(540, 170, 1080, 90); x.lineTo(1080, 0); x.lineTo(0, 0); x.fill();
    for (let i = 0; i < 9; i++) { const px = (i + .5) * 120, py = 140 + 60 * (1 - Math.pow((px - 540) / 540, 2)); x.fillStyle = '#ff3a1a'; x.shadowColor = '#ff8a2a'; x.shadowBlur = 24; x.beginPath(); x.ellipse(px, py, 26, 34, 0, 0, 7); x.fill() } x.shadowBlur = 0;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffe9b0'; x.font = '900 92px Cubic11,"Noto Sans TC",sans-serif'; x.fillText('鑼鼓打妖', 540, 330);
    x.font = '700 40px Cubic11,"Noto Sans TC",sans-serif'; x.fillStyle = '#f2c9a8'; x.fillText((mode === 'daily' ? '今日廟會 ' + today : '自由遶境・' + DF.SPEEDS[run.spd].n) + '　' + (run.won ? '收服鼓魔！' : '走到第 ' + Math.min(DF.FLOORS, run.floor + 1) + ' 層'), 540, 410);
    const tr = run.trail.length ? run.trail : ['…']; const sz = Math.min(110, 900 / tr.length); x.font = sz + 'px system-ui'; tr.forEach((e, i) => x.fillText(e, 540 + (i - (tr.length - 1) / 2) * sz * 1.05, 540));
    x.font = '700 34px Cubic11,"Noto Sans TC",sans-serif'; x.fillStyle = '#ffcf3f'; x.fillText('收服 ' + run.kills + ' 隻妖・最高 ' + run.bestCombo + ' 連・完美 ' + run.perfect, 540, 660);
    const ch = Object.keys(run.charms).map(k => DF.CHARMS[k].n).join('　'); if (ch) { x.fillStyle = '#f2c9a8'; x.font = '30px Cubic11,"Noto Sans TC",sans-serif'; x.fillText('🧧 ' + ch, 540, 720) }
    x.fillStyle = '#ffcf3f'; x.shadowColor = '#ff8a00'; x.shadowBlur = 30; x.font = '900 150px Cubic11,"Noto Sans TC",sans-serif'; x.fillText(s.toLocaleString(), 540, 860); x.shadowBlur = 0;
    x.fillStyle = '#f2c9a8'; x.font = '700 36px Cubic11,"Noto Sans TC",sans-serif'; x.fillText('分', 540, 960);
    return c;
  }
  window.__df = { get run() { return run }, get b() { return b }, now: () => ac ? now() : 0 };
})();
