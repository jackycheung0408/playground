// 廟口十八仔：畫面、滑動擲骰、2D 擬真骰子物理
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const cv = $('#game'), cx = cv.getContext('2d');
  let W = 0, H = 0, DPR = 1;
  function resize() { DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; cx.setTransform(DPR, 0, 0, DPR, 0, 0); layout() }
  // 版面：上方攤主小碗、中間玩家大碗
  const B = { x: 0, y: 0, r: 0 }, NB = { x: 0, y: 0, r: 0 };
  let DS = 30;
  function layout() {
    const m = Math.min(W, H * .62);
    B.x = W / 2; B.r = Math.min(m * .44, 190); B.y = Math.min(H * .56, H - 190 - B.r * .3);
    NB.x = W / 2 + Math.min(70, W * .14); NB.r = B.r * .55; NB.y = Math.max(110, B.y - B.r - NB.r - 26);
    DS = B.r * .2;
  }

  // ---------- 音效 ----------
  let AC = null, lastClk = 0;
  function audio() { if (!AC) try { AC = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { } if (AC && AC.state === 'suspended') AC.resume() }
  function clk(v) {
    if (!AC || (window.PGJuice && PGJuice.muted) || AC.currentTime - lastClk < .03) return; lastClk = AC.currentTime;
    const t = AC.currentTime, len = .05, buf = AC.createBuffer(1, AC.sampleRate * len, AC.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 6);
    const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = 2200 + Math.random() * 1800; f.Q.value = 3; g.gain.value = Math.min(.6, v);
    s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t);
  }
  const tone = (fr, dur = .15, type = 'triangle', vol = .15) => { if (window.PGJuice) PGJuice.tone(fr, dur, type, vol) };
  const buzz = ms => { if (window.PGJuice) PGJuice.buzz(ms) };

  // ---------- 骰子物理 ----------
  // 每顆：x,y（碗內座標）、vx,vy、z（高度）、vz、a（角度）、va、face（顯示中的點）、fin（最後點數）
  let dice = [], rolling = false, onSettle = null, npcDice = [], lid = 1, lidShake = 0;
  function throwDice(vals, power, dirX, out) {
    dice = vals.map((v, i) => {
      const sp = B.r * (2.4 + power * 3.2) * (.85 + Math.random() * .3);
      return { x: B.x + (i - 1.5) * DS * .9 + dirX * 20, y: B.y + B.r * .95, vx: dirX * sp * .35 + (Math.random() - .5) * sp * .5, vy: -sp, z: 10, vz: 220 + power * 260 + Math.random() * 80, a: Math.random() * 6, va: (Math.random() - .5) * 30, face: 1 + (Math.random() * 6 | 0), fin: v, esc: false, gone: false, tick: 0 };
    });
    if (out) { const e = dice[Math.random() * 4 | 0]; e.esc = true; e.vy *= 1.6; e.vz += 200 }
    rolling = true;
  }
  function step(dt) {
    if (!rolling) return;
    let moving = false;
    for (const d of dice) {
      if (d.gone) continue;
      d.x += d.vx * dt; d.y += d.vy * dt; d.a += d.va * dt;
      d.vz -= 1400 * dt; d.z += d.vz * dt;
      if (d.z < 0) { d.z = 0; if (d.vz < -60) { clk(Math.min(1, -d.vz / 600)); d.vz *= -.42; d.va += (Math.random() - .5) * 8 } else d.vz = 0 }
      const fr = d.esc ? 1 : d.z > 0 ? .995 : Math.pow(.12, dt);
      d.vx *= fr; d.vy *= fr; d.va *= d.z > 0 ? .99 : Math.pow(.08, dt);
      const dx = d.x - B.x, dy = d.y - B.y, dist = Math.hypot(dx, dy), lim = B.r - DS * .75;
      if (d.esc) { if (d.y < -60 || d.x < -60 || d.x > W + 60 || d.y > H + 60) d.gone = true; moving = true; continue }
      // 碗壁：碗是斜的，越外圈越往中間推
      if (dist > lim * .55 && d.z < 4) { const k = (dist - lim * .55) / lim; d.vx -= dx / dist * k * 900 * dt; d.vy -= dy / dist * k * 900 * dt }
      if (dist > lim) { const nx = dx / dist, ny = dy / dist, vn = d.vx * nx + d.vy * ny; if (vn > 0) { d.vx -= 1.6 * vn * nx; d.vy -= 1.6 * vn * ny; clk(vn / 500); if (vn > 250) buzz(8) } d.x = B.x + nx * lim; d.y = B.y + ny * lim }
      const sp = Math.hypot(d.vx, d.vy) + Math.abs(d.vz) + Math.abs(d.va) * 6;
      if (sp > 40 || d.z > 0) { moving = true; if ((d.tick += dt) > .07) { d.tick = 0; d.face = sp > 170 ? 1 + (Math.random() * 6 | 0) : d.fin } }
      else { d.vx = d.vy = d.va = 0; d.face = d.fin }
    }
    // 骰子互撞
    for (let i = 0; i < dice.length; i++) for (let j = i + 1; j < dice.length; j++) {
      const a = dice[i], b = dice[j]; if (a.gone || b.gone || a.esc || b.esc) continue;
      const dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy) || 1, min = DS * 1.15;
      if (dd < min) { const nx = dx / dd, ny = dy / dd, ov = (min - dd) / 2; a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov; const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (rv < 0) { const j2 = -rv * .8; a.vx -= j2 * nx; a.vy -= j2 * ny; b.vx += j2 * nx; b.vy += j2 * ny; a.va += (Math.random() - .5) * 6; clk(-rv / 500) } }
    }
    if (!moving) { rolling = false; for (const d of dice) d.face = d.fin; const f = onSettle; onSettle = null; f && f() }
  }

  // ---------- 繪圖 ----------
  const PIP = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  function rr(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath() }
  function drawDie(x, y, z, a, face, s, hl) {
    const k = 1 + z / 260, S = s * k;
    cx.save(); cx.translate(x + z * .25, y + z * .5); cx.fillStyle = `rgba(0,0,0,${.35 - Math.min(.2, z / 600)})`; cx.beginPath(); cx.ellipse(S * .08, S * .22, S * .62, S * .5, 0, 0, 7); cx.fill(); cx.restore();
    cx.save(); cx.translate(x, y - z * .55); cx.rotate(a);
    rr(-S / 2, -S / 2 + S * .14, S, S, S * .2); cx.fillStyle = '#c9b9a0'; cx.fill(); // 側面
    rr(-S / 2, -S / 2, S, S, S * .2); const g = cx.createLinearGradient(-S / 2, -S / 2, S / 2, S / 2); g.addColorStop(0, '#fffdf6'); g.addColorStop(1, '#e8dcc6'); cx.fillStyle = g; cx.fill();
    if (hl) { cx.lineWidth = 3; cx.strokeStyle = '#ffcf3f'; cx.stroke() }
    const p = S * .26, r = S * (face === 1 ? .13 : .085);
    cx.fillStyle = face === 1 || face === 4 ? '#d3261a' : '#1a1a1a';
    for (const [px, py] of PIP[face]) { cx.beginPath(); cx.arc(px * p, py * p, r, 0, 7); cx.fill() }
    cx.restore();
  }
  function bowl(b, depth) {
    cx.save();
    const g = cx.createRadialGradient(b.x, b.y - b.r * .2, b.r * .1, b.x, b.y, b.r);
    g.addColorStop(0, '#f6f1e6'); g.addColorStop(.75, '#d8d0bf'); g.addColorStop(1, '#a99f8c');
    cx.fillStyle = 'rgba(0,0,0,.4)'; cx.beginPath(); cx.ellipse(b.x + 6, b.y + b.r * .12, b.r * 1.06, b.r * 1.06, 0, 0, 7); cx.fill();
    cx.fillStyle = g; cx.beginPath(); cx.arc(b.x, b.y, b.r, 0, 7); cx.fill();
    cx.lineWidth = b.r * .07; cx.strokeStyle = '#2d5fa8'; cx.beginPath(); cx.arc(b.x, b.y, b.r * .96, 0, 7); cx.stroke(); // 藍邊大碗公
    cx.lineWidth = 2; cx.strokeStyle = 'rgba(45,95,168,.45)'; cx.beginPath(); cx.arc(b.x, b.y, b.r * .84, 0, 7); cx.stroke();
    cx.restore();
  }
  let shown = null; // 玩家這擲的提示
  function draw(t) {
    // 背景：廟口紅磚＋燈籠光
    const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a1a10'); g.addColorStop(1, '#170d08'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    cx.fillStyle = 'rgba(160,60,30,.18)'; for (let y = 0; y < H; y += 22) for (let x = ((y / 22) % 2) * 22; x < W; x += 44) cx.fillRect(x, y, 40, 19);
    for (let i = 0; i < 3; i++) { const lx = W * (.15 + i * .35), ly = 46 + Math.sin(t / 900 + i) * 3; const lg = cx.createRadialGradient(lx, ly, 2, lx, ly, 70); lg.addColorStop(0, 'rgba(255,120,40,.35)'); lg.addColorStop(1, 'rgba(255,120,40,0)'); cx.fillStyle = lg; cx.fillRect(lx - 70, ly - 70, 140, 140); cx.fillStyle = '#d0261a'; cx.beginPath(); cx.ellipse(lx, ly, 13, 16, 0, 0, 7); cx.fill() }
    if (!run) return;
    // 攤主
    const N = DC.npc(run) || DC.NPCS[DC.NPCS.length - 1];
    cx.font = `${Math.round(NB.r * 1.1)}px system-ui`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    const fx = NB.x - NB.r - 56; cx.fillText(N.em, fx, NB.y);
    cx.font = '700 14px "Noto Sans TC",system-ui'; cx.fillStyle = '#ffe9b0'; cx.fillText(N.name, fx, NB.y + NB.r * .75 + 8);
    cx.font = '12px "Noto Sans TC",system-ui'; cx.fillStyle = '#e0b890'; cx.fillText('本錢 ' + Math.max(0, run.bank), fx, NB.y + NB.r * .75 + 26);
    if (bubble) { const bw = Math.min(W - 24, cx.measureText(bubble).width * 1.25 + 30); cx.font = '700 15px "Noto Sans TC",system-ui'; const bw2 = Math.min(W - 24, cx.measureText(bubble).width + 28), bx = Math.max(12, Math.min(W - 12 - bw2, fx - 30)), by = NB.y - NB.r - 44; rr(bx, by, bw2, 32, 12); cx.fillStyle = '#fff6e0'; cx.fill(); cx.fillStyle = '#4a1e00'; cx.textAlign = 'left'; cx.fillText(bubble, bx + 14, by + 17); cx.textAlign = 'center' }
    bowl(NB);
    for (const d of npcDice) drawDie(d.x, d.y, 0, d.a, d.face, DS * .62, d.hl);
    if (lid > 0) {
      const sh = lidShake > 0 ? Math.sin(t / 25) * 6 * lidShake : 0, ly = NB.y - (1 - lid) * NB.r * 1.6;
      cx.save(); cx.globalAlpha = Math.min(1, lid * 1.4); cx.translate(NB.x + sh, ly);
      const lg = cx.createRadialGradient(-NB.r * .3, -NB.r * .4, 4, 0, 0, NB.r * 1.05); lg.addColorStop(0, '#6a8fd0'); lg.addColorStop(1, '#1e3e78');
      cx.fillStyle = lg; cx.beginPath(); cx.arc(0, 0, NB.r * 1.02, 0, 7); cx.fill(); cx.fillStyle = '#ffcf3f'; cx.font = `900 ${Math.round(NB.r * .55)}px "Noto Sans TC",system-ui`; cx.fillText(peekTxt || '？', 0, 2); cx.restore();
    }
    // 玩家碗
    bowl(B);
    const sorted = dice.filter(d => !d.gone).sort((a, b) => a.z - b.z);
    for (const d of sorted) drawDie(d.x, d.y, d.z, d.a, d.face, DS, d.hl);
    if (shown) { cx.font = '900 26px "Noto Sans TC",system-ui'; cx.fillStyle = shown.c; cx.strokeStyle = 'rgba(0,0,0,.6)'; cx.lineWidth = 5; cx.strokeText(shown.t, B.x, B.y - B.r - 16); cx.fillText(shown.t, B.x, B.y - B.r - 16) }
    if (npcShown) { cx.font = '900 18px "Noto Sans TC",system-ui'; cx.fillStyle = '#ffe9b0'; cx.fillText(npcShown, NB.x, NB.y + NB.r + 16) }
    // 滑動軌跡
    if (drag && drag.pts.length > 1) { cx.strokeStyle = 'rgba(255,207,63,.5)'; cx.lineWidth = 8; cx.lineCap = 'round'; cx.beginPath(); drag.pts.forEach((p, i) => i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)); cx.stroke() }
    if (phase === 'throw' && !rolling && !drag) { const a = (t / 600) % 1; cx.globalAlpha = 1 - a; cx.fillStyle = '#ffcf3f'; cx.font = '900 30px system-ui'; cx.fillText('⬆', B.x, B.y + B.r * .55 - a * 50); cx.globalAlpha = 1 }
  }
  let bubble = '', peekTxt = '', npcShown = '';
  let last = 0;
  function loop(t) { const dt = Math.min(.033, (t - last) / 1000 || 0); last = t; for (let i = 0; i < 2; i++) step(dt / 2); if (lidShake > 0) lidShake = Math.max(0, lidShake - dt * 1.2); if (lidAnim) { lid = Math.max(0, lid - dt * 2.5); if (!lid) { lidAnim = false; lidDone && lidDone() } } draw(t); requestAnimationFrame(loop) }
  let lidAnim = false, lidDone = null;

  // ---------- 輸入：往上滑擲骰 ----------
  let drag = null;
  cv.addEventListener('pointerdown', e => { audio(); if (phase !== 'throw' || rolling) return; drag = { pts: [{ x: e.clientX, y: e.clientY, t: performance.now() }] } });
  cv.addEventListener('pointermove', e => { if (drag) { drag.pts.push({ x: e.clientX, y: e.clientY, t: performance.now() }); if (drag.pts.length > 30) drag.pts.shift() } });
  const endDrag = e => {
    if (!drag) return; const now = performance.now(); drag.pts.push({ x: e.clientX, y: e.clientY, t: now }); const p = drag.pts; drag = null;
    let i = p.length - 1; while (i > 0 && now - p[i - 1].t < 110) i--;
    const a = p[i], b = p[p.length - 1], dt = Math.max(16, b.t - a.t), vy = (a.y - b.y) / dt, vx = (b.x - a.x) / dt;
    if (vy < .35) { setMsg('往上用力滑，把骰子丟進碗'); return }
    const power = Math.min(1.6, vy / 3);
    doThrow(power, Math.max(-1, Math.min(1, vx / Math.max(.5, vy))));
  };
  cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', () => drag = null);

  // ---------- 遊戲流程 ----------
  let run = null, mode = 'free', phase = 'idle', betSel = 1;
  const today = DC.twDate(), bestKey = 'dice.best';
  function best() { try { const o = JSON.parse(localStorage[bestKey] || '{}'); return o.d === today ? o.s : 0 } catch (e) { return 0 } }
  const nick = $('#nick'); nick.value = localStorage['pg.nick'] || ''; nick.onchange = () => { localStorage['pg.nick'] = nick.value.trim().slice(0, 12) };
  function show(id) { for (const s of ['#home', '#shop', '#result']) $(s).hidden = s !== id; const g = id === null; const hm = $('.home'); hm.textContent = g ? '←' : '← 回 Playground'; hm.setAttribute('aria-label', '回 Playground'); cv.hidden = !g; $('#hud').hidden = !g; $('#panel').hidden = !g }
  const setMsg = s => { $('#msg').textContent = s };
  function hud() { $('#hCoins').textContent = `🪙 ${run.coins}`; $('#hStall').textContent = `第 ${Math.min(run.stall + 1, 6)}/6 攤 · ${mode === 'daily' ? '今日' : '自由'}` }
  function start(m) {
    audio(); mode = m; localStorage['pg.nick'] = nick.value.trim().slice(0, 12);
    run = DC.newRun(m === 'daily' ? DC.dailySeed(today) : Math.floor(Math.random() * 1e9));
    show(null); resize(); meetNpc();
  }
  function meetNpc() { const N = DC.npc(run); bubble = `${N.say}`; toBet() }
  function toBet() {
    phase = 'bet'; dice = []; npcDice = []; lid = 1; peekTxt = ''; npcShown = ''; shown = null; hud();
    setMsg(`押多少？攤上還有 ${run.bank}`);
    const mb = DC.maxBet(run), opts = [Math.min(10, mb), Math.max(Math.min(10, mb), Math.floor(mb / 4)), Math.max(Math.min(10, mb), Math.floor(mb / 2)), mb];
    betSel = Math.min(betSel, 3);
    $('#chips').innerHTML = opts.map((v, i) => `<button data-i="${i}" class="${i === betSel ? 'on' : ''}">${['小', '¼', '½', '全'][i]} ${v}</button>`).join('');
    $('#chips').querySelectorAll('button').forEach(b => b.onclick = () => { betSel = +b.dataset.i; toBet() });
    items(); acts([['開局', () => openRound(opts[betSel]), 'main']]);
  }
  function items() {
    const R = run.round && !run.round.done ? run.round : null, I = run.items, h = [];
    const can = { mirror: R && !R.peek && (phase === 'raise' || phase === 'throw'), lucky: R && !R.lucky && phase === 'throw' && !rolling && !R.tries, reroll: false };
    for (const k of ['mirror', 'lucky', 'reroll']) h.push(`<button data-k="${k}" ${can[k] && I[k] ? '' : 'disabled'}>${DC.ITEMS[k].em} ${DC.ITEMS[k].name} ×${I[k]}</button>`);
    $('#its').innerHTML = h.join('');
    $('#its').querySelectorAll('button').forEach(b => b.onclick = () => {
      const k = b.dataset.k;
      if (k === 'mirror') { const e = DC.usePeek(run); if (e) { peekTxt = e.ok ? (e.rank > 100 ? '色' : e.pts) : '爆'; tone(1200, .3, 'sine'); setMsg(`照妖鏡：他碗裡是「${e.name}」`) } }
      if (k === 'lucky' && DC.useLucky(run)) { tone(880, .25, 'sine'); setMsg('福氣骰加持，這擲保證有點') }
      items();
    });
  }
  function acts(list) { $('#acts').innerHTML = ''; for (const [t, f, c] of list) { const b = document.createElement('button'); b.className = 'btn ' + (c || ''); b.textContent = t; b.onclick = () => { audio(); f() }; $('#acts').appendChild(b) } }
  function openRound(bet) {
    const R = DC.newRound(run, bet); phase = 'npc'; $('#chips').innerHTML = ''; acts([]); items();
    bubble = '搖囉～'; setMsg(`押 ${R.bet}，攤主搖碗中…`); lidShake = 1;
    for (let i = 0; i < 6; i++) setTimeout(() => clk(.5), i * 110);
    // 先把攤主骰子位置排好（蓋著看不到）
    npcDice = R.npc.d.map((v, i) => ({ x: NB.x + Math.cos(i * 1.7 + 1) * NB.r * .42, y: NB.y + Math.sin(i * 1.7 + 1) * NB.r * .42, a: Math.random() * 6, face: v }));
    setTimeout(() => {
      if (R.raise) { phase = 'raise'; const N = DC.npc(run); bubble = ['加碼！敢不敢跟？', '我這把很大喔～', '翻倍啦！'][run.rounds % 3]; tone(300, .2, 'square', .08); setMsg(`${N.name}喊加碼：跟就押 ${R.bet * 2}，棄牌輸 ${R.bet}`); items(); acts([['棄', () => { DC.callRaise(run, false); reveal() }], ['跟！', () => { DC.callRaise(run, true); toThrow() }, 'main']]) }
      else { bubble = '換你擲～'; toThrow() }
    }, 900);
  }
  function toThrow() { phase = 'throw'; hud(); const R = run.round; setMsg(`押 ${R.bet} · 往上滑擲骰（第 ${R.tries + 1}/3 擲，太大力會出碗）`); acts([]); items() }
  function doThrow(power, dirX) {
    const out = power > 1.3, t = DC.playerThrow(run, out); phase = 'rolling'; items(); shown = null; setMsg('');
    throwDice(t.d, Math.min(1.2, power), dirX, out);
    onSettle = () => {
      const R = run.round, e = t.e;
      if (e.ok) { shown = { t: e.name, c: '#ffcf3f' }; markScoring(dice, t.d); tone(e.pts >= 10 || e.rank > 100 ? 1040 : 660, .2) }
      else shown = { t: e.out ? '出碗！' : '無點', c: '#ff8a7a' };
      if (!t.final) { setTimeout(() => { setMsg(e.out ? '太大力，骰子飛出去了' : '無點，再擲一次'); toThrow() }, 700); return }
      if (!e.ok) { shown = { t: e.out ? '出碗，爆了' : '三次無點，爆了', c: '#ff6a5a' }; buzz(120) }
      phase = 'after'; setMsg(e.ok ? `你擲出「${e.name}」` : '這把爆了…');
      const list = [];
      if (DC.canReroll(run)) list.push([`📜 重擲（剩 ${run.items.reroll}）`, () => { DC.useReroll(run); dice = []; shown = null; toThrow() }]);
      list.push(['開碗！', reveal, 'main']); acts(list); items();
    };
  }
  function markScoring(ds, vals) { const e = DC.evalDice(vals); if (!e.ok || e.rank > 100) { ds.forEach(d => d.hl = e.ok); return } const c = {}; vals.forEach(v => c[v] = (c[v] || 0) + 1); const pairV = Object.keys(c).filter(k => c[k] === 2).map(Number), keep = pairV.length === 2 ? Math.max(...pairV) : pairV[0]; ds.forEach(d => d.hl = pairV.length === 2 ? d.fin === keep : d.fin !== keep) }
  function reveal() {
    phase = 'reveal'; acts([]); items(); lidAnim = true; tone(520, .12, 'square', .06);
    lidDone = () => {
      const R = run.round, ne = R.npc.e; markScoring(npcDice, R.npc.d); npcShown = ne.ok ? ne.name : '爆了';
      const r = DC.settle(run); hud(); const N = DC.npc(run) || DC.NPCS[5];
      const msgs = { win: `贏 ${r.delta}！`, lose: `輸 ${-r.delta}…`, tie: '同點，和局', fold: `棄牌，輸 ${-r.delta}` };
      setMsg(msgs[r.res] + (r.res === 'fold' ? (R.npc.e.rank >= DC.NPCS[run.stall - (r.cleared ? 1 : 0)].thr ? '（他是真的大）' : '（他在唬你！）') : ''));
      bubble = r.res === 'win' ? '哎呀～' : r.res === 'lose' || r.res === 'fold' ? '謝謝光臨～' : '再來！';
      if (r.res === 'win') { if (window.PGJuice) { PGJuice.sfx('coin'); PGJuice.pop($('#hCoins')); PGJuice.float($('#hCoins'), '+' + r.delta) } } else if (r.res !== 'tie') { if (window.PGJuice) { PGJuice.sfx('bad'); PGJuice.shake($('#hCoins')) } }
      setTimeout(() => {
        if (run.over) return finish();
        if (r.cleared) return shopScreen();
        acts([['下一把', toBet, 'main']]);
      }, 900);
    };
  }
  function ladder(el) { el.innerHTML = DC.NPCS.map((n, i) => `<div class="${i < run.stall ? 'done' : i === run.stall ? 'cur' : ''}">${n.em}</div>`).join('') }
  function shopScreen() {
    show('#shop'); const prev = DC.NPCS[run.stall - 1], N = DC.npc(run);
    $('#sTitle').textContent = `${prev.name}收攤了！`; $('#sSub').textContent = '贏光本錢，廟方加發紅包 150'; ladder($('#ladder'));
    const paint = () => {
      $('#sCoins').textContent = run.coins;
      $('#shopList').innerHTML = Object.entries(DC.ITEMS).map(([k, it]) => `<button data-k="${k}" ${run.coins - it.price < DC.MIN_BET || run.items[k] >= 3 ? 'disabled' : ''}><b>${it.em}</b><span>${it.name} · ${it.price} 元（有 ${run.items[k]}）<small>${it.desc}</small></span></button>`).join('');
      $('#shopList').querySelectorAll('button').forEach(b => b.onclick = () => { if (DC.buy(run, b.dataset.k)) { if (window.PGJuice) PGJuice.sfx('coin'); paint() } });
    };
    paint(); $('#nextTip').innerHTML = `下一攤：<b>${N.em} ${N.name}</b>（本錢 ${N.bank}）<br>${N.say}<br><span class="note">提示：${N.tip}</span>`;
  }
  $('#bNext').onclick = () => { show(null); resize(); meetNpc() };
  function finish() {
    const s = DC.score(run); show('#result'); ladder($('#rLadder'));
    $('#rTitle').textContent = run.won ? '六攤通殺！廟口骰王' : `闖到第 ${run.stall + 1} 攤收攤`;
    $('#rMode').textContent = mode === 'daily' ? `今日廟口 ${today}` : '自由闖攤';
    $('#rScore').textContent = s.toLocaleString() + ' 分'; $('#rSub').textContent = `剩 ${run.coins} 元＋過關 ${run.stall} 攤 ×150`;
    if (mode === 'daily' && s > best()) localStorage[bestKey] = JSON.stringify({ d: today, s });
    if (window.PGBoard) try { mode === 'daily' ? PGBoard.submitDaily('dice', DC.validScore(s) ? s : null, $('#rBoard')) : PGBoard.submit('dice', DC.validScore(s) ? s : null, $('#rBoard')) } catch (e) { }
    paintBest();
    if (window.PGJuice) { PGJuice.sfx(run.won ? 'win' : 'bad'); PGJuice.pop($('#rScore')) }
    lastRes = { s, title: $('#rTitle').textContent, sub: $('#rSub').textContent, mode: $('#rMode').textContent, stall: run.stall };
  }
  let lastRes = null;
  function pic() {
    const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), r = lastRes || { s: 0, title: '', sub: '', mode: '', stall: 0 };
    const bg = g.createRadialGradient(W / 2, 200, 50, W / 2, 500, 1100); bg.addColorStop(0, '#5a3418'); bg.addColorStop(1, '#1c120c'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.fillStyle = '#ffe9b0'; g.font = '900 96px system-ui,sans-serif'; g.fillText('廟口十八仔', W / 2, 150);
    g.fillStyle = '#f2d3a8'; g.font = '700 44px system-ui,sans-serif'; g.fillText(r.mode, W / 2, 225);
    g.font = '120px system-ui,sans-serif'; g.fillText('🎲🎲🎲🎲', W / 2, 460);
    g.font = '90px system-ui,sans-serif'; DC.NPCS.forEach((n, i) => { g.globalAlpha = i <= r.stall ? 1 : .3; g.fillText(n.em, 150 + i * 156, 640) }); g.globalAlpha = 1;
    g.fillStyle = '#ffcf3f'; g.font = '900 170px system-ui,sans-serif'; g.fillText(r.s.toLocaleString(), W / 2, 920);
    g.fillStyle = '#ffe9b0'; g.font = '700 48px system-ui,sans-serif'; g.fillText('分', W / 2 + 330, 920); g.fillText(r.title, W / 2, 1020);
    g.fillStyle = '#f2d3a8'; g.font = '700 38px system-ui,sans-serif'; g.fillText(r.sub, W / 2, 1090);
    return c;
  }
  const setPic = () => { if (window.PGBoard) PGBoard.pics.dice = pic }; setPic(); addEventListener('load', setPic);
  if (window.PGJuice) { const mb = PGJuice.muteButton(); mb.id = 'mute'; document.body.appendChild(mb) }
  function paintBest() { const b = best(); $('#best').textContent = b ? `今日最佳 ${b} 分` : '今日廟口：每人同一組骰運，比誰剩最多錢' }
  $('#bRank').onclick = () => { if (window.PGBoard) PGBoard.open('dice') };
  $('#bDaily').onclick = () => start('daily'); $('#bFree').onclick = () => start('free');
  $('#bAgain').onclick = () => start(mode); $('#bHome').onclick = () => { show('#home'); paintBest() };
  addEventListener('resize', resize); resize(); paintBest(); requestAnimationFrame(loop);
  window.__dice = { get dice() { return dice }, get run() { return run }, get phase() { return phase }, doThrow };
})();
