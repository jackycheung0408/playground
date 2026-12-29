/* 雪地大亂戰：畫面、操作、聲音。規則在 core.js（SC），外殼在 ../pg-arcade.js。 */
(function () {
  'use strict';
  const C = SC, J = window.PGJuice, TAU = Math.PI * 2, F = 'Arial,"PingFang TC","Noto Sans TC",sans-serif', O = '#1c2a3a';
  let g, W = 0, H = 0, ox = 0, oy = 0, sx = 1, sy = 1, u = 1, mode = null, pid = null, fx = [], banner = 0, flakes = [];
  const sfx = (f, d, ty = 'sine', v = .12, f2) => { try { if (J.tone) J.tone(f, d, ty, v, 0, f2) } catch (e) { } };
  const P = (c, f, w = 0, s = O) => { g.beginPath(); f(); if (c) { g.fillStyle = c; g.fill() } if (w) { g.strokeStyle = s; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke() } };
  const el = (x, y, a, b, c, w, s) => P(c, () => g.ellipse(x, y, Math.max(.1, a), Math.max(.1, b), 0, 0, TAU), w, s);
  const T = (s, x, y, z, c, al = 'center', o = 0) => { g.font = `900 ${z}px ${F}`; g.textAlign = al; g.textBaseline = 'middle'; if (o) { g.lineWidth = o; g.strokeStyle = O; g.lineJoin = 'round'; g.strokeText(s, x, y) } g.fillStyle = c; g.fillText(s, x, y) };
  // 世界 → 畫面：雪地填滿整個畫面（長寬比例最多拉 1.5 倍），人物大小用 u
  function fit(w, h, safe) { W = w; H = h; const top = safe + 40, aw = w - 16, ah = h - top - 10; sx = aw / C.S; sy = ah / C.S; if (sx > sy * 1.5) sx = sy * 1.5; if (sy > sx * 1.5) sy = sx * 1.5; ox = (w - C.S * sx) / 2; oy = top + (ah - C.S * sy) / 2; u = Math.min(1.9, Math.max(.8, Math.min(sx, sy) * 1.55)) }
  const X = x => ox + x * sx, Y = y => oy + y * sy, wx = x => (x - ox) / sx, wy = y => (y - oy) / sy;
  function ground() {
    const q = g.createLinearGradient(0, 0, W * .3, H); q.addColorStop(0, '#f6fbff'); q.addColorStop(.55, '#ffffff'); q.addColorStop(1, '#e4eef7'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    if (!flakes.length) for (let i = 0; i < 70; i++) flakes.push([Math.random(), Math.random(), .5 + Math.random() * 1.6]);
    for (const [a, b, r] of flakes) el(a * W, b * H, r * 5, r * 1.6, 'rgba(170,196,224,.18)');
  }
  // C 形雪堡：一圈厚雪，缺口朝對方
  function fort(f, open) {
    const x = X(f.x), y = Y(f.y), a = f.r * sx, b = f.r * sy * .62;
    el(x + 10 * u, y + 6 * u, a * 1.1, b * 1.15, 'rgba(120,150,190,.18)');
    g.save(); g.lineCap = 'round';
    for (const [w, c, dy] of [[a * .62, '#a9c4e0', 4 * u], [a * .54, '#d6e6f5', 0], [a * .32, '#ffffff', -5 * u]]) { g.beginPath(); g.ellipse(x, y + dy, a * .78, b * .78, 0, open + .75, open + TAU - .75); g.strokeStyle = c; g.lineWidth = w; g.stroke() }
    g.restore();
  }
  // 小人：腳底在 (x,y)。紅隊背對鏡頭（帽子＋白毛球），綠隊看得到臉
  function kid(k, t) {
    const x = X(k.x), y = Y(k.y), z = u, red = k.team === 1, c1 = red ? '#e8302a' : '#2fa83a', c2 = red ? '#a8141a' : '#167a26', c3 = red ? '#ff7a6a' : '#7ee07a';
    el(x + 12 * z, y - 1 * z, 15 * z, 5 * z, 'rgba(110,140,180,.28)');
    if (k.down) { g.save(); g.translate(x, y - 6 * z); el(0, 0, 20 * z, 8 * z, c1, 1.2 * z, c2); el(-17 * z, -1 * z, 9 * z, 8 * z, red ? c1 : '#ffd9b8', 1.2 * z, c2); el(21 * z, 2 * z, 5 * z, 3 * z, '#2c3fa0'); for (let i = 0; i < 3; i++) el(-8 * z + i * 8 * z, -4 * z, 4 * z, 2.5 * z, '#fff'); g.restore(); return }
    const bob = k.ch > 0 ? 0 : Math.sin(t * 9 + k.x) * (Math.hypot(k.tx - k.x, k.ty - k.y) > 2 ? 1.6 : 0), f = k.face, hit = k.hit > 0;
    g.save(); g.translate(x, y + bob * z);
    for (const s of [-1, 1]) el(s * 5 * z, -2 * z, 5 * z, 3.2 * z, '#2c3fa0');
    const body = g.createRadialGradient(-4 * z, -22 * z, 2 * z, 0, -16 * z, 16 * z); body.addColorStop(0, hit ? '#fff' : c3); body.addColorStop(1, hit ? '#ffd0d0' : c1);
    P(body, () => { g.moveTo(-11 * z, -4 * z); g.quadraticCurveTo(-13 * z, -22 * z, 0, -24 * z); g.quadraticCurveTo(13 * z, -22 * z, 11 * z, -4 * z); g.quadraticCurveTo(0, 0, -11 * z, -4 * z) }, 1.1 * z, c2);
    if (k.ch > 0) { el(f * 13 * z, -26 * z, 4.5 * z, 4.5 * z, c1, 1 * z, c2); el(f * 15 * z, -31 * z, 4.5 * z, 4.5 * z, '#fff', .8 * z, '#9ab') } else el(f * 11 * z, -12 * z, 4.5 * z, 4 * z, c1, 1 * z, c2);
    if (red) { el(0, -30 * z, 11 * z, 10.5 * z, c1, 1.1 * z, c2); el(-3 * z, -33 * z, 5 * z, 4 * z, c3); el(f * 6 * z, -38 * z, 4 * z, 4 * z, '#fff', .8 * z, '#9ab') }
    else { el(0, -30 * z, 11 * z, 10.5 * z, c1, 1.1 * z, c2); el(-f * 1.5 * z, -27 * z, 8 * z, 7 * z, '#ffd9b8'); el(-f * 4 * z, -28 * z, 1.4 * z, 1.8 * z, O); el(-f * -1 * z, -28 * z, 1.4 * z, 1.8 * z, O); el(-f * 1.5 * z, -24 * z, 2 * z, 1 * z, '#e07060'); el(f * 5 * z, -40 * z, 3.6 * z, 3.6 * z, '#fff', .8 * z, '#9ab') }
    if (!k.down && k.hp < C.HP) for (let i = 0; i < C.HP - k.hp; i++) el((-6 + i * 6) * z, -48 * z, 2.4 * z, 2.4 * z, '#9ab8d8');
    g.restore();
  }
  function ring(k) { const x = X(k.x), y = Y(k.y), a = 22 * u, b = 8 * u; el(x, y, a, b, 'rgba(120,170,230,.12)', 1.6 * u, '#3a78c8'); g.strokeStyle = '#3a78c8'; g.lineWidth = 1.6 * u; for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1]]) { g.beginPath(); g.moveTo(x + dx * a, y + dy * b); g.lineTo(x + dx * (a + 5 * u), y + dy * (b + 3 * u)); g.stroke() } }
  function meter(k) { const p = C.pow(k); if (!p) return; const n = Math.ceil(p * 8), x = X(k.x) + 18 * u, y = Y(k.y) - 6 * u; for (let i = 0; i < n; i++) { g.fillStyle = i > 5 ? '#e8c020' : '#2fb83a'; g.fillRect(x, y - i * 4.4 * u, 9 * u, 2.6 * u) } }
  function draw(gg, w, h, s, t, safe) {
    g = gg; if (w !== W || h !== H) fit(w, h, safe); ground();
    C.FORTS.forEach((f, i) => fort(f, i ? -2.2 : .9));
    if (!s) { const demo = [[.18, .14, 0], [.32, .1, 0], [.12, .3, 0], [.8, .86, 1], [.62, .9, 1], [.9, .68, 1]]; demo.forEach(([a, b, tm]) => kid({ team: tm, x: a * C.S, y: b * C.S, tx: 0, ty: 0, face: tm ? -1 : 1, hp: 3, ch: 0, hit: 0 }, t)); return }
    for (const b of s.balls) el(X(b.x) + 3 * u, Y(b.y), 4 * u, 1.8 * u, 'rgba(90,110,140,.35)');
    const ks = s.kids.slice().sort((a, b) => a.y - b.y); if (s.sel && !s.sel.down) ring(s.sel); for (const k of ks) kid(k, t); if (s.sel && !s.sel.down) meter(s.sel);
    for (const b of s.balls) el(X(b.x), Y(b.y) - b.z * u * .9, 4.2 * u, 4.2 * u, '#fff', 1.2 * u, '#7f9cbc');
    if (s.sel && s.sel.ch > 0 && mode === 'aim') { const k = s.sel, p = C.pow(k), dx = k.ax - k.x, dy = k.ay - k.y, L = Math.hypot(dx, dy) || 1, d = 110 + p * 610; g.setLineDash([2 * u, 6 * u]); g.strokeStyle = 'rgba(58,120,200,.4)'; g.lineWidth = 1.5 * u; g.beginPath(); g.moveTo(X(k.x), Y(k.y)); g.lineTo(X(k.x + dx / L * d), Y(k.y + dy / L * d)); g.stroke(); g.setLineDash([]) }
    for (const e of s.ev) { if (e.k === 'splat' || e.k === 'fort' || e.k === 'hit') fx.push({ x: e.x, y: e.y, t: 0, big: e.k === 'hit' }); if (e.k === 'throw') sfx(e.team ? 520 : 380, .08, 'triangle', .07, 260); if (e.k === 'hit') { sfx(e.team ? 160 : 240, .14, 'square', .08, 80); if (e.team) J.buzz(24) } if (e.k === 'down') sfx(e.team ? 120 : 600, .3, 'sawtooth', .06, e.team ? 60 : 900); if (e.k === 'level') banner = 1.6; if (e.k === 'clear') J.sfx('win') }
    s.ev = []; fx = fx.filter(f => (f.t += 1 / 60) < .5);
    for (const f of fx) { const k = 1 - f.t / .5, r = (f.big ? 14 : 8) * u * (1 + f.t * 2); g.globalAlpha = k; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + f.x; el(X(f.x) + Math.cos(a) * r, Y(f.y) - 4 * u + Math.sin(a) * r * .5, 2.6 * u, 2 * u, '#fff', 1 * u, '#a8c0dc') } g.globalAlpha = 1 }
    if (A.run) T(`第 ${s.lv} 關`, 12, safe + 24, 17, O, 'left'); if (A.run) T(`砸倒 ${s.score}`, 84, safe + 24, 17, '#2fa83a', 'left');
    if (banner > 0) { banner -= 1 / 60; g.globalAlpha = Math.min(1, banner * 2); T(`第 ${s.lv} 關`, W / 2, H * .45, 40, '#fff', 'center', 7); T(`綠隊 ${C.alive(s, 0).length} 人`, W / 2, H * .45 + 40, 20, '#fff', 'center', 5); g.globalAlpha = 1 }
  }
  const A = PGArcade({
    id: 'snow', resize: fit,
    start() { mode = null; pid = null; fx = []; banner = 0; return C.newGame({ seed: Math.random() * 1e9 | 0 }) },
    tick(dt, s) { C.step(s, dt); if (s.over) A.end(1.2) },
    draw,
    down(x, y, id) { const s = A.S; if (!s || pid !== null) return; pid = id; const k = C.at(s, wx(x), wy(y)); if (k) { C.grab(s, k); mode = 'drag'; J.buzz(12) } else if (C.charge(s, wx(x), wy(y))) mode = 'aim'; else mode = null },
    move(x, y, id) { const s = A.S; if (!s || id !== pid) return; if (mode === 'drag') C.walkTo(s, wx(x), wy(y) + 30); else if (mode === 'aim' && s.sel) { s.sel.ax = wx(x); s.sel.ay = wy(y) } },
    up(id) { const s = A.S; if (id !== pid) return; pid = null; if (s && mode === 'aim') C.release(s); mode = null },
    lift() { pid = null; if (A.S && A.S.sel) A.S.sel.ch = 0; mode = null },
    over(s) { const [b, nw] = PGArcade.best('snow', s.score); return { t: '三個都倒下了', d: `砸倒 ${s.score} 人`, p: `打到第 ${s.lv} 關・` + (nw ? '個人新紀錄' : `個人最佳 ${b} 人`), score: s.score || null, submit: (v, e) => PGBoard.submit('snow', v, e) } }
  });
  window.__icon = (c, m) => { g = c; const z0 = m ? .78 : 1; const q = c.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#eaf4ff'); q.addColorStop(1, '#bcd6ee'); c.fillStyle = q; c.fillRect(0, 0, 512, 512); W = 512; H = 512; ox = 256 - 380 * z0 * .5; oy = 256 - 380 * z0 * .5; sx = sy = .5 * z0; u = 5.2 * z0; kid({ team: 1, x: 380, y: 560, tx: 0, ty: 0, face: -1, hp: 3, ch: 1, hit: 0 }, 0); c.beginPath(); el(150, 150, 40 * z0, 40 * z0, '#fff', 8 * z0, '#7f9cbc'); W = H = 0 };
})();
