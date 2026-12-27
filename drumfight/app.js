(function () {
  'use strict';
  const D = window.DrumCore, $ = id => document.getElementById(id), J = window.PGJuice, { spr, pick, hash } = PXA, PX = 2, FONT = '"Cubic11","PingFang TC",sans-serif';
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} } };
  const today = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  const cv = $('game'), cx = cv.getContext('2d'), buf = document.createElement('canvas'); let P, box, obox, disc, W, H, w, h, bg = null, spC = {};
  let diff = ls.get('drumfight.diff', 0), off = ls.get('drumfight.off', 0), g = null, last = 0, T = 0, job = 0;
  function resize() { const r = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * r; cv.height = H * r; cx.setTransform(r, 0, 0, r, 0, 0); w = buf.width = Math.ceil(W / PX); h = buf.height = Math.ceil(H / PX); P = PXA.on(buf.getContext('2d')); ({ box, obox, disc } = P); bg = null }
  addEventListener('resize', resize); resize();
  function otext(t, x, y, size, c = '#fff', al = 'center', lw = 5) { cx.font = `900 ${size}px ${FONT}`; cx.textAlign = al; cx.textBaseline = 'middle'; cx.lineJoin = 'round'; cx.lineWidth = lw; cx.strokeStyle = '#2a1410'; cx.strokeText(t, x, y); cx.fillStyle = c; cx.fillText(t, x, y) }

  /* ---------- 聲音 ---------- */
  const cache = {}, waits = {}; let worker = null, hitB = {};
  function song(id) { if (cache[id]) return Promise.resolve(cache[id]); if (waits[id]) return waits[id];
    return waits[id] = new Promise((res, rej) => { const done = a => { delete waits[id]; Object.keys(cache).forEach(k => delete cache[k]); cache[id] = a; res(a) };
      const local = () => setTimeout(() => { try { done(DrumSynth.render(D.build(D.SONGS.find(s => s.id === id)), 32000)) } catch (e) { delete waits[id]; rej(e) } }, 60);
      try { const wk = new Worker('render-worker.js'); wk.onmessage = e => { wk.terminate(); done(e.data) }; wk.onerror = () => { wk.terminate(); local() }; wk.postMessage({ id, sr: 32000 }) } catch (e) { local() } }) }
  const toBuf = (ac, a) => { if (a.buf) return a.buf; const b = ac.createBuffer(2, a.L.length, a.sr); b.getChannelData(0).set(a.L); b.getChannelData(1).set(a.R); return a.buf = b };
  function hitSnd(k) { if (J.muted) return; const ac = J.ctx(); if (!ac) return; if (!hitB[k]) { const a = DrumSynth.hitSound(k), b = ac.createBuffer(1, a.length, 44100); b.getChannelData(0).set(a); hitB[k] = b } const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = hitB[k]; v.gain.value = .55; s.connect(v).connect(ac.destination); s.start() }
  // 歌曲時鐘：以音訊時間為準，畫面用平滑後的時間；扣掉喇叭延遲和玩家自己調的對拍
  function playAt(pos, lead) { const ac = J.ctx(); stopSrc(); if (ac && g.audio) { const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = toBuf(ac, g.audio); v.gain.value = J.muted ? 0 : .8; s.connect(v).connect(ac.destination); const at = ac.currentTime + lead; s.start(at, Math.max(0, pos)); g.src = s; g.vol = v; g.t0 = at - pos; g.ac = ac } else { g.ac = null; g.t0 = performance.now() / 1000 + lead - pos } g.now = pos - lead }
  function stopSrc() { if (g && g.src) { try { g.src.stop() } catch (e) {} g.src = null } }
  const rawT = () => g.ac ? g.ac.currentTime - g.t0 - Math.min(.3, g.ac.outputLatency || g.ac.baseLatency || 0) - off / 1000 : performance.now() / 1000 - g.t0;

  /* ---------- 像素圖 ---------- */
  const MON = { mo: { p: ['#4a1030', '#a02c5c', '#e8608c', '#ffb0c4'], horn: 2, eye: 2, b: '#ffe0a0' }, joy: { p: ['#5a3408', '#b0741a', '#eab038', '#ffe88c'], horn: 0, eye: 1, b: '#fff4c8' }, ny: { p: ['#5a0e10', '#b42420', '#ec4a34', '#ff9a6c'], horn: 4, eye: 2, b: '#ffd34a' }, can: { p: ['#2a1450', '#6434a4', '#9c60dc', '#d8a8ff'], horn: 2, eye: 3, b: '#ffc8e8' }, tk: { p: ['#0c3434', '#1c7468', '#38b490', '#a0f0c0'], horn: 1, eye: 2, b: '#e8ffd8' }, mt: { p: ['#141830', '#30386c', '#5460a8', '#98a8ec'], horn: 3, eye: 3, b: '#ff7a4a' } };
  function monster(id, mood) { const k = 'm' + id + mood; if (spC[k]) return spC[k]; const m = MON[id], S = 84, c = 42, O = '#1a0c10';
    const body = (x, y) => Math.hypot((x - c) / 30, (y - 50) / (y > 50 ? 25 : 28)), arm = (x, y) => Math.hypot(Math.abs(x - c) - 33, (y - (mood === 2 ? 34 : 54)) * .9), foot = (x, y) => Math.hypot((Math.abs(x - c) - 14) * .8, (y - 76) * 1.3);
    const horn = (x, y) => { const d = Math.abs(x - c); if (m.horn === 0) { const t = (28 - y) / 20; return t > 0 && t < 1 && Math.abs(d - 13 - t * 9) < 5 * (1 - t) + 1 } if (m.horn === 1) { const t = (26 - y) / 22; return t > 0 && t < 1 && d < 7 * (1 - t) + .6 } if (m.horn === 2) return Math.hypot(d - 19, y - 22) < 8 || Math.hypot(d - 19, y - 22) < 10 && (x + y) % 3 < 2; if (m.horn === 3) return y > 6 && y < 27 && d < 22 && y > 14 - 8 * Math.abs(Math.cos(d * .29)); return d < 3 && y > 6 && y < 26 || Math.hypot(d, y - 7) < 5 };
    const E = m.eye === 1 ? [[0, 44, 12]] : m.eye === 2 ? [[-11, 44, 8], [11, 44, 8]] : [[-14, 46, 6.5], [14, 46, 6.5], [0, 35, 6.5]];
    const inside = (x, y) => body(x, y) < 1 || arm(x, y) < 8 || foot(x, y) < 9 || horn(x, y);
    return spC[k] = spr(S, S, (x, y) => { if (!inside(x, y)) return inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1) ? O : null;
      for (const [ex, ey, r] of E) { const dx = x - c - ex, dy = y - ey, q = Math.hypot(dx, dy); if (q < r + 1.2) { if (q > r) return O; if (mood === 1) return Math.abs(Math.abs(dx) - Math.abs(dy)) < 1.6 ? O : '#ffffff'; if (mood === 2) return Math.abs(dy) < 1.4 ? O : m.p[2]; if (Math.hypot(dx + 1, dy + 1.5) < r * .22) return '#ffffff'; if (q < r * .55) return O; return dy < -r * .55 ? m.p[1] : '#fffaf0' } if (mood === 0 && dy < -r && dy > -r - 4 && Math.abs(dx) < r + 1 && Math.abs(dy + r + 3 - (ex > 0 ? -dx : dx) * .25 * (ex ? 1 : 0)) < 1.4) return O }
      const mx = Math.abs(x - c), my = y - 61; if (mood === 0 ? mx < 13 && my > -2 && my < 6 - mx * mx * .035 : mood === 1 ? Math.hypot(mx, my - 1) < 6 : mx < 9 && Math.abs(my - Math.round(mx * mx * .04)) < 1.2) { if (mood === 0 && my < 2 && (Math.abs(mx - 8) < 1.8)) return '#fffaf0'; return mood === 0 && my > 2 ? '#c03040' : '#3a0c14' }
      if (horn(x, y) && body(x, y) >= 1) return pick(['#8a5a18', '#e0a83a', '#fff0b0'], .75 - (x - c) / 60, x, y);
      if (body(x, y) < 1) { if (Math.hypot(x - c, (y - 72) * 1.5) < 14) return pick([m.p[2], m.b], .8 - (y - 64) / 30, x, y); if (Math.hypot(mx - 22, y - 56) < 3.6) return '#ff8a8a'; if (id === 'mt' && y > 66 && y < 70) return '#e0a83a' }
      return pick(m.p, .78 - Math.hypot((x - 30) / 52, (y - 30) / 56) * .8, x, y) }) }
  function noteSpr(k, big) { const q = 'n' + k + big; if (spC[q]) return spC[q]; const r = big, S = r * 2 + 8, c = S / 2, p = k === 'D' ? ['#7a1410', '#d8362a', '#ff6a4a', '#ffb89a'] : ['#103a78', '#2a78d8', '#58aaff', '#c0e4ff'];
    const horn = (x, y) => { const d = Math.abs(x - c); return k === 'D' ? y < c - r * .5 && y > c - r - 4 && Math.abs(d - r * .62) < 2.4 - (c - r * .5 - y) * .2 : d < 2.6 - (c - r - y) * .4 && y < c - r + 2 && y > c - r - 4 }, ins = (x, y) => Math.hypot(x - c, y - c) < r || horn(x, y);
    return spC[q] = spr(S, S, (x, y) => { if (!ins(x, y)) return ins(x - 1, y) || ins(x + 1, y) || ins(x, y - 1) || ins(x, y + 1) ? '#1a0c10' : null; const dx = Math.abs(x - c), dy = y - c; if (Math.hypot(x - c, dy) >= r) return '#ffe08a'; if (Math.hypot(x - c, dy) > r - 1.6) return '#fff4e0'; if (Math.hypot(dx - r * .36, dy + 1) < r * .24) return Math.hypot(dx - r * .3, dy) < r * .12 ? '#1a0c10' : '#fff'; if (dx < r * .34 && dy > r * .3 && dy < r * .3 + 2.2) return '#1a0c10'; return pick(p, .72 - Math.hypot(x - c + r * .3, dy + r * .4) / (r * 2.4), x, y) }) }
  const Lay = () => { const ly = Math.round(h * .455), dz = ly + 24, dh = h - dz, dr = Math.round(Math.min(dh * .4, w * .285, 78)), dy = Math.round(dz + dh * .52), sp = Math.min(w * .5, 190); return { ly, dz, dh, dr, dx: Math.round(w / 2), dy, tx: Math.round(Math.max(26, w / 2 - sp * .74)), cr: Math.round(Math.min(dr * .46, w * .125)), cl: Math.round(w / 2 - Math.min(w * .385, dr * 1.75)), cc: Math.round(w / 2 + Math.min(w * .385, dr * 1.75)), nr: h < 260 ? 9 : 11 } };
  function build() { const l = Lay(), gy = l.ly - 24, SKY = ['#0e0c2c', '#241848', '#50245c', '#943a58', '#d86a48'], c = w / 2;
    return spr(w, h, (x, y) => { const dx = Math.abs(x - c);
      if (y >= l.dz - 2) { if (y < l.dz) return '#1a0c10'; const j = y - l.dz; if (j < 3) return '#e0a83a'; if (j === 3) return '#1a0c10'; const k = Math.floor(x / 26 + 100), e = (x + 2600) % 26 === 0; return e ? '#2c120c' : pick(['#3c1a10', '#6a3018', '#8e4622'], .55 - j / l.dh * .4 + (hash(k, 3) - .5) * .25 + (hash(k, y >> 2) - .5) * .12, x, y) }
      if (y > l.ly - 19 && y < l.ly + 19) { const j = Math.abs(y - l.ly); return j > 17 ? '#1a0c10' : j > 15 ? '#e0a83a' : j === 15 ? '#7a4a10' : pick(['#241426', '#38203a', '#4c2c4c'], .45 + (Math.abs(x - l.tx) < 40 ? .3 * (1 - Math.abs(x - l.tx) / 40) : 0), x, y) }
      if (y >= gy) return pick(['#2a1420', '#4c2430', '#7a3c3c'], .7 - dx / w, x, y);
      // 戲台：紅柱、屋簷、幕
      const sw = Math.min(w * .46, 130), top = Math.round(h * .115), rf = top + 15; if (y >= top - 14 && y < rf) { const r = sw + 12 - (rf - y) * .9 + (y > rf - 5 ? 4 : 0); if (dx < r) return y > rf - 4 ? pick(['#a86a14', '#ffd864'], .7, x, y) : dx > r - 2 ? '#1a0c10' : x % 6 === 0 ? '#0e3c38' : pick(['#145048', '#208070', '#40b494'], .7 - (rf - y) / 40, x, y) }
      if (y >= rf && dx < sw) { if (dx > sw - 9) return dx > sw - 1 || dx < sw - 8 ? '#1a0c10' : (y - rf) % 40 < 4 ? '#ffd864' : pick(['#7a1410', '#c4382a', '#ee6a4a'], .5 + .4 * Math.sin((dx - sw) * .8), x, y); if (y < rf + 9) return y > rf + 6 && (x % 4 < 2) ? '#a86a14' : y < rf + 5 ? pick(['#a81e1a', '#e2453c'], .5 + .5 * Math.sin(x * .4), x, y) : '#ffd864';
        return pick(['#3a0c1c', '#641828', '#8e2834', '#c04840'], .35 + .22 * Math.sin((x - c) * .22) + .4 * Math.max(0, 1 - Math.hypot(dx / 70, (y - gy + 36) / 60)), x, y) }
      if (hash(x, y) > .996 && y < h * .3) return '#fff'; return pick(SKY, Math.pow(y / gy, 1.5), x, y) }) }

  /* ---------- 畫面 ---------- */
  function lantern(x, y, s, lit) { P.g.globalAlpha = .1 + lit * .22; disc(x, y, 15 * s, '#ff9040'); P.g.globalAlpha = 1; disc(x, y, 7 * s, '#1a0c10'); disc(x, y, 6 * s, '#d8362a'); disc(x - 1, y - 1, 4 * s, lit > .4 ? '#ffb060' : '#f06a40'); obox(x - 3, y - 7 * s - 2, 6, 2, '#e0a83a'); obox(x - 3, y + 7 * s, 6, 2, '#e0a83a'); box(x - 1, y + 7 * s + 3, 2, 4, '#e0a83a') }
  function drawDrum(l) { const a = g.pD, b = [g.pL, g.pR], r = l.dr - Math.round(a * 3), G = P.g; P.g.globalAlpha = .35; disc(l.dx, l.dy + 8, l.dr + 7, '#000'); G.globalAlpha = 1;
    disc(l.dx, l.dy, l.dr + 6, '#1a0c10'); disc(l.dx, l.dy, l.dr + 5, '#8e1c16'); disc(l.dx, l.dy - 1, l.dr + 4, '#c8322a'); disc(l.dx, l.dy, l.dr, '#1a0c10'); for (let i = 0; i < 20; i++) { const q = i / 20 * Math.PI * 2; disc(l.dx + Math.cos(q) * (l.dr + 3), l.dy + Math.sin(q) * (l.dr + 3), 1.5, '#ffd864') }
    const key = 'd' + r + (a > .05); if (!spC[key]) { const S = r * 2 + 2; spC[key] = spr(S, S, (x, y) => { const X = x - S / 2, Y = y - S / 2, q = Math.hypot(X, Y); if (q > r - 1) return null; const an = Math.atan2(Y, X); if (Math.abs(q - r * .82) < 1) return '#c08a50'; const pt = r * (.36 + .1 * Math.cos(an * 8)), sw = q < pt && q > pt - r * .09 || Math.abs(q - r * .2) < 1.2; if (Math.abs(q - r * .48) < 1.3 || sw) return pick(['#8e1c16', '#d8362a'], .7, x, y); return pick(a > .05 ? ['#e8b070', '#ffe0a0', '#fffbe8'] : ['#c89058', '#eac890', '#fff0cc'], .85 - Math.hypot(X + r * .3, Y + r * .4) / (r * 2.3), x, y) }) } G.drawImage(spC[key], l.dx - Math.round(spC[key].width / 2), l.dy - Math.round(spC[key].height / 2));
    if (a > .05) { G.globalAlpha = a * .5; G.strokeStyle = '#fff'; G.lineWidth = 2; G.beginPath(); G.arc(l.dx, l.dy, l.dr + (1 - a) * 22, 0, 7); G.stroke(); G.globalAlpha = 1 }
    [l.cl, l.cc].forEach((x, i) => { const q = b[i], cr = l.cr, ky = 'c' + cr + (q > .05); if (!spC[ky]) spC[ky] = spr(cr * 2 + 4, cr * 2 + 4, (px, py) => { const X = px - cr - 2, Y = py - cr - 2, z = Math.hypot(X, Y); if (z > cr + 1) return null; if (z > cr) return '#1a0c10'; if (z < cr * .1) return '#1a0c10'; if (z < cr * .34) return pick(['#2a78d8', '#9cd0ff'], .8 - (X + Y) / cr, px, py); return pick(q > .05 ? ['#e0a83a', '#fff0a0', '#ffffff'] : ['#8a5a14', '#d89c2c', '#ffe48a'], .5 + .35 * Math.cos(Math.atan2(Y, X) * 2 + 1.6) + (z | 0) % 4 * .05, px, py) });
      const jx = Math.round(q * Math.sin(T * 70) * 3); P.g.globalAlpha = .35; disc(x, l.dy + 6, cr, '#000'); P.g.globalAlpha = 1; P.g.drawImage(spC[ky], x - cr - 2 + jx, l.dy - cr - 2) }) }
  function beatInfo(t) { const B = g.tl.beats; let i = g.bi || 0; while (i < B.length - 1 && B[i + 1] <= t) i++; while (i > 0 && B[i] > t) i--; g.bi = i; const len = (B[i + 1] || B[i] + .5) - B[i]; return { i, f: Math.max(0, Math.min(1, (t - B[i]) / len)) } }
  function render(dt) { const l = Lay(), t = g.now, G = P.g, bt = beatInfo(t), pulse = Math.max(0, 1 - bt.f * 2.2); G.drawImage(bg || (bg = build()), 0, 0);
    const sw = Math.min(w * .46, 130); for (let i = 0; i < 5; i++) lantern(l.dx + (i - 2) * sw * .42, Math.round(h * .115) + 32 + (i % 2 ? 0 : 5), .85, i % 2 === bt.i % 2 ? pulse : 0);
    // 妖怪
    const gy = l.ly - 24, S = 84, sc = Math.min(1.25, (gy - h * .115 - 30) / S), out = g.over && g.play.won, mood = out ? 1 : g.hurt > .02 ? 1 : 0, im = monster(g.tl.id, mood), sq = 1 + pulse * .05 + g.hurt * .12, mw = S * sc * sq, mh = S * sc * (2 - sq), sx = Math.round(Math.sin(bt.i * Math.PI) * 0 + (bt.i % 2 ? 1 : -1) * 3 * (1 - pulse) + (g.hurt > .02 ? Math.sin(T * 60) * 3 : 0)); G.globalAlpha = .4; G.fillStyle = '#000'; G.beginPath(); G.ellipse(l.dx, gy + 2, mw * .36, 4, 0, 0, 7); G.fill(); G.globalAlpha = 1; G.imageSmoothingEnabled = false;
    if (g.poof > 0) { G.globalAlpha = Math.max(0, 1 - g.poof) } G.drawImage(im, Math.round(l.dx - mw / 2 + sx), Math.round(gy + 4 - mh + g.poof * 10), Math.round(mw), Math.round(mh)); G.globalAlpha = 1;
    // 收服條
    const gw = Math.min(w - 24, 220), gx = Math.round(l.dx - gw / 2), gyy = 29, v = g.play.gauge; obox(gx, gyy, gw, 6, '#2a1828'); box(gx, gyy, gw * Math.min(1, v), 6, v >= D.CLEAR ? '#5ee07a' : '#ffb038'); box(gx, gyy, gw * Math.min(1, v), 2, v >= D.CLEAR ? '#c0ffc8' : '#ffe08a'); box(gx + gw * D.CLEAR - 1, gyy - 2, 2, 10, '#fff');
    // 音符
    const vx = (Math.min(w, 280) - l.tx) / D.DIFF[g.d].ap, X = q => Math.round(l.tx + (q - t) * vx);
    disc(l.tx, l.ly, l.nr + 4, '#1a0c10'); disc(l.tx, l.ly, l.nr + 3, pulse > .5 ? '#ffe08a' : '#c08a50'); disc(l.tx, l.ly, l.nr + 1, '#2c1830'); disc(l.tx, l.ly, 3, '#6a4468');
    g.tl.beats.forEach((q, i) => { if (i % 4 === 0) { const x = X(q); if (x > l.tx + 16 && x < w) box(x, l.ly - 14, 1, 28, '#6a4468') } });
    for (let i = g.play.notes.length - 1; i >= g.play.i; i--) { const n = g.play.notes[i], x = X(n.t); if (x > w + 20 || (n.st && n.k !== 'R')) continue;
      if (n.k === 'R') { const x2 = X(n.end), a = Math.max(x, l.tx); if (x2 < l.tx) continue; box(a - 1, l.ly - l.nr, x2 - a + 2, l.nr * 2 + 1, '#1a0c10'); box(a, l.ly - l.nr + 1, x2 - a, l.nr * 2 - 1, '#f0b030'); box(a, l.ly - l.nr + 1, x2 - a, 4, '#ffe890'); if (x > l.tx) { disc(x, l.ly, l.nr + 1, '#1a0c10'); disc(x, l.ly, l.nr, '#ffcf50') } continue }
      const im2 = noteSpr(n.k, l.nr); G.drawImage(im2, x - im2.width / 2 | 0, l.ly - im2.height / 2 | 0) }
    for (const p of g.fx) { p.life -= dt; if (p.life <= 0) continue; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.gr || 0) * dt; if (p.im) { G.drawImage(p.im, p.x - p.im.width / 2 | 0, p.y - p.im.height / 2 | 0) } else box(p.x, p.y, p.r, p.r, p.c) } g.fx = g.fx.filter(p => p.life > 0);
    drawDrum(l);
    cx.imageSmoothingEnabled = false; cx.drawImage(buf, 0, 0, w * PX, h * PX);
    // 文字
    otext(g.play.score.toLocaleString(), 14, 28, 26, '#ffe08a', 'left'); otext(g.tl.song.n, W / 2, 28, 15, '#fff');
    const ds = l.dr * 2 * .27; otext('咚', l.dx * PX, l.dy * PX, Math.max(28, ds * 1.5), '#fff'); [l.cl, l.cc].forEach(x => otext('鏘', x * PX, (l.dy + l.cr + 11) * PX, 20, '#9cd0ff'));
    if (g.play.combo >= 5) { otext(g.play.combo, W / 2, (l.dz + 15) * PX, 26 + g.pop * 8, '#ffe08a'); otext('連擊', W / 2 + 14 + String(g.play.combo).length * 10, (l.dz + 16) * PX, 13, '#fff', 'left', 4) }
    for (let i = g.play.i; i < g.play.notes.length; i++) { const n = g.play.notes[i]; if (n.k !== 'R') continue; const x = X(n.t); if (x > w) break; if (X(n.end) > l.tx) otext(n.hits ? '連打 ' + n.hits : '連打！', Math.max(x, l.tx) * PX + 40, l.ly * PX, 16, '#fff') }
    if (g.msg.life > 0) { g.msg.life -= dt; otext(g.msg.t, l.tx * PX, (l.ly - 27) * PX - (.5 - g.msg.life) * 12, 22, g.msg.c) }
    const first = g.play.notes[0].t; if (t < first && !g.paused) { otext('紅色打「咚」　藍色打「鏘」', W / 2, (l.dz + 15) * PX, 18, '#fff') }
    if (t < 0) otext('準備', W / 2, H * .25, 40, '#ffe08a'); if (g.over) otext(g.play.won ? '收服！' : '妖怪溜走了', W / 2, H * .25, 44, g.play.won ? '#ffe08a' : '#fff') }

  /* ---------- 操作 ---------- */
  function strike(k, side) { if (!g || g.paused || g.over) return; hitSnd(k); if (k === 'D') g.pD = 1; else if (side < 0) g.pL = 1; else g.pR = 1; J.buzz(8);
    const l = Lay(), r = g.play.hit(k, g.now); if (!r) return; const good = r.r !== 'wrong';
    if (r.r === 'roll') { g.hurt = .4; g.msg = { t: '+' + 40, c: '#ffe08a', life: .3 }; spark(l, '#ffd34a', 5); return }
    g.msg = { perfect: { t: '完美', c: '#ffe08a' }, good: { t: '不錯', c: '#a8ffb0' }, wrong: { t: k === 'D' ? '要打鏘' : '要打咚', c: '#ff9a8a' } }[r.r]; g.msg.life = .5;
    if (good) { g.pop = 1; g.hurt = 1; spark(l, r.n.k === 'D' ? '#ff8a5a' : '#8ac8ff', r.r === 'perfect' ? 12 : 6); const T1 = .42, tx = l.dx, ty = l.ly - 62; g.fx.push({ im: noteSpr(r.n.k, l.nr), x: l.tx, y: l.ly, vx: (tx - l.tx) / T1, vy: (ty - l.ly) / T1 - 90, gr: 430, life: T1 }) } }
  function spark(l, c, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 7, s = 40 + Math.random() * 90; g.fx.push({ x: l.tx, y: l.ly, vx: Math.cos(a) * s, vy: Math.sin(a) * s, gr: 120, r: 1 + Math.random() * 3 | 0, c: Math.random() < .3 ? '#fff' : c, life: .25 + Math.random() * .3 }) } }
  cv.addEventListener('pointerdown', e => { e.preventDefault(); if (!g) return; const l = Lay(), x = e.clientX / PX, y = e.clientY / PX; if (y < l.ly - 20) return; strike(Math.hypot(x - l.dx, y - l.dy) <= l.dr + 7 ? 'D' : 'K', x - l.dx) });
  cv.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  addEventListener('keydown', e => { if (!g || e.repeat) return; const k = e.key.toLowerCase(); if (k === 'escape') return pause(); if (k === ' ' || k === 'f' || k === 'j') { e.preventDefault(); strike('D') } else if (k === 'd' || k === 'k') strike('K', k === 'd' ? -1 : 1) });
  document.addEventListener('visibilitychange', () => { if (document.hidden && g && !g.over) pause() });

  /* ---------- 流程 ---------- */
  const pane = id => { ['title', 'songs', 'load', 'pause', 'res'].forEach(x => $(x).hidden = x !== id); cv.hidden = !(id === null || id === 'pause'); $('quit').hidden = id !== null };
  function title() { stopSrc(); g = null; job++; pane('title') }
  const key = (id, d) => id + d, recs = () => ls.get('drumfight.songs', {});
  function songs() { stopSrc(); g = null; job++; pane('songs'); const r = recs(); $('diffs').innerHTML = ''; D.DIFF.forEach((x, i) => { const b = document.createElement('button'); b.textContent = x.n; b.className = i === diff ? 'on' : ''; b.onclick = () => { diff = i; ls.set('drumfight.diff', i); songs() }; $('diffs').append(b) });
    $('list').innerHTML = ''; D.SONGS.forEach(s => { const b = document.createElement('button'), q = r[key(s.id, diff)]; b.className = 'song'; const c = document.createElement('canvas'); c.width = c.height = 84; c.getContext('2d').drawImage(monster(s.id, q && q.w ? 1 : 0), 0, 0); const d = document.createElement('div'); d.innerHTML = `<b>${s.n}</b><small>${s.by}　${'★'.repeat(s.lvl)}</small><small>${q ? (q.w ? '已收服　' : '') + '最佳 ' + q.s.toLocaleString() + ' 分' : s.mon}</small>`; b.append(c, d); b.onclick = () => play(s.id, diff); $('list').append(b) }) }
  async function play(id, d, daily) { const me = ++job; J.ctx(); stopSrc(); g = null; const s = D.SONGS.find(x => x.id === id); $('loadT').textContent = s.n; const c = $('loadM').getContext('2d'); c.clearRect(0, 0, 84, 84); c.drawImage(monster(id, 0), 0, 0); pane('load'); let audio = null; const t = performance.now(); try { audio = await song(id) } catch (e) {} const rest = 700 - (performance.now() - t); if (rest > 0) await new Promise(r => setTimeout(r, rest)); if (me !== job) return;
    const tl = D.build(s); g = { tl, d, daily: daily || null, audio, play: new D.Play(D.chart(tl, d), d), fx: [], msg: { life: 0 }, pD: 0, pL: 0, pR: 0, hurt: 0, pop: 0, poof: 0, now: -1 }; playAt(0, 1); last = performance.now(); pane(null) }
  function pause() { if (!g || g.over || g.paused) return; g.paused = true; g.pos = Math.max(0, g.now); stopSrc(); $('offV').textContent = (off > 0 ? '+' : '') + off; pane('pause') }
  $('quit').onclick = pause; $('go').onclick = () => { g.paused = false; pane(null); J.ctx(); playAt(g.pos, 1.2); last = performance.now() }; $('redo').onclick = () => play(g.tl.id, g.d, g.daily); $('leave').onclick = () => g.daily ? title() : songs();
  const adj = x => { off = Math.max(-200, Math.min(200, off + x)); ls.set('drumfight.off', off); $('offV').textContent = (off > 0 ? '+' : '') + off }; $('offA').onclick = () => adj(-20); $('offB').onclick = () => adj(20);
  function finish() { const r = g.play.result(), id = g.tl.id, d = g.d, all = recs(), o = all[key(id, d)] || { s: 0, w: false }, nb = r.score > o.s; all[key(id, d)] = { s: Math.max(o.s, r.score), w: o.w || r.won }; ls.set('drumfight.songs', all);
    lastR = { ...r, song: g.tl.song, d, daily: g.daily }; setPic(); pane('res'); $('rMode').textContent = (g.daily ? '今日挑戰 · ' : '') + g.tl.song.n + ' · ' + D.DIFF[d].n; $('rTitle').textContent = r.won ? '收服' + g.tl.song.mon + '！' : g.tl.song.mon + '溜走了'; $('rScore').textContent = r.score.toLocaleString() + ' 分'; $('rBest').textContent = nb ? '新紀錄！' : '最佳 ' + o.s.toLocaleString() + ' 分';
    $('rStats').innerHTML = [['完美', r.perfect], ['不錯', r.good], ['漏掉', r.miss], ['最長連擊', r.maxCombo]].map(x => `<div><b>${x[1]}</b>${x[0]}</div>`).join(''); J.sfx(r.won ? 'win' : 'bad'); $('board').innerHTML = ''; const daily = g.daily, again = () => play(id, d, daily); $('again').onclick = again; $('other').onclick = songs; stopSrc(); g = null;
    if (window.PGBoard) daily ? PGBoard.submitDaily('drumfight', daily === today() ? r.score : null, $('board')) : PGBoard.submit('drumfight', r.score, $('board')) }
  let lastR = null; function shPic() { if (!lastR) return null; const c = document.createElement('canvas'); c.width = c.height = 540; const x = c.getContext('2d'), keep = cx, r = lastR; x.imageSmoothingEnabled = false; const b = spr(135, 135, (i, j) => pick(['#3a0c1c', '#641828', '#8e2834', '#d06048'], .35 + .2 * Math.sin(i * .3) + .5 * Math.max(0, 1 - Math.hypot(i - 67, j - 76) / 70), i, j)); x.drawImage(b, 0, 0, 540, 540); x.drawImage(monster(r.song.id, r.won ? 1 : 0), 120, 130, 300, 300);
    const q = (t, y, s, col) => { x.font = `900 ${s}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 9; x.strokeStyle = '#2a1410'; x.strokeText(t, 270, y); x.fillStyle = col; x.fillText(t, 270, y) }; q(r.won ? '收服' + r.song.mon : r.song.mon + '溜走了', 48, 40, '#fff'); q(r.score.toLocaleString() + ' 分', 108, 60, '#ffe08a'); q('《' + r.song.n + '》' + D.DIFF[r.d].n, 456, 32, '#fff'); q('最長連擊 ' + r.maxCombo, 502, 28, '#ffe08a'); return c }
  const setPic = () => { if (window.PGBoard) PGBoard.pics.drumfight = shPic }; addEventListener('load', setPic);
  $('free').onclick = songs; $('daily').onclick = () => play(D.dailySong(today()).id, 1, today()); $('back').onclick = title; $('sBack').onclick = title; $('rank').onclick = () => window.PGBoard && PGBoard.open('drumfight'); $('mute').append(J.muteButton()); $('mute2').append(J.muteButton());

  function step(now) { const dt = Math.max(0, Math.min(.05, (now - last) / 1000 || 0)); last = now; T += dt; if (!g || g.paused) return;
    const est = rawT(); g.now += dt; if (Math.abs(est - g.now) > .12) g.now = est; else g.now += (est - g.now) * .12;
    for (const k of ['pD', 'pL', 'pR']) g[k] = Math.max(0, g[k] - dt * 7); g.hurt = Math.max(0, g.hurt - dt * 6); g.pop = Math.max(0, g.pop - dt * 6);
    if (!g.over) { const m = g.play.tick(g.now); if (m.length) g.msg = { t: '漏掉', c: '#c8b8c8', life: .4 }; if (g.now > g.tl.end + .6) { g.over = true; g.endT = 0 } } else { g.endT += dt; if (g.play.won) { g.poof = Math.min(1, g.endT / 1.2); if (Math.random() < .5) { const l = Lay(); g.fx.push({ x: l.dx + (Math.random() - .5) * 60, y: l.ly - 60 + (Math.random() - .5) * 40, vx: (Math.random() - .5) * 60, vy: -50, gr: 60, r: 3, c: ['#ffd34a', '#ff8a5a', '#8ac8ff'][Math.random() * 3 | 0], life: .7 }) } } if (g.endT > 1.8) return finish() }
    render(dt) }
  (function loop(now) { requestAnimationFrame(loop); step(now || performance.now()) })();
  window.__drum = { get g() { return g }, step, strike, play, finish, title, songs, render };
  title();
})();
