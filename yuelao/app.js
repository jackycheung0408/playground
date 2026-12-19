/* 拜月老求籤：畫面、往上滑／甩手機擲筊、抽籤、存檔、排行榜 */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const cv = $('#cv'), mctx = cv.getContext('2d');
  const lo = document.createElement('canvas'), ctx = lo.getContext('2d'), P = 4; let LW = 0, LH = 0, labels = [];
  let W = 0, H = 0, DPR = 1;
  const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
  ['mT', 'mG'].forEach(id => { const b = window.PGJuice.muteButton(); document.getElementById(id).append(b); b.addEventListener('pointerdown', e => e.stopPropagation()) });
  const S = { cat: null, throws: 0, streak: 0, busy: false, anim: null, blocks: null, msg: '', sub: '', motion: false, done: false };

  // ---------- 標題 ----------
  function renderTitle() {
    const today = YL.twDate(), best = store.get('yl.best', {});
    $('#best').textContent = best.d === today ? `今天最佳：${best.n} 擲求得籤` : '連擲三次聖筊，月老才會讓你抽籤';
    $('#got').textContent = `籤詩收集 ${store.get('yl.got', []).length}／${YL.POEMS.length}`;
    const box = $('#cats'); box.textContent = '';
    YL.CATS.forEach(c => { const b = document.createElement('button'); b.className = 'cat'; b.innerHTML = `<b></b><small></small>`; b.querySelector('b').textContent = c.n; b.querySelector('small').textContent = c.d; b.onclick = () => start(c.id); box.appendChild(b) });
  }
  // ---------- 開局 ----------
  function start(cat) {
    Object.assign(S, { cat, throws: 0, streak: 0, busy: false, anim: null, blocks: null, done: false });
    const nm = $('#nick').value.trim().slice(0, 12); store.set('yl.name', nm);
    const c = YL.CATS.find(x => x.id === cat);
    say(`「月老在上，${nm ? '信眾' + nm : '弟子'}想問${c.n}」`, '往上滑把筊拋出去（或開啟甩手機）');
    $('#title').hidden = true; $('.home').hidden = true; $('#mT').hidden = true; $('#game').hidden = false; $('#result').hidden = true;
    hud(); resize();
  }
  function say(m, sub) { S.msg = m; S.sub = sub || ''; $('#msg').textContent = m; $('#sub').textContent = S.sub }
  function hud() {
    $('#cnt').textContent = S.throws;
    $('#dots').textContent = [0, 1, 2].map(i => i < S.streak ? '●' : '○').join(' ');
  }

  // ---------- 擲筊 ----------
  function doThrow(power, dev) {
    if (S.busy || S.done || $('#game').hidden) return;
    const j = YL.judge(power, dev);
    $('#meter').textContent = `力道 ${'▮'.repeat(Math.max(1, Math.min(8, Math.round(power * 5))))}　${Math.abs(dev) < 6 ? '正中' : (dev < 0 ? '偏左 ' : '偏右 ') + Math.round(Math.abs(dev)) + '°'}`;
    if (!j.valid) { say(j.msg, '這次不算，重擲'); buzz(40); return }
    S.busy = true; S.throws++;
    const res = YL.roll(j.quality), f = YL.faces(res);
    const p = Math.min(power, 1.3);
    S.blocks = [0, 1].map(i => ({ up: f[i], sx: W / 2 + (i ? 26 : -26), ex: W / 2 + (i ? 1 : -1) * (40 + Math.random() * 40) + dev * 2.2, peak: H * (0.18 + 0.3 * p), flips: Math.round(4 + p * 6 + Math.random() * 3), rot: (Math.random() - .5) * 1.2 + (i ? .3 : -.3) }));
    S.anim = { t0: performance.now(), dur: 950 + p * 350, res };
    say('……', ''); tick(); clack(0.3);
  }
  function land(res) {
    S.busy = false; clack(1); buzz(res === 'holy' ? [30, 40, 30] : 25);
    if (res === 'holy') { J.sfx('good'); J.pop($('#dots')) } else { J.sfx('bad'); J.shake(cv) }
    const pick = a => a[Math.floor(Math.random() * a.length)];
    if (res === 'holy') {
      S.streak++;
      if (S.streak >= 3) { say('連三聖筊！月老允籤 🎋', '搖籤筒中…'); S.done = true; setTimeout(drawLot, 1100); hud(); return }
      say(pick(YL.MSG.holy), `再 ${3 - S.streak} 個聖筊就能抽籤`);
    } else {
      const had = S.streak; S.streak = 0;
      say(pick(YL.MSG[res]), had ? '聖筊斷了，從頭再來（心誠則靈）' : (S.throws >= 12 ? '小提示：力道適中、直直往上拋，聖筊比較多' : '再擲一次'));
    }
    hud();
  }

  // ---------- 抽籤 ----------
  function drawLot() {
    const today = YL.twDate(), p = YL.dailyPoem(S.cat, today), n = S.throws;
    const got = store.get('yl.got', []); if (!got.includes(p.no)) { got.push(p.no); store.set('yl.got', got) }
    const best = store.get('yl.best', {}); const isBest = best.d !== today || n < best.n; if (isBest) store.set('yl.best', { d: today, n });
    $('#lotNo').textContent = p.name; $('#lotGrade').textContent = p.grade; $('#lotGrade').className = 'grade g' + (p.grade[0] === '上' ? 'up' : p.grade[0] === '中' ? 'mid' : 'low');
    $('#lotCat').textContent = YL.CATS.find(c => c.id === S.cat).n;
    const ls = $('#lotLines'); ls.textContent = ''; p.lines.forEach(l => { const d = document.createElement('span'); d.textContent = l; ls.appendChild(d) });
    $('#lotPlain').textContent = p.plain;
    $('#lotStat').textContent = `擲了 ${n} 次求得${isBest ? '（今天最佳）' : ''}`;
    $('#result').hidden = false; $('#result .card').scrollTop = 0; J.sfx('win'); J.pop($('#lotNo'));
    S.poem = p;
    $('#board').textContent = '';
    if (window.PGBoard) try { PGBoard.submit('yuelao', YL.validScore(n) ? n : null, $('#board')) } catch (e) { }
  }

  // ---------- 輸入：往上滑 ----------
  let pts = [];
  cv.addEventListener('pointerdown', e => { pts = [{ x: e.clientX, y: e.clientY, t: performance.now() }]; cv.setPointerCapture(e.pointerId) });
  cv.addEventListener('pointermove', e => { if (pts.length) { pts.push({ x: e.clientX, y: e.clientY, t: performance.now() }); if (pts.length > 30) pts.shift() } });
  cv.addEventListener('pointerup', e => {
    if (!pts.length) return; const now = performance.now(); pts.push({ x: e.clientX, y: e.clientY, t: now });
    const recent = pts.filter(p => now - p.t < 110), a = recent[0], b = recent[recent.length - 1]; pts = [];
    const dt = Math.max(16, b.t - a.t), vx = (b.x - a.x) / dt, vy = (b.y - a.y) / dt;
    if (b.y - a.y > -25) { if (!S.busy && !S.done) say(S.msg, '手指往上「滑出去」才會拋筊'); return }
    const scale = 760 / Math.max(500, H);
    doThrow(-vy * scale / 2.1, Math.atan2(vx, -vy) * 180 / Math.PI);
  });
  // ---------- 輸入：甩手機 ----------
  let peak = 0, peakX = 0, lastShake = 0;
  function onMotion(e) {
    const a = e.accelerationIncludingGravity || e.acceleration; if (!a || a.x == null) return;
    const m = Math.hypot(a.x, a.y, a.z) - 9.8;
    if (m > 12) { if (m > peak) { peak = m; peakX = a.x } }
    else if (peak && m < 4) {
      const now = performance.now();
      if (now - lastShake > 1400) { lastShake = now; doThrow((peak - 8) / 16, Math.max(-60, Math.min(60, peakX * 2.5))) }
      peak = 0;
    }
  }
  async function enableMotion() {
    try {
      if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) { const r = await DeviceMotionEvent.requestPermission(); if (r !== 'granted') throw 0 }
      if (typeof DeviceMotionEvent === 'undefined') throw 0;
      window.addEventListener('devicemotion', onMotion); S.motion = true; store.set('yl.motion', 1);
      $('#motion').textContent = '甩手機：開'; say(S.msg, '握緊手機往上一甩（別真的丟出去！）');
    } catch (e) { $('#motion').textContent = '這台不支援甩手機'; }
  }
  $('#motion').onclick = () => { if (!S.motion) enableMotion(); else { window.removeEventListener('devicemotion', onMotion); S.motion = false; $('#motion').textContent = '甩手機：關' } };

  // ---------- 畫面 ----------
  function resize() { DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; LW = Math.ceil(W / P); LH = Math.ceil(H / P); lo.width = LW; lo.height = LH; draw() }
  addEventListener('resize', resize);
  const ease = t => 1 - Math.pow(1 - t, 3);
  function tick() {
    draw();
    if (S.anim) { if (performance.now() - S.anim.t0 >= S.anim.dur) { const r = S.anim.res; S.anim = null; draw(); land(r) } else requestAnimationFrame(tick) }
  }
  function draw() {
    if (!W) return;
    labels = []; ctx.setTransform(1 / P, 0, 0, 1 / P, 0, 0);
    ctx.fillStyle = '#4a1410'; ctx.fillRect(0, 0, W, H * .45); ctx.fillStyle = '#5c1812'; ctx.fillRect(0, H * .45, W, H * .3); ctx.fillStyle = '#3a100c'; ctx.fillRect(0, H * .75, W, H * .25);
    // 供桌
    const ty = H * 0.34;
    ctx.fillStyle = '#4a1d0e'; ctx.fillRect(0, ty, W, 16); ctx.fillStyle = '#8a3a1a'; ctx.fillRect(0, ty - 8, W, 10);
    // 香爐與香煙
    const cx = W / 2; ctx.fillStyle = '#c9952a'; ctx.beginPath(); ctx.ellipse(cx, ty - 22, 34, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a8761a'; ctx.fillRect(cx - 30, ty - 24, 60, 14);
    const t = performance.now() / 1000;
    for (let i = -1; i <= 1; i++) {
      ctx.strokeStyle = '#a84a22'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx + i * 10, ty - 30); ctx.lineTo(cx + i * 10, ty - 78); ctx.stroke();
      ctx.fillStyle = '#ff7a2a'; ctx.beginPath(); ctx.arc(cx + i * 10, ty - 79, 2.5, 0, 7); ctx.fill();
      ctx.strokeStyle = '#8a5a4a'; ctx.lineWidth = 4; ctx.beginPath();
      for (let k = 0; k < 14; k++) { const y = ty - 82 - k * 9, x = cx + i * 10 + Math.sin(t * 1.3 + k * .5 + i) * k * 1.4; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y) } ctx.stroke();
    }
    // 紅燈籠
    [W * 0.14, W * 0.86].forEach(x => { ctx.fillStyle = '#e0362a'; ctx.beginPath(); ctx.ellipse(x, H * 0.13, 26, 32, 0, 0, 7); ctx.fill(); labels.push({ t: x < W / 2 ? '月' : '老', x, y: H * 0.13 + 1, f: '900 22px', c: '#ffd27a' }) });
    // 紅線
    ctx.strokeStyle = '#d4404a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, H * 0.27); ctx.bezierCurveTo(W * .3, H * .31 + Math.sin(t) * 4, W * .7, H * .23, W, H * .28); ctx.stroke();
    // 拜墊（落地處）
    const fy = H * 0.78; ctx.fillStyle = '#3a120c'; ctx.beginPath(); ctx.ellipse(cx, fy + 8, W * 0.42, 46, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#5a1c12'; ctx.beginPath(); ctx.ellipse(cx, fy, W * 0.4, 40, 0, 0, 7); ctx.fill();
    // 筊
    if (S.blocks) {
      let k = 1, a = S.anim;
      if (a) k = Math.min(1, (performance.now() - a.t0) / a.dur);
      S.blocks.forEach((b, i) => {
        const x = b.sx + (b.ex - b.sx) * ease(k);
        const y = fy - Math.sin(Math.PI * Math.min(1, k * 1.05)) * (fy - b.peak) - (k > .95 ? Math.sin((k - .95) * 60) * 4 * (1 - k) : 0);
        const ph = (b.up ? 0 : Math.PI) + (1 - ease(k)) * b.flips * Math.PI;
        block(x, y, Math.cos(ph), b.rot * k + (1 - k) * Math.sin(k * 9 + i) * 0.6, i);
      });
    } else { block(cx - 40, fy - 4, 1, -0.3, 0, true); block(cx + 40, fy - 4, -1, 0.3, 1, true) }
    mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.imageSmoothingEnabled = false; mctx.drawImage(lo, 0, 0, LW, LH, 0, 0, cv.width, cv.height);
    mctx.setTransform(DPR, 0, 0, DPR, 0, 0); mctx.textAlign = 'center'; mctx.textBaseline = 'middle';
    labels.forEach(l => { mctx.font = l.f + ' "Cubic11","Noto Sans TC",sans-serif'; mctx.fillStyle = '#2a2320'; mctx.fillText(l.t, l.x + 1.5, l.y + 1.5); mctx.fillStyle = l.c; mctx.fillText(l.t, l.x, l.y) });
  }
  function block(x, y, c, rot, i, idle) {
    // c>0：平面朝上（淺紅、中間一道直線）；c<0：凸面朝上（深紅、亮光）
    const sy = Math.max(0.12, Math.abs(c)), flat = c > 0;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot + (i ? Math.PI : 0)); ctx.scale(1, sy);
    ctx.fillStyle = '#2a0b08'; ctx.beginPath(); ctx.ellipse(4, 10, 42, 22, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 26, 46, Math.PI * 1.12, Math.PI * 1.88); ctx.arc(0, 46, 34, Math.PI * 1.85, Math.PI * 1.15, true); ctx.closePath();
    ctx.fillStyle = flat ? '#e8584a' : '#9a1f16'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#2a2320'; ctx.stroke();
    if (flat) { ctx.strokeStyle = '#ffd9b8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-28, -6); ctx.quadraticCurveTo(0, -14, 28, -6); ctx.stroke() }
    else { ctx.fillStyle = '#c8483a'; ctx.beginPath(); ctx.ellipse(-8, -12, 16, 4, -.2, 0, 7); ctx.fill() }
    ctx.restore();
    if (!idle && !S.anim && S.blocks) labels.push({ t: flat ? '平' : '凸', x, y: y + 40, f: '700 14px', c: '#ffe9c7' });
  }
  setInterval(() => { if (!$('#game').hidden && !S.anim) draw() }, 60);

  // ---------- 音效震動 ----------
  const J = window.PGJuice;
  function clack(v) { J.tone(520 + Math.random() * 200, .12, 'triangle', .25 * v) }
  function buzz(p) { J.buzz(p) }

  // ---------- 按鈕 ----------
  // 成品圖：籤詩卡（分享鈕由 pg-board 共用）
  function pic() {
    const p = S.poem || YL.dailyPoem(S.cat || YL.CATS[0].id, YL.twDate()), c = document.createElement('canvas'); c.width = 720; c.height = 720; const x = c.getContext('2d');
    x.fillStyle = '#4a1410'; x.fillRect(0, 0, 720, 720);
    x.fillStyle = '#2a2320'; x.fillRect(72, 62, 600, 620); x.fillStyle = '#fff6e6'; x.strokeStyle = '#2a2320'; x.lineWidth = 8; x.beginPath(); x.rect(60, 50, 600, 620); x.fill(); x.stroke();
    x.textAlign = 'center'; x.fillStyle = '#3a1a10'; x.font = '900 50px "Cubic11","Noto Serif TC",serif'; x.fillText(p.name + '　' + p.grade, 360, 130);
    x.font = '700 30px "Cubic11","Noto Sans TC",sans-serif'; x.fillStyle = '#8a5a40'; x.fillText('拜月老求籤・擲 ' + (S.throws || 3) + ' 次連三聖筊', 360, 180);
    x.fillStyle = '#3a1a10'; x.font = '900 44px "Cubic11","Noto Serif TC",serif';
    p.lines.slice(0, 4).forEach((l, i) => { x.fillText(l, 360, 280 + i * 70) });
    x.font = '700 28px "Cubic11","Noto Sans TC",sans-serif'; x.fillStyle = '#8a5a40'; x.fillText('同一天問同一件事，是同一支籤', 360, 630);
    return c
  }
  window.addEventListener('load', () => { if (window.PGBoard && PGBoard.pics) PGBoard.pics.yuelao = pic });
  $('#again').onclick = () => start(S.cat);
  $('#other').onclick = $('#back').onclick = () => { $('#result').hidden = true; $('#game').hidden = true; $('#title').hidden = false; $('.home').hidden = false; $('#mT').hidden = false; renderTitle() };
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('yuelao') };
  $('#nick').value = store.get('yl.name', '');
  renderTitle();
  window.__yl = { S, doThrow, start }; // 測試用
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
})();
