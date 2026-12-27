(function () {
  'use strict';
  const C = window.PALM, T = window.PALM_TEXT, $ = s => document.querySelector(s), URL_ = 'https://playgroundtw.com/palm/';
  const count = p => { try { window.goatcounter && goatcounter.count({ path: p, event: true }) } catch (e) {} };
  const STEPS = ['base', 'life', 'head', 'heart', 'fate'];
  const cv = $('#pad'), x = cv.getContext('2d');
  let hand = 'left', photo = null, step = 0, base = null, lines = {}, stroke = null, drag = null, pointer = null, result = null;

  const show = id => { for (const s of ['start', 'edit', 'result']) $('#' + s).hidden = s !== id; scrollTo(0, 0) };

  /* ---------- 手形插圖（示意圖與分享圖共用） ---------- */
  const FINGERS = [[.29, .88, .33, 1.6, .2], [.07, .9, .07, 1.74, .21], [-.15, .88, -.17, 1.63, .2], [-.34, .8, -.42, 1.36, .17], [.27, .22, .72, .74, .25]];
  function drawHand(g, cx, wy, k, s, lineList, lw) {
    const P = q => [cx + s * q[0] * k, wy - q[1] * k];
    g.lineCap = g.lineJoin = 'round';
    for (const [color, extra] of [['#8d7a68', lw * .7], ['#e9d9c6', 0]]) {
      g.strokeStyle = g.fillStyle = color;
      for (const [ax, ay, bx, by, w] of FINGERS) { g.lineWidth = w * k + extra; g.beginPath(); g.moveTo(...P([ax, ay])); g.lineTo(...P([bx, by])); g.stroke() }
      g.lineWidth = extra || 1; g.beginPath();
      [[-.3, -.14], [-.44, .3], [-.43, .88], [.38, .92], [.45, .55], [.45, .2], [.3, -.14]].forEach((q, i) => i ? g.lineTo(...P(q)) : g.moveTo(...P(q)));
      g.closePath(); g.fill(); g.stroke();
    }
    for (const l of lineList) {
      g.strokeStyle = l.color; g.lineWidth = l.w || lw; g.beginPath();
      l.pts.forEach((q, i) => i ? g.lineTo(...P(q)) : g.moveTo(...P(q))); g.stroke();
    }
  }
  function guide() {
    const c = $('#guide'), g = c.getContext('2d'), k = STEPS[step]; g.clearRect(0, 0, c.width, c.height);
    const list = k === 'base' ? [] : [{ pts: C.smooth(C.TEMPLATE[k]), color: '#c4452c', w: 9 }];
    const s = hand === 'left' ? -1 : 1, cx = 120 - s * 20, wy = 252, K = 130;
    drawHand(g, cx, wy, K, s, list, 7);
    if (k === 'base') for (const [q, n] of [[[0, 1], '1'], [[0, 0], '2']]) {
      const p = [cx, wy - q[1] * K]; g.fillStyle = '#c4452c'; g.beginPath(); g.arc(p[0], p[1], 11, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.font = '400 15px ' + PGFont.family; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, p[0], p[1] + 1);
    }
  }

  /* ---------- 照片 ---------- */
  async function load(file) {
    if (!file) return;
    $('#err').hidden = true;
    const url = URL.createObjectURL(file);
    try {
      const img = new Image(); img.src = url; await img.decode();   // 瀏覽器會照 EXIF 轉正
      const k = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); setPhoto(c); count('palm-photo');
    } catch (e) { $('#err').textContent = '這張照片打不開，請換一張 JPG 或 PNG。'; $('#err').hidden = false }
    finally { URL.revokeObjectURL(url) }
  }
  function setPhoto(c) {
    photo = c; lines = {}; result = null; step = 0; stroke = drag = null;
    const w = c.width, h = c.height, L = Math.min(h * .42, w * .7);
    base = { M: [w / 2, h * .62 - L / 2], W: [w / 2, h * .62 + L / 2] };
    cv.width = w; cv.height = h; show('edit'); stepUI();
  }
  function rotate() {
    const c = document.createElement('canvas'); c.width = photo.height; c.height = photo.width;
    const g = c.getContext('2d'); g.translate(c.width, 0); g.rotate(Math.PI / 2); g.drawImage(photo, 0, 0); setPhoto(c);
  }

  /* ---------- 描線 ---------- */
  const unit = () => cv.width / (cv.getBoundingClientRect().width || cv.width);   // 1 個螢幕像素＝幾個畫布像素
  function path(g, pts) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke() }
  function line(g, pts, color, u, w) { g.lineCap = g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = (w + 3) * u; path(g, pts); g.strokeStyle = color; g.lineWidth = w * u; path(g, pts) }
  function dot(g, p, color, u, r) { g.beginPath(); g.arc(p[0], p[1], r * u, 0, 7); g.fillStyle = color; g.fill(); g.lineWidth = 2 * u; g.strokeStyle = '#fff'; g.stroke() }
  function scene(u) {
    x.drawImage(photo, 0, 0);
    const k = STEPS[step];
    for (const key of C.KEYS) if (lines[key]) line(x, C.smooth(lines[key]), T[key].color, u, key === k ? 4 : 2.5);
    if (k === 'base') {
      line(x, [base.M, base.W], '#fff', u, 1.5);
      [[base.M, '1 中指根'], [base.W, '2 手腕']].forEach(([p, n]) => {
        dot(x, p, '#c4452c', u, 11); x.font = `400 ${15 * u}px ${PGFont.family}`; x.textAlign = 'left'; x.textBaseline = 'middle';
        x.lineWidth = 4 * u; x.strokeStyle = 'rgba(0,0,0,.7)'; x.strokeText(n, p[0] + 16 * u, p[1]); x.fillStyle = '#fff'; x.fillText(n, p[0] + 16 * u, p[1]);
      });
    } else if (lines[k]) lines[k].forEach(p => dot(x, p, T[k].color, u, 7));
    if (stroke && stroke.length > 1) line(x, stroke, T[k].color, u, 4);
  }
  function draw() {
    if (!photo) return;
    const u = unit(); scene(u);
    if (pointer) {   // 放大鏡：放在手指的對側上角
      const R = 62 * u, cx = pointer[0] < cv.width / 2 ? cv.width - R - 6 * u : R + 6 * u, cy = R + 6 * u, z = 2.2;
      const copy = document.createElement('canvas'); copy.width = copy.height = Math.ceil(R * 2 / z);
      copy.getContext('2d').drawImage(cv, pointer[0] - R / z, pointer[1] - R / z, R * 2 / z, R * 2 / z, 0, 0, copy.width, copy.height);
      x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fillStyle = '#000'; x.fill(); x.clip(); x.drawImage(copy, cx - R, cy - R, R * 2, R * 2); x.restore();
      x.strokeStyle = '#fff'; x.lineWidth = 2 * u; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke();
      x.beginPath(); x.moveTo(cx - 9 * u, cy); x.lineTo(cx + 9 * u, cy); x.moveTo(cx, cy - 9 * u); x.lineTo(cx, cy + 9 * u); x.lineWidth = u; x.stroke();
    }
  }
  const at = e => { const r = cv.getBoundingClientRect(); return [Math.max(0, Math.min(cv.width, (e.clientX - r.left) * cv.width / r.width)), Math.max(0, Math.min(cv.height, (e.clientY - r.top) * cv.height / r.height))] };
  cv.addEventListener('pointerdown', e => {
    if (pointer) return;
    const p = at(e), k = STEPS[step], near = 30 * unit();
    const list = k === 'base' ? [base.M, base.W] : lines[k] || [];
    let best = -1, d = near; list.forEach((q, i) => { const n = C.dist(p, q); if (n < d) { d = n; best = i } });
    if (best >= 0) drag = list[best];
    else if (k !== 'base' && !lines[k]) stroke = [p];
    else { if (k !== 'base') msg('拖圓點微調；想整條重來按「重畫」。'); return }
    pointer = p; try { cv.setPointerCapture(e.pointerId) } catch (_) {} e.preventDefault(); draw();
  });
  cv.addEventListener('pointermove', e => {
    if (!pointer) return;
    pointer = at(e);
    if (drag) { drag[0] = pointer[0]; drag[1] = pointer[1] }
    else if (stroke && C.dist(pointer, stroke[stroke.length - 1]) > 2 * unit()) stroke.push(pointer);
    draw();
  });
  function end(e) {
    if (!pointer) return;
    const k = STEPS[step];
    if (stroke) {
      if (e.type !== 'pointercancel' && stroke.length > 1 && C.length(stroke) > C.dist(base.M, base.W) * .15) { lines[k] = C.resample(stroke); stroke = null; stepUI() }
      else { stroke = null; msg('線太短了，沿著掌紋從頭畫到尾。') }
    }
    drag = pointer = null; draw();
  }
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);

  const msg = s => { $('#msg').textContent = s };
  function stepUI() {
    const k = STEPS[step], t = T[k], has = !!lines[k], last = step === STEPS.length - 1;
    $('#stepNo').textContent = `第 ${step + 1} 步，共 ${STEPS.length} 步`;
    $('#stepName').textContent = k === 'base' ? '先定出手掌大小' : '描' + t.name + (k === 'fate' ? '（可跳過）' : '');
    $('#stepName').style.color = k === 'base' ? '' : t.color;
    $('#where').textContent = k === 'base' ? '把 1 拖到中指最下面那條橫紋，2 拖到手腕橫紋中間。' : t.where;
    msg(k === 'base' ? '' : has ? '拖圓點可以微調。' : '用手指在照片上沿著這條紋畫一次。');
    $('#redo').hidden = $('#demo').hidden = k === 'base';
    $('#redo').disabled = !has; $('#demo').disabled = has;
    $('#next').textContent = last ? (has ? '看解讀' : '沒有這條，看解讀') : k === 'base' ? '下一步' : has ? '下一步' : '看不到，跳過';
    $('#next').classList.toggle('main', has || k === 'base' || last);
    $('#prev').textContent = step ? '上一步' : '換照片';
    guide(); draw();
  }
  $('#redo').onclick = () => { delete lines[STEPS[step]]; stepUI() };
  $('#demo').onclick = () => {
    const k = STEPS[step], s = hand === 'left' ? -1 : 1, f = C.frame(base.W, base.M, C.thumbSide(base.W, base.M, lines.life, s < 0 ? 'left' : 'right'));
    lines[k] = C.TEMPLATE[k].map(q => { const p = f.from(q); return [Math.max(0, Math.min(cv.width, p[0])), Math.max(0, Math.min(cv.height, p[1]))] });
    stepUI(); msg('這只是一般人的大概位置，不是辨識結果。請把圓點拖到你的掌紋上。');
  };
  $('#prev').onclick = () => { if (step) { step--; stepUI() } else show('start') };
  $('#next').onclick = () => {
    if (step < STEPS.length - 1) { step++; stepUI(); return }
    if (!['life', 'head', 'heart'].some(k => lines[k])) { msg('生命線、智慧線、感情線至少描一條，才有得解讀。'); return }
    showResult();
  };
  $('#rotate').onclick = () => { if (!Object.keys(lines).length || confirm('轉照片會清掉描好的線，要轉嗎？')) rotate() };

  /* ---------- 結果 ---------- */
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e };
  function parts(k, r) {
    const t = T[k];
    if (!r) return [t.none];
    return ['len', 'arc', 'slope', 'start', 'end', 'curve'].filter(a => r[a] && t[a]).map(a => t[a][r[a]]);
  }
  const tags = () => ['life', 'head', 'heart'].filter(k => result.lines[k]).map(k => parts(k, result.lines[k])[0][0]);
  function showResult() {
    result = C.analyze(base.W, base.M, lines, hand);
    const c = $('#mine'), g = c.getContext('2d'); c.width = photo.width; c.height = photo.height; show('result');
    g.drawImage(photo, 0, 0); const u = c.width / (c.getBoundingClientRect().width || c.width);
    for (const k of C.KEYS) if (lines[k]) line(g, C.smooth(lines[k]), T[k].color, u, 4);
    $('#tags').textContent = tags().join('・');
    const box = $('#read'); box.textContent = '';
    for (const k of C.KEYS) {
      const r = result.lines[k], t = T[k];
      if (!r && k !== 'fate') continue;
      const d = el('div', '', 'panel item'), h = el('h3', t.name); h.style.color = t.color; d.append(h, el('p', t.what, 'what'));
      for (const [title, body] of parts(k, r)) { const p = el('p'); p.append(el('b', title + '　'), document.createTextNode(body)); d.append(p) }
      if (r) d.append(el('p', `依據：你描的線，長約手掌（手腕到中指根）的 ${r.pct}%。`, 'what'));
      box.append(d);
    }
    const skipped = ['life', 'head', 'heart'].filter(k => !result.lines[k]).map(k => T[k].name);
    $('#skipped').textContent = skipped.length ? '沒描、所以沒解讀：' + skipped.join('、') : '';
    count('done-palm');
  }

  /* ---------- 分享圖：預設是插畫手掌＋你描的線，不含照片 ---------- */
  function picture(withPhoto) {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
    const g = c.getContext('2d'); g.fillStyle = '#152321'; g.fillRect(0, 0, 1080, 1350);
    const text = (s, cx, y, size, color, align) => { g.fillStyle = color; g.textAlign = align || 'center'; g.textBaseline = 'alphabetic'; do { g.font = `400 ${size}px ${PGFont.family}`; size -= 2 } while (g.measureText(s).width > 1000 && size > 22); g.fillText(s, cx, y) };
    g.strokeStyle = '#c9a86a'; g.lineWidth = 3; g.strokeRect(24, 24, 1032, 1302);
    text('我的手相', 540, 118, 72, '#c9a86a');
    text(tags().join('・'), 540, 196, 46, '#f3ecdf');
    const have = C.KEYS.filter(k => result.lines[k]);
    if (withPhoto) {
      const m = $('#mine'), k = Math.min(960 / m.width, 820 / m.height), w = m.width * k, h = m.height * k;
      g.drawImage(m, 540 - w / 2, 240 + (820 - h) / 2, w, h);
    } else {
      const s = result.side;
      drawHand(g, 540 - s * 71, 1010, 420, s, have.map(k => ({ pts: result.lines[k].pts, color: { life: '#c4452c', head: '#1f7f74', heart: '#a8761a', fate: '#6a4bb5' }[k] })), 14);
    }
    const lx = 540 - (have.length - 1) * 120;
    have.forEach((k, i) => { const X = lx + i * 240; g.fillStyle = withPhoto ? T[k].color : { life: '#c4452c', head: '#1f7f74', heart: '#a8761a', fate: '#6a4bb5' }[k]; g.fillRect(X - 90, 1100, 30, 30); text(T[k].name, X + 25, 1128, 36, '#f3ecdf') });
    const q = window.PGShare && PGShare.qr(URL_);
    if (q) { const s = 4, z = (q.length + 8) * s, X = 1032 - z, Y = 1302 - z; g.fillStyle = '#fff'; g.fillRect(X, Y, z, z); g.fillStyle = '#000'; q.forEach((r, i) => r.forEach((v, j) => { if (v) g.fillRect(X + (j + 4) * s, Y + (i + 4) * s, s, s) })) }
    text('換你看看你的手', 56, 1224, 44, '#f3ecdf', 'left');
    text('playgroundtw.com/palm・僅供娛樂', 56, 1282, 30, '#a9bdb6', 'left');
    return c;
  }
  $('#share').onclick = () => {
    if (!result || !window.PGShare) return;
    picture($('#withPhoto').checked).toBlob(blob => PGShare.send({ text: '我的手相是「' + tags().join('、') + '」，你的呢？', url: URL_, blob, file: '我的手相' }), 'image/png');
    count('share-palm');
  };
  $('#back').onclick = () => { show('edit'); step = 1; stepUI() };
  $('#again').onclick = () => { photo = result = null; lines = {}; $('#withPhoto').checked = false; show('start') };

  for (const id of ['camera', 'album']) $('#' + id).onchange = e => { load(e.target.files[0]); e.target.value = '' };
  $('#takeBtn').onclick = () => $('#camera').click();
  $('#pickBtn').onclick = () => $('#album').click();
  for (const b of document.querySelectorAll('[data-hand]')) b.onclick = () => {
    hand = b.dataset.hand;
    for (const o of document.querySelectorAll('[data-hand]')) o.setAttribute('aria-pressed', o === b);
  };
  addEventListener('resize', draw);
  if (document.fonts) document.fonts.ready.then(draw);

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
