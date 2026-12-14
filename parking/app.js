/* 騎樓停機車：畫面與操作 */
(function () {
  'use strict';
  const { W, H } = PK, $ = id => document.getElementById(id), cv = $('cv'), cx = cv.getContext('2d');
  const LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch (e) { return d } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
  let mode = 'ru', ru = null, lvN = LS.get('pk.cur', 1), L = null, ps = [], hist = [], moves = 0, cs = 40, ox = 0, oy = 0, drag = null, hint = null, shake = null, done = false;
  const starsOf = () => LS.get('pk.stars', {});
  const unlocked = () => { const s = starsOf(); let n = 1; while (s[n]) n++; return Math.min(n, PK.LEVELS) };
  const cache = {};
  function load() {
    $('msg').style.display = 'flex'; cx.clearRect(0, 0, cv.width, cv.height);
    setTimeout(() => {
      if (mode == 'ru') { const t0 = Date.now(); L = PK.rush(ru.seed, ru.k, ru.k - ru.skip); ru.end += Date.now() - t0 } // 排車時間不算
      else { const k = mode == 'lv' ? 'L' + lvN : 'D' + PK.twDate(); L = cache[k] || (cache[k] = mode == 'lv' ? PK.level(lvN) : PK.daily()) }
      ps = L.ps.map(p => ({ ...p })); hist = []; moves = 0; hint = null; done = false;
      $('msg').style.display = 'none'; $('iT').textContent = mode == 'lv' ? `第 ${lvN} 關` : mode == 'dy' ? `今日 ${PK.twDate().slice(5).replace('-', '/')}` : '';
      if (mode == 'ru') tick();
      $('iMin').textContent = L.n; ui(); fit();
    }, 30);
  }
  function ui() { $('iM').textContent = moves; $('tLv').classList.toggle('on', mode == 'lv'); $('tDy').classList.toggle('on', mode == 'dy'); $('tRu').classList.toggle('on', mode == 'ru'); $('bS').style.display = mode == 'ru' ? '' : 'none'; $('bH').style.display = mode == 'ru' ? 'none' : '' }
  // 限時連解：RUSH_SEC 秒內解幾題＝分數；跳過扣 SKIP_SEC 秒
  let ruT = 0;
  const left = () => Math.max(0, Math.ceil((ru.end - Date.now()) / 1000));
  function tick() {
    if (mode != 'ru' || !ru || ru.over) return; const s = left();
    $('iT').textContent = `⏱ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}　解出 ${ru.k - ru.skip} 題`;
    if (s <= 0) rushOver();
  }
  function startRush() { mode = 'ru'; ru = { seed: Date.now() % 1e9, k: 0, skip: 0, end: Date.now() + PK.RUSH_SEC * 1000, over: false }; clearInterval(ruT); ruT = setInterval(tick, 250); load() }
  function rushOver() {
    ru.over = true; done = true; clearInterval(ruT); const n = ru.k - ru.skip;
    $('wT').textContent = '時間到！'; $('wS').textContent = '🛵 × ' + n; $('wSub').textContent = `${PK.RUSH_SEC / 60} 分鐘停好 ${n} 台`; $('oSub').innerHTML = '';
    $('wNext').style.display = 'none'; $('wAgain').textContent = '再玩一局';
    try { window.PGBoard && PGBoard.submit('parking', n > 0 ? n : null, $('oSub')) } catch (e) { }
    $('ovWin').style.display = 'flex';
  }
  function fit() {
    const r = $('wrap').getBoundingClientRect(), dpr = devicePixelRatio || 1;
    cs = Math.floor(Math.min(r.width / W, r.height / (H + .8))); const w = cs * W, h = cs * (H + .8);
    cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.width = w * dpr; cv.height = h * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ox = 0; oy = cs * .8; draw();
  }
  const COL = { me: '#ff5a4a', bike: ['#4a90d9', '#f2c94c', '#5fb36a', '#b57edc', '#f08aa8', '#e8e8e8'], truck: '#2f7a8c' };
  function rr(x, y, w, h, r) { cx.beginPath(); cx.roundRect(x, y, w, h, r) }
  function draw() {
    const w = cs * W, h = cs * H;
    // 店面招牌與鐵捲門
    cx.fillStyle = '#6b4a35'; cx.fillRect(0, 0, w, oy); cx.fillStyle = '#ffd9a8'; cx.font = `bold ${cs * .32}px sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillText('🏪 阿嬤雜貨店　騎樓', w / 2, oy / 2);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { cx.fillStyle = (x + y) % 2 ? '#d8c4a8' : '#cdb898'; cx.fillRect(ox + x * cs, oy + y * cs, cs, cs) }
    // 停車格（目標）
    cx.strokeStyle = '#fff'; cx.lineWidth = 3; cx.setLineDash([6, 5]); cx.strokeRect(ox + L.goal * cs + 4, oy + 4, cs - 8, cs * 2 - 8); cx.setLineDash([]);
    cx.fillStyle = 'rgba(255,255,255,.7)'; cx.font = `bold ${cs * .45}px sans-serif`; cx.fillText('P', ox + L.goal * cs + cs / 2, oy + cs);
    // 下方是馬路
    cx.fillStyle = '#555'; cx.fillRect(0, oy + h - 2, w, 2);
    ps.forEach((p, i) => {
      let x = ox + p.x * cs, y = oy + p.y * cs;
      if (drag && drag.i == i) { if (p.v) y += drag.off; else x += drag.off }
      if (shake && shake.i == i) { const a = Math.sin(shake.t * 1.3) * 3 * (shake.t / 12); if (p.v) y += a; else x += a }
      const lw = p.v ? cs : cs * p.len, lh = p.v ? cs * p.len : cs;
      if (hint && hint.i == i) { cx.fillStyle = 'rgba(255,230,80,.55)'; rr(x + 1, y + 1, lw - 2, lh - 2, 8); cx.fill() }
      if (p.kind == 'pole') { cx.fillStyle = '#8a8a8a'; cx.beginPath(); cx.arc(x + cs / 2, y + cs / 2, cs * .34, 0, 7); cx.fill(); cx.fillStyle = '#aaa'; cx.beginPath(); cx.arc(x + cs / 2 - 3, y + cs / 2 - 3, cs * .16, 0, 7); cx.fill(); return }
      const c = p.kind == 'me' ? COL.me : p.kind == 'truck' ? COL.truck : COL.bike[i % 6], pad = cs * .14;
      cx.save(); cx.translate(x + lw / 2, y + lh / 2); if (!p.v) cx.rotate(Math.PI / 2);
      const L2 = cs * p.len / 2 - pad, R = cs / 2 - pad;
      cx.fillStyle = '#222'; rr(-R * .38, -L2, R * .76, cs * .3, 5); cx.fill(); rr(-R * .38, L2 - cs * .3, R * .76, cs * .3, 5); cx.fill(); // 輪胎
      cx.fillStyle = c; rr(-R * .8, -L2 + cs * .12, R * 1.6, L2 * 2 - cs * .24, R * .7); cx.fill();
      cx.fillStyle = 'rgba(0,0,0,.35)'; rr(-R * .5, -L2 * .1, R, L2 * .7, R * .4); cx.fill(); // 坐墊
      cx.strokeStyle = '#333'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(-R, -L2 + cs * .28); cx.lineTo(R, -L2 + cs * .28); cx.stroke(); // 龍頭
      if (p.kind == 'truck') { cx.fillStyle = '#c9a36a'; rr(-R * .9, L2 * .1, R * 1.8, L2 * .8, 4); cx.fill() }
      if (p.kind == 'me') { cx.fillStyle = '#fff'; cx.font = `bold ${cs * .3}px sans-serif`; cx.fillText('我', 0, -L2 * .45) }
      cx.restore();
    });
  }
  function anim() { if (shake) { shake.t--; if (shake.t <= 0) shake = null; draw(); requestAnimationFrame(anim) } }
  const at = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - ox) / cs, (e.clientY - r.top - oy) / cs] };
  cv.addEventListener('pointerdown', e => {
    if (done || !L) return; const [fx, fy] = at(e), gx = Math.floor(fx), gy = Math.floor(fy);
    const i = ps.findIndex(p => PK.cells(p).some(([x, y]) => x == gx && y == gy)); if (i < 0 || ps[i].kind == 'pole') return;
    const [lo, hi] = PK.range(ps, i), p = ps[i], cur = p.v ? p.y : p.x;
    drag = { i, s: p.v ? e.clientY : e.clientX, off: 0, min: (lo - cur) * cs, max: (hi - cur) * cs, cur, bumped: false }; cv.setPointerCapture(e.pointerId);
  });
  cv.addEventListener('pointermove', e => {
    if (!drag) return; const p = ps[drag.i], raw = (p.v ? e.clientY : e.clientX) - drag.s;
    drag.off = Math.max(drag.min, Math.min(drag.max, raw));
    if ((raw < drag.min - cs * .25 || raw > drag.max + cs * .25) && !drag.bumped) { drag.bumped = true; navigator.vibrate?.(25); bump(drag.i, raw < drag.min ? -1 : 1) }
    draw();
  });
  // 推到別台車：被頂到的那台晃一下（不會倒，但會晃）
  function bump(i, dir) {
    const p = ps[i], [lo, hi] = PK.range(ps, i), c = (dir < 0 ? lo - 1 : hi + p.len), g = PK.grid(ps, i);
    const j = p.v ? g[c * W + p.x] : g[p.y * W + c]; if (j >= 0) { shake = { i: j, t: 12 }; requestAnimationFrame(anim) }
  }
  const end = () => {
    if (!drag) return; const p = ps[drag.i], to = drag.cur + Math.round(drag.off / cs), i = drag.i; drag = null;
    if (to != (p.v ? p.y : p.x)) { hist.push(ps.map(q => ({ ...q }))); ps[i] = { ...p, [p.v ? 'y' : 'x']: to }; moves++; hint = null; ui(); navigator.vibrate?.(8) }
    draw(); if (PK.won(ps, L.goal)) win();
  };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  function win() {
    if (mode == 'ru') { if (ru.over) return; done = true; ru.k++; navigator.vibrate?.(20); tick(); if (!ru.over) setTimeout(() => { if (mode == 'ru' && !ru.over) load() }, 250); return }
    done = true; const st = PK.stars(moves, L.n);
    $('wS').textContent = '★'.repeat(st) + '☆'.repeat(3 - st);
    $('wSub').textContent = `${moves} 步停好（最少 ${L.n} 步）`;
    $('oSub').innerHTML = '';
    if (mode == 'lv') { const s = starsOf(); s[lvN] = Math.max(s[lvN] || 0, st); LS.set('pk.stars', s); $('wNext').style.display = lvN < PK.LEVELS ? '' : 'none'; $('wT').textContent = lvN < PK.LEVELS ? '停好了！' : '全部停完！' }
    else { $('wNext').style.display = 'none'; $('wT').textContent = '今日停好了！'; const d = LS.get('pk.daily', {}); if (d.date != PK.twDate() || moves < d.m) LS.set('pk.daily', { date: PK.twDate(), m: moves });
      try { window.PGBoard && PGBoard.submitDaily('parking', moves, $('oSub')) } catch (e) { } }
    setTimeout(() => $('ovWin').style.display = 'flex', 350);
  }
  $('wNext').onclick = () => { $('ovWin').style.display = 'none'; lvN++; LS.set('pk.cur', lvN); load() };
  $('wAgain').onclick = () => { $('ovWin').style.display = 'none'; if (mode == 'ru') startRush(); else load() };
  $('bU').onclick = () => { if (!hist.length || done) return; ps = hist.pop(); moves++; hint = null; ui(); draw() }; // 復原也算一步，避免刷步數
  $('bR').onclick = () => { if (L) { ps = L.ps.map(p => ({ ...p })); hist = []; moves = 0; hint = null; done = false; ui(); draw() } };
  $('bH').onclick = () => { if (done) return; const s = PK.solve(ps, L.goal); if (s && s.first) { hint = s.first; draw() } };
  const leave = () => { clearInterval(ruT); if (ru) ru.over = true; $('wAgain').textContent = '再停一次' };
  $('tLv').onclick = () => { leave(); mode = 'lv'; load() }; $('tDy').onclick = () => { leave(); mode = 'dy'; load() }; $('tRu').onclick = () => { leave(); startRush() };
  $('bS').onclick = () => { if (mode != 'ru' || !ru || ru.over || done) return; ru.end -= PK.SKIP_SEC * 1000; ru.k++; ru.skip++; tick(); if (!ru.over) load() };
  $('bLv').onclick = () => {
    const g = $('lvgrid'), s = starsOf(), u = unlocked(); g.innerHTML = '';
    for (let n = 1; n <= PK.LEVELS; n++) { const b = document.createElement('button'); b.innerHTML = `${n}<small>${'★'.repeat(s[n] || 0)}</small>`; b.disabled = n > u; b.onclick = () => { leave(); mode = 'lv'; lvN = n; LS.set('pk.cur', n); $('ovLv').style.display = 'none'; load() }; g.appendChild(b) }
    $('ovLv').style.display = 'flex';
  };
  $('lvX').onclick = () => $('ovLv').style.display = 'none';
  addEventListener('resize', () => L && fit());
  window.__pk = { get ps() { return ps }, get L() { return L }, get moves() { return moves }, get ru() { return ru } }; // 測試用
  if (lvN > unlocked()) lvN = unlocked();
  ui(); $('wT').textContent = '⏱ 限時連解'; $('wS').textContent = '🛵'; $('wSub').textContent = `${PK.RUSH_SEC / 60} 分鐘內停好幾台？越停越難，跳過扣 ${PK.SKIP_SEC} 秒`;
  $('wNext').style.display = 'none'; $('wAgain').textContent = '開始'; $('ovWin').style.display = 'flex';
})();
