// 物理拆樓：畫面與操作
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
  const cv = $('#cv'), cx = cv.getContext('2d');
  let S = null, raf = 0;
  const prog = () => ls.get('dm.lv') || {};

  let tt = 0;
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 1100) }
  function vib(n) { PGJuice.buzz(n) }
  // 靜音：全站 pg.mute；舊設定若有就轉過去（本款原本沒有靜音設定）
  try { const o = localStorage.getItem('dm.mute'); if (o === '1' && localStorage.getItem('pg.mute') == null) PGJuice.setMuted(true); localStorage.removeItem('dm.mute') } catch (e) { }
  $('#mT').append(PGJuice.muteButton()); $('#mG').append(PGJuice.muteButton());
  function boom() {
    if (PGJuice.muted) return;
    try {
      const A = boom.a || (boom.a = (window.PGJuice&&PGJuice.ctx&&PGJuice.ctx()||new (window.AudioContext||window.webkitAudioContext)())), n = A.sampleRate, buf = A.createBuffer(1, n, n), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
      const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = .5;
      s.buffer = buf; s.connect(f).connect(g).connect(A.destination); s.start();
    } catch (e) { }
  }

  function menu() {
    const P = prog(); let open = true;
    $('#lvs').innerHTML = DM.LV.map((L, i) => { const p = P[i], ok = open; if (!p) open = false; return `<button class="lv" data-i="${i}" ${ok ? '' : 'disabled'}>${i + 1}<small>${p ? '★'.repeat(p.st) : ok ? '' : '🔒'}</small></button>` }).join('');
    const db = ls.get('dm.daily'); const el = $('#dbest');
    if (db && db.day === DM.twDate()) { el.hidden = false; el.textContent = `今日最佳 ${db.score} 分（${db.used} 個炸藥）` } else el.hidden = true;
    const rb = ls.get('dm.rush'), re = $('#rbest'); re.hidden = !rb; if (rb) re.textContent = `連解最佳 ${rb} 棟`;
    rush = null; $('#title').hidden = false; $('#game').hidden = true; $('#end').hidden = true; $('.home').hidden = false;
  }
  $('#lvs').onclick = e => { const b = e.target.closest('.lv'); if (b && !b.disabled) play(+b.dataset.i) };
  $('#daily').onclick = () => play('daily');
  let rush = null; const rnext = () => play(DM.rushPick(rush.n, (Math.random() * 4294967296) >>> 0));
  $('#rush').onclick = () => { rush = { n: 0, left: DM.RUSH_T }; rnext() };
  $('#skip').onclick = () => { if (!rush || !S || S.mode !== 'plan') return; rush.left -= DM.RUSH_SKIP; toast('跳過 -' + DM.RUSH_SKIP + ' 秒'); if (rush.left <= 0) rushEnd(); else rnext() };
  function rushEnd() {
    cancelAnimationFrame(raf); rush.left = 0; S.mode = 'over'; const n = rush.n, best = ls.get('dm.rush') || 0; if (n > best) ls.set('dm.rush', n);
    $('#res').textContent = '時間到！拆了 ' + n + ' 棟'; $('#stars').textContent = ''; $('#detail').textContent = n > best && n ? '新紀錄！' : best ? `最佳 ${best} 棟` : '';
    $('#score').textContent = ''; $('#board').innerHTML = ''; $('#next').hidden = true; $('#retry').textContent = '再挑戰一次';
    if (window.PGBoard) try { PGBoard.submit('demolish', DM.validRush(n) ? n : null, $('#board')) } catch (err) { }
    window.__dmRush = n; if (n) PGJuice.sfx('win'); PGJuice.pop($('#score')); $('#end').hidden = false;
  }
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('demolish') };
  $('#quit').onclick = () => { cancelAnimationFrame(raf); menu() };
  $('#menu').onclick = menu;
  $('#retry').onclick = () => { if (S.mode === 'over') { $('#rush').click(); return } play(S.id) };
  $('#next').onclick = () => play(S.id === 'daily' ? 0 : S.id + 1);
  $('#clear').onclick = () => { if (S && S.mode === 'plan') { S.bombs = []; hud() } };
  $('#fire').onclick = fire;

  function play(id) {
    const L = DM.level(id);
    S = { id, L, W: DM.makeWorld(L), bombs: [], mode: 'plan', fx: [], shake: 0, day: DM.twDate() };
    $('#title').hidden = true; $('#end').hidden = true; $('#game').hidden = false; $('.home').hidden = true;
    if (!Array.isArray(id)) rush = null;
    $('#skip').hidden = !rush; $('#retry').textContent = '再試一次';
    $('#lname').textContent = rush ? `連解第 ${rush.n + 1} 棟・剩 ${Math.ceil(rush.left)} 秒` : id === 'daily' ? '今日一關' : `${id + 1}. ${L.n}`;
    hud(); fit(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function hud() {
    $('#bn').textContent = `${S.L.bombs - S.bombs.length} / ${S.L.bombs}`;
    $('#tip').textContent = S.mode === 'plan' ? (S.bombs.length ? '再點炸藥可以拿掉' : '點柱子或樓板放炸藥') : S.mode === 'boom' ? '轟——' : '';
    $('#fire').disabled = S.mode !== 'plan' || !S.bombs.length; $('#clear').disabled = S.mode !== 'plan';
  }

  // 視窗：框住樓、黃框、鄰居
  let V = null;
  function fit() {
    if (!S) return;
    const L = S.L, xs = [L.zone[0], L.zone[1]], H = Math.max(...L.blocks.map(b => b.y + b.h), ...L.houses.map(h => h.h));
    for (const b of L.blocks) xs.push(b.x, b.x + b.w); for (const h of L.houses) xs.push(h.x, h.x + h.w);
    const x0 = Math.min(...xs) - 2, x1 = Math.max(...xs) + 2, y1 = H + 4, gnd = 3;
    const wr = $('#wrap'); wr.style.flex = '1'; wr.style.height = '';
    const avail = wr.getBoundingClientRect(), want = avail.width * (y1 + gnd) / (x1 - x0);
    if (want < avail.height) { wr.style.flex = 'none'; wr.style.height = want + 'px' }
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = r.width * dpr; cv.height = r.height * dpr;
    const k = Math.min(cv.width / (x1 - x0), cv.height / (y1 + gnd));
    V = { k, ox: (cv.width - (x1 - x0) * k) / 2 - x0 * k, oy: cv.height - gnd * k };
  }
  addEventListener('resize', fit);
  const sx = x => V.ox + x * V.k, sy = y => V.oy - y * V.k;

  cv.addEventListener('pointerdown', e => {
    if (!S || S.mode !== 'plan') return;
    const r = cv.getBoundingClientRect(), dpr = cv.width / r.width;
    const wx = ((e.clientX - r.left) * dpr - V.ox) / V.k, wy = (V.oy - (e.clientY - r.top) * dpr) / V.k;
    let best = -1, bd = 1e9;
    S.L.blocks.forEach((b, i) => {
      const dx = Math.max(b.x - wx, 0, wx - b.x - b.w), dy = Math.max(b.y - wy, 0, wy - b.y - b.h), d = Math.hypot(dx, dy);
      if (d < 3 && d < bd) { bd = d; best = i }
    });
    if (best < 0) return;
    const at = S.bombs.indexOf(best);
    if (at >= 0) S.bombs.splice(at, 1);
    else if (S.bombs.length >= S.L.bombs) { toast('炸藥用完了'); return }
    else { S.bombs.push(best); vib(10) }
    hud();
  });

  function fire() {
    if (!S || S.mode !== 'plan' || !S.bombs.length) return;
    for (const k of S.bombs) { const b = S.L.blocks[k]; S.fx.push({ x: b.x + b.w / 2, y: b.y + b.h / 2, t: 0 }) }
    DM.detonate(S.W, S.bombs); S.mode = 'boom'; S.shake = 1; boom(); vib([40, 30, 80]); hud();
  }

  function finish() {
    S.mode = 'done'; hud();
    const e = DM.evaluate(S.W), L = S.L; S.res = e;
    if (e.pass) { if (!rush) PGJuice.sfx('win'); PGJuice.pop($('#wrap')) } else { PGJuice.sfx('bad'); PGJuice.shake($('#wrap')) }
    $('#res').textContent = e.pass ? '拆除成功！' : '失敗';
    $('#stars').textContent = e.pass ? '★'.repeat(e.stars) + '☆'.repeat(3 - e.stars) : '💢';
    $('#detail').textContent = e.pass ? `用了 ${e.used} 個炸藥（三星 ≤ ${L.par}）· 黃框內 ${Math.round(e.pct * 100)}%` : e.why + (e.hit ? '' : `（黃框內 ${Math.round(e.pct * 100)}%）`);
    $('#score').textContent = e.pass ? e.score + ' 分' : '';
    $('#board').innerHTML = '';
    if (rush) {
      if (e.pass) { rush.n++; toast(`拆掉第 ${rush.n} 棟！`); PGJuice.sfx('good'); PGJuice.pop($('#toast')); PGJuice.float($('#bn'), '+1', '#ffc83c'); setTimeout(() => { if (rush && S.mode === 'done') rnext() }, 900); return }
      $('#next').hidden = true; $('#score').textContent = '';
      setTimeout(() => { if (S.mode === 'done') $('#end').hidden = false }, 700); return;
    }
    $('#next').hidden = !(e.pass && (S.id === 'daily' || S.id < DM.LV.length - 1));
    $('#next').textContent = S.id === 'daily' ? '去玩關卡' : '下一關';
    if (S.id === 'daily') {
      const db = ls.get('dm.daily');
      if (e.pass && (!db || db.day !== S.day || e.score > db.score)) ls.set('dm.daily', { day: S.day, score: e.score, used: e.used });
      if (window.PGBoard) try { PGBoard.submitDaily('demolish', e.pass && DM.validScore(e.score) ? e.score : null, $('#board')) } catch (err) { }
    } else if (e.pass) {
      const P = prog(), o = P[S.id]; if (!o || e.score > o.s) P[S.id] = { s: e.score, st: Math.max(e.stars, o ? o.st : 0) }; ls.set('dm.lv', P);
    }
    setTimeout(() => { if (S.mode === 'done') $('#end').hidden = false }, 700);
  }

  let lastT = 0;
  function loop(t) {
    raf = requestAnimationFrame(loop);
    if (rush) { const dt = Math.min(.1, (t - lastT) / 1000 || 0); lastT = t; rush.left -= dt; if (rush.left <= 0) return rushEnd(); $('#lname').textContent = `連解第 ${rush.n + 1} 棟・剩 ${Math.ceil(rush.left)} 秒` }
    if (S.mode === 'boom') { DM.step(S.W); if (S.W.done) finish() }
    draw();
  }

  function poly(W, b) { return b.c.map(i => [sx(W.P[i].x), sy(W.P[i].y)]) }
  const COL = { c: '#8e949c', s: '#bdb6a6', t: '#4f8fc7', b: '#c0674a' };
  function draw() {
    const W = S.W, L = S.L, k = V.k;
    cx.setTransform(1, 0, 0, 1, 0, 0);
    if (S.shake > 0) { S.shake *= 0.9; if (S.shake < 0.02) S.shake = 0; cx.translate((Math.random() - .5) * 14 * S.shake, (Math.random() - .5) * 14 * S.shake) }
    const g = cx.createLinearGradient(0, 0, 0, cv.height); g.addColorStop(0, '#7fb2db'); g.addColorStop(1, '#cfe4f2');
    cx.fillStyle = g; cx.fillRect(-20, -20, cv.width + 40, cv.height + 40);
    // 地面、黃框
    cx.fillStyle = '#6b5a45'; cx.fillRect(-20, V.oy, cv.width + 40, cv.height);
    cx.fillStyle = 'rgba(255,205,40,.35)'; cx.fillRect(sx(L.zone[0]), V.oy - 2, (L.zone[1] - L.zone[0]) * k, cv.height);
    cx.strokeStyle = '#ffcd28'; cx.lineWidth = 3; cx.beginPath();
    for (const z of L.zone) { cx.moveTo(sx(z), V.oy - 18); cx.lineTo(sx(z), cv.height) } cx.stroke();
    // 限高線
    cx.setLineDash([8, 6]); cx.strokeStyle = '#e03a2a'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(sx(L.zone[0]), sy(L.hmax)); cx.lineTo(sx(L.zone[1]), sy(L.hmax)); cx.stroke(); cx.setLineDash([]);
    cx.fillStyle = '#e03a2a'; cx.font = `bold ${Math.max(11, k * 1.6)}px Cubic11,system-ui`; cx.fillText('限高', sx(L.zone[0]) + 3, sy(L.hmax) - 4);
    // 鄰居
    L.houses.forEach((h, i) => {
      const hit = W.houseHit.has(i), x = sx(h.x), y = sy(h.h), w = h.w * k, bh = h.h * k, rf = bh * 0.3;
      cx.fillStyle = hit ? '#e86a5a' : '#f3e3c3'; cx.fillRect(x, y + rf, w, bh - rf);
      cx.fillStyle = hit ? '#a02a1a' : '#b8503a'; cx.beginPath(); cx.moveTo(x - 4, y + rf); cx.lineTo(x + w / 2, y); cx.lineTo(x + w + 4, y + rf); cx.fill();
      cx.fillStyle = '#5a7da0'; const ww = w * 0.22; cx.fillRect(x + w * 0.15, y + rf + bh * 0.15, ww, ww); cx.fillRect(x + w * 0.63, y + rf + bh * 0.15, ww, ww);
      cx.fillStyle = '#7a4a2a'; cx.fillRect(x + w * 0.4, V.oy - bh * 0.3, w * 0.2, bh * 0.3);
      if (hit) { cx.fillStyle = '#fff'; cx.font = `900 ${k * 4}px Cubic11,system-ui`; cx.textAlign = 'center'; cx.fillText('!', x + w / 2, y + rf + bh * 0.5); cx.textAlign = 'left' }
    });
    // 方塊
    for (const b of W.B) if (b.alive) {
      const p = poly(W, b); cx.beginPath(); cx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < 4; i++) cx.lineTo(p[i][0], p[i][1]); cx.closePath();
      cx.fillStyle = COL[b.m]; cx.fill(); cx.strokeStyle = 'rgba(0,0,0,.35)'; cx.lineWidth = 1; cx.stroke();
    }
    // 炸藥
    if (S.mode === 'plan') for (const kk of S.bombs) {
      const b = L.blocks[kk], x = sx(b.x + b.w / 2), y = sy(b.y + b.h / 2), r = Math.max(7, k * 0.9);
      cx.fillStyle = '#d42a1a'; cx.fillRect(x - r * 0.6, y - r, r * 1.2, r * 2); cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.strokeRect(x - r * 0.6, y - r, r * 1.2, r * 2);
      cx.strokeStyle = '#333'; cx.beginPath(); cx.moveTo(x, y - r); cx.quadraticCurveTo(x + r, y - r * 1.6, x + r * 0.4, y - r * 2); cx.stroke();
    }
    // 爆炸
    S.fx = S.fx.filter(f => (f.t += 1 / 60) < 0.6);
    for (const f of S.fx) {
      const r = (2 + f.t * 18) * k, a = 1 - f.t / 0.6;
      cx.fillStyle = `rgba(255,${180 - f.t * 200 | 0},40,${a})`; cx.beginPath(); cx.arc(sx(f.x), sy(f.y), r, 0, 7); cx.fill();
      cx.fillStyle = `rgba(120,110,100,${a * 0.6})`; cx.beginPath(); cx.arc(sx(f.x), sy(f.y) - r * 0.5, r * 1.2, 0, 7); cx.fill();
    }
  }

  // 成品圖：把畫面加上標題與成績
  window.addEventListener('load', () => { if (window.PGBoard) PGBoard.pics.demolish = () => {
    const c = document.createElement('canvas'), w = 720, h = Math.round(w * cv.height / cv.width) + 120, g = c.getContext('2d');
    g.fillStyle = '#1d2733'; g.fillRect(0, 0, w, h); g.drawImage(cv, 0, 120, w, h - 120);
    g.fillStyle = '#ffd98a'; g.font = '900 44px Cubic11,system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('物理拆樓', w / 2, 56);
    g.fillStyle = '#fff'; g.font = '700 30px Cubic11,system-ui,sans-serif';
    g.fillText(rush ? '連解 ' + (window.__dmRush || 0) + ' 棟' : (S && S.res && S.res.pass ? S.res.score + ' 分　' + '★'.repeat(S.res.stars) : '拆樓失敗'), w / 2, 100); return c } });
  menu();
})();
