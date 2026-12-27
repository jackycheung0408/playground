// 重力迷宮：純邏輯（關卡產生、物理），瀏覽器與 node 共用
(function (root) {
  'use strict';
  // 格子：# 牆 . 地 S 起點 G 終點 O 洞 J 彈簧 M 磁鐵 K 開關 D 門 ~ 軌道（沒平台就掉）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  function hashStr(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 }
  function twDate(t) { const d = new Date((t == null ? Date.now() : t) + 8 * 3600e3); return d.toISOString().slice(0, 10) }

  const LEVELS = [
    { n: '暖身', cw: 4, ch: 6, braid: 0 },
    { n: '小心洞', cw: 4, ch: 6, braid: .3, holes: 5 },
    { n: '彈簧', cw: 4, ch: 7, braid: .3, holes: 3, springs: 4 },
    { n: '磁鐵', cw: 5, ch: 7, braid: .35, holes: 5, magnets: 3 },
    { n: '開關門', cw: 5, ch: 7, braid: .2, holes: 3, doors: 1 },
    { n: '移動平台', cw: 5, ch: 8, braid: .2, holes: 2, plats: 1 },
    { n: '洞洞陣', cw: 5, ch: 8, braid: .35, holes: 8, magnets: 3, springs: 2 },
    { n: '過河拆門', cw: 5, ch: 8, braid: .25, holes: 5, doors: 1, plats: 1 },
    { n: '磁力陷阱', cw: 6, ch: 9, braid: .35, holes: 9, magnets: 4, doors: 1 },
    { n: '彈簧台', cw: 6, ch: 9, braid: .3, holes: 8, springs: 5, plats: 2 },
    { n: '雙門', cw: 6, ch: 9, braid: .35, holes: 10, magnets: 4, doors: 2, plats: 1 },
    { n: '終極', cw: 6, ch: 10, braid: .35, holes: 13, magnets: 5, springs: 3, doors: 2, plats: 2 },
  ];
  const DAILY = { n: '今日挑戰', cw: 6, ch: 9, braid: .3, holes: 9, magnets: 3, springs: 2, doors: 1, plats: 1 };

  const SOLID = c => c === '#' || c === 'J';
  function neighbors(x, y) { return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] }
  // 走得到嗎：門要先踩到對應開關（可連鎖）
  function solve(L, blockDoor) {
    const { g, W, H } = L; const open = new Set();
    for (; ;) {
      const seen = new Set([L.sx + ',' + L.sy]), q = [[L.sx, L.sy]]; let goal = false; const got = [];
      while (q.length) {
        const [x, y] = q.shift(); const c = g[y][x];
        if (c === 'G') goal = true; if (c === 'K') got.push(L.sw[x + ',' + y]);
        for (const [nx, ny] of neighbors(x, y)) {
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const k = nx + ',' + ny, d = g[ny][nx];
          if (seen.has(k) || SOLID(d) || d === 'O') continue;
          if (d === 'D') { const id = L.door[k]; if (id === blockDoor || !open.has(id)) continue }
          seen.add(k); q.push([nx, ny]);
        }
      }
      const before = open.size; got.forEach(i => i !== blockDoor && open.add(i));
      if (goal || open.size === before) return { goal, seen };
    }
  }
  function bfsPath(L) { // 門當通路的最短路
    const { g, W, H } = L, prev = {}, k0 = L.sx + ',' + L.sy, q = [[L.sx, L.sy]]; prev[k0] = null; let end = null;
    while (q.length) { const [x, y] = q.shift(); if (g[y][x] === 'G') { end = x + ',' + y; break }
      for (const [nx, ny] of neighbors(x, y)) { const k = nx + ',' + ny, d = g[ny]?.[nx]; if (d == null || k in prev || SOLID(d) || d === 'O') continue; prev[k] = x + ',' + y; q.push([nx, ny]) } }
    const p = []; for (let k = end; k; k = prev[k]) p.unshift(k.split(',').map(Number)); return p;
  }
  function gen(opt, seed) {
    const R = rng(seed), W = opt.cw * 2 + 1, H = opt.ch * 2 + 1;
    const g = Array.from({ length: H }, () => Array(W).fill('#'));
    const st = [[0, 0]], vis = new Set(['0,0']); g[1][1] = '.';
    while (st.length) {
      const [cx, cy] = st[st.length - 1];
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [cx + dx, cy + dy, dx, dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < opt.cw && y < opt.ch && !vis.has(x + ',' + y));
      if (!nb.length) { st.pop(); continue }
      const [x, y, dx, dy] = nb[R() * nb.length | 0]; vis.add(x + ',' + y);
      g[cy * 2 + 1 + dy][cx * 2 + 1 + dx] = '.'; g[y * 2 + 1][x * 2 + 1] = '.'; st.push([x, y]);
    }
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++)
      if (g[y][x] === '#' && (x % 2) + (y % 2) === 1 && R() < (opt.braid || 0)) g[y][x] = '.';
    const L = { name: opt.n, g, W, H, sx: 1, sy: 1, door: {}, sw: {} };
    g[1][1] = 'S';
    // 終點：最遠的格
    const d = {}, q = [[1, 1]]; d['1,1'] = 0; let far = [1, 1];
    while (q.length) { const [x, y] = q.shift(); for (const [nx, ny] of neighbors(x, y)) { const k = nx + ',' + ny; if (g[ny][nx] === '#' || k in d) continue; d[k] = d[x + ',' + y] + 1; if (d[k] > d[far.join()]) far = [nx, ny]; q.push([nx, ny]) } }
    g[far[1]][far[0]] = 'G'; L.gx = far[0]; L.gy = far[1];
    const floors = () => { const a = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (g[y][x] === '.') a.push([x, y]); return a };
    const nearS = (x, y) => Math.abs(x - 1) + Math.abs(y - 1) < 3;
    const onPath = () => new Set(bfsPath(L).map(p => p.join()));
    function tryPlace(ch, n, pref) {
      for (let t = 0, put = 0; put < n && t < 300; t++) {
        const fs = floors().filter(([x, y]) => !nearS(x, y)); if (!fs.length) return;
        let pick = fs[R() * fs.length | 0];
        if (pref) { const p = fs.filter(pref); if (p.length && R() < .75) pick = p[R() * p.length | 0] }
        const [x, y] = pick; g[y][x] = ch;
        if (solve(L).goal) put++; else g[y][x] = '.';
      }
    }
    // 門：放在最短路的窄道上，開關放在門前走得到、離起點最遠處
    for (let i = 0; i < (opt.doors || 0); i++) {
      const p = bfsPath(L);
      const cand = p.slice(Math.max(3, p.length * .3 | 0), -1).filter(([x, y]) => g[y][x] === '.' && neighbors(x, y).filter(([a, b]) => g[b][a] !== '#').length === 2);
      let dx = -1, dy = -1;
      for (let t = 0; t < 40 && cand.length; t++) { const j = R() * cand.length | 0, [x, y] = cand.splice(j, 1)[0]; g[y][x] = 'D'; L.door[x + ',' + y] = i;
        if (!solve(L, i).goal) { dx = x; dy = y; break } g[y][x] = '.'; delete L.door[x + ',' + y] }
      if (dx < 0) break;
      const reach = [...solve(L, i).seen].map(k => k.split(',').map(Number)).filter(([x, y]) => g[y][x] === '.' && !nearS(x, y));
      if (!reach.length) { g[dy][dx] = '.'; delete L.door[dx + ',' + dy]; break }
      const dist = ([x, y]) => Math.abs(x - dx) + Math.abs(y - dy) + R() * 3;
      reach.sort((a, b) => dist(b) - dist(a));
      const [kx, ky] = reach[R() * Math.min(3, reach.length) | 0]; g[ky][kx] = 'K'; L.sw[kx + ',' + ky] = i;
      if (!solve(L).goal) { g[ky][kx] = '.'; g[dy][dx] = '.'; delete L.door[dx + ',' + dy]; delete L.sw[kx + ',' + ky] }
    }
    // 移動平台：最短路上的直線段，中間變軌道
    const plats = [];
    for (let i = 0; i < (opt.plats || 0); i++) {
      const p = bfsPath(L); let best = null;
      for (let a = 1; a < p.length; a++) {
        let b = a; const dx = p[a][0] - p[a - 1][0], dy = p[a][1] - p[a - 1][1];
        while (b + 1 < p.length && p[b + 1][0] - p[b][0] === dx && p[b + 1][1] - p[b][1] === dy) b++;
        const seg = p.slice(a - 1, b + 1);
        if (seg.length >= 5 && seg.slice(1, -1).every(([x, y]) => g[y][x] === '.') && (!best || seg.length > best.length)) best = seg;
        a = b;
      }
      if (!best) break;
      const tr = best.slice(1, -1); tr.forEach(([x, y]) => g[y][x] = '~');
      plats.push({ tr, t: R() * 2, sp: 1.1 + R() * .5 });
    }
    L.plats = plats;
    const pathSet = onPath();
    tryPlace('O', opt.holes || 0, ([x, y]) => neighbors(x, y).some(([a, b]) => pathSet.has(a + ',' + b)));
    tryPlace('J', opt.springs || 0, ([x, y]) => neighbors(x, y).some(([a, b]) => pathSet.has(a + ',' + b)));
    tryPlace('M', opt.magnets || 0, ([x, y]) => neighbors(x, y).some(([a, b]) => g[b][a] === 'O'));
    return L;
  }
  // 機關數量不足就換下一個種子（固定、可重現）
  function full(opt, seed) {
    for (let k = 0; ; k++) { const L = gen(opt, seed + k * 7919), n = c => findAll(L, c).length;
      if (k > 50 || (n('O') === (opt.holes || 0) && n('J') === (opt.springs || 0) && n('M') === (opt.magnets || 0) && n('D') === (opt.doors || 0) && n('K') === (opt.doors || 0) && L.plats.length === (opt.plats || 0))) return L }
  }
  function level(i) { return full(LEVELS[i], 1000 + i * 77) }
  function daily(day) { return full(DAILY, hashStr('tm' + day)) }
