// 療癒小舖：純規則（六種服務、每一步的手勢、計分），瀏覽器與 node 共用。工作檯座標 160×160。
(function (root) {
  'use strict';
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
  const hashStr = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 };
  const twDate = t => new Date((t == null ? Date.now() : t) + 8 * 3600e3).toISOString().slice(0, 10);
  const SIZE = 160, CELL = 2, N = SIZE / CELL, GOAL = .96, CUSTOMERS = 6;
  const ell = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1, rect = (a, b, c, d) => (x, y) => x > a && x < c && y > b && y < d;
  const AREA = { nose: ell(80, 82, 34, 44), ear: ell(80, 82, 32, 44), phone: rect(40, 10, 120, 150), floor: rect(2, 2, 158, 158) };
  // 步驟：wipe 擦乾淨｜scrape 一塊塊刮掉｜pull 按住往外拉（loose＝要先來回刮鬆）｜push 把氣泡推出去｜slit 沿線劃開｜pop 一顆顆捏破
  const wipe = (say, area, layer, r) => ({ t: 'wipe', say, area, layer, r });
  const KINDS = {
    ear: { n: '掏耳朵', old: 'ear', ask: '耳朵好癢，幫我掏一掏', par: 7, steps: [{ t: 'pull', say: '來回刮鬆，再慢慢拉出來', area: 'ear', n: 6, gap: 19, loose: 55 }, wipe('用棉花棒擦乾淨', 'ear', 'crumb', 10)] },
    pore: { n: '清粉刺', old: 'pore', ask: '鼻子上好多粉刺', par: 11, steps: [wipe('用熱毛巾敷一敷', 'nose', 'oil', 14), { t: 'pull', say: '按住粉刺，慢慢拉出來', area: 'nose', n: 9, gap: 14, loose: 0 }, wipe('把泡泡洗掉', 'nose', 'foam', 14)] },
    film: { n: '貼膜', old: 'film', ask: '新手機，幫我貼保護貼', par: 6, steps: [wipe('把灰塵擦乾淨', 'phone', 'dust', 14), { t: 'push', say: '把氣泡慢慢推到邊邊', area: 'phone', n: 7 }] },
    scrape: { n: '刮地板', old: 'scrape', ask: '店裡地板黏了口香糖', par: 7, steps: [{ t: 'scrape', say: '用刮刀把口香糖刮掉', area: 'floor', n: 5, r: 7 }, wipe('拖把拖一拖', 'floor', 'dust', 18)] },
    wash: { n: '沖騎樓', old: 'wash', ask: '騎樓好髒，下面好像有圖案', par: 5, steps: [wipe('用水槍沖出下面的圖案', 'floor', 'mud', 15)] },
    unbox: { n: '拆包裹', old: 'unbox', ask: '包裹到了，幫我拆開', par: 4, steps: [{ t: 'slit', say: '沿著膠帶劃開' }, { t: 'pop', say: '把泡泡紙捏破' }] },
  };
  const ORDER = Object.keys(KINDS), PRIZES = 12, MOSAICS = 8, HURT = 8;
  function makeStep(J) {
    const d = KINDS[J.kind].steps[J.i], R = J.R, s = { t: d.t, d, p: 0 }, A = AREA[d.area];
    const spots = (n, gap, m, r0, r1) => { let o = []; for (let k = 1; o.length < n; k++) { if (k % 400 === 0) { o = []; gap *= .94 }   // 擠不下就重排、靠近一點
         const x = 6 + R() * 148, y = 6 + R() * 148, r = r0 + R() * (r1 - r0); if (A(80 + (x - 80) * m, 80 + (y - 80) * m) && o.every(q => Math.hypot(q.x - x, q.y - y) > gap + (r0 ? q.r + r : 0))) o.push({ x, y, r, hx: x, hy: y }) } return o };
    if (d.t === 'wipe' || d.t === 'scrape') { s.g = new Uint8Array(N * N); s.r = d.r; if (d.t === 'scrape') s.items = spots(d.n, 10, 1.22, 13, 19).map(b => ({ ...b, all: 0, left: 0 }));
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i * CELL + 1, y = j * CELL + 1; if (s.items) { const k = s.items.findIndex(b => Math.hypot(b.x - x, b.y - y) < b.r); if (k >= 0) { s.g[j * N + i] = k + 1; s.items[k].all++; s.items[k].left++ } } else if (A(x, y)) s.g[j * N + i] = 1 }
      s.all = s.left = s.g.reduce((a, b) => a + (b ? 1 : 0), 0) }
    if (d.t === 'pull') s.items = spots(d.n, d.gap, 1.25, 0, 0).map(b => ({ ...b, rub: d.loose ? 0 : 1, out: false }));
    if (d.t === 'push') s.items = spots(d.n, 3, 1.3, 5, 10);
    if (d.t === 'pop') { s.items = []; for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) s.items.push({ x: 22 + i * 23.2, y: 34 + j * 23.2, out: false }) }
    s.n = s.items ? s.items.length : 0; return s;
  }
  function newJob(kind, seed) { const J = { kind, seed, R: rng(seed), i: 0, t: 0, care: 100, done: false, hurt: 0, prize: hashStr(seed + 'p') % PRIZES, mosaic: hashStr(seed + 'm') % MOSAICS, grab: null, v: 0 }; J.s = makeStep(J); return J }
  const tick = (J, dt) => { if (!J.done) J.t += dt };
  function next(J, ev) { J.grab = null; J.i++; if (J.i >= KINDS[J.kind].steps.length) { J.done = true; ev.push({ e: 'done' }) } else { J.s = makeStep(J); ev.push({ e: 'next' }) } }
  const ouch = (J, ev, x, y) => { J.care = Math.max(30, J.care - HURT); J.hurt++; ev.push({ e: 'ouch', x, y }) };
  function down(J, x, y) { const ev = []; if (J.done) return ev; const s = J.s; J.v = 0;
    if (s.t === 'pull') { let b = null, m = 15; s.items.forEach(q => { const d = Math.hypot(q.x - x, q.y - y); if (!q.out && d < m) { m = d; b = q } }); if (b) { J.grab = { b, x, y, t: 0 }; ev.push({ e: 'grab' }) } }
    if (s.t === 'slit') J.cut = Math.abs(y - 80) < 26 && x < 12 + s.p * 136 + 26;
    return ev.concat(move(J, x, y, x, y, .016)) }
  // 手指從 (ax,ay) 滑到 (x,y)
  function move(J, ax, ay, x, y, dt) { const ev = []; if (J.done) return ev; const s = J.s, len = Math.hypot(x - ax, y - ay); dt = Math.max(.004, dt);
    if (s.t === 'wipe' || s.t === 'scrape') { const n = Math.max(1, Math.ceil(len / (s.r * .6))); let c = 0;
      for (let k = 0; k <= n; k++) { const px = ax + (x - ax) * k / n, py = ay + (y - ay) * k / n; for (let j = Math.max(0, (py - s.r) / CELL | 0); j <= Math.min(N - 1, (py + s.r) / CELL); j++) for (let i = Math.max(0, (px - s.r) / CELL | 0); i <= Math.min(N - 1, (px + s.r) / CELL); i++) { const q = j * N + i, v = s.g[q]; if (v && Math.hypot(i * CELL + 1 - px, j * CELL + 1 - py) < s.r) { s.g[q] = 0; s.left--; c++; if (s.items) s.items[v - 1].left-- } } }
      if (c) ev.push({ e: 'rub', x, y });
      if (s.items) s.items.forEach((b, k) => { if (!b.out && b.left < b.all * .3) { b.out = true; for (let q = 0; q < s.g.length; q++) if (s.g[q] === k + 1) { s.g[q] = 0; s.left-- } ev.push({ e: 'off', b, x: b.x, y: b.y }) } });
      s.p = 1 - s.left / s.all; if (s.items ? s.left <= 0 : s.p >= GOAL) next(J, ev) }
    else if (s.t === 'pull' && J.grab) { const G = J.grab, b = G.b; G.t += dt;
      if (b.rub < 1) { b.rub = Math.min(1, b.rub + Math.min(len, 20) / s.d.loose); ev.push({ e: 'rub', x, y }); b.x = b.hx + (x - G.x) * .12; b.y = b.hy + (y - G.y) * .12; if (b.rub >= 1) { G.x = x; G.y = y; G.t = 0; ev.push({ e: 'loose', x: b.x, y: b.y }) } }
      else { const dx = x - G.x, dy = y - G.y, d = Math.hypot(dx, dy); b.x = b.hx + dx * .55; b.y = b.hy + dy * .55; if (d > 30) { if (G.t < .09) { b.x = b.hx; b.y = b.hy; J.grab = null; ouch(J, ev, b.x, b.y) } else { b.out = true; J.grab = null; s.p = s.items.filter(q => q.out).length / s.n; ev.push({ e: 'off', b, x, y }); if (s.p >= 1) next(J, ev) } } } }
    else if (s.t === 'push' && len) { J.v += (len / dt - J.v) * .35; const ux = (x - ax) / len, uy = (y - ay) / len, W = 17, add = [];
      for (const b of s.items) { const t = Math.max(0, Math.min(1, ((b.x - ax) * ux + (b.y - ay) * uy) / len)), d = Math.hypot(b.x - ax - ux * len * t, b.y - ay - uy * len * t); if (d > W + b.r * .5) continue;
        const f = (x - b.x) * ux + (y - b.y) * uy + W; if (f > 0) { b.x += ux * f; b.y += uy * f; ev.push({ e: 'rub', x, y }) }
        if (J.v > 750 && b.r > 6 && !b.cut) { b.r *= .72; b.cut = true; add.push({ ...b, x: b.x + uy * 14, y: b.y - ux * 14 }); ouch(J, ev, b.x, b.y); J.v = 0 } }
      s.items.push(...add); s.items = s.items.filter(b => { if (AREA.phone(b.x, b.y)) return true; ev.push({ e: 'off', b, x: b.x, y: b.y }); return false }); s.n = Math.max(s.n, s.items.length); s.p = 1 - s.items.length / s.n; if (!s.items.length) next(J, ev) }
    else if (s.t === 'slit' && J.cut) { if (Math.abs(y - 80) > 30) J.cut = false; else { const p = (x - 12) / 136; if (p > s.p && p < s.p + .8) { s.p = Math.min(1, p); ev.push({ e: 'rub', x, y: 80 }) } if (s.p >= .97) next(J, ev) } }
    else if (s.t === 'pop') { const n = Math.ceil(len / 6) || 1; for (let k = 0; k <= n; k++) { const px = ax + (x - ax) * k / n, py = ay + (y - ay) * k / n; for (const b of s.items) if (!b.out && Math.hypot(b.x - px, b.y - py) < 12) { b.out = true; ev.push({ e: 'pop', x: b.x, y: b.y }) } } s.p = s.items.filter(b => b.out).length / s.n; if (s.p >= 1) next(J, ev) }
    return ev }
  function up(J) { const G = J.grab; if (G && !G.b.out) { G.b.x = G.b.hx; G.b.y = G.b.hy } J.grab = null; J.cut = false; J.v = 0 }
  // 每位最多 1000：細心 600（弄痛一次少 48）＋俐落 400（標準時間 par 內全拿，之後照比例變少）
  function score(J) { const p = KINDS[J.kind].par; return Math.round(6 * J.care + 400 * Math.min(1, p / Math.max(.1, J.t))) }
  const stars = q => q >= 880 ? 3 : q >= 740 ? 2 : 1;
  // 一天六位客人，六種服務各一次，順序由種子決定
  function day(seed) { const R = rng(seed), a = ORDER.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]] } return a.map((kind, i) => ({ kind, seed: (seed + (i + 1) * 7919) >>> 0, look: R() * 1e6 | 0 })) }
  const API = { rng, hashStr, twDate, SIZE, CELL, N, AREA, KINDS, ORDER, PRIZES, MOSAICS, CUSTOMERS, newJob, tick, down, move, up, score, stars, day, MAX: 6000, valid: n => Number.isInteger(n) && n >= 1 && n <= 6000 };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.RX = API;
})(this);
