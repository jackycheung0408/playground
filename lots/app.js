/* 抽籤機畫面。結果在按下去的當下就決定好，四種動畫只負責演出。 */
(function () {
  'use strict';
  const L = LOTS, J = PGJuice, $ = s => document.querySelector(s), INK = '#2a2320', TAU = Math.PI * 2;
  const COL = ['#d8432f', '#f2a33a', '#3f9d6d', '#3b7fc4', '#8d5cc0', '#e27aa0'];
  const MODES = { stick: ['籤筒', '按住搖一搖'], wheel: ['轉盤', '轉！'], slip: ['紙條', '抽一張'], gacha: ['扭蛋', '轉一顆'] };
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v } catch (e) { return d } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} };
  const u32 = () => crypto.getRandomValues(new Uint32Array(1))[0], rnd = n => L.rnd(n, u32);
  document.querySelectorAll('.mute').forEach(e => e.append(J.muteButton()));

  let lists = get('lots.lists', []); if (!Array.isArray(lists)) lists = [];
  lists = lists.filter(l => l && typeof l.text === 'string').map(l => ({ id: l.id, name: String(l.name || ''), text: l.text, drawn: Array.isArray(l.drawn) ? l.drawn : [] }));
  let cur = null, items = [], mode = MODES[get('lots.mode')] ? get('lots.mode') : 'stick', norep = get('lots.norep', true) !== false;
  const save = () => put('lots.lists', lists), label = l => l.name || L.autoName(L.parse(l.text).items);

  /* ---------- 名單 ---------- */
  function showEdit(l) {
    cur = l || null; $('#game').hidden = true; $('#edit').hidden = false; phase = 'off'; disarm();
    $('#text').value = l ? l.text : ''; $('#name').value = l ? l.name : ''; $('#del').hidden = !l;
    const box = $('#saved'); box.replaceChildren(); $('#savedBox').hidden = !lists.length;
    lists.forEach(x => { const b = document.createElement('button'), s = document.createElement('small'); b.type = 'button'; s.textContent = '（' + L.parse(x.text).items.length + '）'; b.append(label(x), s); b.onclick = () => { J.sfx('tap'); play(x) }; box.append(b) });
    if (l) { const b = document.createElement('button'); b.type = 'button'; b.textContent = '＋ 新名單'; b.onclick = () => { showEdit(); $('#text').focus() }; box.append(b) }
    count(); scrollTo(0, 0);
  }
  function count() {
    const p = L.parse($('#text').value), c = $('#count'), n = p.items.length; c.className = p.over ? 'bad' : '';
    c.textContent = p.over ? `最多 ${L.MAX} 個，後面 ${p.over} 個不會放進去` : n > 1 ? `共 ${n} 個` : n ? '再加一個就能抽' : '可整串貼上，逗號頓號會自動分開';
    $('#start').disabled = n < 2;
  }
  let armT = 0; const disarm = () => { clearTimeout(armT); armT = 0; $('#del').textContent = '刪除' };
  $('#text').oninput = count;
  $('#del').onclick = () => { if (!armT) { $('#del').textContent = '確定刪除？'; armT = setTimeout(disarm, 3000); return } lists = lists.filter(x => x !== cur); save(); showEdit() };
  $('#start').onclick = () => {
    const text = $('#text').value, name = $('#name').value.trim();
    if (!cur) { cur = { id: Date.now(), name, text, drawn: [] }; lists.unshift(cur) }
    else { if (L.parse(cur.text).items.join('\n') !== L.parse(text).items.join('\n')) cur.drawn = []; cur.text = text; cur.name = name }   // 名單內容改了就重新算
    save(); J.sfx('put'); play(cur);
  };

  /* ---------- 抽 ---------- */
  let phase = 'off', t0 = 0, win = -1, snap = [], energy = 0, held = false, rot = 0, r0 = 0, r1 = 0, lastK = -1, lastT = 0, ballCol = 0, doneAt = 0;
  const left = () => L.pool(items.length, cur.drawn, norep), idle = () => phase === 'idle' || phase === 'done';
  function play(l) {
    cur = l; items = L.parse(l.text).items; l.drawn = l.drawn.filter(i => Number.isInteger(i) && i >= 0 && i < items.length);
    if (items.length < 2) return showEdit(l);
    $('#edit').hidden = true; $('#game').hidden = false; $('#title').textContent = label(l); $('#norep').checked = norep;
    try { document.fonts.load('20px Cubic11', items.join('') + '籤抽籤機') } catch (e) {}
    rest(); size(); requestAnimationFrame(frame);
  }
  function rest() { phase = 'idle'; win = -1; snap = left(); if (!snap.length) snap = items.map((_, i) => i); $('#res').hidden = true; rot = 0; ui() }
  function ui() {
    const n = left().length, on = idle();
    document.querySelectorAll('#modes button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.m === mode); b.disabled = !on });
    $('#go').textContent = phase === 'wait' ? '打開紙條' : phase === 'shake' ? '放開就掉籤' : !on ? '…' : !n ? '全部放回，重新抽' : phase === 'done' ? '再抽一次' : MODES[mode][1];
    $('#hint').textContent = !on || phase === 'done' || mode === 'wheel' ? '' : !n ? '全部抽完了' : (mode === 'stick' ? '按住圖搖，' : '點圖就抽，') + (norep ? `還有 ${n} 個` : `共 ${n} 個`);
    $('#share').hidden = phase !== 'done'; $('#reset').disabled = !on || !norep || !cur.drawn.length; $('#norep').disabled = $('#back').disabled = !on;
    $('#motion').hidden = !(mode === 'stick' && window.DeviceMotionEvent && matchMedia('(pointer:coarse)').matches); $('#motion').textContent = '搖手機：' + (motion ? '開' : '關');
    const o = $('#out'); o.replaceChildren();
    if (norep && cur.drawn.length) { o.append('抽過'); cur.drawn.slice().reverse().forEach(i => { const s = document.createElement('span'); s.textContent = items[i]; o.append(s) }) }
  }
  Object.keys(MODES).forEach(m => { const b = document.createElement('button'); b.type = 'button'; b.dataset.m = m; b.textContent = MODES[m][0]; b.onclick = () => { if (!idle()) return; mode = m; put('lots.mode', m); J.sfx('tap'); rest() }; $('#modes').append(b) });
  $('#norep').onchange = e => { norep = e.target.checked; put('lots.norep', norep); rest() };
  $('#reset').onclick = () => { cur.drawn = []; save(); J.sfx('put'); rest() };
  $('#back').onclick = () => showEdit(cur);

  function begin() {
    if (!idle()) return false;
    if (!left().length) { cur.drawn = []; save(); J.sfx('put'); rest(); return false }
    snap = left(); win = snap[rnd(snap.length)]; $('#res').hidden = true; t0 = performance.now(); lastK = -1; ballCol = rnd(COL.length); return true;
  }
  function start(h) {
    if (!begin()) return;
    if (mode === 'stick') { phase = 'shake'; energy = 0; held = h }
    else { phase = 'run'; if (mode === 'wheel') { const k = snap.indexOf(win); r0 = rot % TAU; r1 = L.wheelTo(k, snap.length, 6, rnd(801) / 1000 - .4) } else J.sfx('put') }
    ui();
  }
  function finish() {
    phase = 'done'; doneAt = performance.now(); if (norep) { cur.drawn.push(win); save() }
    const w = $('#who'), n = [...items[win]].length; w.textContent = items[win]; w.style.fontSize = (n <= 4 ? 52 : n <= 8 ? 36 : n <= 16 ? 26 : 20) + 'px';
    $('#nth').textContent = norep ? `第 ${cur.drawn.length} 個抽中` : '抽中了'; $('#res').hidden = false; J.pop(w); J.sfx('win'); ui();
  }
  // 按鈕和圖都能抽。圖在剛開獎 0.8 秒內不理（免得連點又抽掉一個），全部抽完也只有按鈕能放回
  const go = $('#go'), stage = $('#stage'); let ptr = false;
  const off = el => el === stage && (!left().length && idle() || phase === 'done' && performance.now() - doneAt < 800);
  [go, stage].forEach(el => {
    el.addEventListener('pointerdown', () => { if (off(el) || mode !== 'stick' || !idle() || !left().length) return; ptr = true; try { J.ctx() } catch (e) {} start(true) });
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.onclick = () => { if (ptr || off(el)) return; if (phase === 'wait') { phase = 'open'; t0 = performance.now(); J.sfx('tap'); ui(); return } start(false) };
  });
  const up = () => { held = false; setTimeout(() => { ptr = false }, 60) };
  addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', up);

  /* 搖手機：iOS 要點按鈕授權；不給就維持按住搖 */
  let motion = false, ax = null;
  function onMotion(e) {
    const a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
    const v = [a.x, a.y, a.z], d = ax ? Math.hypot(v[0] - ax[0], v[1] - ax[1], v[2] - ax[2]) : 0; ax = v;
    if (d > 13 && mode === 'stick' && !$('#game').hidden && left().length && (phase === 'idle' || phase === 'done' && performance.now() - doneAt > 2500)) start(false);
  }
  $('#motion').onclick = async () => {
    if (motion) { motion = false; removeEventListener('devicemotion', onMotion); ui(); return }
    let ok = true; try { if (DeviceMotionEvent.requestPermission) ok = await DeviceMotionEvent.requestPermission() === 'granted' } catch (e) { ok = false }
    motion = ok; if (ok) addEventListener('devicemotion', onMotion); ui(); if (!ok) $('#hint').textContent = '手機沒開放搖動，按住下面的鈕也能搖';
  };

  /* ---------- 畫面：先畫在 1/3 大小的畫布再放大，自然有像素感；字另外畫清楚 ---------- */
  const cv = $('#cv'), X = cv.getContext('2d'), lo = document.createElement('canvas'), g = lo.getContext('2d'), Q = 3; let W = 0, H = 0;
  function size() { const r = $('#stage').getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1); W = cv.clientWidth || r.width; H = cv.clientHeight || r.height; cv.width = W * d; cv.height = H * d; X.setTransform(d, 0, 0, d, 0, 0); lo.width = Math.ceil(W / Q); lo.height = Math.ceil(H / Q) }
  addEventListener('resize', () => { if (phase !== 'off') size() });
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)) };
  const B = (x, y, w, h, c) => { R(x - 1, y - 1, w + 2, h + 2, INK); R(x, y, w, h, c) };
  const disc = (x, y, r, c) => { g.fillStyle = c; for (let i = -r; i <= r; i++) { const k = Math.round(Math.sqrt(r * r + r * .6 - i * i)); if (k > 0) g.fillRect(Math.round(x - k), Math.round(y + i), k * 2, 1) } };
  const T = (s, x, y, px, c) => { X.font = PGFont.css(px); X.fillStyle = c; X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillText(s, x * Q, y * Q) };
  const clamp = v => Math.max(0, Math.min(1, v)), ease = v => 1 - Math.pow(1 - v, 3);
  let txt = [];

  function drawStick(now) {
    const w = lo.width, h = lo.height, k = Math.min(1.25, h / 95), tw = Math.round(34 * k), th = Math.round(42 * k), by = Math.round(h * .5 + th * .62), a = (now - t0) / 1000;
    const sh = phase === 'shake' ? Math.sin(now / 38) * 4 : 0, dy = phase === 'shake' ? Math.abs(Math.cos(now / 38)) * -3 : 0, x = w / 2 + sh, y = by + dy;
    R(w / 2 - tw * .8, by + 1, tw * 1.6, 3, '#0f2620');
    for (let i = 0; i < 9; i++) { const sx = x - tw / 2 + 2 + i * (tw - 7) / 8, up = (14 + (i * 7) % 9) * k + (phase === 'shake' ? Math.sin(now / 45 + i * 2) * 4 : 0); B(sx, y - th - up, 3, up + 6, i % 2 ? '#e9c48a' : '#d9ab66'); R(sx, y - th - up, 3, 3, '#d8432f') }
    B(x - tw / 2, y - th, tw, th, '#b8322a'); R(x - tw / 2, y - th, 4, th, '#d8584a'); R(x + tw / 2 - 5, y - th, 5, th, '#8a211c'); R(x - tw / 2, y - th + 3, tw, 3, '#ffd34a'); R(x - tw / 2, y - 6, tw, 3, '#ffd34a');
    txt.push(['籤', x, y - th / 2, 40 * k, '#ffd34a']);
    if (phase === 'run' || phase === 'done') {   // 掉出來的那支
      const u = phase === 'done' ? 1 : clamp(a / .8), fx = w / 2 + u * tw * .92, fy = by - th - 14 * k - Math.sin(Math.min(1, u * 1.15) * Math.PI) * 22 * k + u * u * (th + 14 * k), ln = 30 * k;
      g.save(); g.translate(Math.round(fx), Math.round(Math.min(fy, by - 1))); g.rotate(u * Math.PI / 2 * 3); g.fillStyle = INK; g.fillRect(-3, -ln / 2 - 1, 6, ln + 2); g.fillStyle = '#e9c48a'; g.fillRect(-2, -ln / 2, 4, ln); g.fillStyle = '#d8432f'; g.fillRect(-2, -ln / 2, 4, 4); g.restore();
    }
  }
  function drawWheel() {
    const n = snap.length, cx = lo.width / 2, cy = lo.height / 2 + 2, r = Math.floor(Math.min(lo.width, lo.height) / 2 - 7);
    disc(cx + 1, cy + 2, r + 3, '#0f2620'); disc(cx, cy, r + 2, INK);
    for (let i = 0; i < n; i++) { const a = rot - Math.PI / 2 + i / n * TAU; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a, a + TAU / n + .01); g.fillStyle = COL[n % COL.length === 1 && i === n - 1 ? 2 : i % COL.length]; g.fill() }
    const byNo = n > 24, px = Math.max(9, Math.min(byNo ? 13 : 20, TAU * r * Q * .8 / n * .85)), step = n > 60 ? 2 : 1; X.font = PGFont.css(px);
    for (let i = 0; i < n; i += step) {
      let s = byNo ? String(snap[i] + 1) : items[snap[i]]; if (!byNo) { const m = r * Q * .66; if (X.measureText(s).width > m) { let c = [...s]; while (c.length > 1 && X.measureText(c.join('') + '…').width > m) c.pop(); s = c.join('') + '…' } }
      txt.push([s, cx, cy, px, '#fff', rot - Math.PI / 2 + (i + .5) / n * TAU, r * Q - 8]);
    }
    disc(cx, cy, 6, INK); disc(cx, cy, 4, '#ffd34a');
    for (let i = 0; i < 9; i++) R(cx - 5 + i / 2, cy - r - 6 + i, 10 - i, 1, INK); for (let i = 0; i < 6; i++) R(cx - 3 + i / 2, cy - r - 5 + i, 6 - i, 1, '#fffaf3');
  }
  function drawSlip(now) {
    const w = lo.width, h = lo.height, k = Math.min(1.2, h / 100), bw = Math.round(56 * k), bh = Math.round(36 * k), a = (now - t0) / 1000, run = phase === 'run', by = Math.round(h * .5 + bh * .85), x = w / 2 + (run && a < .7 ? Math.sin(now / 35) * 3 : 0);
    R(w / 2 - bw * .65, by + 1, bw * 1.3, 3, '#0f2620');
    B(x - bw / 2, by - bh - 8, bw, 9, '#8a5a34'); R(x - bw / 4 - 2, by - bh - 6, bw / 2 + 4, 5, '#3a2416');
    const u = phase === 'wait' || phase === 'open' || phase === 'done' ? 1 : run ? ease(clamp((a - .7) / .5)) : 0, o = phase === 'open' ? clamp(a / .3) : phase === 'done' ? 1 : 0;
    if (u > 0) { const pw = (18 + o * 34) * k, ph = 16 * k, py = by - bh - 4 - u * 28 * k; g.save(); g.beginPath(); g.rect(0, 0, w, by - bh - 3); g.clip(); B(w / 2 - pw / 2, py, pw, ph, '#fffaf3'); R(w / 2 - pw / 2, py + ph - 3, pw, 3, '#e4d8c6'); if (!o) R(w / 2 - 1, py, 1, ph, '#cbbba4'); g.restore(); if (phase === 'wait') txt.push(['?', w / 2, py + ph / 2, 30 * k, '#d8432f']) }
    B(x - bw / 2, by - bh, bw, bh, '#c98a4b'); R(x - bw / 2, by - bh, bw, 3, '#e0a869'); R(x + bw / 2 - 5, by - bh, 5, bh, '#a86e36'); B(x - 12 * k, by - bh * .72, 24 * k, 16 * k, '#fffaf3'); txt.push(['抽', x, by - bh * .72 + 8 * k, 32 * k, '#d8432f']);
  }
  function drawGacha(now) {
    const w = lo.width, h = lo.height, k = Math.min(1.25, h / 92), bw = Math.round(48 * k), gh = Math.round(36 * k), ph = Math.round(32 * k), x = w / 2, ty = Math.round((h - gh - ph) / 2) - 2, by = ty + gh + ph, a = (now - t0) / 1000, run = phase === 'run';
    R(x - bw * .65, by + 1, bw * 1.3, 3, '#0f2620'); B(x - bw / 2 + 4, ty - 4, bw - 8, 5, '#d8432f'); B(x - bw / 2, ty, bw, gh, '#bfe3ea');
    const jit = run && a < .9; for (let i = 0; i < 13; i++) { const row = i < 5 ? 0 : i < 9 ? 1 : 2, c = row === 0 ? i : row === 1 ? i - 5 + .5 : i - 9 + (row === 2 ? .2 : 0), r = Math.round(4 * k), bx = x - bw / 2 + 6 * k + c * 9 * k, yy = ty + gh - r - 1 - row * 8 * k + (jit ? Math.sin(now / 40 + i * 3) * 2 : 0); disc(bx, yy, r + 1, INK); disc(bx, yy, r, COL[i % 6]); g.fillStyle = '#fff'; g.fillRect(Math.round(bx - r + 1), Math.round(yy), r * 2 - 2, 1) }
    R(x - bw / 2 + 3, ty + 3, 2, gh - 10, '#fff');
    B(x - bw / 2, ty + gh, bw, ph, '#d8432f'); R(x - bw / 2, ty + gh, bw, 3, '#f07a62'); B(x + 2 * k, by - 15 * k, 18 * k, 13 * k, '#3a1512');
    const kx = x - 11 * k, ky = ty + gh + ph / 2; disc(kx, ky, Math.round(9 * k), INK); disc(kx, ky, Math.round(8 * k), '#fffaf3'); g.save(); g.translate(Math.round(kx), Math.round(ky)); g.rotate(run ? ease(clamp(a / .9)) * TAU : 0); g.fillStyle = '#8d8178'; g.fillRect(-7 * k, -2, 14 * k, 4); g.restore();
    if (run && a > .9 || phase === 'done') { const u = phase === 'done' ? 1 : clamp((a - .9) / .8), r = Math.round((5 + u * 9) * k), cx2 = x + 11 * k + u * 12 * k, cy2 = by - 8 * k - Math.abs(Math.sin(u * TAU)) * 9 * (1 - u) * k - u * 4 * k; disc(cx2, cy2, r + 1, INK); disc(cx2, cy2, r, '#fffaf3'); g.save(); g.beginPath(); g.rect(0, cy2, w, h); g.clip(); disc(cx2, cy2, r, COL[ballCol]); g.restore(); R(cx2 - r, cy2, r * 2, 1, INK) }
  }
  const DRAW = { stick: drawStick, wheel: drawWheel, slip: drawSlip, gacha: drawGacha };
  function step(now) {
    const a = (now - t0) / 1000, f = calm ? .2 : 1;
    if (phase === 'shake') { energy += Math.min(100, now - lastT); if (Math.floor(energy / 110) !== lastK) { lastK = Math.floor(energy / 110); J.tone(520 + lastK % 3 * 90, .03, 'square', .035); if (lastK % 2) J.buzz(6) } if (!held && energy > 900 * f || energy > 2600) { phase = 'run'; t0 = now; J.sfx('put'); ui() } }
    else if (phase === 'run') {
      if (mode === 'stick') { if (a > .95) finish() }
      else if (mode === 'wheel') { const u = clamp(a / (4 * f)); rot = r0 + (r1 - r0) * (1 - Math.pow(1 - u, 3.4)); const k = L.wheelAt(rot, snap.length); if (k !== lastK) { lastK = k; J.sfx('tick') } if (a > 4 * f + .45) finish() }
      else if (mode === 'slip') { if (a > 1.25) { phase = 'wait'; ui() } }
      else if (a > 1.95) finish();
    } else if (phase === 'open' && a > .35) finish();
  }
  function frame(now) {
    if (phase === 'off') return; if (!W || Math.abs(cv.clientHeight - H) > 1 || Math.abs(cv.clientWidth - W) > 1) size();
    step(now); lastT = now; txt = []; g.clearRect(0, 0, lo.width, lo.height); DRAW[mode](now);
    X.clearRect(0, 0, W, H); X.imageSmoothingEnabled = false; X.drawImage(lo, 0, 0, lo.width * Q, lo.height * Q);
    txt.forEach(([s, x, y, px, c, r, d]) => { if (r == null) return T(s, x, y, px, c); X.save(); X.translate(x * Q, y * Q); X.rotate(r); X.font = PGFont.css(px); X.textAlign = 'right'; X.textBaseline = 'middle'; X.fillStyle = c; X.fillText(s, d, 0); X.restore() });
    if (mode === 'wheel') { const x = lo.width / 2 * Q, y = (lo.height / 2 + 2) * Q; X.fillStyle = INK; X.fillRect(x - 14, y - 14, 28, 28); X.fillStyle = '#ffd34a'; X.fillRect(x - 9, y - 9, 18, 18) }
    requestAnimationFrame(frame);
  }

  /* ---------- 分享：只放抽中的，不放整份名單 ---------- */
  function picture(name) {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1080; c.height = 1350; x.textAlign = 'center'; x.textBaseline = 'middle';
    const t = (s, y, px, col, al, X0) => { x.font = PGFont.css(px); x.fillStyle = col; x.textAlign = al || 'center'; x.fillText(s, X0 || 540, y) };
    x.fillStyle = '#1f4a40'; x.fillRect(0, 0, 1080, 1350); t('抽籤結果', 130, 92, '#ffd34a');
    x.fillStyle = INK; x.fillRect(92, 252, 928, 768); x.fillRect(72, 232, 928, 768); x.fillStyle = '#fffaf3'; x.fillRect(80, 240, 912, 752); x.fillStyle = '#d8432f'; x.fillRect(80, 240, 912, 28);
    t('抽中的是', 350, 60, '#6b5d54');
    let px = 220, ls; do { px -= 10; x.font = PGFont.css(px); ls = L.wrap(name, 820, s => x.measureText(s).width) } while (px > 70 && (ls.length * px * 1.2 > 540 || ls.length > 1 && [...name].length <= 6));
    ls.forEach((s, i) => t(s, 670 + (i - (ls.length - 1) / 2) * px * 1.2, px, '#d8432f'));
    t('換你來抽', 1160, 60, '#fffaf3', 'left', 80); t('playgroundtw.com/lots', 1245, 44, '#cfe3d6', 'left', 80);
    const q = window.PGShare && PGShare.qr('https://playgroundtw.com/lots/'); if (q) { const s = 5, z = (q.length + 8) * s, qx = 1000 - z, qy = 1300 - z; x.fillStyle = '#fff'; x.fillRect(qx, qy, z, z); x.fillStyle = '#000'; q.forEach((r, i) => r.forEach((v, j) => { if (v) x.fillRect(qx + (j + 4) * s, qy + (i + 4) * s, s, s) })) }
    return c;
  }
  $('#share').onclick = () => { if (phase !== 'done' || !window.PGShare) return; const n = items[win]; picture(n).toBlob(blob => PGShare.send({ text: `抽籤結果：${n}`, url: 'https://playgroundtw.com/lots/', blob, file: '抽籤結果' }), 'image/png'); try { window.goatcounter && goatcounter.count({ path: 'share-lots', event: true }) } catch (e) {} };

  showEdit();
  window.__lots = { get phase() { return phase }, get win() { return win }, get items() { return items }, picture, at: () => snap[L.wheelAt(rot, snap.length)] };   // 測試用
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
