// 療癒小舖：畫面與操作。畫在縮小的 buf 再放大；工作檯 160×160，上面是客人和要做的事
(function () {
  'use strict';
  const $ = s => document.querySelector(s), J = window.PGJuice, sfx = n => J.sfx(n), FONT = '"Cubic11","PingFang TC","Noto Sans TC",sans-serif', O = '#2a1410';
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
  const cv = $('#cv'), ctx = cv.getContext('2d'), buf = document.createElement('canvas'), g = buf.getContext('2d'), D = PXA.on(g);
  let PX = 2, W = 188, HH = 400, dpr = 1, mode = 'free', list = [], n = 0, job = null, lay = null, lx = null, total = 0, res = [], seed = 0, paused = true, T = 0, last = 0, ptr = null, tip = null, parts = [], texts = [], face = 1, faceT = 0, wait = 0, combo = 0, rubT = 0, dayS = '';
  function fit() { const b = $('#stage').getBoundingClientRect(); dpr = Math.min(3, devicePixelRatio || 1); PX = Math.max(1, Math.min(b.width / 168, b.height / 270, 2.4)); W = Math.ceil(b.width / PX); HH = Math.ceil(b.height / PX); buf.width = W; buf.height = HH; cv.width = b.width * dpr; cv.height = b.height * dpr; if (job) draw() }
  addEventListener('resize', fit);
  const L = () => { const top = 40, h = 56, x = Math.round((W - 160) / 2), y = Math.round(top + h + Math.max(4, (HH - top - h - 160 - 30) * .42)); return { top, x, y, by: y + 168 } };

  /* ---- 流程 ---- */
  function show(id) { for (const x of ['menu', 'end', 'pause', 'solo']) $('#' + x).hidden = x !== id; $('#hud').hidden = !!id && id !== 'pause'; paused = !!id; ptr = null }
  function start(m, kind) { mode = m; dayS = RX.twDate(); seed = m === 'daily' ? RX.hashStr('relax-' + dayS) : Math.random() * 4294967296 >>> 0; list = m === 'solo' ? [{ kind, seed, look: Math.random() * 1e6 | 0 }] : RX.day(seed); n = 0; total = 0; res = []; show(null); fit(); open() }
  function open() { const c = list[n]; job = RX.newJob(c.kind, c.seed); wait = 0; face = 1; faceT = 0; parts = []; texts = []; tip = null; combo = 0; mkLayer(); sfx('tick') }
  function mkLayer() { lay = null; const im = RA.layer(job); if (im) { lay = im; lx = im.getContext('2d') } }
  function finish() { const s = RX.score(job); total += s; res.push({ kind: job.kind, s, hurt: job.hurt }); face = 0; faceT = 9; sfx('win'); J.buzz([20, 30, 20]); wait = job.kind === 'unbox' || job.kind === 'wash' ? 2.4 : 1.7; const l = L(); texts.push({ x: l.x + 80, y: l.y + 24, t: ['謝謝！', '好舒服～', '太神了！'][RX.stars(s) - 1], c: '#ffd45e', l: 1.6, z: 15 }, { x: l.x + 80, y: l.y + 42, t: '+' + s, c: '#fff6e4', l: 1.6, z: 11 }); for (let i = 0; i < 26; i++) parts.push({ x: l.x + 80, y: l.y + 80, vx: (Math.random() - .5) * 150, vy: -40 - Math.random() * 110, g: 160, l: 1 + Math.random() * .6, c: ['#ffd45e', '#ff8fb0', '#9fe8f0', '#a8f090'][i % 4], r: 2 });
    if (job.kind === 'unbox') { const got = ls.get('rx.items', []); if (!got.includes(job.prize)) { got.push(job.prize); ls.set('rx.items', got) } } J.pop($('#hS')) }
  function nextOne() { n++; if (n < list.length) open(); else end() }
  function end() { const solo = mode === 'solo', q = total / list.length, st = RX.stars(q), key = mode === 'daily' ? 'rx.daily' : 'rx.best'; let nb = false;
    if (mode === 'free') { nb = total > ls.get('rx.best', 0); if (nb) ls.set('rx.best', total) } else if (mode === 'daily') { const d = ls.get('rx.daily', {}); if (d.day !== dayS || total > d.s) ls.set('rx.daily', { day: dayS, s: total }) }
    $('#eTitle').textContent = solo ? RX.KINDS[list[0].kind].n + '完成' : '今天的客人都滿意'; $('#eScore').textContent = total.toLocaleString() + ' 分'; $('#eStar').textContent = '★'.repeat(st) + '☆'.repeat(3 - st);
    const it = job.kind === 'unbox' || res.some(r => r.kind === 'unbox') ? `拆到「${RA.ITEM[(solo ? job : last_unbox()).prize][0]}」・收集 ${ls.get('rx.items', []).length}／${RX.PRIZES}` : ''; $('#eSub').textContent = [nb ? '新紀錄！' : '', it].filter(Boolean).join(' ');
    $('#eStat').innerHTML = res.map(r => `<div><b>${r.s}</b><span>${RX.KINDS[r.kind].n}</span></div>`).join(''); $('#bAgain').textContent = solo ? '再做一次' : '再開一天'; $('#board').innerHTML = ''; show('end'); sfx('win');
    const B = window.PGBoard; if (B && !solo) try { mode === 'daily' ? B.submitDaily('relax', RX.valid(total) ? total : null, $('#board')) : B.submit('relax', RX.valid(total) ? total : null, $('#board')) } catch (e) { } }
  const last_unbox = () => RX.newJob('unbox', list.find(c => c.kind === 'unbox').seed);
  function menu() { job = null; const d = ls.get('rx.daily', {}); $('#mBest').textContent = [ls.get('rx.best', 0) ? '最佳 ' + ls.get('rx.best', 0).toLocaleString() : '', d.day === RX.twDate() ? '今日 ' + d.s.toLocaleString() : ''].filter(Boolean).join('・'); show('menu') }

  /* ---- 手勢 ---- */
  const pos = e => { const b = cv.getBoundingClientRect(), l = L(); return { x: (e.clientX - b.left) / PX - l.x, y: (e.clientY - b.top) / PX - l.y, t: e.timeStamp } };
  function events(ev) { const l = L(); for (const e of ev) { const x = l.x + e.x, y = l.y + e.y;
      if (e.e === 'rub') { rubT = .12; if (Math.random() < .5) parts.push({ x, y, vx: (Math.random() - .5) * 50, vy: -Math.random() * 40, g: 120, l: .4, c: job.kind === 'wash' ? '#c8ecff' : job.s.d.layer === 'foam' || job.s.d.layer === 'oil' ? '#ffffff' : '#c8b494', r: 1 }) }
      else if (e.e === 'ouch') { sfx('bad'); J.buzz([40, 30, 40]); face = 2; faceT = 1.2; combo = 0; texts.push({ x: l.x + 80, y: l.y + 14, t: job.kind === 'film' ? '太快，氣泡分裂了' : '會痛！慢一點', c: '#ff9c88', l: 1.2, z: 12 }) }
      else if (e.e === 'loose') { J.tone(700, .1, 'triangle', .1); texts.push({ x, y: y - 14, t: '鬆了，拉！', c: '#a8f090', l: .8, z: 11 }) }
      else if (e.e === 'off' || e.e === 'pop') { combo++; J.tone(420 * Math.pow(1.0595, Math.min(24, combo * (e.e === 'pop' ? .7 : 2))), .09, 'triangle', .16); J.tone(140, .05, 'square', .05); J.buzz(12); if (e.e === 'off') { face = 0; faceT = .7 } for (let i = 0; i < 7; i++) parts.push({ x, y, vx: (Math.random() - .5) * 110, vy: -20 - Math.random() * 70, g: 200, l: .5, c: ['#ffffff', '#ffe08a', '#ffd0e0'][i % 3], r: 1.4 }); if (job.s.t === 'scrape' && lx) { lx.clearRect(e.b.x - e.b.r - 3, e.b.y - e.b.r - 3, e.b.r * 2 + 6, e.b.r * 2 + 6) } }
      else if (e.e === 'next') { sfx('good'); mkLayer(); combo = 0; ptr = null; tip = null; texts.push({ x: l.x + 80, y: l.y + 80, t: '好了！', c: '#a8f090', l: .7, z: 16 }) }
      else if (e.e === 'done') { lay = null; finish() } } }
  // 髒污層照著手指清掉
  function rubOut(ax, ay, x, y) { if (!lx || !lay || !job.s.g) return; const r = job.s.r, k = Math.max(1, Math.ceil(Math.hypot(x - ax, y - ay) / 3)); for (let i = 0; i <= k; i++) { const cx = Math.round(ax + (x - ax) * i / k), cy = Math.round(ay + (y - ay) * i / k); for (let j = -r; j <= r; j++) { const w = Math.sqrt(r * r - j * j) | 0; lx.clearRect(cx - w, cy + j, w * 2 + 1, 1) } } }
  cv.addEventListener('pointerdown', e => { if (paused || !job || ptr || job.done) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId) } catch (x) { } const p = pos(e); ptr = { ...p, id: e.pointerId }; tip = p; rubOut(p.x, p.y, p.x, p.y); events(RX.down(job, p.x, p.y)) });
  cv.addEventListener('pointermove', e => { if (paused || !job || job.done) return; const p = pos(e); if (!ptr) { if (e.pointerType === 'mouse') tip = p; return } if (e.pointerId !== ptr.id) return; const a = ptr; ptr = { ...p, id: a.id }; tip = p; rubOut(a.x, a.y, p.x, p.y); events(RX.move(job, a.x, a.y, p.x, p.y, (p.t - a.t) / 1000)) });
  const up = e => { if (ptr && e.pointerId === ptr.id) { ptr = null; if (job) RX.up(job) } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);

  /* ---- 畫 ---- */
  function room(w, h) { return RA.memo('room' + w + ',' + h, () => PXA.spr(w, h, (x, y) => { const f = 92; if (y > f) return (y - f) % 14 === 0 ? '#5a3a34' : PXA.pick(['#6a4a40', '#8a6454', '#a47c64'], .6 - (y - f) / h * .5 + .1 * Math.sin(x * .1 + ((y - f) / 14 | 0) * 5), x, y); if (y > f - 5) return y > f - 2 ? '#3a2430' : '#d8b48c'; const s = x % 24; return s < 1 ? '#4c7068' : PXA.pick(['#3c5c58', '#5a8478', '#7ca494'], .75 - y / 160 - Math.abs(s - 12) / 60, x, y) })) }
  function text(t, x, y, z, c, al) { ctx.font = `900 ${z * PX}px ${FONT}`; ctx.textAlign = al || 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, z * PX * .2); ctx.strokeStyle = O; ctx.strokeText(t, x * PX, y * PX); ctx.fillStyle = c; ctx.fillText(t, x * PX, y * PX) }
  function draw() { const l = L(), c = list[n], K = RX.KINDS[job.kind], s = job.s, { box, disc } = D; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(room(W, HH), 0, 0);
    const bob = Math.round(Math.sin(T * (faceT > 0 && face === 0 ? 12 : 2)) * 1); g.drawImage(ART.person(c.look, faceT > 0 ? face : 1), l.x + 2, l.top + 8 + bob);
    box(l.x + 42, l.top + 8, 118, 34, O); box(l.x + 43, l.top + 9, 116, 32, '#fff6e4'); for (let i = 0; i < 5; i++) box(l.x + 42 - i, l.top + 20 + i, 2, 9 - i * 2, i ? '#fff6e4' : O);
    box(l.x - 5, l.y - 5, 170, 170, O); box(l.x - 4, l.y - 4, 168, 168, '#c88c50'); box(l.x - 4, l.y - 4, 168, 1, '#f0c080'); box(l.x - 1, l.y - 1, 162, 162, O);
    const scI = job.done ? 9 : job.i; g.drawImage(RA.scene(job, scI), l.x, l.y); g.save(); g.beginPath(); g.rect(l.x, l.y, 160, 160); g.clip(); g.translate(l.x, l.y);
    if (!job.done) { if (lay) g.drawImage(lay, 0, 0); const th = RA.things[job.kind]; if (th && s.items && s.t !== 'scrape') s.items.forEach(b => { if (!b.out || job.kind === 'unbox') th(D, b, T) });
      if (s.t === 'slit') { const x = 12 + s.p * 136; if (s.p) { box(12, 78, x - 12, 4, O); box(12, 79, x - 12, 2, '#4a2810') } for (let q = x + 4; q < 148; q += 10) box(q, 79, 5, 2, '#a8642c'); const a = x + 6 + (T * 40 % 24); for (let i = 0; i < 6; i++) box(a + i, 60 - (5 - i), 1, (5 - i) * 2 + 1, '#fff6e4') }
      // 還沒動手：示範小手勢
      if (!ptr && T % 3 > 1.2 && s.p === 0) { const q = (T % 3 - 1.2) / 1.8, b = s.items && s.items[0], hx = s.t === 'pull' ? b.x + (s.d.loose ? Math.sin(q * 20) * 8 : q * 24) : s.t === 'push' ? 60 + q * 70 : s.t === 'slit' ? 12 + q * 120 : 80 + Math.sin(q * 9) * 34, hy = s.t === 'pull' ? b.y - (s.d.loose ? 0 : q * 20) : s.t === 'slit' ? 80 : s.t === 'push' ? b.y : 70 + q * 26; g.globalAlpha = .85; RA.tool(D, job, hx, hy, false, T); g.globalAlpha = 1 } else if (tip && (ptr || s.t !== 'pop')) RA.tool(D, job, tip.x, tip.y, !!ptr, T) }
    else if (job.kind === 'unbox') { const im = RA.item(job.prize), k = Math.min(1, (2.4 - wait) * 3), y = 80 - im.height / 2 + (1 - k) * 60; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + T * .6; g.globalAlpha = .3; RA.line(D, 80 + Math.cos(a) * 46, 80 + Math.sin(a) * 46, 80 + Math.cos(a) * 68, 80 + Math.sin(a) * 68, 2, '#ffe08a') } g.globalAlpha = 1; g.drawImage(im, Math.round(80 - im.width / 2), Math.round(y)) }
    if (job.done && job.kind !== 'unbox') for (let i = 0; i < 6; i++) { const q = (T * .9 + i * .17) % 1, x = 20 + PXA.hash(i, 3) * 120, y = 20 + PXA.hash(3, i) * 120, r = Math.sin(q * 3.14) * 6; box(x - r, y, r * 2 + 1, 1, '#ffffff'); box(x, y - r, 1, r * 2 + 1, '#ffffff') }
    g.restore(); for (const p of parts) { g.globalAlpha = Math.min(1, p.l * 3); box(p.x, p.y, p.r, p.r, p.c) } g.globalAlpha = 1;
    box(l.x - 1, l.by - 1, 162, 9, O); box(l.x, l.by, 160, 7, '#5a3a34'); const steps = K.steps.length, sw = 160 / steps; for (let i = 0; i < steps; i++) { const f = job.done || i < job.i ? 1 : i === job.i ? s.p : 0; box(l.x + i * sw, l.by, sw * f, 7, f >= 1 ? '#7fe0a8' : '#ffd45e'); if (i) box(l.x + i * sw - 1, l.by, 1, 7, O) }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(buf, 0, 0, W * PX, HH * PX);
    const say = job.done ? '謝謝，舒服多了！' : K.ask; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#3a1c14'; ctx.font = `700 ${Math.min(9, 104 / say.length) * PX}px ${FONT}`; ctx.fillText(say, (l.x + 101) * PX, (l.top + 25.5) * PX);
    if (!job.done) text(s.d.say, l.x + 80, l.by + 18, Math.min(10, 150 / s.d.say.length), '#ffe7b8'); for (const t of texts) { ctx.globalAlpha = Math.min(1, t.l * 3); text(t.t, t.x, t.y - (1 - Math.min(1, t.l)) * 6, t.z, t.c) } ctx.globalAlpha = 1 }
  function tick(dt) { T += dt; RX.tick(job, dt); if (faceT > 0) faceT -= dt; for (const p of parts) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt } parts = parts.filter(p => p.l > 0).slice(-160); for (const t of texts) t.l -= dt; texts = texts.filter(t => t.l > 0);
    if (rubT > 0) { rubT -= dt; if (Math.random() < .35) J.noise ? J.noise(.03, .04) : J.tone(1200 + Math.random() * 900, .02, 'square', .015) }
    if (job.done && (wait -= dt) <= 0) { nextOne(); return } $('#hS').textContent = total.toLocaleString(); $('#hN').textContent = mode === 'solo' ? RX.KINDS[job.kind].n : `第 ${n + 1}／${list.length} 位` }
  function loop(now) { requestAnimationFrame(loop); const dt = Math.max(0, Math.min(.05, (now - last) / 1000 || 0)); last = now; if (paused || !job) return; tick(dt); if (job && !paused) draw() }

  /* ---- 選單 ---- */
  const thumb = k => { const c = document.createElement('canvas'); c.width = 160; c.height = 100; const x = c.getContext('2d'), J0 = RX.newJob(k, 77); x.imageSmoothingEnabled = false; x.drawImage(RA.scene(J0, 0), 0, k === 'wash' ? 10 : 34, 160, 100, 0, 0, 160, 100); return c };
  RX.ORDER.forEach(k => { $('#mIcons').append(thumb(k)); const d = document.createElement('div'); d.className = 'svc'; const b = document.createElement('button'); b.append(thumb(k)); const t = document.createElement('b'); t.textContent = RX.KINDS[k].n; b.append(t); b.onclick = () => start('solo', k); const a = document.createElement('a'); a.href = '../' + RX.KINDS[k].old + '/'; a.textContent = '原本的完整版'; d.append(b, a); $('#list').append(d) });
  $('#mSnd').append(J.muteButton()); $('#pSnd').append(J.muteButton());
  $('#bStart').onclick = () => start('free'); $('#bDaily').onclick = () => start('daily'); $('#bSolo').onclick = () => show('solo'); $('#bBoard').onclick = () => window.PGBoard && PGBoard.open('relax'); $('#bAgain').onclick = () => start(mode, list[0].kind); $('#bMenu').onclick = $('#bQuit').onclick = menu; $('#soloBack').onclick = menu;
  const pause = () => { if (job && !paused) { RX.up(job); show('pause') } }; $('#bPause').onclick = pause; $('#bGo').onclick = () => { show(null); last = performance.now() }; document.addEventListener('visibilitychange', () => { if (document.hidden) pause() });
  // 分享圖：最後一位客人的工作檯
  const pic = () => { const c = document.createElement('canvas'); c.width = c.height = 720; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; const k = list.find(q => q.kind === 'wash') || list[0], Q = RX.newJob(k.kind, k.seed); x.fillStyle = '#c88c50'; x.fillRect(0, 0, 720, 720); x.drawImage(RA.scene(Q, 0), 40, 40, 640, 640); const t = (s, y, z, col) => { x.font = `900 ${z}px ${FONT}`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = 18; x.strokeStyle = O; x.strokeText(s, 360, y); x.fillStyle = col; x.fillText(s, 360, y) }; t(total.toLocaleString() + ' 分', 570, 110, '#ffd45e'); t('療癒小舖', 650, 44, '#fff6e4'); return c };
  addEventListener('load', () => { if (window.PGBoard && PGBoard.pics) PGBoard.pics.relax = pic });
  fit(); menu(); requestAnimationFrame(loop); window.__rx = { start, tick, draw, get job() { return job }, get n() { return n }, L, events, rubOut, get PX() { return PX } };
})();
