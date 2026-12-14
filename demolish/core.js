// 物理拆樓：純邏輯（Verlet 剛體＋可斷的黏接點）。瀏覽器 window.DM，node module.exports
(function (root) {
  'use strict';
  const G = -30, DT = 1 / 60, SUB = 2, IT = 8, JB = 0.5, MU = 0.5;
  const MAT = { c: 1, s: 1, t: 0.3, b: 0.8 }; // 水泥柱、樓板、鐵皮、磚
  const IMP = 0.06, BR = 4.5, IR = 8, IK = 0.3; // 炸斷半徑、衝擊半徑、衝擊力

  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  function hashStr(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }
  function twDate(ms) { return new Date((ms == null ? Date.now() : ms) + 8 * 3600e3).toISOString().slice(0, 10) }

  // ---- 蓋樓 ----
  // o: x0 樓左緣, fl 樓層數, bays 跨數, bw 跨距, fh 柱高, shack 頂樓鐵皮 [從第幾跨, 幾跨], brick 每樓是否砌磚牆
  function building(o) {
    const B = [], pw = 1.4, st = 1.1, W = o.bays * o.bw + pw; let y = 0;
    for (let f = 0; f < o.fl; f++) {
      for (let i = 0; i <= o.bays; i++) B.push({ x: o.x0 + i * o.bw, y, w: pw, h: o.fh, m: 'c' });
      y += o.fh; B.push({ x: o.x0, y, w: W, h: st, m: 's' }); y += st;
    }
    if (o.shack) {
      const [a, n] = o.shack, sx = o.x0 + a * o.bw, sw = n * o.bw + pw, th = 0.5, wh = 3.6;
      B.push({ x: sx, y, w: th, h: wh, m: 't' }, { x: sx + sw - th, y, w: th, h: wh, m: 't' });
      B.push({ x: sx - 0.6, y: y + wh, w: sw + 1.2, h: th, m: 't' });
    }
    return B;
  }

  // 12 關：x 0~100，地面 y=0。zone 黃框、hmax 瓦礫最高、houses 隔壁、bombs 炸藥數、par 三星用量
  const LV = [
    { n: '頂樓鐵皮屋', b: { x0: 42, fl: 1, bays: 1, bw: 9, fh: 6, shack: [0, 1] }, zone: [32, 66], houses: [{ x: 74, w: 12, h: 9 }], bombs: 3, par: 2, sol: [0,1] },
    { n: '往左倒', b: { x0: 42, fl: 2, bays: 2, bw: 7, fh: 6, shack: [1, 1] }, zone: [18, 60], houses: [{ x: 66, w: 12, h: 10 }], bombs: 4, par: 3, sol: [0,1,2] },
    { n: '往右倒', b: { x0: 36, fl: 2, bays: 2, bw: 7, fh: 6 }, zone: [36, 76], houses: [{ x: 18, w: 14, h: 10 }], bombs: 3, par: 3, sol: [0,1,2] },
    { n: '夾在中間', b: { x0: 44, fl: 3, bays: 1, bw: 9, fh: 5.5, shack: [0, 1] }, zone: [34, 66], houses: [{ x: 22, w: 12, h: 10 }, { x: 66, w: 12, h: 10 }], bombs: 4, par: 3, sol: [0,1,4] },
    { n: '長條透天', b: { x0: 34, fl: 2, bays: 3, bw: 8, fh: 5.5, shack: [1, 1] }, zone: [24, 76], houses: [{ x: 80, w: 12, h: 12 }], bombs: 4, par: 4, sol: [0,1,2,8] },
    { n: '高瘦違建', b: { x0: 46, fl: 5, bays: 1, bw: 7, fh: 5 }, zone: [10, 56], houses: [{ x: 60, w: 14, h: 12 }], bombs: 3, par: 1, sol: [0] },
    { n: '兩邊鄰居', b: { x0: 40, fl: 3, bays: 2, bw: 7, fh: 5 }, zone: [30, 72], houses: [{ x: 18, w: 10, h: 12 }, { x: 76, w: 12, h: 8 }], bombs: 4, par: 3, sol: [2,4,5] },
    { n: '右邊空地', b: { x0: 26, fl: 4, bays: 1, bw: 8, fh: 5.5, shack: [0, 1] }, zone: [24, 80], houses: [{ x: 8, w: 14, h: 14 }], bombs: 3, par: 1, sol: [1] },
    { n: '大樓加蓋', b: { x0: 40, fl: 4, bays: 2, bw: 7, fh: 5, shack: [1, 1] }, zone: [26, 72], houses: [{ x: 76, w: 12, h: 10 }, { x: 12, w: 10, h: 8 }], bombs: 5, par: 4, sol: [0,1,2,8] },
    { n: '貼牆窄巷', b: { x0: 44, fl: 4, bays: 1, bw: 8, fh: 5 }, zone: [38, 64], houses: [{ x: 31, w: 11, h: 16 }, { x: 56, w: 12, h: 16 }], bombs: 4, par: 4, sol: [0,1,3,4] },
    { n: '雙塔', b: { x0: 34, fl: 3, bays: 3, bw: 7, fh: 5.5, shack: [2, 1] }, zone: [24, 70], houses: [{ x: 72, w: 14, h: 12 }], bombs: 5, par: 5, sol: [2,5,6,8,13] },
    { n: '最後一棟', b: { x0: 44, fl: 6, bays: 1, bw: 8, fh: 4.5, shack: [0, 1] }, zone: [16, 62], houses: [{ x: 64, w: 14, h: 14 }, { x: 4, w: 10, h: 10 }], bombs: 5, par: 2, sol: [6,13] }
  ];

  // 每日一關：台灣日期當種子，從 12 關＋8 個測過有解的鏡像版挑一棟
  const MIR_OK = [0, 1, 2, 4, 5, 7, 9, 11], DAILY = LV.map((_, i) => [i, 0]).concat(MIR_OK.map(i => [i, 1]));
  function daily(day) { const [i, mir] = DAILY[hashStr('dm' + day) % DAILY.length]; return variant(i, mir, '今日一關') }
  function variant(i, mir, name) {
    const T = LV[i];
    const W = T.b.bays * T.b.bw + 1.4, b = Object.assign({}, T.b, { x0: mir ? 100 - T.b.x0 - W : T.b.x0 });
    if (T.b.shack && mir) b.shack = [T.b.bays - T.b.shack[0] - T.b.shack[1], T.b.shack[1]];
    const houses = T.houses.map(H => ({ x: mir ? 100 - H.x - H.w : H.x, w: H.w, h: H.h }));
    return { n: name, base: i, mir, b, zone: mir ? [100 - T.zone[1], 100 - T.zone[0]] : T.zone.slice(), houses, bombs: T.bombs, par: T.par };
  }

  // 限時連解：第 n 題（0 起）從 LV[c-2..c]（c＝min(11,n)）挑，鏡像只用測過的 MIR_OK；全部 20 種變體測試都用解法實跑過
  const RUSH_T = 240, RUSH_SKIP = 20;
  function rushPick(n, seed) {
    const R = rng(seed), c = Math.min(11, n), i = Math.max(0, c - (R() * 3 | 0));
    return [i, MIR_OK.includes(i) && R() < .5 ? 1 : 0];
  }
  function validRush(n) { return Number.isInteger(n) && n >= 1 && n <= 200 }
  function level(i, day) {
    const L = i === 'daily' ? daily(day || twDate()) : Array.isArray(i) ? variant(i[0], i[1], LV[i[0]].n) : LV[i], blocks = building(L.b);
    const H = Math.max(...blocks.map(b => b.y + b.h));
    return Object.assign({}, L, { blocks, hmax: Math.round(H * 0.6 * 10) / 10 }) // 倒到原本六成高以下
  }

  // ---- 世界 ----
  function bil(u, v) { return [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v] }
  function makeWorld(L) {
    const P = [], B = [], J = [], glue = new Map();
    L.blocks.forEach((r, k) => {
      const im = 4 / (r.w * r.h * MAT[r.m]), p = P.length;
      [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]].forEach(([x, y]) => P.push({ x, y, px: x, py: y, im }));
      const c = [p, p + 1, p + 2, p + 3], S = [];
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) S.push([c[i], c[j], Math.hypot(P[c[i]].x - P[c[j]].x, P[c[i]].y - P[c[j]].y)]);
      const pr = [];
      for (let e = 0; e < 4; e++) {
        const len = e % 2 ? r.h : r.w, n = Math.max(1, Math.ceil(len / 1.2));
        for (let s = 0; s < n; s++) { const t = s / n; const uv = [[t, 0], [1, t], [1 - t, 1], [0, 1 - t]][e]; pr.push(bil(uv[0], uv[1])) }
      }
      B.push({ k, r, m: r.m, c, S, pr, alive: true, bomb: false });
    });
    const uvOf = (r, x, y) => bil(Math.min(1, Math.max(0, (x - r.x) / r.w)), Math.min(1, Math.max(0, (y - r.y) / r.h)));
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i].r, b = B[j].r;
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      let pts = null;
      if (Math.abs(oy) < 0.01 && ox > 0.1) { const y = Math.max(a.y, b.y), x0 = Math.max(a.x, b.x); pts = [[x0, y], [x0 + ox, y]] }
      else if (Math.abs(ox) < 0.01 && oy > 0.1) { const x = Math.max(a.x, b.x), y0 = Math.max(a.y, b.y); pts = [[x, y0], [x, y0 + oy]] }
      if (!pts) continue;
      pts = [[(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2]]; // 一個接點＝鉸接，少了支撐就會轉倒
      for (const [x, y] of pts) J.push({ a: i, b: j, wa: uvOf(a, x, y), wb: uvOf(b, x, y), x, y, ok: true });
      glue.set(i * 4096 + j, (glue.get(i * 4096 + j) || 0) + pts.length);
    }
    return { L, P, B, J, glue, live: false, t: 0, still: 0, hit: -1, houseHit: new Set(), done: false };
  }

  function pos(W, b, w) { let x = 0, y = 0; const c = W.B[b].c; for (let i = 0; i < 4; i++) { const p = W.P[c[i]]; x += w[i] * p.x; y += w[i] * p.y } return [x, y] }
  function vel(W, b, w) { let x = 0, y = 0; const c = W.B[b].c; for (let i = 0; i < 4; i++) { const p = W.P[c[i]]; x += w[i] * (p.x - p.px); y += w[i] * (p.y - p.py) } return [x, y] }
  // 讓 A 上的點相對 B 上的點移動 (dx,dy)；b<0 表示 B 不動
  function solve(W, a, wa, b, wb, dx, dy) {
    let K = 0; const ca = W.B[a].c, cb = b >= 0 ? W.B[b].c : null;
    for (let i = 0; i < 4; i++) { K += wa[i] * wa[i] * W.P[ca[i]].im; if (cb) K += wb[i] * wb[i] * W.P[cb[i]].im }
    if (K < 1e-9) return;
    for (let i = 0; i < 4; i++) {
      const p = W.P[ca[i]], s = wa[i] * p.im / K; p.x += s * dx; p.y += s * dy;
      if (cb) { const q = W.P[cb[i]], t = wb[i] * q.im / K; q.x -= t * dx; q.y -= t * dy }
    }
  }
  function aabb(W, b) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const i of W.B[b].c) { const p = W.P[i]; if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y } return [x0, y0, x1, y1] }

  function collideIn(W, a, b) { // a 的探針壓進 b
    const cb = W.B[b].c.map(i => W.P[i]);
    for (const w of W.B[a].pr) {
      const [px, py] = pos(W, a, w); let best = -1e9, be = 0, bn = null, bt = 0, inside = true;
      for (let e = 0; e < 4; e++) {
        const p0 = cb[e], p1 = cb[(e + 1) & 3], ex = p1.x - p0.x, ey = p1.y - p0.y, l = Math.hypot(ex, ey) || 1;
        const nx = ey / l, ny = -ex / l, d = (px - p0.x) * nx + (py - p0.y) * ny;
        if (d >= 0) { inside = false; break }
        if (d > best) { best = d; be = e; bn = [nx, ny]; bt = Math.min(1, Math.max(0, ((px - p0.x) * ex + (py - p0.y) * ey) / (l * l))) }
      }
      if (!inside) continue;
      const wb = [0, 0, 0, 0]; wb[be] = 1 - bt; wb[(be + 1) & 3] = bt;
      const pen = -best; solve(W, a, w, b, wb, bn[0] * pen, bn[1] * pen);
      const va = vel(W, a, w), vb = vel(W, b, wb), tx = -bn[1], ty = bn[0], vt = (va[0] - vb[0]) * tx + (va[1] - vb[1]) * ty;
      const f = Math.sign(vt) * Math.min(Math.abs(vt), pen * MU * 4); solve(W, a, w, b, wb, -tx * f, -ty * f);
    }
  }
  function houses(W, a) {
    for (let h = 0; h < W.L.houses.length; h++) {
      const H = W.L.houses[h];
      for (const w of W.B[a].pr) {
        const [px, py] = pos(W, a, w);
        if (px <= H.x || px >= H.x + H.w || py >= H.h || py <= 0) continue;
        W.houseHit.add(h);
        const dl = px - H.x, dr = H.x + H.w - px, du = H.h - py, m = Math.min(dl, dr, du);
        if (m === du) solve(W, a, w, -1, null, 0, du); else if (m === dl) solve(W, a, w, -1, null, -dl, 0); else solve(W, a, w, -1, null, dr, 0);
      }
    }
  }

  function step(W) {
    if (!W.live || W.done) return;
    const dt = DT / SUB, g = G * dt * dt, alive = W.B.filter(b => b.alive).map(b => b.k);
    for (let s = 0; s < SUB; s++) {
      for (const k of alive) for (const i of W.B[k].c) { const p = W.P[i], vx = (p.x - p.px) * 0.998, vy = (p.y - p.py) * 0.998; p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + g }
      const box = {}; for (const k of alive) box[k] = aabb(W, k);
      const pairs = [];
      for (let i = 0; i < alive.length; i++) for (let j = i + 1; j < alive.length; j++) {
        const a = alive[i], b = alive[j], A = box[a], Bb = box[b];
        if (A[2] < Bb[0] - 0.3 || Bb[2] < A[0] - 0.3 || A[3] < Bb[1] - 0.3 || Bb[3] < A[1] - 0.3) continue;
        pairs.push([a, b]);
      }
      for (let it = 0; it < IT; it++) {
        for (const k of alive) for (const [i, j, r] of W.B[k].S) {
          const p = W.P[i], q = W.P[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1e-6, f = (d - r) / d / (p.im + q.im);
          p.x += dx * f * p.im; p.y += dy * f * p.im; q.x -= dx * f * q.im; q.y -= dy * f * q.im;
        }
        for (const j of W.J) if (j.ok) { const [ax, ay] = pos(W, j.a, j.wa), [bx, by] = pos(W, j.b, j.wb); solve(W, j.a, j.wa, j.b, j.wb, bx - ax, by - ay) }
        for (const [a, b] of pairs) { collideIn(W, a, b); collideIn(W, b, a) }
        for (const k of alive) houses(W, k);
        for (const k of alive) for (const i of W.B[k].c) { const p = W.P[i]; if (p.y < 0) { p.y = 0; p.x -= (p.x - p.px) * 0.5 } }
      }
    }
    for (const j of W.J) if (j.ok) {
      const [ax, ay] = pos(W, j.a, j.wa), [bx, by] = pos(W, j.b, j.wb);
      if (Math.hypot(ax - bx, ay - by) > JB) breakJ(W, j);
    }
    // 落地撞擊：方塊速度一步內變化太大就震斷它的接點
    W.n = (W.n || 0) + 1;
    for (const k of alive) {
      const b = W.B[k]; let vx = 0, vy = 0; for (const i of b.c) { const p = W.P[i]; vx += p.x - p.px; vy += p.y - p.py }
      vx /= 4; vy /= 4;
      if (b.v && W.n > 4 && Math.hypot(vx - b.v[0], vy - b.v[1]) > IMP) for (const j of W.J) if (j.ok && (j.a === k || j.b === k)) breakJ(W, j);
      b.v = [vx, vy];
    }
    W.t += DT;
    let mv = 0; for (const k of alive) for (const i of W.B[k].c) { const p = W.P[i]; mv = Math.max(mv, Math.hypot(p.x - p.px, p.y - p.py)) }
    W.still = mv < 0.02 ? W.still + 1 : 0;
    if ((W.t > 1.2 && W.still > 30) || W.t > 10) W.done = true;
  }
  function breakJ(W, j) { j.ok = false; const k = Math.min(j.a, j.b) * 4096 + Math.max(j.a, j.b); W.glue.set(k, W.glue.get(k) - 1) }

  // bombs: 方塊編號陣列
  function detonate(W, bombs) {
    W.live = true;
    for (const k of bombs) {
      const b = W.B[k], cx = b.r.x + b.r.w / 2, cy = b.r.y + b.r.h / 2;
      b.alive = false;
      for (const j of W.J) if (j.ok && (j.a === k || j.b === k || Math.hypot(j.x - cx, j.y - cy) < BR)) breakJ(W, j);
      for (const o of W.B) if (o.alive) for (const i of o.c) {
        const p = W.P[i], dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy);
        if (d < IR && d > 0.01) { const s = IK * (1 - d / IR) / d; p.px -= dx * s; p.py -= dy * s }
      }
    }
  }

  function evaluate(W) {
    const L = W.L; let tot = 0, inn = 0, top = 0;
    for (const b of W.B) if (b.alive) {
      const [x0, y0, x1, y1] = aabb(W, b.k), a = b.r.w * b.r.h * MAT[b.m], cx = (x0 + x1) / 2;
      tot += a; if (cx >= L.zone[0] && cx <= L.zone[1] && y0 > -1) inn += a; top = Math.max(top, y1);
    }
    const pct = tot ? inn / tot : 1, used = W.B.filter(b => !b.alive).length;
    const hit = W.houseHit.size > 0, low = top <= L.hmax, pass = !hit && low && pct >= 0.9;
    const score = pass ? Math.round(500 + pct * 500) + (L.bombs - used) * 300 + (pct >= 0.999 ? 200 : 0) : 0;
    const stars = pass ? (used <= L.par ? 3 : used < L.bombs ? 2 : 1) : 0;
    const why = hit ? '砸到隔壁了！' : !low ? '樓還沒倒平' : pct < 0.9 ? '瓦礫掉出黃框' : '';
    return { pass, score, stars, pct, top, hit, used, why };
  }

  function run(L, bombs, maxT) { const W = makeWorld(L); detonate(W, bombs); while (!W.done && W.t < (maxT || 10)) step(W); return evaluate(W) }
  function validScore(s) { return Number.isInteger(s) && s >= 0 && s <= 3000 }

  const API = { LV, level, daily, building, makeWorld, step, detonate, evaluate, run, pos, aabb, validScore, twDate, rng, hashStr, MAT, MIR_OK, DAILY, variant, RUSH_T, RUSH_SKIP, rushPick, validRush };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.DM = API;
})(this);
