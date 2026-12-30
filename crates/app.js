/* 廟口搬供品：畫面、操作、聲音。規則在 core.js（CR），外殼在 ../pg-arcade.js。
 * 版面照原作的感覺：黑底、紅磚牆、俯視格子；人、供品、紅墊、廟口地磚都是原創。 */
(function () {
  'use strict';
  const C = CR, J = window.PGJuice, TAU = Math.PI * 2, F = 'Arial,"PingFang TC","Noto Sans TC",sans-serif';
  let g, VW = 0, VH = 0, SF = 0, u = 40, bx0 = 0, by0 = 0, btns = [], q = [], anim = 0, from = null, ptr = null, hold = null, kb = {}, kt = 0, sel = -1, msg = null, cells = [];
  const P = (c, f, w = 0, s = '#2a1408') => { g.beginPath(); f(); if (c) { g.fillStyle = c; g.fill() } if (w) { g.strokeStyle = s; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke() } };
  const el = (x, y, a, b, c, w, s) => P(c, () => g.ellipse(x, y, Math.max(.1, a), Math.max(.1, b), 0, 0, TAU), w, s);
  const rr = (x, y, w, h, r, c, lw, s) => P(c, () => g.roundRect(x, y, w, h, r), lw, s);
  const T = (s, x, y, z, c, al = 'center', wt = 900) => { g.font = `${wt} ${z}px ${F}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y) };
  const tone = (f, d, ty = 'square', v = .05, f2) => { try { J.tone(f, d, ty, v, 0, f2) } catch (e) { } };
  const LS = PGArcade.ls, STARS = () => LS.get('crates.stars', []);
  // ---- 狀態 ----
  function load(S, rows, opt, boxes) { S.g = C.newGame(rows, { opt }); S.boxes = boxes; q = []; anim = 0; from = null; sel = -1; S.done = 0 }
  function nextFree(S) { const it = S.pre && S.pre.res; if (it) load(S, it.rows, it.pushes, it.boxes); else { const r = C.run(C.gen(S.seed + S.n * 101, C.tier(S.n))); load(S, r.rows, r.pushes, r.boxes) } S.pre = prep(S.seed + (S.n + 1) * 101, S.n + 1) }
  // 背景先算下一關：每格畫面只跑幾毫秒，不卡手機
  function prep(seed, n) { const o = { it: C.gen(seed, C.tier(n)), res: null }; return o }
  function pump(S) { const o = S.pre; if (!o || o.res) return; const t0 = performance.now(); while (performance.now() - t0 < 6) { const r = o.it.next(); if (r.done) { o.res = r.value; break } } }
  function startPick(S, i) { S.lvl = i; const L = C.LEVELS[i]; load(S, L.r, L.p, L.b); S.view = 'play' }
  // ---- 動作 ----
  function act(S, d) { if (!S.g || S.g.won || S.view !== 'play') return; q.push(d); if (q.length > 6) q.shift() }
  function stepQ(S) {
    if (anim > 0 || !q.length || !S.g || S.g.won) return; const d = q.shift(), was = S.g.p; if (!C.move(S.g, d)) { tone(140, .05, 'triangle', .03); q = []; return }
    from = was; anim = .085; sel = -1; for (const e of S.g.ev) { if (e.k === 'step') tone(260 + Math.random() * 30, .03, 'triangle', .025); if (e.k === 'push') tone(e.goal ? 660 : 180, e.goal ? .12 : .06, 'square', .05, e.goal ? 990 : 0); if (e.k === 'win') win(S) }
  }
  function win(S) {
    q = []; J.buzz && J.buzz([20, 30, 40]); setTimeout(() => tone(523, .1), 120); setTimeout(() => tone(784, .2), 240); const G = S.g;
    if (S.mode === 'free') { const pts = C.points(G.pushes, G.opt, S.boxes, S.streak); S.score += pts; S.streak++; S.n++; msg = { t: 1.4, a: `過關 +${pts}`, b: G.pushes <= G.opt ? '最少推動！' : `推了 ${G.pushes} 次・最少 ${G.opt} 次` }; S.done = 1.4 }
    else { const st = C.stars(G.pushes, G.opt), all = STARS(); all[S.lvl] = Math.max(all[S.lvl] || 0, st); LS.set('crates.stars', all); msg = { t: 1.6, a: '★'.repeat(st) + '☆'.repeat(3 - st), b: `推了 ${G.pushes} 次・最少 ${G.opt} 次` }; S.done = 1.6 }
  }
  function button(S, k) {
    const G = S.g; if (k === 'undo' && G && C.undo(G)) { q = []; anim = 0; tone(330, .04, 'triangle', .03) }
    if (k === 'reset' && G) { C.restart(G); q = []; anim = 0 }
    if (k === 'skip') { if (S.skips > 0) { S.skips--; S.streak = 0; S.n++; nextFree(S); msg = { t: 1, a: '跳過', b: `連解歸零・還能跳 ${S.skips} 次` } } }
    if (k === 'end') { S.over = true; A.end(.05) }
    if (k === 'list') { S.view = 'pick' }
    if (k === 'next' && S.lvl < 59) startPick(S, S.lvl + 1);
  }
  // ---- 版面 ----
  function layout(S) {
    const top = SF + 58, bot = 74, G = S.g, L = G.L; u = Math.min(64, (VW - 16) / L.W, (VH - top - bot - 8) / L.H); bx0 = (VW - u * L.W) / 2; by0 = top + (VH - top - bot - u * L.H) / 2;
  }
  const cx = i => bx0 + (i % S0().g.L.W + .5) * u, cy = i => by0 + (Math.floor(i / S0().g.L.W) + .5) * u, S0 = () => A.S;
  function floorT(x, y, i) { rr(x + .5, y + .5, u - 1, u - 1, u * .06, (i * 7 + (i >> 3)) % 3 ? '#4a4440' : '#524a44'); P(null, () => { g.moveTo(x + u * .15, y + u * .5); g.lineTo(x + u * .85, y + u * .5) }, 1, 'rgba(0,0,0,.18)') }
  function brick(x, y) { rr(x, y, u, u, 0, '#a0281c'); g.fillStyle = '#6a140c'; for (let r = 0; r < 3; r++) { g.fillRect(x, y + r * u / 3, u, 1.5); const o = r % 2 ? u / 2 : 0; for (let k = 0; k < 2; k++) g.fillRect(x + o + k * u / 2, y + r * u / 3, 1.5, u / 3) } g.fillStyle = 'rgba(255,170,140,.25)'; g.fillRect(x, y, u, 2) }
  function mat(x, y) { const m = u * .14; rr(x + m, y + m, u - 2 * m, u - 2 * m, u * .12, '#c41c24', 2, '#7a0c10'); P(null, () => g.roundRect(x + m * 1.8, y + m * 1.8, u - 3.6 * m, u - 3.6 * m, u * .08), u * .04, '#ffcc3a'); T('福', x + u / 2, y + u / 2 + 1, u * .32, '#ffcc3a') }
  // 供品：木托盤上一盤水果（橘子、蘋果疊成小山），擺好時托盤發金光
  function offer(x, y, ok) {
    const c = x + u / 2, b = y + u * .76; if (ok) el(c, y + u / 2, u * .5, u * .5, 'rgba(255,220,80,.25)');
    rr(x + u * .1, b - u * .08, u * .8, u * .16, u * .05, ok ? '#e8b030' : '#8a4a1c', 1.5, '#3a1a08'); rr(x + u * .16, b + u * .06, u * .1, u * .1, 1, '#6a3410'); rr(x + u * .74, b + u * .06, u * .1, u * .1, 1, '#6a3410');
    el(c, b - u * .1, u * .36, u * .07, '#f4f0e6', 1.2, '#7a6a5a');
    for (const [dx, dy, k] of [[-.2, -.2, 0], [0, -.22, 1], [.2, -.2, 0], [-.1, -.38, 1], [.1, -.38, 0], [0, -.54, 0]]) { const X = c + dx * u, Y = b + dy * u; el(X, Y, u * .12, u * .11, k ? '#e0302a' : '#ff9a1c', 1.1, '#5a1a08'); el(X - u * .04, Y - u * .04, u * .03, u * .025, 'rgba(255,255,255,.6)') }
    P(null, () => { g.moveTo(c, b - u * .65); g.lineTo(c + u * .05, b - u * .72) }, 1.6, '#2a6a1a');
    if (sel >= 0 && S0().g.box.has(sel) && cx(sel) === c) P(null, () => g.roundRect(x + 2, y + 2, u - 4, u - 4, 6), 3, '#5ef0ff');
  }
  // 人：廟口小幫手，紅背心、黑短髮，朝走的方向
  function kid(x, y, d) {
    const c = x + u / 2, m = y + u / 2, s = u / 40, lr = d === 1 ? -1 : d === 3 ? 1 : 0;
    el(c, m + 15 * s, 12 * s, 4 * s, 'rgba(0,0,0,.35)'); rr(c - 9 * s, m - 2 * s, 18 * s, 16 * s, 6 * s, '#fff6e0', 1.3, '#2a1408'); rr(c - 9 * s, m - 2 * s, 7 * s, 16 * s, 4 * s, '#d0241c'); rr(c + 2 * s, m - 2 * s, 7 * s, 16 * s, 4 * s, '#d0241c');
    el(c, m - 10 * s, 10 * s, 10 * s, '#ffd8b0', 1.3, '#2a1408'); P('#1a1410', () => { g.ellipse(c, m - 14 * s, 10.5 * s, 7 * s, 0, Math.PI, TAU) }, 1.3, '#2a1408');
    if (d !== 0) { el(c - 4 * s + lr * 3 * s, m - 9 * s, 1.5 * s, 2 * s, '#1a1410'); el(c + 4 * s + lr * 3 * s, m - 9 * s, 1.5 * s, 2 * s, '#1a1410'); P(null, () => g.arc(c + lr * 3 * s, m - 6 * s, 3 * s, .3, 2.8), 1.2, '#7a2a1a') }
    T('廟', c, m + 6 * s, 7 * s, '#ffcc3a');
  }
  function board(S, t) {
    const G = S.g, L = G.L; layout(S);
    for (let i = 0; i < L.W * L.H; i++) { const x = bx0 + (i % L.W) * u, y = by0 + Math.floor(i / L.W) * u, c = L.out[Math.floor(i / L.W)][i % L.W]; if (c === '-') continue; if (c === '#') brick(x, y); else { floorT(x, y, i); if (L.goal[i]) mat(x, y) } }
    for (const b of G.box) { let x = bx0 + (b % L.W) * u, y = by0 + Math.floor(b / L.W) * u; if (anim > 0 && G.hist.length && G.hist[G.hist.length - 1][2] === b) { const k = anim / .085, d = G.face; x -= C.DX[d] * u * k; y -= C.DY[d] * u * k } offer(x, y, L.goal[b]) }
    let px = bx0 + (G.p % L.W) * u, py = by0 + Math.floor(G.p / L.W) * u; if (anim > 0 && from != null) { const k = anim / .085; px += ((from % L.W) - (G.p % L.W)) * u * k; py += (Math.floor(from / L.W) - Math.floor(G.p / L.W)) * u * k } kid(px, py, G.face);
    if (sel >= 0 && G.box.has(sel)) for (let d = 0; d < 4; d++) { const st = sel - C.DY[d] * L.W - C.DX[d], to = sel + C.DY[d] * L.W + C.DX[d]; if (L.wall[st] || L.wall[to] || G.box.has(st) || G.box.has(to) || !(st === G.p || C.path(G, st))) continue; const x = cx(to), y = cy(to); el(x, y, u * .3, u * .3, 'rgba(94,240,255,.85)'); P('#0a2a30', () => { const a = [0, -1, 0, 1][d] * 0, r = u * .14; g.moveTo(x + C.DX[d] * r, y + C.DY[d] * r); g.lineTo(x - C.DY[d] * r * .8 - C.DX[d] * r * .6, y + C.DX[d] * r * .8 - C.DY[d] * r * .6); g.lineTo(x + C.DY[d] * r * .8 - C.DX[d] * r * .6, y - C.DX[d] * r * .8 - C.DY[d] * r * .6); g.closePath() }) }
  }
  function hud(S) {
    const G = S.g, y = SF + 18; btns = [];
    if (S.mode === 'free') { T(`第 ${S.n + 1} 關`, 14, y, 17, '#ffcc3a', 'left'); T(`${S.score.toLocaleString()} 分`, 14, y + 22, 14, '#fff', 'left', 700); T(`連解 ${S.streak}`, VW / 2, y + 22, 13, '#f0d8c0', 'center', 700) }
    else { T(`第 ${S.lvl + 1} 關`, 14, y, 17, '#ffcc3a', 'left'); T(`最少 ${G.opt} 次推動`, 14, y + 22, 13, '#f0d8c0', 'left', 700) }
    T(`步數 ${G.moves}`, VW - 120, y, 14, '#fff', 'left', 700); T(`推動 ${G.pushes}`, VW - 120, y + 22, 14, '#fff', 'left', 700);
    const list = S.mode === 'free' ? [['undo', '↶ 復原'], ['reset', '↻ 重來'], ['skip', `跳過(${S.skips})`], ['end', '交卷']] : [['undo', '↶ 復原'], ['reset', '↻ 重來'], ['list', '選關'], ...(G.won && S.lvl < 59 ? [['next', '下一關']] : [])];
    const bw = Math.min(120, (VW - 16) / list.length - 8), x0 = (VW - list.length * (bw + 8) + 8) / 2, by = VH - 60;
    list.forEach(([k, s], i) => { const x = x0 + i * (bw + 8), dis = k === 'skip' && !S.skips; rr(x, by, bw, 46, 10, dis ? '#3a2a24' : k === 'end' || k === 'next' ? '#ffcc3a' : '#f4e6d0', 2, '#1a0c06'); T(s, x + bw / 2, by + 24, 15, dis ? '#7a6a60' : '#2a1408'); btns.push({ k, x, y: by, w: bw, h: 46 }) });
    if (C.stuck(G) && !G.won) T('這盤推不出來了，按「復原」', VW / 2, by - 14, 14, '#ff9a8a');
  }
  function pickView(S) {
    const st = STARS(), cols = VW > VH ? 10 : 6, top = SF + 64, cw = Math.min(68, (VW - 24) / cols), ch = Math.min(cw, (VH - top - 20) / Math.ceil(60 / cols)), x0 = (VW - cols * cw) / 2; cells = [];
    T('選關', VW / 2, SF + 30, 22, '#ffcc3a'); T(`★ ${st.reduce((a, b) => a + (b || 0), 0)} / 180`, VW / 2, SF + 52, 13, '#f0d8c0', 'center', 700);
    const open = i => i < 5 || st.slice(0, i).filter(Boolean).length >= i - 4;   // 前面最多跳 5 關沒過
    for (let i = 0; i < 60; i++) { const x = x0 + (i % cols) * cw, y = top + Math.floor(i / cols) * ch, ok = open(i); rr(x + 3, y + 3, cw - 6, ch - 6, 8, ok ? (st[i] ? '#7a1c14' : '#3a2a24') : '#1c1410', 1.5, ok ? '#c8402c' : '#3a2a24'); T(String(i + 1), x + cw / 2, y + ch * .42, Math.min(18, cw * .32), ok ? '#fff' : '#5a4a40'); if (st[i]) T('★'.repeat(st[i]), x + cw / 2, y + ch * .74, Math.min(11, cw * .18), '#ffcc3a'); if (ok) cells.push({ i, x, y, w: cw, h: ch }) }
  }
  function draw(q2, w, h, S, t, safe) {
    g = q2; VW = w; VH = h; SF = safe; g.fillStyle = '#0c0806'; g.fillRect(0, 0, w, h);
    if (!S) { const d = demo; d.g.p = d.g.L.p; S = d; board(S, t); return }
    if (S.view === 'pick') return pickView(S);
    board(S, t); hud(S);
    if (msg && msg.t > 0) { g.globalAlpha = Math.min(1, msg.t * 3); rr(w / 2 - 130, h * .4 - 44, 260, 88, 16, 'rgba(20,8,4,.9)', 2, '#ffcc3a'); T(msg.a, w / 2, h * .4 - 12, 24, '#ffcc3a'); T(msg.b, w / 2, h * .4 + 20, 14, '#fff', 'center', 700); g.globalAlpha = 1 }
  }
  const demo = { mode: 'pick', g: C.newGame(C.LEVELS[7].r), view: 'play' };
  // ---- 操作 ----
  const KEYS = { ArrowUp: 0, KeyW: 0, ArrowLeft: 1, KeyA: 1, ArrowDown: 2, KeyS: 2, ArrowRight: 3, KeyD: 3 };
  function tapCell(S, x, y) {
    const G = S.g, L = G.L, c = Math.floor((x - bx0) / u), r = Math.floor((y - by0) / u); if (c < 0 || r < 0 || c >= L.W || r >= L.H) return; const i = r * L.W + c, pc = G.p % L.W, pr = Math.floor(G.p / L.W);
    if (sel >= 0) { for (let d = 0; d < 4; d++) { if (i !== sel + C.DY[d] * L.W + C.DX[d]) continue; const st = sel - C.DY[d] * L.W - C.DX[d], pth = st === G.p ? [] : C.path(G, st); if (pth) { q = [...pth, d]; sel = -1; return } } sel = -1 }
    if (Math.abs(c - pc) + Math.abs(r - pr) === 1) { act(S, c < pc ? 1 : c > pc ? 3 : r < pr ? 0 : 2); return }
    if (G.box.has(i)) { sel = i; return }
    const pth = C.path(G, i); if (pth) q = pth.slice(0, 80);
  }
  const A = PGArcade({
    id: 'crates',
    start(o) { msg = null; q = []; const S = { mode: o.m || 'free', score: 0, streak: 0, skips: 3, n: 0, seed: Math.random() * 1e9 | 0, view: 'play', over: false };
      if (S.mode === 'free') nextFree(S); else { S.view = 'pick'; const st = STARS(); S.lvl = Math.min(59, st.findIndex(v => !v) < 0 ? 59 : st.findIndex(v => !v)); startPick(S, S.lvl); S.view = 'pick' } return S },
    tick(dt, S) {
      if (S.mode === 'free') pump(S); if (msg) msg.t -= dt; if (anim > 0) anim = Math.max(0, anim - dt);
      if (S.done > 0 && (S.done -= dt) <= 0) { S.done = 0; if (S.mode === 'free') nextFree(S) }
      // 按住（鍵盤或手指）就一直走
      const hd = hold || (kt && Object.keys(kb).map(k => KEYS[k]).find(v => v != null && kb[Object.keys(KEYS).find(z => KEYS[z] === v && kb[z])]));
      if (hold != null || kt) { const now = performance.now(); if (hold && now - hold.t > 260 && now - hold.last > 140 && !q.length) { hold.last = now; act(S, hold.d) } }
      const held = Object.keys(kb).filter(k => kb[k] && k in KEYS); if (held.length) { const now = performance.now(); if (now - kt > 240 && !q.length && anim <= 0) { kt = now - 100; act(S, KEYS[held[held.length - 1]]) } }
      stepQ(S);
    },
    draw,
    down(x, y, id) { const S = A.S; ptr = { id, x, y, x0: x, y0: y, sw: false }; hold = null },
    move(x, y, id) { const S = A.S; if (!ptr || ptr.id !== id || !S || S.view !== 'play') return; const dx = x - ptr.x, dy = y - ptr.y, L = Math.max(18, u * .45); if (Math.abs(dx) < L && Math.abs(dy) < L) return; const d = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 3) : (dy < 0 ? 0 : 2); ptr.x = x; ptr.y = y; ptr.sw = true; sel = -1; act(S, d); hold = { d, t: performance.now(), last: performance.now() } },
    up(id) { const S = A.S, p = ptr; ptr = null; hold = null; if (!p || p.id !== id || !S || p.sw) return; const x = p.x0, y = p.y0;
      if (S.view === 'pick') { const c = cells.find(c => x >= c.x && x < c.x + c.w && y >= c.y && y < c.y + c.h); if (c) startPick(S, c.i); return }
      const b = btns.find(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h); if (b) { button(S, b.k); return } tapCell(S, x, y) },
    lift() { ptr = null; hold = null; kb = {} },
    key(c, d) { const S = A.S; if (!S) return; kb[c] = d; if (!d) return; if (c in KEYS) { act(S, KEYS[c]); kt = performance.now() } else if (c === 'KeyZ' || c === 'Backspace') button(S, 'undo'); else if (c === 'KeyR') button(S, 'reset') },
    over(S) { const [b, nw] = PGArcade.best('crates', S.score); return { t: `搬了 ${S.n} 盤供品`, d: `${S.score.toLocaleString()} 分`, p: nw ? '個人新紀錄' : `個人最佳 ${b.toLocaleString()} 分`, score: S.mode === 'free' ? S.score || null : null, submit: (v, e) => PGBoard.submit('crates', v, e) } }
  });
  window.__icon = (c, m) => { g = c; c.fillStyle = '#0c0806'; c.fillRect(0, 0, 512, 512); const z = m ? .74 : 1; u = 150 * z; const o = 256 - u * 1.5; for (let k = 0; k < 3; k++) brick(o + k * u, o); floorT(o, o + u, 1); floorT(o + u, o + u, 2); floorT(o + 2 * u, o + u, 3); mat(o + 2 * u, o + u); kid(o, o + u, 3); offer(o + u, o + u, false); for (let k = 0; k < 3; k++) brick(o + k * u, o + 2 * u) };
})();
