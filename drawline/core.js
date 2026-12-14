/* 畫線物理（drawline）核心：關卡資料、畫線規則、簡易剛體物理（圓組成的剛體 × 靜態線段／釘子）。
 * 世界 360×640；線＝一串半徑 LR 的圓（間距 SP）綁成剛體。瀏覽器與 node 共用，結果可重現。 */
(function (root) {
  'use strict';
  const W = 360, H = 640, G = 900, DT = 1 / 120, LR = 5, BR = 11, WT = 4, SP = 6, VMAX = 640, TLIM = 14, ITER = 8;
  function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  function hashStr(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }
  function twDate(t) { const d = new Date((t == null ? Date.now() : t) + 8 * 3600e3); return d.toISOString().slice(0, 10) }
  function segD(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy; let t = l ? ((px - x1) * dx + (py - y1) * dy) / l : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t; const cx = x1 + dx * t, cy = y1 + dy * t; return [Math.hypot(px - cx, py - cy), cx, cy];
  }
  const inR = (x, y, r) => x > r[0] && x < r[0] + r[2] && y > r[1] && y < r[1] + r[3];

  // ---------- 畫線規則 ----------
  // 這點能不能畫：在畫面內、不在禁畫區、不壓到牆／釘子／尖刺／球／已畫的線
  function canDraw(L, x, y, strokes) {
    if (x < 8 || x > W - 8 || y < 8 || y > H - 8) return false;
    for (const r of L.nd || []) if (x > r[0] - LR && x < r[0] + r[2] + LR && y > r[1] - LR && y < r[1] + r[3] + LR) return false;
    for (const s of L.w) if (segD(x, y, s[0], s[1], s[2], s[3])[0] < WT + LR + 1) return false;
    for (const s of L.h || []) if (segD(x, y, s[0], s[1], s[2], s[3])[0] < WT + LR + 1) return false;
    for (const p of L.p || []) if (Math.hypot(x - p[0], y - p[1]) < p[2] + LR + 1) return false;
    for (const b of L.b) if (Math.hypot(x - b[0], y - b[1]) < BR + LR + 2) return false;
    for (const s of strokes || []) for (const q of s) if (Math.hypot(x - q[0], y - q[1]) < 2 * LR + 1) return false;
    return true;
  }
  const inkOf = strokes => strokes.reduce((a, s) => a + (s.length - 1) * SP, 0);
  // 把一條手畫的折線切成間距 SP 的點，遇到不能畫的地方或墨水用完就停
  function buildStroke(L, poly, strokes) {
    const out = []; let left = L.ink - inkOf(strokes);
    let cx = poly[0][0], cy = poly[0][1];
    if (!canDraw(L, cx, cy, strokes)) return out; out.push([cx, cy]);
    for (let i = 1; i < poly.length; i++) {
      const tx = poly[i][0], ty = poly[i][1]; let d = Math.hypot(tx - cx, ty - cy);
      while (d >= SP) {
        if (left < SP) return out;
        const nx = cx + (tx - cx) * SP / d, ny = cy + (ty - cy) * SP / d;
        if (!canDraw(L, nx, ny, strokes)) return out;
        cx = nx; cy = ny; out.push([cx, cy]); left -= SP; d -= SP;
      }
    }
    return out;
  }
  const strokeOK = s => s.length >= 3; // 太短（點一下）不算

  // ---------- 物理 ----------
  function body(pts, r, m, ball) {
    let cx = 0, cy = 0; for (const p of pts) { cx += p[0]; cy += p[1] } cx /= pts.length; cy /= pts.length;
    const cs = pts.map(p => ({ lx: p[0] - cx, ly: p[1] - cy, r, x: p[0], y: p[1] }));
    let I = 0; for (const c of cs) I += m * (c.lx * c.lx + c.ly * c.ly) + 0.5 * m * r * r;
    return { x: cx, y: cy, a: 0, vx: 0, vy: 0, w: 0, im: 1 / (m * pts.length), ii: 1 / I, cs, ball: !!ball, minx: 0, maxx: 0, miny: 0, maxy: 0 };
  }
  const STATIC = { x: 0, y: 0, vx: 0, vy: 0, w: 0, im: 0, ii: 0 };
  function newState(L, strokes) {
    const bodies = [];
    for (const s of strokes || []) if (strokeOK(s)) bodies.push(body(s, LR, 0.5, false));
    const balls = L.b.map(b => body([b], BR, 3, true));
    return { L, bodies: bodies.concat(balls), balls, t: 0, inT: 0, done: false, win: false, why: '' };
  }
  function place(B) {
    const c = Math.cos(B.a), s = Math.sin(B.a); let a = 1e9, b = -1e9, d = 1e9, e = -1e9;
    for (const k of B.cs) { k.x = B.x + k.lx * c - k.ly * s; k.y = B.y + k.lx * s + k.ly * c;
      if (k.x - k.r < a) a = k.x - k.r; if (k.x + k.r > b) b = k.x + k.r; if (k.y - k.r < d) d = k.y - k.r; if (k.y + k.r > e) e = k.y + k.r }
    B.minx = a; B.maxx = b; B.miny = d; B.maxy = e;
  }
  function contact(cs, A, B, px, py, nx, ny, pen, mu) {
    // 位置修正（只動平移，依質量分）
    const tot = A.im + B.im; if (tot <= 0) return; const k = Math.max(pen - 0.2, 0) * 0.6 / tot;
    A.x += nx * k * A.im; A.y += ny * k * A.im; B.x -= nx * k * B.im; B.y -= ny * k * B.im;
    const rax = px - A.x, ray = py - A.y, rbx = px - B.x, rby = py - B.y;
    const rna = rax * ny - ray * nx, rnb = rbx * ny - rby * nx, rta = rax * nx + ray * ny, rtb = rbx * nx + rby * ny;
    const kn = tot + A.ii * rna * rna + B.ii * rnb * rnb, kt = tot + A.ii * rta * rta + B.ii * rtb * rtb;
    const vn = (A.vx - A.w * ray - B.vx + B.w * rby) * nx + (A.vy + A.w * rax - B.vy - B.w * rbx) * ny;
    cs.push({ A, B, rax, ray, rbx, rby, nx, ny, kn, kt, jn: 0, jt: 0, mu, bias: vn < -120 ? -0.15 * vn : 0 });
  }
  function solve(c) {
    const { A, B, rax, ray, rbx, rby, nx, ny } = c;
    const vx = A.vx - A.w * ray - B.vx + B.w * rby, vy = A.vy + A.w * rax - B.vy - B.w * rbx;
    let vn = vx * nx + vy * ny, dj = (c.bias - vn) / c.kn, nj = Math.max(c.jn + dj, 0); dj = nj - c.jn; c.jn = nj;
    imp(A, B, nx * dj, ny * dj, rax, ray, rbx, rby);
    const tx = -ny, ty = nx;
    const wx = A.vx - A.w * ray - B.vx + B.w * rby, wy = A.vy + A.w * rax - B.vy - B.w * rbx;
    const vt = wx * tx + wy * ty, mx = c.mu * c.jn; let tj = Math.max(-mx, Math.min(mx, c.jt - vt / c.kt)); dj = tj - c.jt; c.jt = tj;
    imp(A, B, tx * dj, ty * dj, rax, ray, rbx, rby);
  }
  function imp(A, B, ix, iy, rax, ray, rbx, rby) {
    A.vx += ix * A.im; A.vy += iy * A.im; A.w += A.ii * (rax * iy - ray * ix);
    B.vx -= ix * B.im; B.vy -= iy * B.im; B.w -= B.ii * (rbx * iy - rby * ix);
  }
  function step(S) {
    if (S.done) return;
    const L = S.L, cs = [], bs = S.bodies; S.hit = [];
    for (const B of bs) {
      B.vy += G * DT; B.vx *= 0.9995; B.vy *= 0.9995; B.w *= B.ball ? 0.997 : 0.995;
      const v = Math.hypot(B.vx, B.vy); if (v > VMAX) { B.vx *= VMAX / v; B.vy *= VMAX / v }
      if (B.w > 30) B.w = 30; else if (B.w < -30) B.w = -30;
      place(B);
    }
    for (const A of bs) {
      for (const k of A.cs) {
        const segs = (hz) => s => { const [d, qx, qy] = segD(k.x, k.y, s[0], s[1], s[2], s[3]), lim = k.r + WT;
          if (d < lim) { if (hz && A.ball) S.hit.push(A); const nx = d > 1e-6 ? (k.x - qx) / d : 0, ny = d > 1e-6 ? (k.y - qy) / d : -1;
            contact(cs, A, STATIC, k.x - nx * k.r, k.y - ny * k.r, nx, ny, lim - d, 0.6) } };
        if (k.x + k.r < -50 || k.x - k.r > W + 50 || k.y - k.r > H + 60) continue;
        L.w.forEach(segs(false)); (L.h || []).forEach(segs(true));
        for (const p of L.p || []) { const dx = k.x - p[0], dy = k.y - p[1], d = Math.hypot(dx, dy), lim = k.r + p[2];
          if (d < lim) { const nx = d > 1e-6 ? dx / d : 0, ny = d > 1e-6 ? dy / d : -1; contact(cs, A, STATIC, k.x - nx * k.r, k.y - ny * k.r, nx, ny, lim - d, 0.6) } }
      }
    }
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
      const A = bs[i], B = bs[j];
      if (A.maxx < B.minx || B.maxx < A.minx || A.maxy < B.miny || B.maxy < A.miny) continue;
      for (const a of A.cs) for (const b of B.cs) {
        const dx = a.x - b.x, dy = a.y - b.y, lim = a.r + b.r; if (dx > lim || dx < -lim || dy > lim || dy < -lim) continue;
        const d = Math.hypot(dx, dy); if (d >= lim) continue;
        const nx = d > 1e-6 ? dx / d : 0, ny = d > 1e-6 ? dy / d : -1;
        contact(cs, A, B, a.x - nx * a.r, a.y - ny * a.r, nx, ny, lim - d, 0.5);
      }
    }
    for (let it = 0; it < ITER; it++) for (const c of cs) solve(c);
    for (const B of bs) { B.x += B.vx * DT; B.y += B.vy * DT; B.a += B.w * DT }
    S.t += DT;
    // 判定
    if (S.hit.length) return end(S, false, '碰到尖刺');
    let all = true;
    for (const b of S.balls) {
      if (b.y > H + 40 || b.x < -40 || b.x > W + 40) return end(S, false, '球掉出去了');
      if (!L.g.some(g => inR(b.x, b.y, g))) all = false;
    }
    S.inT = all ? S.inT + DT : 0;
    if (S.inT >= 0.5) return end(S, true, '');
    if (S.t >= TLIM) return end(S, false, '時間到');
  }
  function end(S, win, why) { S.done = true; S.win = win; S.why = why }
  function run(L, strokes, maxT) { const S = newState(L, strokes); const n = Math.ceil((maxT || TLIM) / DT) + 2; for (let i = 0; i < n && !S.done; i++) step(S); return S }

  // ---------- 關卡 ----------
  // w 牆線段、p 釘子 [x,y,r]、h 尖刺線段、nd 禁畫區 [x,y,w,h]、b 球、g 籃框區 [x,y,w,h]、ink 墨水、par 三星筆數
  const D = root.DL_DATA || (typeof module !== 'undefined' ? require('./levels.js') : { levels: [], daily: [] });
  const cup = (x, y, w, h) => [[x, y, x, y + h], [x + w, y, x + w, y + h], [x, y + h, x + w, y + h]];
  function expand(o) { // 關卡資料：cup 自動變牆＋籃框
    const L = JSON.parse(JSON.stringify(o)); L.w = L.w || []; L.g = [];
    for (const c of L.c || []) { L.w.push(...cup(...c)); L.g.push([c[0] + 2, c[1] + 4, c[2] - 4, c[3] - 6]) }
    return L;
  }
  const level = i => expand(D.levels[i]);
  function daily(day) { const n = D.daily.length; return expand(D.daily[hashStr('dl' + day) % n]) }
  // 限時連解：題庫＝20 主關＋每日池（都有參考解、測試實跑過），再隨機左右鏡像（測試也實跑過鏡像解）。
  // 第 n 題（0 起）的難度帶 band＝min(4, n/2)，從 tier 在 [band-1, band] 的題挑，避開 seen 裡出過的。
  const RUSH_T = 300, RUSH_SKIP = 20;
  const rushPool = () => D.levels.map((o, i) => ['l', i, o]).concat(D.daily.map((o, i) => ['d', i, o]));
  function mirror(o) {
    const mx = x => W - x, seg = s => [mx(s[0]), s[1], mx(s[2]), s[3]], rect = r => [W - r[0] - r[2], r[1], r[2], r[3]];
    return { ...o, w: (o.w || []).map(seg), h: (o.h || []).map(seg), p: (o.p || []).map(p => [mx(p[0]), p[1], p[2]]), nd: (o.nd || []).map(rect), b: o.b.map(b => [mx(b[0]), b[1]]), c: (o.c || []).map(rect) };
  }
  function rush(n, seed, seen) {
    const R = rng(seed), band = Math.min(4, n >> 1), pool = rushPool();
    let c = pool.filter(([k, i, o]) => (o.tier || 0) <= band && (o.tier || 0) >= band - 1);
    const fresh = c.filter(([k, i]) => !(seen && seen.has(k + i))); if (fresh.length) c = fresh;
    const [k, i, o] = c[R() * c.length | 0], m = R() < .5;
    if (seen) seen.add(k + i);
    const L = expand(m ? mirror(o) : o); L.key = k + i + (m ? 'm' : ''); return L;
  }
  function validRush(n) { return Number.isInteger(n) && n >= 1 && n <= 200 }
  function stars(L, n) { return n <= L.par ? 3 : n <= L.par + 1 ? 2 : 1 }
  function score(n, ink) { return n * 10000 + Math.round(ink) } // 筆數優先、墨水比第二
  function validScore(s) { return Number.isInteger(s) && s >= 10000 && s <= 99999 }
  const API = { W, H, DT, LR, BR, WT, SP, TLIM, rng, hashStr, twDate, segD, canDraw, buildStroke, inkOf, strokeOK, newState, step, run, expand, level, daily, stars, score, validScore, D, RUSH_T, RUSH_SKIP, rushPool, mirror, rush, validRush };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.DL = API;
})(typeof self !== 'undefined' ? self : this);
