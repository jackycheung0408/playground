// 夜市彈珠台：純邏輯（物理、撥桿、機關、計分、獎品、每日種子）。瀏覽器 window.PachiCore，node require。
// 世界 360×660。珠子從右邊發射道彈上去，用左右撥桿別讓它從中間掉下去；三顆珠子用完結束。
(function (root) {
  'use strict';
  const W = 360, H = 660, CX = 181, CY = 180, R = 167, BR = 8, L = 14, RW = 320, LANE = 335, G = 560, BALLS = 3, VMAX = 1100, MAX_SCORE = 20000;
  const PT = { bump: 10, sling: 5, lamp: 50, lamps: 300, lane: 20, lanes: 100 };
  const PRIZES = [[0, '彈珠糖一顆'], [300, '彈珠汽水一瓶'], [800, '戳戳樂一盒'], [1500, '夜光溜溜球'], [2500, '招財貓存錢筒'], [4000, '超大隻熊熊玩偶'], [6500, '鎮店大獎：金色彈珠台模型']];
  function rng(seed) { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); let s = h >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  function twDate(d = new Date()) { return new Date(d.getTime() + 8 * 3600e3).toISOString().slice(0, 10) }
  /* ---------- 檯面：固定的牆、撥桿、燈籠；包子（彈跳機關）和釘子每台不同 ---------- */
  const LAYOUTS = [
    [[110, 205], [224, 205], [167, 280]], [[167, 200], [105, 280], [229, 280]],
    [[92, 230], [167, 195], [242, 230], [167, 305]], [[115, 195], [222, 245], [118, 305]],
  ];
  const seg = (x1, y1, x2, y2, r = 3, o) => Object.assign({ x1, y1, x2, y2, r }, o);
  const mir = x => 334 - x;
  function makeBoard(seed) {
    const r = rng(seed), flip = r() < .5, n = Math.floor(r() * LAYOUTS.length);
    const bumps = LAYOUTS[n].map(([x, y]) => ({ x: flip ? mir(x) : x, y, r: 20, hit: 0 })), pegs = [];
    for (const x of [96, 167, 238]) if (r() < .75) pegs.push({ x: x + (r() - .5) * 24, y: 385 + (r() - .5) * 40, r: 5 });
    const segs = [seg(RW, 190, RW, H), seg(RW, 190, 338, 123, 3, { gate: 1 })];
    for (const m of [x => x, mir]) segs.push(seg(m(44), 478, m(44), 530), seg(m(44), 530, m(99), 562), seg(m(66), 470, m(66), 515), seg(m(66), 515, m(100), 535), seg(m(66), 470, m(100), 535, 3, { sling: m(0) ? 1 : 0, hit: 0 }));
    for (const x of [107, 147, 187, 227]) segs.push(seg(x, 92, x, 116));
    const lamps = []; for (let i = 0; i < 6; i++) { const y = 262 + (i % 3) * 38; lamps.push({ i, y: y + 13, x: i < 3 ? L + 4 : RW - 4, on: false, hit: 0 }); segs.push(seg(i < 3 ? L + 4 : RW - 4, y, i < 3 ? L + 4 : RW - 4, y + 26, 5, { lamp: i })) }
    const lanes = [127, 167, 207].map(x => ({ x, y: 106, on: false }));
    return { n, bumps, pegs, segs, lamps, lanes };
  }
  const FL = 54, REST = .5, UP = -.52, FR = 6, WU = 17, WD = 9;   // 撥桿長、放下／抬起角度、粗細、轉速
  const flipper = s => ({ s, x: s ? 235 : 99, y: 566, a: REST, w: 0, on: false });
  const tip = f => ({ x: f.x + (f.s ? -1 : 1) * Math.cos(f.a) * FL, y: f.y + Math.sin(f.a) * FL });
  function newGame(seed) { return { seed, board: makeBoard(seed), flips: [flipper(0), flipper(1)], balls: [], left: BALLS, wait: true, t: 0, score: 0, mult: 1, multi: 0, save: 0, kick: [true, true], sets: 0, hits: {}, events: [], over: false, rnd: rng(seed + '#b') } }
  function press(g, side, on) { const f = g.flips[side]; if (f.on !== on) { f.on = on; if (on) g.events.push({ k: 'flip', side }) } }
  // 發射：p 0..1；再輕也彈得上去，力道只影響落在哪
  function launch(g, p) { if (g.over || !g.wait) return false; p = Math.max(0, Math.min(1, p)); g.wait = false; g.left--; g.save = 10; g.kick = [true, true]; g.balls.push(ball(LANE, 610, 0, -(870 + 200 * p) * (1 + (g.rnd() - .5) * .03), true)); g.events.push({ k: 'launch' }); return true }
  const ball = (x, y, vx, vy, lane) => ({ x, y, vx, vy, lane: !!lane, still: 0, px: x, py: y });
  function add(g, k, x, y) { const p = PT[k] * g.mult * (g.multi ? 2 : 1); g.score = Math.min(MAX_SCORE, g.score + p); g.hits[k] = (g.hits[k] || 0) + 1; g.events.push({ k, pts: p, x, y }) }
  function bounce(b, nx, ny, e, wx = 0, wy = 0) { const vn = (b.vx - wx) * nx + (b.vy - wy) * ny; if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny } return -vn }
  function near(b, s) { const dx = s.x2 - s.x1, dy = s.y2 - s.y1, t = Math.max(0, Math.min(1, ((b.x - s.x1) * dx + (b.y - s.y1) * dy) / (dx * dx + dy * dy))), x = s.x1 + dx * t, y = s.y1 + dy * t, d = Math.hypot(b.x - x, b.y - y) || 1e-6; return { x, y, d, nx: (b.x - x) / d, ny: (b.y - y) / d } }
  function moveFlip(f, h) { const to = f.on ? UP : REST, old = f.a; f.a = f.on ? Math.max(to, f.a - WU * h) : Math.min(to, f.a + WD * h); f.w = (f.a - old) / h }
  function stepBall(g, b, h) {
    const B = g.board; b.vy += G * h; b.x += b.vx * h; b.y += b.vy * h;
    if (b.y < CY) { const dx = b.x - CX, dy = b.y - CY, d = Math.hypot(dx, dy), m = R - BR; if (d > m) { const nx = -dx / d, ny = -dy / d; b.x = CX - nx * m; b.y = CY - ny * m; bounce(b, nx, ny, b.lane ? 0 : .35) } }
    if (b.x < L + BR) { b.x = L + BR; bounce(b, 1, 0, .4) } if (b.x > CX + R - BR) { b.x = CX + R - BR; bounce(b, -1, 0, .3) }
    if (b.lane && b.x < 300) b.lane = false;
    for (const s of B.segs) {
      if (s.gate && b.lane) continue; const w = BR + s.r; if (b.x < Math.min(s.x1, s.x2) - w || b.x > Math.max(s.x1, s.x2) + w || b.y < Math.min(s.y1, s.y2) - w || b.y > Math.max(s.y1, s.y2) + w) continue; const q = near(b, s), m = BR + s.r; if (q.d >= m) continue;
      b.x = q.x + q.nx * m; b.y = q.y + q.ny * m; const v = bounce(b, q.nx, q.ny, .4);
      if (s.sling != null && v > 25 && (s.sling ? q.nx < -.5 : q.nx > .5) && !b.lane) { b.vx += q.nx * 330; b.vy += q.ny * 330; s.hit = .15; add(g, 'sling', b.x, b.y) }
      if (s.lamp != null && v > 20) { const l = B.lamps[s.lamp]; l.hit = .2; if (!l.on) { l.on = true; add(g, 'lamp', b.x, b.y); if (B.lamps.every(l => l.on)) party(g) } }
    }
    for (const p of B.pegs) { const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 1e-6, m = BR + p.r; if (d < m) { b.x = p.x + dx / d * m; b.y = p.y + dy / d * m; bounce(b, dx / d, dy / d, .6); b.vx += (g.rnd() - .5) * 12 } }
    for (const p of B.bumps) { const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 1e-6, m = BR + p.r; if (d < m) { const nx = dx / d, ny = dy / d; b.x = p.x + nx * m; b.y = p.y + ny * m; bounce(b, nx, ny, .3); const vn = b.vx * nx + b.vy * ny; if (vn < 400) { b.vx += (400 - vn) * nx; b.vy += (400 - vn) * ny } b.vx += (g.rnd() - .5) * 40; p.hit = .18; add(g, 'bump', b.x, b.y) } }
    for (const l of B.lanes) if (!l.on && !b.lane && Math.abs(b.x - l.x) < 16 && Math.abs(b.y - l.y) < 8) { l.on = true; add(g, 'lane', l.x, l.y); if (B.lanes.every(l => l.on)) { g.mult = Math.min(3, g.mult + 1); add(g, 'lanes', l.x, l.y + 20); g.lanesT = .8 } }
    let touch = false;
    for (const f of g.flips) { const t = tip(f), q = near(b, { x1: f.x, y1: f.y, x2: t.x, y2: t.y }), m = BR + FR; if (q.d < m) { touch = true; b.x = q.x + q.nx * m; b.y = q.y + q.ny * m; const w = f.s ? -f.w : f.w; bounce(b, q.nx, q.ny, .35, -w * (q.y - f.y), w * (q.x - f.x)) } }
    const v = Math.hypot(b.vx, b.vy); if (v > VMAX) { b.vx *= VMAX / v; b.vy *= VMAX / v }
    // 卡住就輕推一下（停在撥桿上不算）
    if (!touch) { b.still += h; if (Math.hypot(b.x - b.px, b.y - b.py) > 12) { b.still = 0; b.px = b.x; b.py = b.y } else if (b.still > 2.5) { b.still = 0; b.vx += (g.rnd() - .5) * 300; b.vy -= 260 } } else b.still = 0;
    // 兩邊的溝：每顆珠子各救一次
    if (b.y > 600 && !b.lane && (b.x < 44 || b.x > 290) && b.x < RW) { const s = b.x < 167 ? 0 : 1; if (g.kick[s]) { g.kick[s] = false; b.x = s ? 305 : 29; b.vx = 0; b.vy = -820; g.events.push({ k: 'kick', x: b.x, y: 590, side: s }) } }
    if (b.lane && b.y > 612) { b.y = 612; b.vy = -900 }
    return b.y > H + 12;
  }
  function party(g) { g.sets++; add(g, 'lamps', 167, 300); g.relamp = 1.2; if (!g.multi) g.save = Math.max(g.save, 8); g.multi = 1; for (let i = 0, k = 3 - g.balls.length; i < k; i++) g.fresh = (g.fresh || []).concat(ball(147 + i * 40, 60, (g.rnd() - .5) * 160, 0)); g.events.push({ k: 'party' }) }
  function step(g, dt) {
    if (g.over) return; const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (const a of [g.board.bumps, g.board.lamps, g.board.segs]) for (const o of a) if (o.hit > 0) o.hit -= dt;
    for (let k = 0; k < n; k++) {
      g.t += h; for (const f of g.flips) moveFlip(f, h);
      if (g.save > 0) g.save -= h;
      if (g.relamp > 0 && (g.relamp -= h) <= 0) g.board.lamps.forEach(l => l.on = false);
      if (g.lanesT > 0 && (g.lanesT -= h) <= 0) g.board.lanes.forEach(l => l.on = false);
      for (let i = g.balls.length - 1; i >= 0; i--) if (stepBall(g, g.balls[i], h)) { g.balls.splice(i, 1); if (g.save > 0) { g.balls.push(ball(LANE, 610, 0, -950, true)); g.events.push({ k: 'saved' }) } else g.events.push({ k: 'drain' }) }
      if (g.fresh) { g.balls.push(...g.fresh); g.fresh = null }
      if (g.balls.length > 1) pairs(g.balls);
      if (g.multi && g.balls.length < 2) g.multi = 0;
      if (!g.balls.length && !g.wait) { if (g.left > 0) { g.wait = true; g.mult = 1; g.board.lanes.forEach(l => l.on = false); g.events.push({ k: 'next' }) } else { g.over = true; g.events.push({ k: 'over' }); return } }
    }
  }
  function pairs(bs) { for (let i = 0; i < bs.length; i++) for (let j = 0; j < i; j++) { const a = bs[i], b = bs[j], dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy); if (d >= BR * 2 || a.lane !== b.lane) continue; const nx = d ? dx / d : 1, ny = d ? dy / d : 0, p = (BR * 2 - d) / 2; a.x += nx * p; a.y += ny * p; b.x -= nx * p; b.y -= ny * p; const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (v < 0) { a.vx -= .95 * v * nx; a.vy -= .95 * v * ny; b.vx += .95 * v * nx; b.vy += .95 * v * ny } } }
  function prize(score) { let p = PRIZES[0]; for (const q of PRIZES) if (score >= q[0]) p = q; return { need: p[0], name: p[1], next: PRIZES.find(q => q[0] > score) || null } }
  const api = { W, H, CX, CY, R, BR, L, RW, LANE, BALLS, PT, FL, FR, REST, UP, LAYOUTS, PRIZES, MAX_SCORE, rng, twDate, makeBoard, newGame, press, launch, step, tip, prize };
  if (typeof module !== 'undefined') module.exports = api; else root.PachiCore = api;
})(this);
