/* 拼花磚：規則（不碰畫面、可重現）。場地 10 寬 × 18 高（上面另有 4 排藏起來的出生區）。
 * 經典落下方塊玩法：七種各一次的洗牌、暫存、影子、直接落底、靠牆旋轉踢開（SRS 表）、落地 0.5 秒可再動（最多 15 次）。 */
(function (root) {
  'use strict';
  const C = 10, V = 18, HID = 4, R = V + HID, LOCK = .5, RESETS = 15, NAMES = 'IJLOSTZ';
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
  // 出生方向（y 往下），轉 90° 用 (x,y)→(n-1-y,x)
  const BASE = { I: [4, ['....', 'XXXX', '....', '....']], J: [3, ['X..', 'XXX', '...']], L: [3, ['..X', 'XXX', '...']], O: [2, ['XX', 'XX']], S: [3, ['.XX', 'XX.', '...']], T: [3, ['.X.', 'XXX', '...']], Z: [3, ['XX.', '.XX', '...']] };
  const SH = {}; for (const k of NAMES) { const [n, rows] = BASE[k]; let c = []; rows.forEach((r, y) => [...r].forEach((ch, x) => ch === 'X' && c.push([x, y]))); SH[k] = []; for (let r = 0; r < 4; r++) { SH[k].push(c); c = c.map(([x, y]) => [n - 1 - y, x]) } }
  // 踢牆表（資料是 +y 往上，用的時候反過來）
  const KJ = { '01': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], '10': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], '12': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], '21': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], '23': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]], '32': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], '30': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], '03': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]] };
  const KI = { '01': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]], '10': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]], '12': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]], '21': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]], '23': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]], '32': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]], '30': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]], '03': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]] };
  // 每排落下秒數：比經典慢一點起步
  const grav = lv => Math.max(.04, 1.1 * Math.pow(.84, lv - 1));
  const cells = p => SH[p.t][p.r].map(([x, y]) => [p.x + x, p.y + y]);
  const fits = (g, p) => cells(p).every(([x, y]) => x >= 0 && x < C && y < R && (y < 0 || !g[y][x]));
  function draw(s) { if (!s.bag.length) { const b = [...NAMES]; for (let i = 6; i > 0; i--) { const j = Math.floor(s.R() * (i + 1));[b[i], b[j]] = [b[j], b[i]] } s.bag = b } return s.bag.shift() }
  function spawn(s, t) {
    const p = { t, r: 0, x: t === 'O' ? 4 : 3, y: HID - 1 }; s.cur = p; s.lockT = 0; s.resets = 0; s.low = p.y; s.fall = 0;
    if (!fits(s.g, p)) { s.over = true; s.ev.push({ k: 'over' }); return } const q = { ...p, y: p.y + 1 }; if (fits(s.g, q)) { p.y++; s.low = p.y }
  }
  const next = s => { const t = s.q.shift(); s.q.push(draw(s)); spawn(s, t) };
  // o：{ seed }
  function newGame(o = {}) { const s = { R: rng(o.seed || 1), g: Array.from({ length: R }, () => Array(C).fill(0)), bag: [], q: [], hold: null, canHold: true, score: 0, lines: 0, level: 1, ev: [], over: false, t: 0, soft: false, combo: -1, n: 0 }; for (let i = 0; i < 3; i++) s.q.push(draw(s)); next(s); return s }
  const onGround = s => !fits(s.g, { ...s.cur, y: s.cur.y + 1 });
  function touched(s) { if (onGround(s) && s.resets < RESETS) { s.lockT = 0; s.resets++ } }
  function move(s, dx) { if (s.over) return false; const q = { ...s.cur, x: s.cur.x + dx }; if (!fits(s.g, q)) return false; s.cur = q; touched(s); s.ev.push({ k: 'move' }); return true }
  function rotate(s, d) {
    if (s.over || s.cur.t === 'O') return false; const p = s.cur, r = (p.r + d + 4) % 4, tab = (p.t === 'I' ? KI : KJ)['' + p.r + r];
    for (const [kx, ky] of tab) { const q = { ...p, r, x: p.x + kx, y: p.y - ky }; if (fits(s.g, q)) { s.cur = q; if (q.y > s.low) { s.low = q.y; s.resets = 0 } touched(s); s.ev.push({ k: 'rot', kick: kx || ky }); return true } }
    return false;
  }
  function down(s) { const q = { ...s.cur, y: s.cur.y + 1 }; if (!fits(s.g, q)) return false; s.cur = q; if (q.y > s.low) { s.low = q.y; s.resets = 0; s.lockT = 0 } return true }
  const ghost = s => { const q = { ...s.cur }; while (fits(s.g, { ...q, y: q.y + 1 })) q.y++; return q };
  function lock(s) {
    const cs = cells(s.cur); for (const [x, y] of cs) if (y >= 0) s.g[y][x] = s.cur.t; s.n++;
    const full = []; for (let y = 0; y < R; y++) if (s.g[y].every(Boolean)) full.push(y);
    for (const y of full) { s.g.splice(y, 1); s.g.unshift(Array(C).fill(0)) }
    const n = full.length; s.ev.push({ k: 'lock', cells: cs, t: s.cur.t });
    if (n) { s.combo++; const pts = [0, 100, 300, 500, 800][n] * s.level + Math.max(0, s.combo) * 50 * s.level; s.score += pts; s.lines += n; const lv = 1 + Math.floor(s.lines / 10); s.ev.push({ k: 'clear', n, rows: full.map(y => y - HID), pts }); if (lv > s.level) { s.level = lv; s.ev.push({ k: 'level', lv }) } } else s.combo = -1;
    if (cs.every(([, y]) => y < HID)) { s.over = true; s.ev.push({ k: 'over' }); return }
    s.canHold = true; next(s);
  }
  function hard(s) { if (s.over) return; let n = 0; while (down(s)) n++; s.score += n * 2; s.ev.push({ k: 'drop', n, x: s.cur.x }); lock(s) }
  function hold(s) { if (s.over || !s.canHold) return false; const t = s.cur.t; s.canHold = false; if (s.hold) spawn(s, s.hold); else next(s); s.hold = t; s.ev.push({ k: 'hold' }); return true }
  function tick(s, dt) {
    s.ev = s.ev.filter(e => !e.old); s.ev.forEach(e => e.old = 1); if (s.over) return; s.t += dt;
    const spd = s.soft ? Math.min(grav(s.level), .05) : grav(s.level); s.fall += dt;
    while (s.fall >= spd) { s.fall -= spd; if (down(s)) { if (s.soft) s.score++ } else { s.fall = 0; break } }
    if (onGround(s)) { s.lockT += dt; if (s.lockT >= LOCK) lock(s) } else s.lockT = 0;
  }
  // 機器人：試每個方向×位置，挑分數最好的（高度、洞、凹凸、消排）；noise 越大越亂
  function evalBoard(g) { let agg = 0, holes = 0, bump = 0, prev = -1, wells = 0; const h = []; for (let x = 0; x < C; x++) { let y = 0; while (y < R && !g[y][x]) y++; const hh = R - y; h.push(hh); agg += hh; for (let k = y + 1; k < R; k++) if (!g[k][x]) holes++ } for (let x = 0; x < C; x++) { if (x) bump += Math.abs(h[x] - h[x - 1]); const l = x ? h[x - 1] : 99, r = x < C - 1 ? h[x + 1] : 99, w = Math.min(l, r) - h[x]; if (w > 2) wells += w - 2 } return { agg, holes, bump, wells, max: Math.max(...h) } }
  function plan(s, noise = 0) {
    let best = null; const opts = s.canHold ? [s.cur.t, s.hold || s.q[0]] : [s.cur.t];
    opts.forEach((t, hi) => { for (let r = 0; r < (t === 'O' ? 1 : 4); r++) for (let x = -2; x < C; x++) { const p = { t, r, x, y: 0 }; if (!fits(s.g, p)) continue; while (fits(s.g, { ...p, y: p.y + 1 })) p.y++; const g = s.g.map(row => row.slice()); for (const [cx, cy] of cells(p)) g[cy][cx] = t; let n = 0; for (let y = 0; y < R; y++) if (g[y].every(Boolean)) { g.splice(y, 1); g.unshift(Array(C).fill(0)); n++ } const e = evalBoard(g); const v = -.51 * e.agg + .76 * n - .36 * e.holes * 2 - .18 * e.bump - .3 * e.wells - (e.max > 12 ? (e.max - 12) * 2 : 0) + (noise ? (s.R() - .5) * noise : 0); if (!best || v > best.v) best = { v, t, r, x, hold: hi === 1 } } });
    return best;
  }
  root.BK = { C, V, HID, R, NAMES, SH, newGame, tick, move, rotate, hard, hold, ghost, cells, fits, grav, plan, LOCK };
})(typeof window === 'undefined' ? globalThis : window);
