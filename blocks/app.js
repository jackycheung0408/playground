/* 拼花磚：畫面、操作、聲音。規則在 core.js（BK），外殼在 ../pg-arcade.js。
 * 主題：老公寓的復古花磚。牆是磨石子、場地是貼磚的白牆，每種方塊是一款花磚（顏色與花樣自己配）。 */
(function () {
  'use strict';
  const B = BK, J = window.PGJuice, TAU = Math.PI * 2, F = 'Arial,"PingFang TC","Noto Sans TC",sans-serif', O = '#20262a';
  // 花磚：底色、花色、邊色
  const TILE = { I: ['#c8463a', '#fbe8c8', '#7e2620'], J: ['#8a5a3c', '#f6dcb0', '#4e3020'], L: ['#e9b949', '#3c8a5a', '#9a7420'], O: ['#3f8f6b', '#f6d860', '#22553e'], S: ['#e48aa0', '#a8283c', '#a4506a'], T: ['#d9772f', '#2f5e9c', '#8e4614'], Z: ['#5bb0c8', '#e8742c', '#2e7088'] };
  let g, L = null, cache = {}, bgc = null, fx = [], txt = [], ptr = null, kb = {}, rep = null, btn = [], held = null, shake = 0, demo = null, demoT = 0, demoTodo = [];
  const sfx = (f, d, ty = 'square', v = .06, f2) => { try { J.tone(f, d, ty, v, 0, f2) } catch (e) { } };
  const T = (s, x, y, z, c, al = 'center', o = 0, oc = O) => { g.font = `900 ${z}px ${F}`; g.textAlign = al; g.textBaseline = 'middle'; if (o) { g.lineWidth = o; g.strokeStyle = oc; g.lineJoin = 'round'; g.strokeText(s, x, y) } g.fillStyle = c; g.fillText(s, x, y) };
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r) };
  // 一塊花磚畫進小畫布（每種尺寸只畫一次）
  function tile(t, s) {
    const k = t + s, d = Math.min(2.5, devicePixelRatio || 1); if (cache[k]) return cache[k]; const cv = document.createElement('canvas'); cv.width = cv.height = Math.ceil(s * d); const c = cv.getContext('2d'); c.scale(d, d);
    const [a, f, e] = TILE[t], m = s / 2; rr(c, .5, .5, s - 1, s - 1, s * .12); c.fillStyle = e; c.fill(); rr(c, s * .06, s * .06, s * .88, s * .88, s * .09); const gr = c.createLinearGradient(0, 0, s, s); gr.addColorStop(0, '#fff8'); gr.addColorStop(.35, a); gr.addColorStop(1, a); c.fillStyle = a; c.fill(); c.fillStyle = gr; c.fill();
    // 四角的四分之一圓（拼起來會變成大花）
    c.fillStyle = f; for (const [x, y] of [[0, 0], [s, 0], [0, s], [s, s]]) { c.beginPath(); c.arc(x, y, s * .2, 0, TAU); c.save(); rr(c, s * .06, s * .06, s * .88, s * .88, s * .09); c.clip(); c.beginPath(); c.arc(x, y, s * .2, 0, TAU); c.fill(); c.restore() }
    // 中間四瓣花
    c.save(); c.translate(m, m); for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); c.beginPath(); c.ellipse(0, -s * .17, s * .09, s * .17, 0, 0, TAU); c.fillStyle = f; c.fill() } c.beginPath(); c.arc(0, 0, s * .08, 0, TAU); c.fillStyle = e; c.fill(); c.restore();
    c.strokeStyle = '#ffffff55'; c.lineWidth = Math.max(1, s * .04); c.beginPath(); c.moveTo(s * .14, s * .8); c.lineTo(s * .14, s * .14); c.lineTo(s * .8, s * .14); c.stroke();
    return cache[k] = cv;
  }
  // 版面：直式＝上排暫存/分數/下一塊、中間場地、底下一排按鈕；橫式＝場地置中、左右兩欄
  function layout(w, h, safe) {
    const port = h > w * 1.1, q = { port, w, h };
    if (port) { const top = safe + 56, bh = Math.min(54, (w - 24) / 7 - 4), cs = Math.floor(Math.min((w - 24) / 10, (h - top - 12 - bh - 22 - 64) / B.V)); q.cs = cs; q.bw = cs * 10; q.bx = Math.round((w - q.bw) / 2); q.by = top + 64; const m = Math.max(8, Math.min(q.bx, (w - 380) / 2)); q.hold = [m, top, 60, 56]; q.next = [w - m - 132, top, 132, 56]; q.info = [m + 68, top]; q.bh = bh; q.btnY = Math.min(h - bh / 2 - 12, q.by + cs * B.V + 14 + bh / 2) }
    else { const cs = Math.floor(Math.min((h - safe - 24) / B.V, (w - 380) / 10)); q.cs = cs; q.bw = cs * 10; q.bx = Math.round((w - q.bw) / 2); q.by = Math.round(safe + (h - safe - cs * B.V) / 2); const sw = Math.min(170, q.bx - 20); q.hold = [q.bx - sw - 14, q.by, sw, 92]; q.next = [q.bx + q.bw + 14, q.by, Math.min(170, w - q.bx - q.bw - 24), 200]; q.info = [q.bx - sw - 14, q.by + 110]; q.bh = Math.min(58, sw / 2.2) }
    const b = [], z = q.bh, add = (k, x, y, lab) => b.push({ k, x, y, r: z / 2, lab });
    if (port) { const n = 7, gap = (w - 16 - n * z) / (n - 1); ['L', 'D', 'R', 'H', 'CCW', 'CW', 'DROP'].forEach((k, i) => add(k, 8 + z / 2 + i * (z + gap), q.btnY)) }
    else { const ly = h - z * .7 - 14, lx = q.bx - 20 - z * 1.7; add('L', lx - z * .95, ly - z * .55); add('R', lx + z * .95, ly - z * .55); add('D', lx, ly + z * .1); const rx = q.bx + q.bw + 20 + z * 1.7; add('CCW', rx - z * .95, ly - z * 1.1); add('CW', rx + z * .95, ly - z * 1.1); add('H', rx - z * .95, ly); add('DROP', rx + z * .95, ly) }
    q.btn = b; return q;
  }
  const LAB = { L: '◀', R: '▶', D: '▼', H: '收', CCW: '↺', CW: '↻', DROP: '底' };
  function backdrop(w, h) {
    if (bgc && bgc.w === w && bgc.h === h) return bgc.cv; const d = Math.min(2, devicePixelRatio || 1), cv = document.createElement('canvas'); cv.width = w * d; cv.height = h * d; const c = cv.getContext('2d'); c.scale(d, d);
    c.fillStyle = '#1d4a48'; c.fillRect(0, 0, w, h); let a = 7; const r = () => (a = a * 16807 % 2147483647) / 2147483647; // 磨石子
    for (let i = 0; i < w * h / 90; i++) { const x = r() * w, y = r() * h, s = 1 + r() * 3.4; c.fillStyle = ['#f2ead8', '#e0b070', '#173a39', '#5a8a80', '#ffffff'][i % 5]; c.globalAlpha = .25 + r() * .35; c.beginPath(); c.ellipse(x, y, s, s * (.5 + r() * .5), r() * 3, 0, TAU); c.fill() } c.globalAlpha = 1;
    bgc = { w, h, cv }; return cv;
  }
  const piece = (t, cx, cy, s, al = 1) => { const sh = B.SH[t][0]; let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const [x, y] of sh) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) } g.globalAlpha = al; for (const [x, y] of sh) g.drawImage(tile(t, s), cx + (x - (x0 + x1 + 1) / 2) * s, cy + (y - (y0 + y1 + 1) / 2) * s, s, s); g.globalAlpha = 1 };
  const panel = (x, y, w, h, lab) => { g.fillStyle = 'rgba(251,243,226,.94)'; rr(g, x, y, w, h, 8); g.fill(); g.strokeStyle = '#7a5a2e'; g.lineWidth = 2.5; g.stroke(); T(lab, x + 8, y + 10, 11, '#7a5a2e', 'left') };
  function draw(q, VW, VH, s, t, safe) {
    g = q; if (!L || L.w !== VW || L.h !== VH) L = layout(VW, VH, safe); g.drawImage(backdrop(VW, VH), 0, 0, VW, VH);
    if (!s) { runDemo(); s = demo } const { cs, bx, bw } = L, by = L.by; g.save(); if (shake > 0) g.translate((Math.random() - .5) * 5 * shake, (Math.random() - .5) * 5 * shake);
    // 場地：白磁磚牆＋木框
    g.fillStyle = '#5a3c20'; rr(g, bx - 8, by - 8, bw + 16, cs * B.V + 16, 10); g.fill(); g.fillStyle = '#f6efe0'; g.fillRect(bx, by, bw, cs * B.V); g.strokeStyle = '#ddd2bc'; g.lineWidth = 1; g.beginPath(); for (let x = 1; x < 10; x++) { g.moveTo(bx + x * cs + .5, by); g.lineTo(bx + x * cs + .5, by + cs * B.V) } for (let y = 1; y < B.V; y++) { g.moveTo(bx, by + y * cs + .5); g.lineTo(bx + bw, by + y * cs + .5) } g.stroke();
    const Y = y => by + (y - B.HID) * cs; g.save(); g.beginPath(); g.rect(bx, by, bw, cs * B.V); g.clip();
    for (let y = 0; y < B.R; y++) for (let x = 0; x < 10; x++) { const v = s.g[y][x]; if (v) g.drawImage(tile(v, cs), bx + x * cs, Y(y), cs, cs) }
    if (!s.over) { const gh = B.ghost(s); g.globalAlpha = .3; for (const [x, y] of B.cells(gh)) g.drawImage(tile(gh.t, cs), bx + x * cs, Y(y), cs, cs); g.globalAlpha = 1; g.strokeStyle = TILE[gh.t][2]; g.lineWidth = 2; for (const [x, y] of B.cells(gh)) { rr(g, bx + x * cs + 2, Y(y) + 2, cs - 4, cs - 4, 4); g.stroke() }
      const lk = s.lockT > 0 ? 1 - s.lockT / B.LOCK * .35 : 1; g.globalAlpha = lk; for (const [x, y] of B.cells(s.cur)) g.drawImage(tile(s.cur.t, cs), bx + x * cs, Y(y), cs, cs); g.globalAlpha = 1 }
    for (const f of fx) { if (f.k === 'row') { g.globalAlpha = f.t / .35; g.fillStyle = '#fffbe8'; g.fillRect(bx, by + f.y * cs, bw, cs); g.globalAlpha = 1 } else if (f.k === 'chip') { g.globalAlpha = Math.min(1, f.t * 2); g.fillStyle = f.c; g.fillRect(f.x, f.y, f.s, f.s); g.globalAlpha = 1 } }
    g.restore();
    // 暫存、下一塊、分數
    { const [x, y, w, h] = L.hold; panel(x, y, w, h, '暫存'); if (s.hold) piece(s.hold, x + w / 2, y + h / 2 + 6, Math.min(16, h / 4), s.canHold ? 1 : .35) }
    { const [x, y, w, h] = L.next; panel(x, y, w, h, '下一塊'); if (L.port) s.q.forEach((t, i) => piece(t, i ? x + 66 + (i - 1) * 36 : x + 32, y + h / 2 + 6, i ? 7 : 11)); else s.q.forEach((t, i) => piece(t, x + w / 2, y + 52 + i * 52, i ? 15 : 19)) }
    { const [x, y] = L.info; if (L.port) { T(s.score.toLocaleString(), x, y + 17, 18, '#fbf3e2', 'left', 4); T(`${s.level} 級 ${s.lines} 排`, x, y + 41, 12, '#f0c878', 'left', 3) } else { T('分數', x, y, 12, '#f0c878', 'left'); T(s.score.toLocaleString(), x, y + 26, 26, '#fbf3e2', 'left', 4); T('級數', x, y + 58, 12, '#f0c878', 'left'); T(String(s.level), x, y + 82, 24, '#fbf3e2', 'left', 4); T('消掉', x, y + 112, 12, '#f0c878', 'left'); T(s.lines + ' 排', x, y + 136, 20, '#fbf3e2', 'left', 4) } }
    for (const m of txt) { g.globalAlpha = Math.min(1, m.t * 2); T(m.s, bx + bw / 2, by + cs * 6 - (1.2 - m.t) * 30, m.z, m.c, 'center', 6, '#5a2a10'); g.globalAlpha = 1 }
    g.restore(); if (s === demo) return;
    for (const b of L.btn) { const on = held === b || (ptr && ptr.b === b) || b.hot > t; g.globalAlpha = on ? 1 : .82; g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.arc(b.x, b.y + 3, b.r, 0, TAU); g.fill(); g.fillStyle = on ? '#f0a83a' : '#fbf3e2'; g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.fill(); g.strokeStyle = '#7a5a2e'; g.lineWidth = 2.5; g.stroke(); T(LAB[b.k], b.x, b.y + 1, b.r * (b.k.length > 2 && b.k !== 'CCW' ? .7 : .85), '#5a3c20') } g.globalAlpha = 1;
  }
  function runDemo() { if (!demo || demo.over) { demo = B.newGame({ seed: Math.random() * 1e9 | 0 }); demoTodo = [] } if ((demoT -= 1 / 60) <= 0) { demoT = .16; if (!demoTodo.length) { const p = B.plan(demo, 1); demoTodo = [...Array(p.r).fill('r'), ['x', p.x], 'd'] } const a = demoTodo.shift(); if (a === 'r') B.rotate(demo, 1); else if (a === 'd') B.hard(demo); else { const d = Math.sign(a[1] - demo.cur.x); if (d && B.move(demo, d)) demoTodo.unshift(a) } } B.tick(demo, 1 / 60); if (demo.lines > 30) demo.over = true }
  function events(s) { for (const e of s.ev) { if (e.seen) continue; e.seen = 1; switch (e.k) {
    case 'move': sfx(520, .03, 'square', .025); break; case 'rot': sfx(700, .04, 'triangle', .04, 900); break; case 'hold': sfx(380, .08, 'triangle', .05, 600); break;
    case 'drop': sfx(160, .1, 'square', .07, 80); shake = Math.min(1, .3 + e.n * .03); J.buzz(10); break; case 'lock': sfx(240, .05, 'square', .04); break;
    case 'clear': { for (const y of e.rows) { fx.push({ k: 'row', y, t: .35 }); for (let i = 0; i < 10; i++) fx.push({ k: 'chip', x: L.bx + (i + .5) * L.cs, y: L.by + (y + .5) * L.cs, vx: (Math.random() - .5) * 260, vy: -80 - Math.random() * 200, s: 3 + Math.random() * 4, c: ['#fbe8c8', '#c8463a', '#3f8f6b', '#e9b949'][i % 4], t: .8 }) }
      txt.push({ s: ['', '一排', '兩排！', '三排！', '四排！滿堂紅'][e.n] + (s.combo > 0 ? `　連 ${s.combo}` : ''), z: e.n >= 4 ? 30 : 22, c: e.n >= 4 ? '#ffd23a' : '#fbf3e2', t: 1.2 }); [523, 659, 784, 1046].slice(0, e.n).forEach((f, i) => setTimeout(() => sfx(f, .12, 'square', .06), i * 70)); J.buzz(e.n * 12); break }
    case 'level': txt.push({ s: `第 ${e.lv} 級`, z: 26, c: '#9fe0c8', t: 1.4 }); J.sfx('coin'); break; case 'over': J.sfx('bad') } } }
  // 操作：手勢（左右跟手、點一下轉、往下滑加速、快甩落底、往上甩暫存）＋按鈕；方向鍵與按鈕按住會連續走
  const DAS = .17, ARR = .05;
  function doBtn(s, k) { if (k === 'L' || k === 'R') { B.move(s, k === 'L' ? -1 : 1); rep = { d: k === 'L' ? -1 : 1, t: DAS, src: 'b' } } else if (k === 'D') s.soft = true; else if (k === 'H') B.hold(s); else if (k === 'CW') B.rotate(s, 1); else if (k === 'CCW') B.rotate(s, -1); else if (k === 'DROP') B.hard(s); events(s) }
  const hitBtn = (x, y) => L.btn.find(b => Math.hypot(b.x - x, b.y - y) < b.r * 1.15);
  const A = PGArcade({ id: 'blocks',
    start() { fx = []; txt = []; ptr = null; kb = {}; rep = null; held = null; L = null; return B.newGame({ seed: Math.random() * 1e9 | 0 }) },
    resize() { L = null },
    tick(dt, s) { if (rep) { rep.t -= dt; while (rep.t <= 0) { rep.t += ARR; if (!B.move(s, rep.d)) break } } B.tick(s, dt); events(s);
      for (const f of fx) { f.t -= dt; if (f.k === 'chip') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 700 * dt } } fx = fx.filter(f => f.t > 0); for (const m of txt) m.t -= dt; txt = txt.filter(m => m.t > 0); shake = Math.max(0, shake - dt * 4); if (s.over) A.end(1) },
    draw,
    down(x, y, id) { const s = A.S; if (!L) return; const b = hitBtn(x, y); if (b) { held = b; b.hot = A.T + .12; ptr = { id, b }; doBtn(s, b.k); return } ptr = { id, x0: x, y0: y, ax: x, ay: y, t0: performance.now(), mode: null, hist: [[x, y, performance.now()]] } },
    move(x, y, id) { const s = A.S, p = ptr; if (!p || p.id !== id || p.b) return; const now = performance.now(); p.hist.push([x, y, now]); while (p.hist.length > 2 && now - p.hist[0][2] > 120) p.hist.shift(); const step = L.cs * .85;
      if (p.mode !== 'v') { while (Math.abs(x - p.ax) >= step) { const d = Math.sign(x - p.ax); B.move(s, d); p.ax += d * step; p.mode = 'h' } }
      if (p.mode !== 'h') { const dy = y - p.y0; if (dy > L.cs * 1.1 && Math.abs(x - p.x0) < dy) { p.mode = 'v'; s.soft = true } }
      events(s) },
    up(id) { const s = A.S, p = ptr; if (!p || p.id !== id) return; ptr = null; if (p.b) { if (p.b.k === 'L' || p.b.k === 'R') rep = null; if (p.b.k === 'D') s.soft = false; held = null; return } s.soft = false;
      const [x, y, t] = p.hist[p.hist.length - 1], h0 = p.hist[0], dt = Math.max(1, t - h0[2]), vy = (y - h0[1]) / dt, dy = y - p.y0, dx = x - p.x0, dur = performance.now() - p.t0;
      if (!p.mode && Math.hypot(dx, dy) < 14 && dur < 350) B.rotate(s, 1);
      else if (p.mode !== 'h' && vy > .6 && dy > L.cs * 1.6 && Math.abs(dx) < dy * .6) B.hard(s);
      else if (p.mode !== 'h' && vy < -.7 && dy < -L.cs * 1.6 && Math.abs(dx) < -dy * .6) B.hold(s);
      events(s) },
    lift() { ptr = null; kb = {}; rep = null; held = null; if (A.S) A.S.soft = false },
    key(c, d) { const s = A.S; if (!s) return; kb[c] = d;
      if (c === 'ArrowLeft' || c === 'ArrowRight') { const dir = c === 'ArrowLeft' ? -1 : 1; if (d) { B.move(s, dir); rep = { d: dir, t: DAS } } else if (rep && rep.d === dir) rep = kb[c === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft'] ? { d: -dir, t: DAS } : null }
      else if (c === 'ArrowDown') s.soft = d;
      else if (d) { if (c === 'ArrowUp' || c === 'KeyX') B.rotate(s, 1); else if (c === 'KeyZ' || c === 'ControlLeft') B.rotate(s, -1); else if (c === 'Space') B.hard(s); else if (c === 'KeyC' || c === 'ShiftLeft' || c === 'ShiftRight') B.hold(s) }
      events(s) },
    over(s) { const [m, nw] = PGArcade.best('blocks', s.score); return { t: '花磚疊到頂了', d: `${s.score.toLocaleString()} 分`, p: `第 ${s.level} 級・消掉 ${s.lines} 排・` + (nw ? '個人新紀錄' : `個人最佳 ${m.toLocaleString()} 分`), score: s.score || null, submit: (v, e) => PGBoard.submit('blocks', v, e) } } });
  window.__bkL = () => L;
  window.__icon = (c, m) => { g = c; const z = m ? 400 : 512, o = (512 - z) / 2; g.fillStyle = '#1d4a48'; g.fillRect(0, 0, 512, 512); const s = z / 4.2; const P = [['T', 0, 2, 'T'], ['T', 1, 2], ['T', 2, 2], ['T', 1, 1], ['I', 0, 3], ['I', 1, 3], ['I', 2, 3], ['I', 3, 3], ['O', 3, 1], ['O', 3, 2], ['S', 0, 1], ['L', 2, 0]]; for (const [t, x, y] of P) g.drawImage(tile(t, s), o + 512 * 0 + x * s + s * .1, o + y * s + s * .1, s, s) };
})();
