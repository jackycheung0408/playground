/* 踩地雷：畫面、操作、聲音。規則在 core.js（MW），外殼在 ../pg-arcade.js。
 * 版面照 Windows 95／98／XP 內建版：藍色標題列、灰色立體視窗、左上雷數、中間笑臉、右上計時（紅色七段），下面是凸起的格子。 */
(function () {
  'use strict';
  const M = MW, J = window.PGJuice, $ = q => document.querySelector(q), ls = PGArcade.ls;
  const F = '#c0c0c0', L = '#ffffff', D = '#808080', K = '#000000', NUM = [, '#0000ff', '#008000', '#ff0000', '#000080', '#800000', '#008080', '#000000', '#808080'];
  const FONT = 'Verdana,Tahoma,Arial,sans-serif', LONG = .42, SLOP = 10;
  let g, api, V = null, flagMode = false; const ptr = new Map(), btn = {};
  const fine = matchMedia('(pointer:fine)').matches;
  // 版面：V = { wx, wy, ww, wh 視窗；bx, by, bw, bh 盤面可視區；cs 格寬；ox, oy 捲動；fx, fy, fs 笑臉 }
  function layout(S) {
    const W = api.W, H = api.H, top = api.safe + 52, bot = fine ? 12 : 68, b = S.b, pad = 6, tb = 20, ph = 42;
    const aw = W - 16 - 2 * (3 + pad + 3), ah = H - top - bot - (3 + tb + pad + ph + pad + 3 + pad + 3);
    const fit = Math.floor(Math.min(aw / b.w, ah / b.h, 40)), min = fine ? 16 : 28, base = Math.max(fit, min), z = S.z || 1, cs = Math.round(base * z);
    const bw = Math.min(b.w * cs, Math.floor(aw)), bh = Math.min(b.h * cs, Math.floor(ah)), ww = Math.max(bw + 2 * (3 + pad + 3), 236), wh = 3 + tb + pad + ph + pad + 3 + bh + 3 + pad + 3;
    const wx = Math.round((W - ww) / 2), wy = Math.round(top + Math.max(0, (H - top - bot - wh) / 2)), bx = wx + Math.round((ww - bw) / 2), by = wy + 3 + tb + pad + ph + pad + 3;
    const o = V && V.b === b && V.cs === cs ? V : { ox: (b.w * cs - bw) / 2, oy: (b.h * cs - bh) / 2 };
    V = { b, cs, base, wx, wy, ww, wh, bx, by, bw, bh, tb, pad, ph, ox: o.ox, oy: o.oy, fs: 30 }; clamp(); V.fx = Math.round(wx + ww / 2 - 15); V.fy = wy + 3 + tb + pad + 6;
  }
  const clamp = () => { V.ox = Math.max(0, Math.min(V.b.w * V.cs - V.bw, V.ox)); V.oy = Math.max(0, Math.min(V.b.h * V.cs - V.bh, V.oy)) };
  const cellAt = (x, y) => { if (!V || x < V.bx || y < V.by || x >= V.bx + V.bw || y >= V.by + V.bh) return -1; const cx = Math.floor((x - V.bx + V.ox) / V.cs), cy = Math.floor((y - V.by + V.oy) / V.cs); return cx >= 0 && cy >= 0 && cx < V.b.w && cy < V.b.h ? cy * V.b.w + cx : -1 };
  const onFace = (x, y) => V && x >= V.fx - 4 && x <= V.fx + V.fs + 4 && y >= V.fy - 4 && y <= V.fy + V.fs + 4;
  // ── 畫圖小工具 ──
  const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h) };
  function bevel(x, y, w, h, d, up) { const a = up ? L : D, b = up ? D : L; g.fillStyle = a; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w - d, y + d); g.lineTo(x + d, y + d); g.lineTo(x + d, y + h - d); g.lineTo(x, y + h); g.fill(); g.fillStyle = b; g.beginPath(); g.moveTo(x + w, y + h); g.lineTo(x, y + h); g.lineTo(x + d, y + h - d); g.lineTo(x + w - d, y + h - d); g.lineTo(x + w - d, y + d); g.lineTo(x + w, y); g.fill() }
  function mine(x, y, s) { const c = x + s / 2, m = y + s / 2, r = s * .25; g.strokeStyle = K; g.lineWidth = Math.max(1.5, s * .08); g.lineCap = 'butt'; g.beginPath(); g.moveTo(c - r * 1.55, m); g.lineTo(c + r * 1.55, m); g.moveTo(c, m - r * 1.55); g.lineTo(c, m + r * 1.55); const q = r * 1.05; g.moveTo(c - q, m - q); g.lineTo(c + q, m + q); g.moveTo(c + q, m - q); g.lineTo(c - q, m + q); g.stroke(); g.fillStyle = K; g.beginPath(); g.arc(c, m, r, 0, 7); g.fill(); R(L, c - r * .55, m - r * .55, r * .42, r * .42) }
  function flag(x, y, s) { const c = x + s * .54; R(K, c - s * .04, y + s * .2, s * .08, s * .52); R(K, x + s * .36, y + s * .64, s * .32, s * .07); R(K, x + s * .24, y + s * .71, s * .56, s * .09); g.fillStyle = '#ff0000'; g.beginPath(); g.moveTo(c + s * .04, y + s * .17); g.lineTo(x + s * .2, y + s * .34); g.lineTo(c + s * .04, y + s * .5); g.fill() }
  function txt(s, x, y, z, c, al = 'center', w = 'bold') { g.font = `${w} ${z}px ${FONT}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y) }
  function cell(b, i, x, y, s, lost, pressed) {
    const st = b.st[i], d = Math.max(2, Math.round(s / 9));
    if (st === 1 || (pressed && (st === 0 || st === 3))) {
      R(i === b.boom ? '#ff0000' : F, x, y, s, s); const l = Math.max(1, Math.round(s / 18)); R(D, x, y, s, l); R(D, x, y, l, s);
      if (st === 1) { if (b.mine[i]) mine(x, y, s); else if (b.cnt[i]) txt(b.cnt[i], x + s / 2 + .5, y + s / 2 + s * .04, Math.round(s * .66), NUM[b.cnt[i]]) }
      return
    }
    if (lost && b.mine[i] && st !== 2) { R(F, x, y, s, s); const l = Math.max(1, Math.round(s / 18)); R(D, x, y, s, l); R(D, x, y, l, s); mine(x, y, s); return }
    if (lost && st === 2 && !b.mine[i]) { R(F, x, y, s, s); const l = Math.max(1, Math.round(s / 18)); R(D, x, y, s, l); R(D, x, y, l, s); mine(x, y, s); g.strokeStyle = '#ff0000'; g.lineWidth = Math.max(1.5, s * .08); g.beginPath(); g.moveTo(x + s * .18, y + s * .18); g.lineTo(x + s * .82, y + s * .82); g.moveTo(x + s * .82, y + s * .18); g.lineTo(x + s * .18, y + s * .82); g.stroke(); return }
    R(F, x, y, s, s); bevel(x, y, s, s, d, true); if (st === 2) flag(x, y, s); else if (st === 3) txt('?', x + s / 2, y + s / 2 + 1, Math.round(s * .62), K);
  }
  // 七段數字：3 位，紅字黑底（暗紅是沒亮的段）
  const SEG = { '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', '-': 'g' };
  function seven(v, x, y, h) { const dw = Math.round(h * .55), w = dw * 3 + 6; R(K, x, y, w, h + 4); bevel(x - 1, y - 1, w + 2, h + 6, 1, false); const s = v < 0 ? '-' + String(Math.min(99, -v)).padStart(2, '0') : String(Math.min(999, v)).padStart(3, '0');
    for (let k = 0; k < 3; k++) { const X = x + 3 + k * dw, Y = y + 2, t = Math.max(2, Math.round(h * .12)), lw = dw - 3, hh = h / 2; const on = SEG[s[k]] || '';
      const seg = (n, sx, sy, horiz) => { g.fillStyle = on.includes(n) ? '#ff0000' : '#3c0000'; g.beginPath(); if (horiz) { g.moveTo(sx + 1, sy); g.lineTo(sx + t / 2 + 1, sy - t / 2); g.lineTo(sx + lw - t / 2 - 1, sy - t / 2); g.lineTo(sx + lw - 1, sy); g.lineTo(sx + lw - t / 2 - 1, sy + t / 2); g.lineTo(sx + t / 2 + 1, sy + t / 2) } else { g.moveTo(sx, sy + 1); g.lineTo(sx + t / 2, sy + t / 2 + 1); g.lineTo(sx + t / 2, sy + hh - t / 2 - 1); g.lineTo(sx, sy + hh - 1); g.lineTo(sx - t / 2, sy + hh - t / 2 - 1); g.lineTo(sx - t / 2, sy + t / 2 + 1) } g.fill() };
      const xl = X + t / 2, xr = X + lw - t / 2; seg('a', X, Y + t / 2, 1); seg('g', X, Y + hh, 1); seg('d', X, Y + h - t / 2, 1); seg('f', xl, Y, 0); seg('b', xr, Y, 0); seg('e', xl, Y + hh, 0); seg('c', xr, Y + hh, 0) }
    return w }
  function face(x, y, s, mood, down) { R(F, x, y, s, s); g.strokeStyle = D; g.lineWidth = 1; g.strokeRect(x + .5, y + .5, s - 1, s - 1); if (down) { R(D, x + 1, y + 1, s - 2, 1); R(D, x + 1, y + 1, 1, s - 2) } else bevel(x + 1, y + 1, s - 2, s - 2, 2, true);
    const o = down ? 1 : 0, c = x + s / 2 + o, m = y + s / 2 + o, r = s * .34; g.fillStyle = '#ffff00'; g.strokeStyle = K; g.lineWidth = 1.2; g.beginPath(); g.arc(c, m, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = K;
    if (mood === 'dead') { g.lineWidth = 1.3; for (const q of [-1, 1]) { const ex = c + q * r * .38, ey = m - r * .25, e = r * .16; g.beginPath(); g.moveTo(ex - e, ey - e); g.lineTo(ex + e, ey + e); g.moveTo(ex + e, ey - e); g.lineTo(ex - e, ey + e); g.stroke() } g.beginPath(); g.arc(c, m + r * .62, r * .38, 3.6, 5.8); g.stroke(); return }
    if (mood === 'cool') { g.beginPath(); g.moveTo(c - r * .85, m - r * .32); g.lineTo(c + r * .85, m - r * .32); g.lineTo(c + r * .62, m - r * .05); g.lineTo(c + r * .18, m - r * .05); g.lineTo(c, m - r * .22); g.lineTo(c - r * .18, m - r * .05); g.lineTo(c - r * .62, m - r * .05); g.fill() }
    else for (const q of [-1, 1]) { g.beginPath(); g.arc(c + q * r * .36, m - r * .25, r * .11, 0, 7); g.fill() }
    if (mood === 'oh') { g.beginPath(); g.arc(c, m + r * .38, r * .2, 0, 7); g.stroke() } else { g.lineWidth = 1.3; g.beginPath(); g.arc(c, m + r * .02, r * .55, .55, 2.6); g.stroke() } }
  function titleBar(x, y, w, h, s) { const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#000080'); gr.addColorStop(1, '#1084d0'); g.fillStyle = gr; g.fillRect(x, y, w, h); R('#ffff00', x + 4, y + 4, 12, 12); mine(x + 3, y + 3, 14); txt(s, x + 21, y + h / 2 + 1, 12, L, 'left');
    const bs = h - 4; for (let k = 0; k < 3; k++) { const bx = x + w - 2 - (3 - k) * (bs + 2) - (k === 2 ? 2 : 0); R(F, bx, y + 2, bs + 2, bs); bevel(bx, y + 2, bs + 2, bs, 1, true); g.fillStyle = K; if (k === 0) R(K, bx + 4, y + bs - 3, 6, 2); else if (k === 1) { g.strokeStyle = K; g.lineWidth = 1; g.strokeRect(bx + 3.5, y + 4.5, bs - 6, bs - 7); R(K, bx + 3, y + 4, bs - 5, 2) } else { g.strokeStyle = K; g.lineWidth = 1.6; g.beginPath(); g.moveTo(bx + 4, y + 5); g.lineTo(bx + bs - 2, y + bs - 1); g.moveTo(bx + bs - 2, y + 5); g.lineTo(bx + 4, y + bs - 1); g.stroke() } } }
  // ── 遊戲流程 ──
  function newBoard(S) { const seed = (Math.random() * 4294967296) >>> 0; if (S.free) { const q = M.stage(S.k); S.b = M.make(q.w, q.h, q.n, seed, 1) } else { const q = M.LV[S.lv]; S.b = M.make(q.w, q.h, q.n, seed) } S.z = 1; S.done = 0; S.next = 0; V = null; ptr.clear(); press = null }
  let press = null, faceDown = false, pinch = null;
  const bestKey = lv => 'mines.best.' + lv;
  function after(S, r) { const b = S.b; if (r < 0) { J.sfx('bad'); J.buzz([60, 40, 120]) } else if (r > 0) J.sfx(r > 8 ? 'put' : 'tap');
    if (b.state === 'win' && !S.done) { S.done = 1; J.sfx('win'); if (S.free) { S.gain = M.boardScore(b); S.score += S.gain; S.next = 1.3 } else { const t = M.shown(b), o = ls.get(bestKey(S.lv), 0); S.nw = !o || t < o; if (S.nw) ls.set(bestKey(S.lv), t); api.end(1.4) } }
    if (b.state === 'lose' && !S.done) { S.done = 1; api.end(1.9) } }
  const act = (S, f) => { if (S.done) return; after(S, f()) };
  function tapCell(S, i) { const b = S.b; if (i < 0) return; if (b.st[i] === 1) act(S, () => M.chord(b, i)); else if (flagMode) { M.mark(b, i, false); J.sfx('tap'); J.buzz(15) } else act(S, () => M.open(b, i)) }
  addEventListener('pointerdown', e => { btn[e.pointerId] = { type: e.pointerType, b: e.button, bs: e.buttons } }, true);
  addEventListener('pointermove', e => { if (btn[e.pointerId]) btn[e.pointerId].bs = e.buttons; if (e.pointerType !== 'mouse' || !press || !press.mouse || !api.S) return; press.x = e.clientX; press.y = e.clientY;
    if ((e.buttons & 3) === 3 || (e.buttons & 4)) { press.chord = 1; press.none = 0 } else if (press.chord && e.buttons) { const i = cellAt(e.clientX, e.clientY); if (i >= 0) act(api.S, () => M.chord(api.S.b, i)); press.chord = 0; press.none = 1 } }, true);
  addEventListener('pointerup', e => { if (e.pointerType === 'mouse') mouseUp(e) }, true);
  // 滑鼠：左鍵放開才翻；右鍵按下就插旗；左右一起（或中鍵）＝放開時翻周圍（瀏覽器的第二顆鍵只會送 pointermove）
  function mouseUp(e) { const S = api.S, p = press; press = null; if (!S || !api.run || !p || !p.mouse) return; const i = cellAt(e.clientX, e.clientY); if (i < 0) return;
    if (p.chord) act(S, () => M.chord(S.b, i)); else if (!p.none && e.button === 0) act(S, () => M.open(S.b, i)) }
  function down(x, y, id) { const S = api.S, info = btn[id] || { type: 'mouse', b: 0, bs: 1 };
    if (onFace(x, y)) { faceDown = true; return }
    if (info.type === 'mouse') { if (S.done) return; const i = cellAt(x, y);
      if (info.b === 1 || (info.bs & 3) === 3) { press = { mouse: 1, chord: 1, x, y }; return }
      if (info.b === 2) { press = { mouse: 1, none: 1, x, y }; if (i >= 0 && S.b.st[i] !== 1) { M.mark(S.b, i, true); J.sfx('tap') } return }
      press = { mouse: 1, x, y }; return }
    ptr.set(id, { x, y, sx: x, sy: y, t: 0, moved: false, fired: false });
    if (ptr.size === 2) { const [a, b] = [...ptr.values()]; a.moved = b.moved = true; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: S.z || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 } } }
  function move(x, y, id) { const S = api.S; if (!S) return; if (press && press.mouse) { press.x = x; press.y = y; return } const p = ptr.get(id); if (!p) return; const dx = x - p.x, dy = y - p.y; p.x = x; p.y = y;
    if (ptr.size >= 2 && pinch) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, oz = S.z, nz = Math.max(1, Math.min(2.4, pinch.z * d / Math.max(20, pinch.d)));
      if (V) { const k = Math.round(V.base * nz) / V.cs, ax = mx - V.bx + V.ox, ay = my - V.by + V.oy; S.z = nz; layout(S); V.ox = ax * k - (mx - V.bx) + (mx - pinch.mx) * 0; V.oy = ay * k - (my - V.by); V.ox -= mx - pinch.mx; V.oy -= my - pinch.my; pinch.mx = mx; pinch.my = my; clamp() } return }
    if (!p.moved && Math.hypot(x - p.sx, y - p.sy) > SLOP) p.moved = true;
    if (p.moved && V) { V.ox -= dx; V.oy -= dy; clamp() } }
  function up(id) { const S = api.S; if (faceDown) { faceDown = false; if (S && !S.free && api.run) api.start(S.opt); return } const p = ptr.get(id); if (!p) return; ptr.delete(id); if (ptr.size < 2) pinch = null;
    if (!S || S.done || p.moved || p.fired) return; tapCell(S, cellAt(p.sx, p.sy)) }
  function tick(dt, S) { if (!V || V.b !== S.b) layout(S); M.tick(S.b, dt);
    for (const p of ptr.values()) { p.t += dt; if (!p.moved && !p.fired && p.t > LONG && ptr.size === 1 && !S.done) { p.fired = true; const i = cellAt(p.sx, p.sy); if (i >= 0 && S.b.st[i] !== 1) { M.mark(S.b, i, false); J.sfx('put'); J.buzz(30) } } }
    if (S.next && (S.next -= dt) <= 0) { S.k++; newBoard(S) } }
  function draw(gg, W, H, S) { g = gg; R('#008080', 0, 0, W, H); if (!S) { demo(W, H); return } if (!V || V.b !== S.b) layout(S); layout(S); const b = S.b;
    R(F, V.wx, V.wy, V.ww, V.wh); bevel(V.wx, V.wy, V.ww, V.wh, 2, true);
    titleBar(V.wx + 3, V.wy + 3, V.ww - 6, V.tb, S.free ? `踩地雷 - 第 ${S.k + 1} 盤  ${S.score} 分` : '踩地雷 - ' + M.LV[S.lv].name);
    const px = V.wx + 3 + V.pad, py = V.wy + 3 + V.tb + V.pad, pw = V.ww - 2 * (3 + V.pad); bevel(px, py, pw, V.ph, 2, false);
    const hh = Math.round(V.ph - 18); seven(b.n - b.flags, px + 7, py + 7, hh); const tw = Math.round(hh * .55) * 3 + 6; seven(M.shown(b), px + pw - 7 - tw, py + 7, hh);
    const mood = b.state === 'lose' ? 'dead' : b.state === 'win' ? 'cool' : (press && press.mouse && !press.none) || [...ptr.values()].some(p => !p.moved && !S.done) ? 'oh' : 'smile'; face(V.fx, V.fy, V.fs, mood, faceDown);
    bevel(V.bx - 3, V.by - 3, V.bw + 6, V.bh + 6, 3, false);
    g.save(); g.beginPath(); g.rect(V.bx, V.by, V.bw, V.bh); g.clip(); const cs = V.cs, lost = b.state === 'lose';
    const pc = press && press.mouse && !press.none && !S.done ? cellAt(press.x, press.y) : -1, pset = new Set(); if (pc >= 0) { if (press.chord) { pset.add(pc); for (const j of M.nb(b, pc)) pset.add(j) } else pset.add(pc) }
    for (const p of ptr.values()) if (!p.moved && !p.fired && !S.done) { const i = cellAt(p.sx, p.sy); if (i >= 0 && b.st[i] !== 1 && !flagMode) pset.add(i) }
    const x0 = Math.floor(V.ox / cs), y0 = Math.floor(V.oy / cs), x1 = Math.min(b.w, Math.ceil((V.ox + V.bw) / cs)), y1 = Math.min(b.h, Math.ceil((V.oy + V.bh) / cs));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * b.w + x; cell(b, i, Math.round(V.bx + x * cs - V.ox), Math.round(V.by + y * cs - V.oy), cs, lost, pset.has(i) && b.st[i] !== 2) }
    g.restore();
    if (b.w * cs > V.bw || b.h * cs > V.bh) { g.fillStyle = 'rgba(0,0,0,.35)'; if (b.w * cs > V.bw) g.fillRect(V.bx + V.ox / (b.w * cs) * V.bw, V.by + V.bh - 4, V.bw * V.bw / (b.w * cs), 3); if (b.h * cs > V.bh) g.fillRect(V.bx + V.bw - 4, V.by + V.oy / (b.h * cs) * V.bh, 3, V.bh * V.bh / (b.h * cs)) }
    if (S.free && S.next) { const t = `+${S.gain}`; g.font = `bold 28px ${FONT}`; const w = g.measureText(t).width + 30, x = V.wx + V.ww / 2, y = V.by + V.bh / 2; R(F, x - w / 2, y - 26, w, 52); bevel(x - w / 2, y - 26, w, 52, 2, true); txt(t, x, y + 1, 28, '#000080') }
    $('#fm').hidden = !api.run || fine; }
  // 開始畫面背景：一個灰色小視窗擺著當裝飾
  const demoB = (() => { const b = M.make(9, 9, 10, 11); M.open(b, 40); return b })();
  function demo(W, H) { const s = Math.min(26, Math.floor((W - 40) / 9)), w = s * 9 + 24, x = Math.round((W - w) / 2), y = Math.round(H - s * 9 - 60); if (y < 0) return; R(F, x, y, w, s * 9 + 40); bevel(x, y, w, s * 9 + 40, 2, true); for (let i = 0; i < 81; i++) cell(demoB, i, x + 12 + (i % 9) * s, y + 28 + ((i / 9) | 0) * s, s, false, false); face(x + w / 2 - 11, y + 4, 22, 'smile') }
  api = PGArcade({ id: 'mines',
    start(o) { const S = { free: !!o.free, lv: o.lv || 'b', k: 0, score: 0 }; flagMode = false; syncFm(); newBoard(S); return S },
    tick, draw, down, move, up,
    key(c, d) { if (d && c === 'F2' && api.S && !api.S.free) api.start(api.S.opt) },
    lift() { ptr.clear(); press = null; pinch = null; faceDown = false },
    resize() { V = null },
    over(S) { const b = S.b;
      if (S.free) { const k = 'mines.bestFree', o = ls.get(k, 0); if (S.score > o) ls.set(k, S.score); return { t: '踩到地雷', d: S.score + ' 分', p: `過了 ${S.k} 盤・` + (S.score > o && S.score ? '個人新紀錄' : '個人最佳 ' + Math.max(o, S.score) + ' 分'), score: S.score || null, submit: (v, e) => PGBoard.submit('mines', v, e) } }
      const nm = M.LV[S.lv].name, best = ls.get(bestKey(S.lv), 0);
      if (b.state === 'win') return { t: nm + '過關', d: M.shown(b) + ' 秒', p: S.nw ? nm + '最快紀錄！' : `${nm}最快 ${best} 秒`, score: null, submit: (v, e) => PGBoard.submit('mines', null, e) };
      return { t: '踩到地雷', d: nm, p: best ? `${nm}最快 ${best} 秒` : '按笑臉或「再玩一次」重來', score: null, submit: (v, e) => PGBoard.submit('mines', null, e) } } });
  const fm = $('#fm'); function syncFm() { fm.textContent = flagMode ? '插旗中（點一下切回翻開）' : '翻開中（點一下切成插旗）'; fm.classList.toggle('on', flagMode) }
  fm.onclick = () => { flagMode = !flagMode; syncFm(); J.buzz(10) }; syncFm();
  window.__mines = { get V() { return V }, get flag() { return flagMode } }; // 測試用
  // 圖示：灰色凸起格子上一顆地雷、一面旗子
  window.__icon = (c, m) => { g = c; R('#008080', 0, 0, 512, 512); const k = m ? .7 : .9, s = 512 * k / 2, x0 = 256 - s, y0 = 256 - s; for (let i = 0; i < 4; i++) { const x = x0 + (i % 2) * s, y = y0 + (i >> 1) * s; if (i === 0 || i === 3) { R(F, x, y, s, s); bevel(x, y, s, s, s * .1, true); if (i === 3) flag(x, y, s) } else { R(F, x, y, s, s); R(D, x, y, s, 4); R(D, x, y, 4, s); if (i === 1) txt('1', x + s / 2, y + s / 2 + 6, s * .7, NUM[1]); else mine(x, y, s) } } };
})();
