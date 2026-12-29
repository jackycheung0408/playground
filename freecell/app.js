/* 新接龍：畫面、操作。規則在 core.js（FC），外殼在 ../pg-arcade.js。
 * 版面照 Windows 95／98／XP 內建版：綠色桌面，左上 4 個暫放格、右上 4 個完成格、中間國王頭像（會看向游標那邊），下面 8 排。 */
(function () {
  'use strict';
  const C = FC, J = window.PGJuice, $ = q => document.querySelector(q), FONT = 'Arial,"Helvetica Neue",sans-serif';
  const GREEN = '#007f00', DARK = '#004a00', LINE = '#003000';
  let g, api, L = null, look = -1, drag = null, banner = 0; const pos = new Map();
  // ── 版面 ──
  function layout() { const W = api.W, H = api.H, pad = W < 400 ? 4 : 10, gap = W < 400 ? 2 : Math.max(4, W * .01), top = api.safe + 50, bot = 62;
    let w = Math.floor((W - 2 * pad - 7 * gap) / 8), kw0 = Math.max(26, w * .6); w = Math.min(w, Math.floor((W - 2 * pad - 6 * gap - kw0 - 2 * gap) / 8), 96);
    const availH = H - top - bot; w = Math.min(w, Math.floor(availH / (1.4 * 2 + 11 * .3 * 1.4 + .2) )); w = Math.max(w, 30); const h = Math.round(w * 1.4), kw = Math.max(26, Math.round(w * .6));
    const totT = 8 * w + 6 * gap + kw + 2 * gap, x0 = Math.round((W - totT) / 2), fx = [], hx = []; for (let i = 0; i < 4; i++) { fx.push(x0 + i * (w + gap)); hx.push(x0 + 4 * (w + gap) + kw + gap + i * (w + gap)) }
    const span = Math.min(W - 2 * pad, totT + 40), cg = (span - 8 * w) / 7, cx0 = Math.round((W - span) / 2), cx = []; for (let i = 0; i < 8; i++) cx.push(Math.round(cx0 + i * (w + cg)));
    L = { W, H, w, h, gap, top, y0: top, ty: top + h + Math.max(8, h * .14), bottom: H - bot, fx, hx, kx: x0 + 4 * (w + gap) - gap + gap, kw, cx, r: Math.max(3, w * .08) } }
  function colOff(len) { const max = L.h * .34, room = L.bottom - L.ty - L.h; return len > 1 ? Math.max(Math.min(14, max), Math.min(max, room / (len - 1))) : max }
  // 每張牌該在的位置
  function targets(s) { const t = new Map(); s.cols.forEach((col, i) => { const o = colOff(col.length); col.forEach((c, k) => t.set(c, { x: L.cx[i], y: L.ty + k * o, z: 100 + k })) }); s.free.forEach((c, i) => { if (c >= 0) t.set(c, { x: L.fx[i], y: L.y0, z: 50 }) });
    for (let su = 0; su < 4; su++) for (let r = 0; r <= s.home[su]; r++) t.set(r * 4 + su, { x: L.hx[su], y: L.y0, z: 10 + r });
    if (drag && drag.on) drag.cards.forEach((c, k) => t.set(c, { x: drag.x - drag.dx, y: drag.y - drag.dy + k * colOff(1), z: 900 + k, now: 1 })); return t }
  // ── 牌面 ──
  function suit(x, y, s, k) { g.fillStyle = k === 1 || k === 2 ? '#d00000' : '#000'; g.beginPath();
    if (k === 1) { g.moveTo(x, y - s); g.lineTo(x + s * .72, y); g.lineTo(x, y + s); g.lineTo(x - s * .72, y) }
    else if (k === 2) { g.moveTo(x, y + s * .9); g.bezierCurveTo(x - s * 1.25, y - s * .05, x - s * .7, y - s * 1.15, x, y - s * .45); g.bezierCurveTo(x + s * .7, y - s * 1.15, x + s * 1.25, y - s * .05, x, y + s * .9) }
    else if (k === 3) { g.moveTo(x, y - s); g.bezierCurveTo(x + s * .3, y - s * .5, x + s * 1.15, y - s * .05, x + s * .55, y + s * .5); g.quadraticCurveTo(x + s * .2, y + s * .62, x + s * .08, y + s * .35); g.lineTo(x + s * .3, y + s); g.lineTo(x - s * .3, y + s); g.lineTo(x - s * .08, y + s * .35); g.quadraticCurveTo(x - s * .2, y + s * .62, x - s * .55, y + s * .5); g.bezierCurveTo(x - s * 1.15, y - s * .05, x - s * .3, y - s * .5, x, y - s) }
    else { const r = s * .42; g.arc(x, y - s * .45, r, 0, 7); g.moveTo(x - s * .48 + r, y + s * .12); g.arc(x - s * .48, y + s * .12, r, 0, 7); g.moveTo(x + s * .48 + r, y + s * .12); g.arc(x + s * .48, y + s * .12, r, 0, 7); g.moveTo(x - s * .1, y); g.lineTo(x - s * .3, y + s); g.lineTo(x + s * .3, y + s); g.lineTo(x + s * .1, y) } g.fill() }
  const RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  // 數字牌中間的花色排法（照一般撲克牌）
  const PIPS = { 1: [[.5, .5]], 2: [[.5, .2], [.5, .8]], 3: [[.5, .2], [.5, .5], [.5, .8]], 4: [[.3, .2], [.7, .2], [.3, .8], [.7, .8]], 5: [[.3, .2], [.7, .2], [.5, .5], [.3, .8], [.7, .8]], 6: [[.3, .2], [.7, .2], [.3, .5], [.7, .5], [.3, .8], [.7, .8]], 7: [[.3, .2], [.7, .2], [.5, .35], [.3, .5], [.7, .5], [.3, .8], [.7, .8]], 8: [[.3, .2], [.7, .2], [.5, .35], [.3, .5], [.7, .5], [.5, .65], [.3, .8], [.7, .8]], 9: [[.3, .2], [.7, .2], [.3, .4], [.7, .4], [.5, .5], [.3, .6], [.7, .6], [.3, .8], [.7, .8]], 10: [[.3, .2], [.7, .2], [.5, .3], [.3, .4], [.7, .4], [.3, .6], [.7, .6], [.5, .7], [.3, .8], [.7, .8]] };
  function rr(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r) }
  function card(c, x, y, hi) { const w = L.w, h = L.h, r = L.r, k = C.su(c), n = C.rk(c), col = C.red(c) ? '#d00000' : '#000';
    rr(x, y, w, h, r); g.fillStyle = hi ? '#e8f0ff' : '#fff'; g.fill(); g.strokeStyle = '#333'; g.lineWidth = 1; g.stroke();
    const fz = Math.max(12, Math.round(w * .34)); g.font = `bold ${fz}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillStyle = col; const t = RK[n]; g.fillText(t, x + Math.max(2, w * .06), y + Math.max(2, w * .05));
    const tw = g.measureText(t).width, ss = Math.max(4.5, fz * .36); suit(x + Math.max(2, w * .06) + tw + ss + 2, y + Math.max(2, w * .05) + fz * .45, ss, k);
    const ix = x + w * .14, iy = y + fz + w * .12, iw = w * .72, ih = h - (fz + w * .12) - w * .1;
    if (n >= 10) { rr(ix, iy, iw, ih, 2); g.fillStyle = ['#fff3c4', '#ffe6e6', '#e6eeff'][n - 10]; g.fill(); g.strokeStyle = col; g.lineWidth = 1; g.stroke(); face(ix + iw / 2, iy + ih * .55, Math.min(iw, ih) * .42, n, col, k) }
    else if (n === 0) suit(x + w / 2, iy + ih / 2, Math.min(w * .26, ih * .3), k);
    else { const ps = Math.max(3, Math.min(w * .1, ih * .1)); for (const [a, b] of PIPS[n + 1]) suit(ix + a * iw, iy + b * ih, ps, k) } }
  // J／Q／K：自己畫的小人頭
  function face(x, y, s, n, col, k) { g.fillStyle = '#ffd8b0'; g.beginPath(); g.arc(x, y, s * .55, 0, 7); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#000'; for (const q of [-1, 1]) { g.beginPath(); g.arc(x + q * s * .2, y - s * .08, s * .07, 0, 7); g.fill() }
    g.beginPath(); g.arc(x, y + s * .12, s * .2, .3, 2.8); g.stroke(); g.fillStyle = n === 12 ? '#f0b000' : n === 11 ? '#d00000' : '#2050c0';
    g.beginPath(); if (n === 12) { g.moveTo(x - s * .55, y - s * .45); g.lineTo(x - s * .55, y - s * 1.05); g.lineTo(x - s * .25, y - s * .75); g.lineTo(x, y - s * 1.1); g.lineTo(x + s * .25, y - s * .75); g.lineTo(x + s * .55, y - s * 1.05); g.lineTo(x + s * .55, y - s * .45) } else if (n === 11) { g.ellipse(x, y - s * .55, s * .6, s * .28, 0, 3.14, 6.29); g.lineTo(x + s * .6, y - s * .45); g.lineTo(x - s * .6, y - s * .45) } else { g.moveTo(x - s * .6, y - s * .4); g.quadraticCurveTo(x, y - s * 1.2, x + s * .6, y - s * .4) } g.fill(); g.stroke();
    suit(x + s * .75, y + s * .7, s * .22, k) }
  function slot(x, y) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, y, L.w, L.h); g.strokeStyle = LINE; g.lineWidth = 1.5; g.strokeRect(x + .5, y + .5, L.w - 1, L.h - 1); g.strokeStyle = 'rgba(120,255,120,.35)'; g.beginPath(); g.moveTo(x + L.w - .5, y + 1); g.lineTo(x + L.w - .5, y + L.h - .5); g.lineTo(x + 1, y + L.h - .5); g.stroke() }
  // 國王頭像：看向左（暫放格）或右（完成格）；過關時笑
  function king(x, y, w, dir, happy) { const h = w; g.fillStyle = '#fff'; g.fillRect(x, y, w, h); g.strokeStyle = '#000'; g.lineWidth = 1; g.strokeRect(x + .5, y + .5, w - 1, h - 1); const c = x + w / 2, m = y + h * .6, s = w * .34;
    g.fillStyle = '#ffd8b0'; g.beginPath(); g.arc(c, m, s, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#f0b000'; g.beginPath(); g.moveTo(c - s, m - s * .55); g.lineTo(c - s, m - s * 1.35); g.lineTo(c - s * .45, m - s); g.lineTo(c, m - s * 1.45); g.lineTo(c + s * .45, m - s); g.lineTo(c + s, m - s * 1.35); g.lineTo(c + s, m - s * .55); g.fill(); g.stroke();
    g.fillStyle = '#000'; for (const q of [-1, 1]) { g.beginPath(); g.arc(c + q * s * .38 + dir * s * .18, m - s * .12, s * .11, 0, 7); g.fill() } g.fillStyle = '#8a4a20'; g.beginPath(); g.ellipse(c + dir * s * .1, m + s * .5, s * .5, s * .22, 0, 0, 7); g.fill();
    g.strokeStyle = '#000'; g.beginPath(); if (happy) g.arc(c + dir * s * .1, m + s * .2, s * .28, .3, 2.8); else { g.moveTo(c - s * .2 + dir * s * .12, m + s * .3); g.lineTo(c + s * .2 + dir * s * .12, m + s * .3) } g.stroke() }
  // ── 流程 ──
  function snap(S) { S.hist.push(C.clone(S.s)); if (S.hist.length > 300) S.hist.shift() }
  function tryMove(S, from, to, n) { const s = S.s; if (!C.legal(s, from, to, n)) return false; snap(S); C.apply(s, from, to, n); S.auto = .18; J.sfx(to.t === 'h' ? 'coin' : 'put'); return true }
  function tapAt(S, hit) { const s = S.s; if (!hit || hit.t === 'h') return; const n = hit.t === 'c' ? s.cols[hit.i].length - hit.k : 1; if (hit.t === 'c' && n > C.run(s.cols[hit.i])) { bad(); return }
    const m = C.smart(s, { t: hit.t, i: hit.i }, n > 1 ? n : 0); if (!m || !tryMove(S, { t: hit.t, i: hit.i }, m.to, m.n)) bad() }
  function bad() { J.sfx('bad'); J.buzz(25) }
  function hitTest(S, x, y) { const s = S.s; if (y >= L.y0 && y <= L.y0 + L.h) { for (let i = 0; i < 4; i++) { if (x >= L.fx[i] && x <= L.fx[i] + L.w) return { t: 'f', i }; if (x >= L.hx[i] && x <= L.hx[i] + L.w) return { t: 'h', i } } return null }
    for (let i = 0; i < 8; i++) { if (x < L.cx[i] || x > L.cx[i] + L.w) continue; const col = s.cols[i], o = colOff(col.length); if (!col.length) return y >= L.ty ? { t: 'c', i, k: 0, empty: 1 } : null; for (let k = col.length - 1; k >= 0; k--) { const cy = L.ty + k * o; if (y >= cy && y <= cy + (k === col.length - 1 ? L.h : o)) return { t: 'c', i, k } } } return null }
  function dropTarget(x, y) { if (y < L.y0 + L.h + 6) { let b = null, bd = 1e9; for (let i = 0; i < 4; i++) for (const [t, xx] of [['f', L.fx[i]], ['h', L.hx[i]]]) { const d = Math.abs(x - (xx + L.w / 2)); if (d < bd) { bd = d; b = { t, i } } } return bd < L.w ? b : null }
    let b = 0, bd = 1e9; for (let i = 0; i < 8; i++) { const d = Math.abs(x - (L.cx[i] + L.w / 2)); if (d < bd) { bd = d; b = i } } return { t: 'c', i: b } }
  function down(x, y, id) { const S = api.S; if (!S || S.done || drag) return; look = x < api.W / 2 ? -1 : 1; const hit = hitTest(S, x, y); if (!hit || hit.t === 'h' || hit.empty) return; const s = S.s;
    let cards, n = 1; if (hit.t === 'f') { if (s.free[hit.i] < 0) return; cards = [s.free[hit.i]] } else { const col = s.cols[hit.i]; n = col.length - hit.k; cards = col.slice(hit.k) }
    const p = pos.get(cards[0]) || { x, y }; drag = { id, hit, n, cards, sx: x, sy: y, x, y, dx: x - p.x, dy: y - p.y, on: false } }
  function move(x, y, id) { look = x < api.W / 2 ? -1 : 1; if (!drag || drag.id !== id) return; drag.x = x; drag.y = y; if (!drag.on && Math.hypot(x - drag.sx, y - drag.sy) > 8) { if (drag.hit.t === 'c' && drag.n > C.run(api.S.s.cols[drag.hit.i])) { drag = null; bad(); return } drag.on = true } }
  function up(id) { const S = api.S; if (!drag || drag.id !== id) return; const d = drag; drag = null; if (!S || S.done) return; if (!d.on) { tapAt(S, d.hit); return }
    const t = dropTarget(d.x - d.dx + L.w / 2, d.y - d.dy + L.h / 3); if (!t || (t.t === d.hit.t && t.i === d.hit.i)) return; const from = { t: d.hit.t, i: d.hit.i };
    let n = d.n; if (t.t === 'c' && !S.s.cols[t.i].length && from.t === 'c') n = Math.min(n, C.cap(S.s, true));
    if (!tryMove(S, from, t.t === 'h' ? { t: 'h' } : t, n)) bad() }
  function tick(dt, S) { S.t += dt; if (!L) layout(); const s = S.s;
    if (S.auto > 0 && (S.auto -= dt) <= 0) { if (C.autoOne(s)) { S.auto = .13; J.sfx('coin') } else S.auto = 0 }
    if (!S.done && C.won(s)) { S.done = 1; J.sfx('win'); api.end(2.2) } banner = !S.done && !S.auto && !drag && C.stuck(s) ? 1 : 0;
    const T = targets(s), k = 1 - Math.pow(.0001, dt); for (const [c, p] of T) { const q = pos.get(c); if (!q || p.now) pos.set(c, { x: p.x, y: p.y }); else { q.x += (p.x - q.x) * k; q.y += (p.y - q.y) * k } } }
  function fmtT(t) { t = Math.floor(t); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') }
  function draw(gg, W, H, S) { g = gg; if (!L || L.W !== W || L.H !== H) layout(); g.fillStyle = GREEN; g.fillRect(0, 0, W, H);
    if (!S) { demo(); return } const s = S.s;
    g.font = `bold 14px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(`牌局 #${s.n}`, 10, api.safe + 16); g.font = `13px ${FONT}`; g.fillText(`剩 ${C.left(s)} 張・${fmtT(S.t)}`, 10, api.safe + 36);
    for (let i = 0; i < 4; i++) { slot(L.fx[i], L.y0); slot(L.hx[i], L.y0) } const kw = L.kw; king(Math.round(L.kx + 0), Math.round(L.y0 + (L.h - kw) / 2), kw, look, C.won(s));
    for (let i = 0; i < 8; i++) { g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; if (!s.cols[i].length) g.strokeRect(L.cx[i] + .5, L.ty + .5, L.w - 1, L.h - 1) }
    const T = targets(s), list = [...T.entries()].sort((a, b) => { const pa = pos.get(a[0]), pb = pos.get(b[0]); const ma = pa && Math.hypot(pa.x - a[1].x, pa.y - a[1].y) > 3 ? 500 : 0, mb = pb && Math.hypot(pb.x - b[1].x, pb.y - b[1].y) > 3 ? 500 : 0; return a[1].z + ma - b[1].z - mb });
    const dragSet = drag && drag.on ? new Set(drag.cards) : null; for (const [c, p] of list) { const q = pos.get(c) || p; card(c, Math.round(q.x), Math.round(q.y), dragSet && dragSet.has(c)) }
    if (banner) { const t = '沒有可以走的步了：按「復原」或「結束這局」'; g.font = `bold ${W < 400 ? 13 : 16}px ${FONT}`; const w = Math.min(W - 16, g.measureText(t).width + 24); g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect((W - w) / 2, L.bottom - 40, w, 32); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(t, W / 2, L.bottom - 24) }
    $('#bar').hidden = !api.run }
  // 開始畫面背景：散幾張牌
  function demo() { const cs = [48, 45, 38, 0, 51]; cs.forEach((c, i) => { const x = api.W / 2 - L.w * 2.6 + i * L.w * 1.05, y = api.H - L.h - 30 - (i % 2) * 14; card(c, x, y) }) }
  api = PGArcade({ id: 'freecell',
    start(o) { let n = C.randomGame(); if (o.pick) { const v = parseInt(prompt('輸入牌局編號（1～1000000）', String(n)), 10); if (v >= 1 && v <= 1000000) n = v } else if (o.n) n = o.n;
      const S = { free: !!o.free, s: C.make(n), hist: [], t: 0, auto: .5, done: 0 }; pos.clear(); drag = null; L = null; return S },
    tick, draw, down, move, up,
    key(c, d) { if (!d || !api.S) return; if (c === 'KeyZ' || c === 'Backspace' || c === 'F10') undo() },
    lift() { drag = null }, resize() { L = null },
    over(S) { const s = S.s, sc = C.points(s, S.t), w = C.won(s); let p = `牌局 #${s.n}・${fmtT(S.t)}・${s.moves} 步`;
      if (S.free) { const [b, nw] = PGArcade.best('freecell', sc); p += nw && sc ? '・個人新紀錄' : '・個人最佳 ' + b + ' 分' }
      return { t: w ? '過關！' : '結束這局', d: S.free ? sc + ' 分' : (w ? '過關' : `上了 ${52 - C.left(s)} 張`), p, score: S.free ? sc || null : null, submit: (v, e) => PGBoard.submit('freecell', v, e) } } });
  function undo() { const S = api.S; if (!S || S.done || !S.hist.length) return; S.s = S.hist.pop(); S.auto = 0; J.sfx('tap') }
  $('#un').onclick = undo; $('#rs').onclick = () => { const S = api.S; if (!S || S.done) return; snap(S); const n = S.s.n; S.s = C.make(n); S.t = S.t; S.auto = .4 };
  $('#gu').onclick = () => { const S = api.S; if (!S || S.done) return; S.done = 1; api.end(.05) };
  window.__fc = { get L() { return L }, pos }; // 測試用
  // 圖示：綠底兩張牌加國王
  window.__icon = (c, m) => { g = c; g.fillStyle = GREEN; g.fillRect(0, 0, 512, 512); const k = m ? .72 : .9; g.save(); g.translate(256, 256); g.scale(k, k); g.translate(-256, -256); L = { w: 200, h: 280, r: 16 }; g.save(); g.translate(150, 130); g.rotate(-.18); card(51, 0, 0); g.restore(); g.save(); g.translate(170, 150); g.rotate(.12); card(0 * 4 + 2, 0, 0); g.restore(); king(300, 290, 150, -1, true); g.restore(); L = null };
})();