// 機器人：沿最短路（先踩開關）實際滾，連解生成用它驗證真的滾得到
  function autoplay(L, maxT = 240) {
  const S = newState(L), dt = 1 / 120;
  const pathFor = () => { const save = L.door; const p = bfsPath(L); return p };
  // 路線：門的關卡先去踩開關
  let route = [];
  const toTile = (from, goal) => { const sx = L.sx, sy = L.sy; L.sx = from[0]; L.sy = from[1]; const gg = L.g[goal[1]][goal[0]]; const old = findAll(L, 'G')[0]; L.g[old[1]][old[0]] = '.'; const keep = L.g[goal[1]][goal[0]]; L.g[goal[1]][goal[0]] = 'G'; const p = bfsPath(L); L.g[goal[1]][goal[0]] = keep; L.g[old[1]][old[0]] = 'G'; L.sx = sx; L.sy = sy; return p };
  let at = [L.sx, L.sy];
  const sws = Object.entries(L.sw).sort((a, b) => a[1] - b[1]).map(([k]) => k.split(',').map(Number));
  for (const s of sws) { const p = toTile(at, s); route.push(...p.slice(route.length ? 1 : 0)); at = s }
  const gp = toTile(at, [L.gx, L.gy]); route.push(...gp.slice(route.length ? 1 : 0));
  let i = 1;
  while (S.t < maxT && !S.done) {
    if (S.ev.includes('fall')) i = 1;
    const tx = Math.floor(S.x), ty = Math.floor(S.y);
    // 前進到下一點
    while (i < route.length - 1 && route[i][0] === tx && route[i][1] === ty && Math.hypot(S.x - tx - .5, S.y - ty - .5) < .35) i++;
    let [gx, gy] = route[i]; gx += .5; gy += .5;
    const c = L.g[route[i][1]][route[i][0]], here = L.g[ty][tx];
    let ax, ay;
    const plat = c === '~' || here === '~' ? L.plats.find(p => p.tr.some(([x, y]) => (x === route[i][0] && y === route[i][1]) || (x === tx && y === ty))) : null;
    if (plat) {
      const q = platPos(plat, S.t);
      if (here !== '~') { // 等平台靠過來
        if (Math.hypot(q.x - gx, q.y - gy) > .15) { gx = tx + .5; gy = ty + .5 }
      } else if (c === '~') { // 在平台上：跟著平台，平台到下一格才走
        if (Math.hypot(q.x - gx, q.y - gy) > .15) { gx = q.x; gy = q.y }
      } else if (Math.hypot(q.x - S.x, q.y - S.y) > .1 && Math.hypot(q.x - gx, q.y - gy) > 1.05) { gx = q.x; gy = q.y }
    }
    ax = Math.max(-1, Math.min(1, (gx - S.x) * 2.2 - S.vx * .5)); ay = Math.max(-1, Math.min(1, (gy - S.y) * 2.2 - S.vy * .5));
    step(S, ax, ay, dt);
  }
  return S;
}
  // 限時連解：第 n 題（0 起）用第 min(11,n) 關的設定、隨機種子；走不到終點、或機器人實滾 120 秒內滾不到，就換種子重生
  const RUSH_T = 240, RUSH_SKIP = 20;
  function rushOpt(n) { return LEVELS[Math.min(11, n)] }
  function rush(n, seed) {
    for (let k = 0; ; k++) { const L = full(rushOpt(n), (seed + k * 104729) >>> 0); if (solve(L).goal && autoplay(full(rushOpt(n), (seed + k * 104729) >>> 0), 120).done) { L.name = '第 ' + (n + 1) + ' 題・' + rushOpt(n).n; return L } }
  }
  function validRush(n) { return Number.isInteger(n) && n >= 1 && n <= 200 }

  // ---- 物理（單位：格） ----
  const BR = .3, MAXV = 13, GRAV = 22;
  function platPos(p, t) { // 在軌道上來回，回傳格座標
    const n = p.tr.length - 1; if (n <= 0) return { x: p.tr[0][0] + .5, y: p.tr[0][1] + .5, i: 0 };
    const tr = n / p.sp, D = .9, cyc = 2 * (tr + D); let w = ((t + p.t * cyc / 2) % cyc + cyc) % cyc, u; // 兩端各停 0.9 秒
    if (w < D) u = 0; else if (w < D + tr) u = (w - D) / tr; else if (w < 2 * D + tr) u = 1; else u = 1 - (w - 2 * D - tr) / tr;
    const f = u * n, i = Math.min(n - 1, f | 0), r = f - i;
    return { x: p.tr[i][0] + (p.tr[i + 1][0] - p.tr[i][0]) * r + .5, y: p.tr[i][1] + (p.tr[i + 1][1] - p.tr[i][1]) * r + .5 };
  }
  function newState(L) { return { L, x: L.sx + .5, y: L.sy + .5, vx: 0, vy: 0, t: 0, open: new Set(), falls: 0, done: false, ev: [] } }
  // ax, ay：傾斜 -1~1
  function step(S, ax, ay, dt) {
    const L = S.L, g = L.g; S.ev.length = 0; S.t += dt;
    let fx = ax * GRAV, fy = ay * GRAV;
    // 磁鐵：2.6 格內往磁鐵拉
    for (const m of L.mags || (L.mags = findAll(L, 'M'))) {
      const dx = m[0] + .5 - S.x, dy = m[1] + .5 - S.y, d = Math.hypot(dx, dy);
      if (d < 2.6 && d > .08) { const f = 15 * (1 - d / 2.6) + 4; fx += dx / d * f; fy += dy / d * f }
    }
    // 平台帶著走
    const cx0 = S.x | 0, cy0 = S.y | 0;
    if (g[cy0]?.[cx0] === '~') for (const p of L.plats) {
      const a = platPos(p, S.t - dt), b = platPos(p, S.t);
      if (Math.abs(S.x - a.x) < .6 && Math.abs(S.y - a.y) < .6) { S.x += b.x - a.x; S.y += b.y - a.y }
    }
    S.vx += fx * dt; S.vy += fy * dt;
    const fr = Math.max(0, 1 - 1.1 * dt); S.vx *= fr; S.vy *= fr;
    const v = Math.hypot(S.vx, S.vy); if (v > MAXV) { S.vx *= MAXV / v; S.vy *= MAXV / v }
    S.x += S.vx * dt; S.y += S.vy * dt;
    // 撞牆／門
    const cx = Math.floor(S.x), cy = Math.floor(S.y);
    for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) {
      const c = (g[y] && g[y][x]) || '#';
      if (c === 'J') { // 彈簧：圓形，撞到彈開
        const dx = S.x - (x + .5), dy = S.y - (y + .5), d = Math.hypot(dx, dy), rr = BR + .34;
        if (d < rr && d > 1e-6) { const nx = dx / d, ny = dy / d; S.x = x + .5 + nx * rr; S.y = y + .5 + ny * rr;
          const vn = S.vx * nx + S.vy * ny; const sp = Math.max(9, Math.hypot(S.vx, S.vy) * 1.2);
          if (vn < 0) { S.vx -= 2 * vn * nx; S.vy -= 2 * vn * ny } const k = sp / (Math.hypot(S.vx, S.vy) || 1); S.vx *= k; S.vy *= k; S.ev.push('spring') }
        continue;
      }
      const solid = c === '#' || (c === 'D' && !S.open.has(L.door[x + ',' + y]));
      if (!solid) continue;
      const px = Math.max(x, Math.min(S.x, x + 1)), py = Math.max(y, Math.min(S.y, y + 1));
      let dx = S.x - px, dy = S.y - py, d = Math.hypot(dx, dy);
      if (d >= BR) continue;
      if (d < 1e-6) { dx = S.x - (x + .5); dy = S.y - (y + .5); d = Math.hypot(dx, dy) || 1; }
      const nx = dx / d, ny = dy / d; S.x = px + nx * BR; S.y = py + ny * BR;
      const vn = S.vx * nx + S.vy * ny;
      if (vn < 0) { if (vn < -3) S.ev.push('bump'); S.vx -= 1.35 * vn * nx; S.vy -= 1.35 * vn * ny }
    }
    // 腳下
    const tx = Math.floor(S.x), ty = Math.floor(S.y), c = g[ty]?.[tx];
    if (c === 'K' && !S.open.has(L.sw[tx + ',' + ty])) { S.open.add(L.sw[tx + ',' + ty]); S.ev.push('switch') }
    if (c === 'G' && Math.hypot(S.x - tx - .5, S.y - ty - .5) < .4) { S.done = true; S.ev.push('goal') }
    let fall = false;
    if (c === 'O' && Math.hypot(S.x - tx - .5, S.y - ty - .5) < .42) fall = true;
    if (c === '~') fall = !L.plats.some(p => { const q = platPos(p, S.t); return Math.abs(S.x - q.x) < .62 && Math.abs(S.y - q.y) < .62 });
    if (fall) { S.ev.push('fall'); S.falls++; S.x = L.sx + .5; S.y = L.sy + .5; S.vx = S.vy = 0 }
    return S;
  }
  function findAll(L, ch) { const a = []; L.g.forEach((r, y) => r.forEach((c, x) => c === ch && a.push([x, y]))); return a }
  function validScore(ms) { return Number.isInteger(ms) && ms >= 2000 && ms <= 900000 }
  // ---- 傾斜與螢幕轉向 ----
  // 手機座標的重力方向（x 右、y 往手機底部、z 穿進螢幕）：和螢幕有沒有轉向無關，大角度也連續
  function gravity(beta, gamma) { const b = beta * Math.PI / 180, c = gamma * Math.PI / 180; return [Math.cos(b) * Math.sin(c), Math.sin(b), Math.cos(b) * Math.cos(c)] }
  // 相對「歸零」姿勢 b0 的傾斜量 -1～1（手機座標）；直立拿著歸零也能玩
  const TILT = Math.sin(22 * Math.PI / 180), clamp1 = v => Math.max(-1, Math.min(1, v));
  function relTilt(g, b0) { let ex = [1 - b0[0] * b0[0], -b0[0] * b0[1], -b0[0] * b0[2]], n = Math.hypot(...ex); if (n < .05) { ex = [0, 0, -Math.sign(b0[0])]; n = 1 } ex = ex.map(v => v / n);
    const ey = [b0[1] * ex[2] - b0[2] * ex[1], b0[2] * ex[0] - b0[0] * ex[2], b0[0] * ex[1] - b0[1] * ex[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    return [clamp1(dot(g, ex) / TILT), clamp1(dot(g, ey) / TILT)] }
  // 把向量從「轉 0 度的畫面」換到「轉 a 度的畫面」（a＝screen.orientation.angle）
  function toFrame(x, y, a) { a = ((a % 360) + 360) % 360; return a === 90 ? [y, -x] : a === 180 ? [-x, -y] : a === 270 ? [-y, x] : [x, y] }
  const API = { gravity, relTilt, toFrame, LEVELS, DAILY, rng, hashStr, twDate, gen, level, daily, solve, bfsPath, newState, step, platPos, findAll, validScore, BR, RUSH_T, RUSH_SKIP, rushOpt, rush, validRush, autoplay };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.TM = API;
})(this);
