/* 下樓梯：畫面、操作、聲音。規則在 core.js（ST），外殼在 ../pg-arcade.js。 */
(function () {
  'use strict';
  const M = ST, J = window.PGJuice, sin = Math.sin, cos = Math.cos, TAU = 6.2832, O = '#0c1230', F = 'Arial,"PingFang TC","Noto Sans TC",sans-serif';
  let g, parts = [], held = new Map(), kb = {}, shake = 0, walk = 0, vw = 0; const h = (a, b) => { const q = sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q) };
  const P = (c, f, w = 1.3, s = O) => { g.beginPath(); f(); if (c) { g.fillStyle = c; g.fill() } if (w) { g.strokeStyle = s; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke() } };
  const el = (x, y, a, b, c, w, r = 0) => P(c, () => g.ellipse(x, y, a, b, r, 0, TAU), w), ln = (c, w, ...p) => P(null, () => { for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]) }, w, c), po = (c, p, w) => P(c, () => { for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); g.closePath() }, w), rr = (c, x, y, w, H, r = 0, o = 0) => P(c, () => g.roundRect(x, y, w, H, r), o), bx = (c, x, y, w, H) => { g.fillStyle = c; g.fillRect(x, y, w, H) };
  const lin = (a, b, ...c) => { const q = g.createLinearGradient(0, a, 0, b); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q }, at = (x, y, r, f, sx = 1, sy = sx) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(sx, sy); f(); g.restore() };
  const T = (s, x, y, z, c, al = 'left', it = '', o = 0) => { g.font = `${it} bold ${z}px ${F}`; g.textAlign = al; g.textBaseline = 'middle'; if (o) { g.lineWidth = o; g.strokeStyle = '#000'; g.lineJoin = 'round'; g.strokeText(s, x, y) } g.fillStyle = c; g.fillText(s, x, y) };
  const W = M.W, H = M.H, PW = M.PW, PH = M.PH;
  // 小孩：黃帽黃衣綠褲（自己設計：帽子上有小鴨嘴、背書包）
  function kid(s, t) {
    const air = !s.on, mv = Math.abs(vw) > 1, a = mv && !air ? sin(walk) : 0, b = mv && !air ? Math.abs(cos(walk)) * 1.6 : 0; if (s.hurt > 0 && Math.floor(s.hurt * 20) % 2) g.globalAlpha = .45;
    at(s.x, s.y, 0, () => {
      const L = air ? [-6, -3, 6, -5] : [a * 7, 0, -a * 7, 0]; for (let i = 0; i < 2; i++) { ln(O, 7, i ? 2.4 : -2.4, -12, L[i * 2], L[i * 2 + 1] - 3); ln(i ? '#3cae4c' : '#2a8a3a', 4.6, i ? 2.4 : -2.4, -12, L[i * 2], L[i * 2 + 1] - 4); el(L[i * 2] + 1.6, L[i * 2 + 1] - 2, 4.2, 2.4, '#e8483c', 1) }
      rr('#c8402c', -10, -23 - b, 6, 11, 2, 1); rr(lin(-25, -10, '#ffe95a', '#f0b41e'), -6.4, -24 - b, 13, 13, 3.4, 1.2);
      const u = air ? -9 : a * 5; ln(O, 6, 1, -21 - b, 5 + (air ? 6 : -a * 3), -14 - b + (air ? -12 : 0)); ln('#ffd8b0', 3.6, 1, -21 - b, 5 + (air ? 6 : -a * 3), -14 - b + (air ? -12 : 0)); if (air) { ln(O, 6, -2, -21, -10, -27); ln('#ffd8b0', 3.6, -2, -21, -10, -27) }
      el(1, -32 - b, 9, 8.4, '#ffdcb8', 1.2); el(5, -32 - b, 1.2, air ? 2 : 1.7, O, 0); el(.6, -32 - b, 1.1, air ? 2 : 1.7, O, 0); if (air) el(4, -27.6 - b, 1.5, 2, '#a02c2c', 0); else P(null, () => g.arc(3.4, -29.6 - b, 2.4, .3, 2.7), 1); el(-3, -29.6 - b, 1.6, 1.1, '#ff9a8a', 0);
      P(lin(-44, -33, '#fff07a', '#f8c020'), () => { g.moveTo(-9, -34 - b); g.bezierCurveTo(-10, -46 - b, 11, -46 - b, 10.6, -34 - b); g.closePath() }, 1.2); po('#ff9a2a', [8, -36.6 - b, 17, -34.6 - b, 9, -33 - b], 1.1)
    }, s.dir < 0 ? -.55 : .55, .55); g.globalAlpha = 1
  }
  // 地板（照原作配色）：一般＝淺藍石板、尖刺＝灰條白刺、彈簧＝綠邊黑白彈簧、輸送帶＝灰帶、翻板＝米白石板
  function plat(p, t) {
    const x = p.x, y = p.y, k = p.k; if (p.gone) { if (p.t > 0) at(x + PW / 2, y + PH / 2, 0, () => { g.globalAlpha = p.t * 2.5; slab(-PW / 2, -PH / 2 + (.4 - p.t) * 30, ['#f0e8d0', '#cfc09a', '#8a7c5a']); g.globalAlpha = 1 }, 1, Math.max(.05, p.t * 2.5)); return }
    if (k === 'n') slab(x, y, ['#d8ecff', '#94c4ee', '#4c7cb4'], p.id);
    else if (k === 's') { slab(x, y + 3, ['#f0f2f6', '#a8aeb8', '#5a606c']); for (let i = 0; i < 6; i++) { const X = x + 5 + i * 14.4; po('#5a606c', [X - 1, y + 4, X + 6.2, y - 10, X + 13.4, y + 4], 0); po('#eef0f6', [X, y + 3.5, X + 6.2, y - 9, X + 6.2, y + 3.5], 0); po('#b4bac6', [X + 6.2, y - 9, X + 12.4, y + 3.5, X + 6.2, y + 3.5], 0) } }
    else if (k === 'b') { const q = p.t > 0 ? 3 * sin(p.t * 25) : 0; bx('#0c0c10', x + 2, y + 2 - q, PW - 4, PH - 2 + q); for (let i = 0; i < 6; i++) { const X = x + 4 + i * 14.2; ln('#e8eef0', 1.6, X, y + 3 - q, X + 10, y + 5.5 - q * .5, X, y + 8, X + 10, y + PH - 1) } bx('#2a8a3a', x, y - q, PW, 3); bx('#7ae07a', x, y - q, PW, 1.3); bx('#2a8a3a', x, y + PH - 2, PW, 3); bx('#7ae07a', x, y + PH - 2, PW, 1) }
    else if (k === 'l' || k === 'r') { const d = k === 'l' ? -1 : 1; rr('#2c3038', x, y, PW, PH, 5.5, 0); rr('#8a909c', x + 1.5, y + 1.5, PW - 3, PH - 3, 4, 0); g.save(); g.beginPath(); g.rect(x + 3, y + 1.5, PW - 6, PH - 3); g.clip(); for (let i = -1; i < 12; i++) { const X = x + i * 9 + ((t * 50 * d) % 9 + 9) % 9; po('#3c4250', [X, y + 1.5, X + 4, y + 1.5, X + 4 + 3 * d, y + PH / 2, X + 4, y + PH - 1.5, X, y + PH - 1.5, X + 3 * d, y + PH / 2], 0) } g.restore(); for (const e of [x + 5.5, x + PW - 5.5]) el(e, y + PH / 2, 3.6, 3.6, '#d0d4dc', 1, 0) }
    else { const s = p.t > 0 ? sin(p.t * 40) * .06 : 0; at(x + PW / 2, y + PH / 2, s, () => slab(-PW / 2, -PH / 2, ['#fffaf0', '#dcd0b0', '#8a7c5a'], p.id)) }
  }
  function slab(x, y, c, id = 1) { bx(c[2], x, y, PW, PH); bx(c[1], x, y, PW - 1.5, PH - 1.5); bx(c[0], x, y, PW - 1.5, 1.6); bx(c[0], x, y, 1.6, PH - 1.5); g.globalAlpha = .45; for (let i = 0; i < 9; i++) bx(i % 2 ? c[0] : c[2], x + 3 + h(id, i) * (PW - 10), y + 3 + h(i, id) * (PH - 6), 3 + h(id + i, 2) * 5, 1.2); g.globalAlpha = 1 }
  // 兩側：淺藍方石磚一格一格疊；背景：深藍岩壁
  function wall(x, off) { const b = 18; bx('#24407c', x, 0, b, H); for (let j = -1; j < H / b + 1; j++) { const y = j * b - off % b; bx('#5a8ccc', x + 1, y + 1, b - 2, b - 2); bx('#9cc8f0', x + 1, y + 1, b - 2, 2.5); bx('#9cc8f0', x + 1, y + 1, 2.5, b - 2); bx('#36609c', x + 3, y + b - 3.5, b - 4, 2.5) } }
  function rock(off) { bx('#1a2ca8', 0, 0, W, H); for (let i = 0; i < 120; i++) { const u = h(i, 1) * W, v = ((h(i, 2) * 700 - off) % 700 + 700) % 700 - 40, r = 6 + h(i, 3) * 16, c = i % 4 === 0 ? '#3a56d8' : i % 4 === 3 ? '#2440c0' : '#0c1868'; P(c, () => { for (let a = 0; a < 7; a++) { const l = r * (.4 + h(i, a + 5) * .8); g[a ? 'lineTo' : 'moveTo'](u + cos(a * .9 + i) * l * 1.8, v + sin(a * .9 + i) * l * .45) } g.closePath() }, 0) } }
  const tn = (...a) => J.tone(...a), puff = (x, y, n, c) => { for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - .5) * 170, vy: -Math.random() * 120, t: .3 + Math.random() * .3, c, r: 1.5 + Math.random() * 2.5 }) };
  function fx(s) { for (const e of s.ev) switch (e.k) { case 'land': case 'flip': tn(320, .05, 'square', .04); puff(s.x, s.y, 3, '#a8c0e4'); break; case 'spring': tn(300, .18, 'square', .07, 0, 900); J.buzz(10); break; case 'hurt': tn(200, .22, 'sawtooth', .1, 0, 70); J.buzz([20, 20, 40]); shake = .25; puff(s.x, s.y - 20, 12, '#ff5a4a'); break; case 'floor': if (s.floor % 10 === 0) J.sfx('good'); break; case 'die': tn(500, .5, 'square', .08, 0, 60); break } }
  const dir = () => { let d = (kb.ArrowRight || kb.KeyD ? 1 : 0) - (kb.ArrowLeft || kb.KeyA ? 1 : 0); for (const v of held.values()) d = v; return d };
  // 版面照原作：上方 LIFE＋斜體大字「地下0000階」、左邊豎井、右邊（直式在下方）標題與難度／紀錄面板
  const FW = W + 36, FH = H + 14, HUD = 46;
  function frame(x, y, w, hh) { bx('#9aa0aa', x, y, w, hh); bx('#5c626c', x + 2, y + 2, w - 2, hh - 2); bx('#40444c', x + 4, y + 4, w - 8, hh - 8) }
  function side(x, y, w, hh, s, port) {
    const best = PGArcade.ls.get('st.best', 0), rec = '地下' + String(Math.max(best, s ? s.floor : 0)).padStart(4, '0') + '階';
    if (port) { T('下樓梯', x + 4, y + hh / 2, 20, '#b4bac4', 'left', 'italic', 0); T('難度：普通', x + w * .45, y + hh / 2 - 9, 12, '#fff', 'left'); T('紀錄：' + rec, x + w * .45, y + hh / 2 + 9, 12, '#fff', 'left'); return }
    T('下樓梯', x + w / 2, y + 30, 30, '#b4bac4', 'center', 'italic', 0); T('SHAFT GAME', x + w / 2, y + 54, 11, '#8a909a', 'center', 'italic'); T('難度：', x + 8, y + 96, 15, '#fff'); T('普通', x + w - 10, y + 118, 15, '#fff', 'right'); T('紀錄：', x + 8, y + 156, 15, '#fff'); T(rec, x + w - 10, y + 178, 15, '#fff', 'right')
  }
  function hud(x, y, w, s, t, port) {
    T('LIFE', x + 30, y + 12, 15, '#ff8ad8', 'left', 'italic', 3); const n = M.HP, bw = 7.2; bx('#1a1a1a', x + 18, y + 22, n * bw + 3, 15); for (let i = 0; i < n; i++) { const on = s && i < s.hp; bx(on ? '#ffe03a' : '#3a2a2a', x + 20 + i * bw, y + 24, bw - 1.6, 11); if (on) bx('#fff6a8', x + 20 + i * bw, y + 24, bw - 1.6, 3); else bx('#a03030', x + 20 + i * bw, y + 24, 1.4, 11) }
    const f = '地下' + String(s ? s.floor : 0).padStart(4, '0') + '階'; g.save(); g.font = `italic 900 ${port ? 25 : 30}px ${F}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#1a2010'; g.strokeText(f, x + (port ? 118 : 130), y + HUD / 2); g.fillStyle = lin(y + 8, y + 38, '#f4ffb0', '#c8f03a', '#7aa810'); g.fillText(f, x + (port ? 118 : 130), y + HUD / 2); g.restore()
  }
  function draw(q, VW, VH, s, t, safe) {
    g = q; const port = VH > VW * 1.1, d = s || demo, VWd = port ? FW : FW + 150, VHd = HUD + FH + (port ? 44 : 0), K = Math.min(VW / VWd, (VH - safe - (port ? 70 : 0)) / VHd), X0 = (VW - VWd * K) / 2, Y0 = safe + (port ? 0 : Math.max(0, (VH - safe - VHd * K) / 2)), foot = VH - (Y0 + VHd * K);
    bx('#141418', 0, 0, VW, VH); g.save(); g.globalAlpha = .5; for (let i = 0; i < 40; i++) { const u = h(i, 7) * VW, v = h(i, 8) * VH; ln('#26262c', 3, u, v, u + 40, v - 26) } g.restore();
    g.save(); g.translate(X0, Y0); g.scale(K, K); hud(0, 0, FW, s, t, port); if (port) side(4, HUD + FH, FW - 8, 44, s, true); else side(FW + 4, HUD, 142, FH, s, false);
    frame(0, HUD, FW, FH); g.save(); g.translate(18, HUD + 7); if (shake > 0) g.translate((Math.random() - .5) * 5, (Math.random() - .5) * 5); const off = d.scroll;
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); rock(off); for (const p of d.ps) plat(p, t); if (!(d.over && d.y > H)) kid(d, t); for (const p of parts) { g.globalAlpha = Math.min(1, p.t * 4); el(p.x, p.y, p.r, p.r, p.c, 0) } g.globalAlpha = 1;
    bx('#6a7080', 0, 0, W, 4); for (let i = 0; i < 30; i++) po(i % 2 ? '#f4f6fa' : '#dfe3ea', [i * 12, 3, i * 12 + 6, M.TOP + 2, i * 12 + 12, 3], .6); g.restore(); wall(-16, off); wall(W - 2, off); g.restore(); g.restore();
    if (!s) return;
    if (foot > 40) { const c = dir(), y = VH - foot / 2; for (const k of [-1, 1]) { g.globalAlpha = c === k ? 1 : .45; po(c === k ? '#ffe03a' : '#8aa4e0', [VW / 2 + k * VW * .3, y - 20, VW / 2 + k * (VW * .3 + 24), y, VW / 2 + k * VW * .3, y + 20], 2) } g.globalAlpha = 1 }
    else if (s.t < 3) { g.globalAlpha = .7 * Math.min(1, 3 - s.t); for (const k of [-1, 1]) po('#ffe03a', [VW / 2 + k * VW * .34, VH * .6 - 24, VW / 2 + k * (VW * .34 + 28), VH * .6, VW / 2 + k * VW * .34, VH * .6 + 24], 2); g.globalAlpha = 1 }
  }
  const demo = M.newGame({ seed: 12 }); for (let i = 0; i < 40; i++) M.step(demo, 0, 1 / 60); 'nsbrlf'.split('').forEach((k, i) => { if (demo.ps[i + 2]) demo.ps[i + 2].k = k }); let acc = 0;
  const A = PGArcade({ id: 'stairs', start() { parts = []; held.clear(); shake = 0; acc = 0; return M.newGame({ seed: Math.random() * 1e9 | 0 }) },
    tick(dt, s) { acc += dt; while (acc > 1 / 60) { acc -= 1 / 60; const x = s.x; M.step(s, dir(), 1 / 60); vw = dir(); if (vw) walk += .3; fx(s) } for (const p of parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 400 * dt } parts = parts.filter(p => p.t > 0); shake = Math.max(0, shake - dt); if (s.over) A.end(.9) },
    draw, down(x, y, id) { held.set(id, x < A.W / 2 ? -1 : 1) }, move(x, y, id) { if (held.has(id)) held.set(id, x < A.W / 2 ? -1 : 1) }, up(id) { held.delete(id) }, lift() { held.clear(); kb = {} }, key(c, d) { kb[c] = d },
    over(s) { const [b, nw] = PGArcade.best('st', s.floor); return { t: s.why, d: `地下 ${s.floor} 階`, p: `撐了 ${Math.round(s.t)} 秒・` + (nw ? '個人新紀錄' : `個人最佳 ${b} 階`), score: s.floor || null, submit: (v, e) => PGBoard.submit('stairs', v, e) } } });
  window.__icon = (c, m) => { g = c; g.fillStyle = lin(0, 512, '#1c3488', '#0a1030'); g.fillRect(0, 0, 512, 512); at(256, 256, 0, () => { at(-190, 120, 0, () => plat({ x: 0, y: 0, k: 'n', id: 3 }, 0), 4.2); at(-250, -120, 0, () => plat({ x: 0, y: 0, k: 's', id: 5 }, 0), 2.6); vw = 0; at(30, 116, 0, () => kid({ x: 0, y: 0, dir: 1, hurt: 0, on: null }, 0), 9) }, m ? .74 : .96) };
})();
