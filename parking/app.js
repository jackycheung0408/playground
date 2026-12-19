/* 騎樓停機車：畫面與操作 */
(function () {
  'use strict';
  const { W, H } = PK, $ = id => document.getElementById(id), cv = $('cv'), hx = cv.getContext('2d'), lo = document.createElement('canvas'), lx = lo.getContext('2d'), PS = 3; let cx = lx, post = [];
  const OUT = '#2a2320', FN = '"Cubic11",sans-serif';
  const tx = (str, x, y, font, col) => post.push(() => { hx.font = font; hx.fillStyle = col; hx.textAlign = 'center'; hx.textBaseline = 'middle'; hx.fillText(str, x, y) });
  const LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch (e) { return d } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
  const J = window.PGJuice || { sfx() { }, buzz() { }, pop() { }, shake() { }, float() { } };
  let park = null, stains = [];
  let mode = 'ru', ru = null, lvN = LS.get('pk.cur', 1), L = null, ps = [], hist = [], moves = 0, cs = 40, ox = 0, oy = 0, drag = null, hint = null, shake = null, done = false;
  const starsOf = () => LS.get('pk.stars', {});
  const unlocked = () => { const s = starsOf(); let n = 1; while (s[n]) n++; return Math.min(n, PK.LEVELS) };
  const cache = {};
  function load() {
    $('msg').style.display = 'flex'; cx.clearRect(0, 0, cv.width, cv.height);
    setTimeout(() => {
      if (mode == 'ru') { const t0 = Date.now(); L = PK.rush(ru.seed, ru.k, ru.k - ru.skip); ru.end += Date.now() - t0 } // 排車時間不算
      else { const k = mode == 'lv' ? 'L' + lvN : 'D' + PK.twDate(); L = cache[k] || (cache[k] = mode == 'lv' ? PK.level(lvN) : PK.daily()) }
      ps = L.ps.map(p => ({ ...p })); hist = []; moves = 0; hint = null; done = false; park = null;
      stains = Array.from({ length: 4 }, (_, k) => [((L.n * 7 + k * 13) % 50) / 10, ((L.n * 3 + k * 11) % 70) / 10, .25 + (k % 3) * .12]);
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
    $('iT').innerHTML = `⏱ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}　停好 ${ru.k - ru.skip} 台` + (ru.combo > 1 ? `　<b>🔥×${ru.combo}</b>` : '');
    if (s <= 10 && s > 0 && s != ru.lastTick) { ru.lastTick = s; J.sfx('tick') }
    if (s <= 0) rushOver();
  }
  function startRush() { mode = 'ru'; ru = { seed: Date.now() % 1e9, k: 0, skip: 0, end: Date.now() + PK.RUSH_SEC * 1000, over: false, combo: 0, best: 0, perfect: 0, list: [] }; clearInterval(ruT); ruT = setInterval(tick, 250); load() }
  function rushOver() {
    ru.over = true; done = true; clearInterval(ruT); const n = ru.k - ru.skip; J.sfx('win');
    $('wT').textContent = '時間到！'; $('wS').textContent = '🛵 × ' + n; $('wSub').textContent = `${PK.verdict(n)[0]}・完美 ${ru.perfect} 台・最高連擊 ${ru.best}`; $('oSub').innerHTML = '';
    if (window.PKPic) { const pic = PKPic.draw(n, ru.perfect, ru.best, ru.list); $('pic').src = pic.toDataURL('image/jpeg', .85); $('pic').alt = `今天騎樓停了 ${n} 台`; $('pic').style.display = ''; if (window.PGBoard && PGBoard.pics) PGBoard.pics.parking = () => pic }
    $('wNext').style.display = 'none'; $('wAgain').textContent = '再玩一局';
    try { window.PGBoard && PGBoard.submit('parking', n > 0 ? n : null, $('oSub')) } catch (e) { }
    $('ovWin').style.display = 'flex';
  }
  function fit() {
    const r = $('wrap').getBoundingClientRect(), dpr = devicePixelRatio || 1;
    cs = Math.floor(Math.min(r.width / W, r.height / (H + .8))); const w = cs * W, h = cs * (H + .8);
    cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.width = w * dpr; cv.height = h * dpr; lo.width = Math.ceil(w / PS); lo.height = Math.ceil(h / PS);
    ox = 0; oy = cs * .8; draw();
  }
  const COL = { me: '#ff5a4a', bike: ['#4a90d9', '#f2c94c', '#5fb36a', '#b57edc', '#f08aa8', '#e8e8e8'], truck: '#2f7a8c' };
  function rr(x, y, w, h) { cx.beginPath(); cx.rect(Math.round(x), Math.round(y), w, h) }
  function draw() {
    const w = cs * W, h = cs * H, dpr = devicePixelRatio || 1; post = []; cx.setTransform(1 / PS, 0, 0, 1 / PS, 0, 0); cx.imageSmoothingEnabled = false;
    // 店面招牌與鐵捲門
    cx.fillStyle = '#6b4a35'; cx.fillRect(0, 0, w, oy); tx('阿嬤雜貨店　騎樓', w / 2, oy / 2, `bold ${cs * .32}px ${FN}`, '#ffd9a8'); cx.fillStyle = OUT; cx.fillRect(0, oy - 6, w, 6); cx.fillStyle = '#ffcf6b'; cx.fillRect(0, oy - 3, w, 3);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { cx.fillStyle = (x + y) % 2 ? '#d8c4a8' : '#cdb898'; cx.fillRect(ox + x * cs, oy + y * cs, cs, cs) }
    stains.forEach(([sx, sy, sr]) => { cx.fillStyle = 'rgba(70,50,30,.13)'; cx.fillRect(ox + (sx - sr) * cs, oy + (sy - sr * .6) * cs, sr * 2 * cs, sr * 1.2 * cs) }); // 地上油漬
    // 停車格（目標）
    cx.strokeStyle = '#fff'; cx.lineWidth = 4; cx.setLineDash([9, 7]); cx.strokeRect(ox + L.goal * cs + 4, oy + 4, cs - 8, cs * 2 - 8); cx.setLineDash([]);
    tx('P', ox + L.goal * cs + cs / 2, oy + cs, `bold ${cs * .45}px ${FN}`, 'rgba(255,255,255,.75)');
    // 下方是馬路
    cx.fillStyle = OUT; cx.fillRect(0, oy + h - 3, w, 3);
    ps.forEach((p, i) => {
      let x = ox + p.x * cs, y = oy + p.y * cs;
      const up = drag && drag.i == i; if (up) { if (p.v) y += drag.off; else x += drag.off }
      if (park && p.kind == 'me') y -= park.t * cs * .25;
      if (shake && shake.i == i) { const a = Math.sin(shake.t * 1.3) * 3 * (shake.t / 12); if (p.v) y += a; else x += a }
      const lw = p.v ? cs : cs * p.len, lh = p.v ? cs * p.len : cs;
      if (hint && hint.i == i) { cx.fillStyle = 'rgba(255,230,80,.55)'; rr(x + 1, y + 1, lw - 2, lh - 2); cx.fill() }
      if (p.kind == 'pole') { const q = cs * .34; cx.fillStyle = OUT; cx.fillRect(x + cs / 2 - q - 3, y + cs / 2 - q - 3, q * 2 + 6, q * 2 + 6); cx.fillStyle = '#8a8a8a'; cx.fillRect(x + cs / 2 - q, y + cs / 2 - q, q * 2, q * 2); cx.fillStyle = '#aaa'; cx.fillRect(x + cs / 2 - q, y + cs / 2 - q, q, q); return }
      if (up) { cx.fillStyle = OUT; rr(x + 6, y + 6, lw - 4, lh - 4); cx.fill(); x -= 3; y -= 3 } // 拿起來浮著
      const c = p.kind == 'me' ? COL.me : p.kind == 'truck' ? COL.truck : COL.bike[i % 6], pad = cs * .14;
      cx.save(); cx.translate(x + lw / 2, y + lh / 2); if (!p.v) cx.rotate(Math.PI / 2);
      const L2 = cs * p.len / 2 - pad, R = cs / 2 - pad;
      cx.fillStyle = OUT; rr(-R * .8 - 3, -L2 + cs * .12 - 3, R * 1.6 + 6, L2 * 2 - cs * .24 + 6); cx.fill();
      cx.fillStyle = '#222'; rr(-R * .38, -L2, R * .76, cs * .3); cx.fill(); rr(-R * .38, L2 - cs * .3, R * .76, cs * .3); cx.fill(); // 輪胎
      cx.fillStyle = c; rr(-R * .8, -L2 + cs * .12, R * 1.6, L2 * 2 - cs * .24); cx.fill();
      cx.fillStyle = 'rgba(0,0,0,.35)'; rr(-R * .5, -L2 * .1, R, L2 * .7); cx.fill(); // 坐墊
      cx.fillStyle = '#333'; cx.fillRect(-R, -L2 + cs * .26, R * 2, 5); // 龍頭
      cx.fillStyle = '#fff3b0'; cx.fillRect(-R * .22, -L2 + cs * .1, R * .44, R * .3); // 車燈
      cx.fillStyle = '#333'; cx.fillRect(-R * 1.15, -L2 + cs * .12, R * .2, R * .2); cx.fillRect(R * .95, -L2 + cs * .12, R * .2, R * .2); // 後照鏡
      cx.fillStyle = '#f4f4f4'; cx.fillRect(-R * .3, L2 - cs * .2, R * .6, cs * .08); // 車牌
      if (p.kind == 'truck') { cx.fillStyle = '#c9a36a'; rr(-R * .9, L2 * .1, R * 1.8, L2 * .8); cx.fill() }
      cx.restore();
      if (p.kind == 'me') { const ccx = x + lw / 2, ccy = y + lh / 2, L3 = cs * p.len / 2 - pad; const ox2 = p.v ? ccx : ccx + L3 * .45, oy2 = p.v ? ccy - L3 * .45 : ccy; tx('我', ox2, oy2, `bold ${cs * .3}px ${FN}`, '#fff') }
    });
    if (park) { cx.strokeStyle = `rgba(255,216,74,${1 - park.t})`; cx.lineWidth = 6; const q = cs * (.6 + park.t * .9); cx.strokeRect(ox + L.goal * cs + cs / 2 - q, oy + cs - q, q * 2, q * 2) }
    hx.setTransform(1, 0, 0, 1, 0, 0); hx.imageSmoothingEnabled = false; hx.clearRect(0, 0, cv.width, cv.height); hx.drawImage(lo, 0, 0, lo.width, lo.height, 0, 0, lo.width * PS * dpr, lo.height * PS * dpr);
    hx.setTransform(dpr, 0, 0, dpr, 0, 0); for (const f of post) f(); hx.setTransform(1, 0, 0, 1, 0, 0);
  }
  function parkAnim(cb) { const t0 = performance.now(); park = { t: 0 }; (function f(now) { park.t = Math.min(1, (now - t0) / 420); draw(); if (park.t < 1) requestAnimationFrame(f); else { park = null; cb() } })(t0) }
  function anim() { if (shake) { shake.t--; if (shake.t <= 0) shake = null; draw(); requestAnimationFrame(anim) } }
  const at = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - ox) / cs, (e.clientY - r.top - oy) / cs] };
  cv.addEventListener('pointerdown', e => {
    if (done || !L) return; const [fx, fy] = at(e), gx = Math.floor(fx), gy = Math.floor(fy);
    const i = ps.findIndex(p => PK.cells(p).some(([x, y]) => x == gx && y == gy)); if (i < 0 || ps[i].kind == 'pole') return;
    const [lo, hi] = PK.range(ps, i), p = ps[i], cur = p.v ? p.y : p.x;
    drag = { i, s: p.v ? e.clientY : e.clientX, off: 0, min: (lo - cur) * cs, max: (hi - cur) * cs, cur, bumped: false }; cv.setPointerCapture(e.pointerId); J.sfx('tap'); draw();
  });
  cv.addEventListener('pointermove', e => {
    if (!drag) return; const p = ps[drag.i], raw = (p.v ? e.clientY : e.clientX) - drag.s;
    drag.off = Math.max(drag.min, Math.min(drag.max, raw));
    if ((raw < drag.min - cs * .25 || raw > drag.max + cs * .25) && !drag.bumped) { drag.bumped = true; J.tone && J.tone(160, .08, 'square', .08); J.buzz(25); bump(drag.i, raw < drag.min ? -1 : 1) }
    draw();
  });
  // 推到別台車：被頂到的那台晃一下（不會倒，但會晃）
  function bump(i, dir) {
    const p = ps[i], [lo, hi] = PK.range(ps, i), c = (dir < 0 ? lo - 1 : hi + p.len), g = PK.grid(ps, i);
    const j = p.v ? g[c * W + p.x] : g[p.y * W + c]; if (j >= 0) { shake = { i: j, t: 12 }; requestAnimationFrame(anim) }
  }
  const end = () => {
    if (!drag) return; const p = ps[drag.i], to = drag.cur + Math.round(drag.off / cs), i = drag.i; drag = null;
    if (to != (p.v ? p.y : p.x)) { hist.push(ps.map(q => ({ ...q }))); ps[i] = { ...p, [p.v ? 'y' : 'x']: to }; moves++; hint = null; ui(); J.sfx('put') }
    draw(); if (PK.won(ps, L.goal)) win();
  };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  function win() {
    if (mode == 'ru') {
      if (ru.over) return; done = true; ru.k++; const per = moves <= L.n, nn = ru.k - ru.skip; let add = 0;
      if (per) { ru.perfect++; ru.combo++; ru.best = Math.max(ru.best, ru.combo); add += PK.PERFECT_SEC } else ru.combo = 0;
      if (nn % PK.BONUS_EVERY == 0) add += PK.BONUS_SEC;
      ru.end += add * 1000; ru.list.push({ c: COL.bike[(ru.k * 3) % 6], p: per });
      J.sfx(per ? 'coin' : 'good'); J.float(cv, per ? `完美！+${add}秒` : add ? `+1 台　+${add}秒` : '+1 台', per ? '#ffd84a' : '#fff6ea'); J.pop($('iT'));
      tick(); parkAnim(() => { if (mode == 'ru' && !ru.over) load() }); return
    }
    done = true; const st = PK.stars(moves, L.n); J.sfx(st == 3 ? 'win' : 'good'); parkAnim(() => { });
    $('wS').textContent = '★'.repeat(st) + '☆'.repeat(3 - st);
    $('wSub').textContent = `${moves} 步停好（最少 ${L.n} 步）`;
    $('oSub').innerHTML = '';
    if (mode == 'lv') { const s = starsOf(); s[lvN] = Math.max(s[lvN] || 0, st); LS.set('pk.stars', s); $('wNext').style.display = lvN < PK.LEVELS ? '' : 'none'; $('wT').textContent = lvN < PK.LEVELS ? '停好了！' : '全部停完！' }
    else { $('wNext').style.display = 'none'; $('wT').textContent = '今日停好了！'; const d = LS.get('pk.daily', {}); if (d.date != PK.twDate() || moves < d.m) LS.set('pk.daily', { date: PK.twDate(), m: moves });
      try { window.PGBoard && PGBoard.submitDaily('parking', moves, $('oSub')) } catch (e) { } }
    setTimeout(() => $('ovWin').style.display = 'flex', 350);
  }
  $('wNext').onclick = () => { $('ovWin').style.display = 'none'; $('pic').style.display = 'none'; lvN++; LS.set('pk.cur', lvN); load() };
  $('wAgain').onclick = () => { $('ovWin').style.display = 'none'; $('pic').style.display = 'none'; if (mode == 'ru') startRush(); else load() };
  $('bU').onclick = () => { if (!hist.length || done) return; ps = hist.pop(); moves++; hint = null; ui(); draw() }; // 復原也算一步，避免刷步數
  $('bR').onclick = () => { if (L) { ps = L.ps.map(p => ({ ...p })); hist = []; moves = 0; hint = null; done = false; ui(); draw() } };
  $('bH').onclick = () => { if (done) return; J.sfx('tap'); const s = PK.solve(ps, L.goal); if (s && s.first) { hint = s.first; draw() } };
  const leave = () => { clearInterval(ruT); if (ru) ru.over = true; $('wAgain').textContent = '再停一次' };
  $('tLv').onclick = () => { leave(); mode = 'lv'; load() }; $('tDy').onclick = () => { leave(); mode = 'dy'; load() }; $('tRu').onclick = () => { leave(); startRush() };
  $('bS').onclick = () => { if (mode != 'ru' || !ru || ru.over || done) return; ru.end -= PK.SKIP_SEC * 1000; ru.k++; ru.skip++; ru.combo = 0; J.sfx('bad'); J.shake($('iT')); tick(); if (!ru.over) load() };
  $('bLv').onclick = () => {
    const g = $('lvgrid'), s = starsOf(), u = unlocked(); g.innerHTML = '';
    for (let n = 1; n <= PK.LEVELS; n++) { const b = document.createElement('button'); b.innerHTML = `${n}<small>${'★'.repeat(s[n] || 0)}</small>`; b.disabled = n > u; b.onclick = () => { leave(); mode = 'lv'; lvN = n; LS.set('pk.cur', n); $('ovLv').style.display = 'none'; load() }; g.appendChild(b) }
    $('ovLv').style.display = 'flex';
  };
  $('lvX').onclick = () => $('ovLv').style.display = 'none';
  addEventListener('resize', () => L && fit());
  window.__pk = { get ps() { return ps }, get L() { return L }, get moves() { return moves }, get ru() { return ru } }; // 測試用
  if (lvN > unlocked()) lvN = unlocked();
  if (window.PGJuice) $('bLv').before(PGJuice.muteButton());
  ui(); $('wT').textContent = '⏱ 限時連解'; $('wS').textContent = '🛵'; $('wSub').textContent = `${PK.RUSH_SEC / 60} 分鐘內停好幾台？越停越難，最少步停好＝完美 +${PK.PERFECT_SEC} 秒，每 ${PK.BONUS_EVERY} 台再 +${PK.BONUS_SEC} 秒；跳過扣 ${PK.SKIP_SEC} 秒`;
  $('wNext').style.display = 'none'; $('wAgain').textContent = '開始'; $('ovWin').style.display = 'flex';
  // 切到背景的時間不算（回來時把計時起點往後挪）
  let awayAt = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { awayAt = Date.now(); return } if (!awayAt) return; const d = Date.now() - awayAt; awayAt = 0; if (ru && !ru.over) ru.end += d });
})();
