/* 胖胖打排球：規則（不碰畫面、可重現）。世界 432×304，單位 px 與秒。p[0] 左、p[1] 右。 */
(function (root) {
  'use strict';
  const W = 432, H = 304, NET = 216, NTOP = 172, NW = 5, GY = 268, BR = 19, PR = 27, G = 640, JUMP = 412, RUN = 168, HOME = [70, 362];
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
  const mk = i => ({ i, x: HOME[i], y: GY - PR, vy: 0, vx: 0, air: false, smash: 0, cool: 0, touch: 0 });
  function serve(s, i) { s.p.forEach((p, k) => Object.assign(p, mk(k))); s.b = { x: HOME[i] + (i ? -6 : 6), y: 30, vx: 0, vy: 0, hot: 0, spin: 0 }; s.wait = .75; s.dead = 0; s.srv = i; s.hits = 0 }
  // o：{ seed, m:'free'|'15'|'2p' }
  function newGame(o = {}) { const s = { R: rng(o.seed || 1), m: o.m || 'free', sc: [0, 0], p: [], b: null, ev: [], over: false, t: 0, rally: 0, ai: [{}, {}] }; s.p = [mk(0), mk(1)]; serve(s, 0); return s }
  // 一顆鈕：地上＝跳，空中＝殺球
  function press(s, i) { const p = s.p[i]; if (s.over || s.dead || s.wait > .5) return; if (!p.air) { p.air = true; p.vy = -JUMP; s.ev.push({ k: 'jump', i }) } else if (p.smash <= 0 && p.cool <= 0) { p.smash = .2; p.cool = .42; s.ev.push({ k: 'swing', i }) } }
  function ballMove(b, dt) {   // 球的運動（AI 預測也用這個）；回傳撞到什麼
    let hit = 0; b.vy += G * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.x < BR) { b.x = BR; b.vx = Math.abs(b.vx); hit = 1 } if (b.x > W - BR) { b.x = W - BR; b.vx = -Math.abs(b.vx); hit = 1 } if (b.y < BR - 40) { b.y = BR - 40; b.vy = Math.abs(b.vy) * .5 }
    const dx = b.x - NET, cx = Math.max(-NW, Math.min(NW, dx)); if (b.y > NTOP) { if (Math.abs(dx) < NW + BR) { const d = dx < 0 || (dx === 0 && b.vx > 0) ? -1 : 1; b.x = NET + d * (NW + BR); if (b.vx * d < 0) b.vx *= -.75; hit = 2 } } else { const ey = b.y - NTOP, ex = dx - cx, l = Math.hypot(ex, ey); if (l < BR && l > 0) { const nx = ex / l, ny = ey / l, v = b.vx * nx + b.vy * ny; b.x += nx * (BR - l); b.y += ny * (BR - l); if (v < 0) { b.vx -= 1.75 * v * nx; b.vy -= 1.75 * v * ny; if (Math.abs(b.vx) < 40) b.vx = (b.vx < 0 ? -1 : 1) * 40 } hit = 2 } }
    return hit;
  }
  // inp：[左邊方向, 右邊方向]，-1／0／1
  function step(s, inp, dt) {
    s.ev = s.ev.filter(e => !e.old); s.ev.forEach(e => e.old = 1); if (s.over) return; s.t += dt; const b = s.b;
    s.p.forEach((p, i) => { const v = s.dead ? 0 : inp[i] * RUN * (p.spd || 1); p.vx = v; p.x += v * dt; const lo = i ? NET + NW + PR : PR, hi = i ? W - PR : NET - NW - PR; p.x = Math.max(lo, Math.min(hi, p.x)); if (p.air) { p.vy += G * 1.06 * dt; p.y += p.vy * dt; if (p.y >= GY - PR) { p.y = GY - PR; p.air = false; p.vy = 0; p.smash = 0; p.cool = 0 } } p.smash -= dt; p.cool -= dt; p.touch -= dt });
    if (s.wait > 0) { s.wait -= dt; return } if (s.dead) { if ((s.dead -= dt) <= 0) { s.dead = 0; serve(s, s.last) } return }
    b.spin += b.vx * dt * .05; b.hot = Math.max(0, b.hot - dt); const h = ballMove(b, dt); if (h) s.ev.push({ k: h === 1 ? 'wall' : 'net' });
    for (const p of s.p) { const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy), f = p.i ? -1 : 1; if (d < PR + BR && p.touch <= 0) { p.touch = .16; s.hits++;
      if (p.smash > 0) { const k = inp[p.i] * f; b.vx = f * (k > 0 ? 560 : k < 0 ? 215 : 370); b.vy = k > 0 ? 70 : k < 0 ? -350 : 235; b.hot = .9; p.touch = .3; s.ev.push({ k: 'smash', i: p.i, x: (b.x + p.x) / 2, y: (b.y + p.y) / 2 }) }
      else { b.vx = dx * 8.2 + p.vx * .22; if (Math.abs(b.vx) < 14) b.vx = f * 14; b.vy = -Math.max(400, Math.min(470, Math.abs(b.vy))); b.hot = 0; s.ev.push({ k: 'hit', i: p.i, x: (b.x + p.x) / 2, y: (b.y + p.y) / 2 }) } } }
    if (b.y > GY - BR) { b.y = GY - BR; const w = b.x < NET ? 1 : 0; s.sc[w]++; s.last = w; s.dead = 1.25; s.rally = Math.max(s.rally, s.hits); s.ev.push({ k: 'point', w, x: b.x }); if (s.m === 'free' ? s.sc[1] >= 5 : s.sc[w] >= 15) { s.over = true; s.ev.push({ k: 'over' }) } }
  }
  // 電腦：lv 0～1。會預測落點，越強越準、越快、越愛殺球
  const level = s => s.m === 'free' ? Math.min(1, s.sc[0] / 26) : .42;
  function ai(s, i, lv, dt) {
    const m = s.ai[i], p = s.p[i], b = s.b, f = i ? -1 : 1, my = x => i ? x > NET : x < NET; p.spd = .7 + .36 * lv; if (s.dead || s.wait > 0) { m.t = 0; m.vx = null; return 0 }
    m.t = (m.t || 0) - dt; if (m.vx == null || Math.abs(m.vx - b.vx) > 1) { m.vx = b.vx; m.t = Math.max(m.t, .34 - .26 * lv); m.new = 1 }
    if (m.t <= 0) { m.t = .12; const q = { ...b }; let t = 0; while (q.y < GY - PR * 2 - 8 && t < 3) { ballMove(q, 1 / 60); t += 1 / 60 } m.lx = q.x; m.lt = t; if (m.new) { m.new = 0; m.err = (s.R() - .5) * 2 * (62 * (1 - lv) + 24 + Math.min(40, s.hits * .8)); m.go = s.R() < .12 + .7 * lv; m.kind = s.R() } }
    if (m.lx == null) return 0; const back = 9 + 5 * m.kind; let tx = my(m.lx) ? m.lx - f * back + m.err : HOME[i] + f * 18;
    if (my(m.lx) && m.go) { const dx = (b.x - p.x) * f; if (!p.air) { const T = .34, by = b.y + b.vy * T + G * T * T / 2, bx = b.x + b.vx * T; if (b.vy > -60 && by > 88 && by < 150 && Math.abs(bx - p.x) < 34 && Math.abs(bx - NET) < 165) press(s, i) } else if (Math.hypot(b.x - p.x, b.y - p.y) < PR + BR + 13 && dx > -14 && b.y < NTOP + 6) { press(s, i); return m.kind < .45 ? f : m.kind > .85 ? -f : 0 } }
    const d = tx - p.x; return Math.abs(d) < 5 ? 0 : Math.sign(d);
  }
  root.VB = { W, H, NET, NTOP, NW, GY, BR, PR, newGame, step, press, ai, level, ballMove };
})(typeof window === 'undefined' ? globalThis : window);
