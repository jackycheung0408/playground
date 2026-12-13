// 夜市彈珠台：純邏輯（物理、計分、獎品、每日種子）。瀏覽器 window.PachiCore，node require。
(function (root) {
  'use strict';
  const W = 360, H = 600, CX = 180, CY = 190, R = 170, BR = 6, PR = 3.5, LANE = 322, G = 900, TIME = 60, COOL = 0.7;
  const SLOTS = [10, 50, 20, 100, 20, 50, 10];   // 底部 7 格（x 10..322）
  const PRIZES = [[0, '安慰獎：一顆彈珠糖'], [500, '彈珠汽水一瓶'], [1500, '雞蛋糕一袋'], [2500, '整包小熊軟糖'], [3500, '夜光溜溜球'], [4500, '招財貓存錢筒'], [5500, '超大隻熊熊玩偶'], [6500, '鎮店大獎：金色彈珠台模型']];
  function rng(seed) { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); let s = h >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  function twDate(d = new Date()) { return new Date(d.getTime() + 8 * 3600e3).toISOString().slice(0, 10) }
  function makeBoard(seed) {
    const r = rng(seed), pegs = [], cups = [];
    for (let row = 0; row < 10; row++) {
      const y = 215 + row * 30, off = row % 2 ? 13 : 0;
      for (let x = 30 + off; x < 310; x += 26) { if (r() < 0.12) continue; pegs.push({ x: x + (r() - .5) * 4, y: y + (r() - .5) * 4 }) }
    }
    // 中段收珠口（鬱金香）：中間大獎，兩側小
    const cx = [70 + r() * 30, 166, 240 + r() * 40];
    cx.forEach((x, i) => cups.push({ x, y: i == 1 ? 420 : 330 + r() * 60, w: i == 1 ? 7.5 : 8.5, v: i == 1 ? 300 : 100 }));
    // 收珠口附近的釘子拿掉，免得卡死
    const keep = pegs.filter(p => cups.every(c => Math.hypot(p.x - c.x, p.y - c.y) > 24));
    // 收珠口兩邊各一根擋釘
    cups.forEach(c => keep.push({ x: c.x - c.w - 4, y: c.y - 2 }, { x: c.x + c.w + 4, y: c.y - 2 }));
    return { pegs: keep, cups };
  }
  function newGame(seed) { return { seed, board: makeBoard(seed), balls: [], t: 0, score: 0, shots: 0, hits: {}, events: [], over: false, rnd: rng(seed + '#b') } }
  function launch(g, p) {   // p：0..1 力道
    if (g.over) return false; p = Math.max(0, Math.min(1, p));
    if (g.t - (g.lastShot ?? -9) < COOL || g.balls.some(b => b.x > LANE && b.y > 520)) return false;   // 冷卻中或發射口還有珠
    g.lastShot = g.t;
    g.balls.push({ x: 336, y: 560, vx: 0, vy: -(420 + 680 * p) * (1 + (g.rnd() - .5) * .02), age: 0 }); g.shots++; return true;
  }
  function collideCircle(b, x, y, rr, e) {
    const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy), m = BR + rr;
    if (d >= m || d === 0) return false;
    const nx = dx / d, ny = dy / d; b.x = x + nx * m; b.y = y + ny * m;
    const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny }
    return true;
  }
  function stepBall(g, b, dt) {
    b.age += dt; b.vy += G * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    // 外框：上方圓弧、左右牆
    if (b.y < CY) { const dx = b.x - CX, dy = b.y - CY, d = Math.hypot(dx, dy), m = R - BR; if (d > m) { const nx = dx / d, ny = dy / d; b.x = CX + nx * m; b.y = CY + ny * m; const vn = b.vx * nx + b.vy * ny; if (vn > 0) { b.vx -= 1.15 * vn * nx; b.vy -= 1.15 * vn * ny } } }
    if (b.x < CX - R + BR) { b.x = CX - R + BR; b.vx = Math.abs(b.vx) * .5 }
    if (b.x > CX + R - BR) { b.x = CX + R - BR; b.vx = -Math.abs(b.vx) * .5 }
    // 發射道隔板（x=LANE，y 200 以下）
    if (b.y > 200 && Math.abs(b.x - LANE) < BR) { if (b.vx > 0 || b.x < LANE) { b.x = LANE - BR; b.vx = -Math.abs(b.vx) * .5 } else { b.x = LANE + BR; b.vx = Math.abs(b.vx) * .5 } }
    if (b.x < LANE) {
      for (const p of g.board.pegs) if (collideCircle(b, p.x, p.y, PR, .45)) { b.vx += (g.rnd() - .5) * 18; b.peg = 1 }
      for (const c of g.board.cups) if (b.vy > 0 && Math.abs(b.x - c.x) < c.w - BR * .4 && b.y > c.y - 4 && b.y < c.y + 6) return { pts: c.v, cup: c };
    }
    if (b.y > 562) {
      if (b.x > LANE) return { pts: 0, back: true };
      const i = Math.max(0, Math.min(6, Math.floor((b.x - 10) / ((LANE - 10) / 7)))); return { pts: SLOTS[i], slot: i };
    }
    if (b.age > 15) return { pts: 0, lost: true };
    return null;
  }
  function step(g, dt) {   // 推進 dt 秒（內部切小步）
    if (g.over) return; g.events.length = 0;
    const n = Math.max(1, Math.ceil(dt / (1 / 240))), h = dt / n;
    for (let k = 0; k < n; k++) {
      g.t += h;
      for (let i = g.balls.length - 1; i >= 0; i--) { const b = g.balls[i], r = stepBall(g, b, h); if (r) { g.balls.splice(i, 1); g.score += r.pts; if (r.pts) g.hits[r.pts] = (g.hits[r.pts] || 0) + 1; g.events.push({ ...r, x: b.x, y: b.y }) } }
      if (g.t >= TIME && !g.balls.length) { g.over = true; break }
    }
  }
  const timeLeft = g => Math.max(0, TIME - g.t);
  function prize(score) { let p = PRIZES[0]; for (const q of PRIZES) if (score >= q[0]) p = q; return { need: p[0], name: p[1], next: PRIZES.find(q => q[0] > score) || null } }
  const api = { COOL, W, H, CX, CY, R, BR, PR, LANE, TIME, SLOTS, PRIZES, rng, twDate, makeBoard, newGame, launch, step, timeLeft, prize, MAX_SCORE: 20000 };
  if (typeof module !== 'undefined') module.exports = api; else root.PachiCore = api;
})(this);
