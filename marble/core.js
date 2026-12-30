/* 石像彈珠：規則（不碰畫面）。世界 480×480，珠子半徑 R。對照表在 _dev/parity.md。
 * 珠鏈 b[] 由尾（入口，s 小）排到頭（洞口，s 大）；只有接著入口的那一段會被推著走，前面斷開的停住；
 * 缺口兩邊同色就把前段吸回來，接上再消＝連鎖。 */
(function (G) {
  'use strict';
  const W = 480, H = 480, R = 14, D = R * 2, TAU = Math.PI * 2;
  const COL = 6, POW = ['back', 'slow', 'aim', 'bomb'];
  // ---------- 軌道 ----------
  function cr(p, n = 24) { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; o.push([.5 * (2 * b[0] + (-a[0] + c[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * t2 + (-a[0] + 3 * b[0] - 3 * c[0] + d[0]) * t3), .5 * (2 * b[1] + (-a[1] + c[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t2 + (-a[1] + 3 * b[1] - 3 * c[1] + d[1]) * t3)]) } } o.push(p[p.length - 1]); return o }
  const fn = (f, n = 900) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  const polar = (cx, cy, f) => t => { const [r, a] = f(t); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] };
  function build(name, sx, sy, raw) { // 依弧長重新取樣，每 1px 一點
    const X = [raw[0][0]], Y = [raw[0][1]]; let acc = 0;
    for (let i = 1; i < raw.length; i++) { let [x0, y0] = raw[i - 1]; const [x1, y1] = raw[i], l = Math.hypot(x1 - x0, y1 - y0); let u = 0; while (acc + l - u >= 1) { u += 1 - acc; acc = 0; X.push(x0 + (x1 - x0) * u / l); Y.push(y0 + (y1 - y0) * u / l) } acc += l - u }
    return { name, sx, sy, X: Float32Array.from(X), Y: Float32Array.from(Y), L: X.length - 1, raw }
  }
  const TRACKS = [
    // 1 螺旋：從外圈繞 1.75 圈進中間的洞
    build('螺旋古道', 240, 250, fn(polar(240, 250, t => [212 - 128 * t, -2.3 + t * TAU * 1.75]))),
    // 2 蛇行：上兩排來回，沿左邊下來，下兩排來回
    build('蛇行石階', 240, 245, cr([[-30, 52], [100, 52], [250, 52], [398, 52], [438, 92], [398, 132], [250, 132], [84, 132], [46, 172], [46, 250], [46, 316], [84, 356], [250, 356], [398, 356], [438, 396], [398, 436], [250, 436], [120, 436]])),
    // 3 方螺旋：圓角方形一圈圈往內
    build('方城迴廊', 240, 240, fn(polar(240, 240, t => { const a = -1.9 + t * TAU * 1.85, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), q = Math.pow(Math.pow(c, 4) + Math.pow(s, 4), -.25); return [(214 - 122 * t) * q * .97, a] }), 1400)),
    // 4 馬蹄：左邊下、底部繞、右邊上、上面往中間收
    build('馬蹄神道', 240, 238, cr([[40, -20], [40, 110], [40, 260], [62, 390], [160, 446], [320, 446], [418, 390], [442, 260], [442, 120], [404, 44], [300, 32], [180, 40], [108, 96], [118, 170], [150, 182]])),
    // 5 花瓣：三瓣花一圈圈往內
    build('三葉祭壇', 240, 240, fn(polar(240, 240, t => { const a = -1.57 + t * TAU * 1.8, r = 184 - 92 * t; return [r * (1 + .2 * Math.cos(3 * a)), a] }), 1600)),
    // 6 迴轉：外圈順時針繞一大圈，髮夾彎折回，內圈逆時針
    build('雙環聖殿', 240, 240, (() => { const o = [], cx = 240, cy = 240; for (let i = 0; i <= 300; i++) { const a = -1.57 + i / 300 * 5.6; o.push([cx + Math.cos(a) * 212, cy + Math.sin(a) * 212]) } const a0 = -1.57 + 5.6, mx = cx + Math.cos(a0) * 171, my = cy + Math.sin(a0) * 171; for (let i = 1; i < 60; i++) { const b = a0 + i / 60 * Math.PI; o.push([mx + Math.cos(b) * 41, my + Math.sin(b) * 41]) } for (let i = 0; i <= 260; i++) { const a = a0 - i / 260 * 4.9; o.push([cx + Math.cos(a) * 130, cy + Math.sin(a) * 130]) } return o })())
  ];
  function pos(tr, s) { if (s <= 0) { const dx = tr.X[1] - tr.X[0], dy = tr.Y[1] - tr.Y[0], l = Math.hypot(dx, dy) || 1; return [tr.X[0] + dx / l * s, tr.Y[0] + dy / l * s] } if (s >= tr.L) return [tr.X[tr.L], tr.Y[tr.L]]; const i = s | 0, f = s - i; return [tr.X[i] + (tr.X[i + 1] - tr.X[i]) * f, tr.Y[i] + (tr.Y[i + 1] - tr.Y[i]) * f] }
  // ---------- 每局隨機軌道：打散順序＋左右／上下翻轉＋控制點小幅彎曲，石獅跟著走 ----------
  function valid(t) { if (t.L < 1550 || t.L > 2000) return false; for (let s = 0; s <= t.L; s += 3) { const x = t.X[s], y = t.Y[s]; if (s >= 60 && (x < R || y < R || x > W - R || y > H - R)) return false; if (Math.hypot(x - t.sx, y - t.sy) <= 72) return false; for (let u = s + 90; u <= t.L; u += 6) if (Math.hypot(x - t.X[u], y - t.Y[u]) <= D + 6) return false } return true }
  function variant(R0, k) { const b = TRACKS[k], fx = R0() < .5, fy = R0() < .5, sw = R0() < .3, tf = (x, y) => { if (sw) [x, y] = [y, x]; return [fx ? W - x : x, fy ? H - y : y] };
    for (let amp = 9; amp >= 0; amp -= 3) { const ph = [R0() * 6.3, R0() * 6.3], fr = .012 + R0() * .01, sc = 1 - R0() * .04 * (amp > 0); const [sx, sy] = tf(b.sx, b.sy);
      const raw = b.raw.map(([x, y]) => { [x, y] = tf(x, y); const ox = x - sx, oy = y - sy; return [sx + ox * sc + amp * Math.sin(y * fr + ph[0]), sy + oy * sc + amp * Math.sin(x * fr + ph[1])] });
      const t = build(b.name, sx, sy, raw); t.base = k; if (valid(t)) return t }
    const t = build(b.name, ...tf(b.sx, b.sy), b.raw.map(([x, y]) => tf(x, y))); t.base = k; return t }
  // 本局狀況（劇本）：w＝抽中權重；v 速度、goal 進度條、pow 道具間隔、bomb 炸彈比例、coin 金幣間隔、rep 同色連排機率、cols 顏色數、rush 開場衝多遠、mul 分數倍率（讓各劇本分數接近平常日）
  const TW = [{ id: 'normal', n: '平常日', d: '', w: 2.3 },
    { id: 'jam', n: '廟會塞車', d: '珠子慢，但一串超長', v: .75, goal: 1.35, mul: 2.1 },
    { id: 'incense', n: '香火鼎盛', d: '道具珠變多，珠子變快', pow: .5, v: 1.15, mul: .95 },
    { id: 'firecr', n: '鞭炮日', d: '炸彈珠特多，其他變少', bomb: .85, pow: .75, mul: .92 },
    { id: 'typhoon', n: '颱風停班', d: '金幣滿天飛，珠子亂排', coin: .4, rep: .32, mul: 1 },
    { id: 'offer', n: '供品太多', d: '少一種顏色，但珠子快', cols: -1, v: 1.25, mul: .72 },
    { id: 'crowd', n: '夜市人潮', d: '同色愛擠一起，開場很近', rep: .54, rush: 1.7, mul: .68 }];
  function pickTw(R0, last) { const a = TW.filter(t => t.id !== last), sum = a.reduce((s, t) => s + (t.w || 1), 0); let r = R0() * sum; for (const t of a) if ((r -= t.w || 1) < 0) return t; return a[0] }
  // ---------- 關卡數值 ----------
  const lv = n => ({ tr: TRACKS[(n - 1) % TRACKS.length], cols: n <= 3 ? 4 : n <= 6 ? 5 : 6, v: Math.min(64, 20 + 3.6 * (n - 1)), rush: .2 + Math.min(.16, .012 * n), goal: 900 + 180 * (n - 1), ace: 50 + 10 * Math.min(n, 12), powT: Math.max(6, 10 - n * .3) });
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
  function newGame(o = {}) { const R0 = rng(o.seed == null ? (Math.random() * 1e9) | 0 : o.seed), S = { R: R0, tw: o.tw ? TW.find(t => t.id === o.tw) : pickTw(R0, o.last), order: [], n: o.lvl || 1, lives: 3, score: 0, nextLife: 50000, ev: [], phase: 'play', a: -Math.PI / 2, popped: 0 }; start(S); return S }
  function level(S) { const p = lv(S.n), w = S.tw, R0 = S.R;
    if (!S.order.length) { const a = [0, 1, 2, 3, 4, 5].sort((x, y) => TRACKS[y].L - TRACKS[x].L); S.order.push(a[(R0() * 2) | 0]) } // 第 1 關從最長的兩條抽
    while (S.order.length < S.n) { const a = [0, 1, 2, 3, 4, 5].filter(k => k !== S.order[S.order.length - 1]); for (let i = a.length - 1; i > 0; i--) { const j = (R0() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]] } S.order.push(a[0]) }
    p.tr = variant(R0, S.order[S.n - 1]); p.cols = Math.max(3, p.cols + (w.cols || 0)); const all = [0, 1, 2, 3, 4, 5]; for (let i = 5; i > 0; i--) { const j = (R0() * (i + 1)) | 0; [all[i], all[j]] = [all[j], all[i]] } p.pal = all.slice(0, p.cols);
    p.v *= w.v || 1; p.goal = Math.round(p.goal * (w.goal || 1)); p.powT *= (w.pow || 1) * (.85 + R0() * .3); p.rep = w.rep || .42; p.rush = Math.min(.5, p.rush * (w.rush || 1)); p.skin = (R0() * 6) | 0; return p }
  function start(S) { const p = level(S); Object.assign(S, { L: p, tr: p.tr, b: [], shots: [], lp: 0, full: false, rush: true, t: 0, cd: 0, combo: 0, streak: 0, back: 0, slow: 0, aimT: 0, powCD: 4, coin: null, coinCD: 9, wt: 0, dying: false, phase: 'play' }); S.cur = rc(S); S.nx = rc(S) }
  const present = S => { const s = new Set(); for (const x of S.b) s.add(x.c); return s };
  function rc(S) { const p = present(S), a = p.size ? [...p] : S.L.pal; return a[(S.R() * a.length) | 0] }
  function spawnColor(S) { const b = S.b, pal = S.L.pal, n = pal.length; let c; if (b.length && S.R() < S.L.rep) c = b[0].c; else c = pal[(S.R() * n) | 0]; if (b.length > 1 && b[0].c === c && b[1].c === c) c = pal[(pal.indexOf(c) + 1 + ((S.R() * (n - 1)) | 0)) % n]; return c }
  const touch = (b, i) => b[i + 1].s - b[i].s < D * 1.04;
  // 從 i 往兩邊找同色且相連的一串；≥3 顆就消
  function match(S, i, chain) {
    const b = S.b; if (i < 0 || i >= b.length) return false; const c = b[i].c; let lo = i, hi = i;
    while (lo > 0 && b[lo - 1].c === c && touch(b, lo - 1)) lo--; while (hi < b.length - 1 && b[hi + 1].c === c && touch(b, hi)) hi++;
    const n = hi - lo + 1; if (n < 3) return false;
    const gone = b.splice(lo, n), [x, y] = pos(S.tr, gone[n >> 1].s); let pts = 10 * n; if (chain) pts += 100 * chain; add(S, pts); S.popped += n;
    S.ev.push({ k: 'pop', n, x, y, c, chain, pts });
    for (const q of gone) if (q.p) power(S, q);
    if (lo > 0 && lo < b.length && b[lo - 1].c === b[lo].c) b[lo].pull = chain + 1; // 兩邊同色：吸回來
    return true
  }
  function power(S, q) { S.ev.push({ k: 'pow', p: q.p }); if (q.p === 'back') S.back = 1.6; else if (q.p === 'slow') S.slow = 7; else if (q.p === 'aim') S.aimT = 9; else if (q.p === 'bomb') { const [x, y] = pos(S.tr, q.s); let n = 0; for (let i = S.b.length - 1; i >= 0; i--) { const [bx, by] = pos(S.tr, S.b[i].s); if (Math.hypot(bx - x, by - y) < 64) { S.b.splice(i, 1); n++ } } add(S, 10 * n); S.popped += n; S.ev.push({ k: 'bomb', x, y, n }) } }
  function add(S, p) { S.score += Math.round(p * (S.tw.mul || 1)); S.lp += p; while (S.score >= S.nextLife) { S.nextLife += 50000; S.lives++; S.ev.push({ k: 'life' }) } if (!S.full && S.lp >= S.L.goal) { S.full = true; S.ev.push({ k: 'full' }) } }
  // ---------- 操作 ----------
  const aim = (S, a) => { S.a = a };
  function fire(S) { if (S.phase !== 'play' || S.dying || S.cd > 0 || S.wt > 0) return false; const sp = S.aimT > 0 ? 1100 : 720; S.shots.push({ x: S.tr.sx + Math.cos(S.a) * 30, y: S.tr.sy + Math.sin(S.a) * 30, vx: Math.cos(S.a) * sp, vy: Math.sin(S.a) * sp, c: S.cur }); S.cur = S.nx; S.nx = rc(S); S.cd = S.aimT > 0 ? .12 : .22; S.ev.push({ k: 'shot' }); return true }
  function swap(S) { if (S.phase !== 'play') return; const c = S.cur; S.cur = S.nx; S.nx = c; S.ev.push({ k: 'swap' }) }
  // ---------- 每格 ----------
  function step(S, dt) {
    S.ev.length = 0; if (S.phase === 'over') return;
    if (S.wt > 0) { if ((S.wt -= dt) <= 0) { if (S.phase === 'clear') { S.n++; start(S) } else if (S.phase === 'die') { if (S.lives <= 0) { S.phase = 'over'; S.ev.push({ k: 'over' }) } else start(S) } } return }
    const b = S.b, tr = S.tr, L = S.L; S.t += dt; S.cd -= dt; S.back -= dt; S.slow -= dt; S.aimT -= dt;
    if (S.dying) { for (const q of b) q.s += 700 * dt; while (b.length && b[b.length - 1].s >= tr.L) b.pop(); if (!b.length) { S.phase = 'die'; S.wt = 1.2; S.lives--; S.ev.push({ k: 'died' }) } return }
    // 出珠
    while (!S.full && (!b.length || b[0].s >= 0)) b.unshift({ c: spawnColor(S), s: b.length ? b[0].s - D : 0 });
    // 尾段前進（倒退珠時往後）
    const head = b.length ? b[b.length - 1].s : 0; if (S.rush && head > tr.L * L.rush) S.rush = false;
    let v = S.rush ? 300 : L.v * (S.slow > 0 ? .4 : 1) * (head > tr.L * .82 ? .75 : 1); if (S.back > 0 && !S.rush) v = -70;
    if (b.length) { let k = 0; while (k < b.length - 1 && touch(b, k)) k++; if (!(v < 0 && S.full && b[0].s < 0)) for (let i = 0; i <= k; i++) b[i].s += v * dt }
    // 吸回：前段整段往後拉
    for (let i = 1; i < b.length; i++) if (b[i].pull && !touch(b, i - 1)) { let j = i; while (j < b.length - 1 && touch(b, j)) j++; const m = Math.min(560 * dt, b[i].s - b[i - 1].s - D); for (let k = i; k <= j; k++) b[k].s -= m; if (b[i].s - b[i - 1].s <= D + .01) { const ch = b[i].pull; b[i].pull = 0; S.ev.push({ k: 'clack' }); if (match(S, i, ch)) { S.combo = ch } else S.combo = 0 } } else if (b[i].pull && touch(b, i - 1)) b[i].pull = 0;
    // 擠開：插進去的珠子把前面推開
    for (let i = 0; i < b.length - 1; i++) { const gap = b[i + 1].s - b[i].s; if (gap < D) b[i + 1].s = Math.min(b[i].s + D, b[i + 1].s + 420 * dt) + (gap < D * .3 ? D * .3 - gap : 0) }
    // 發射出去的珠
    for (let k = S.shots.length - 1; k >= 0; k--) { const p = S.shots[k]; let hit = false; const n = 4;
      for (let u = 0; u < n && !hit; u++) { p.x += p.vx * dt / n; p.y += p.vy * dt / n;
        if (S.coin && Math.hypot(p.x - S.coin.x, p.y - S.coin.y) < 24) { S.ev.push({ k: 'coin', x: S.coin.x, y: S.coin.y }); add(S, 300); S.coin = null }
        for (let i = b.length - 1; i >= 0; i--) { if (b[i].s < 0) continue; const [x, y] = pos(tr, b[i].s); if ((p.x - x) ** 2 + (p.y - y) ** 2 < (D * .92) ** 2) { insert(S, i, p); hit = true; break } } }
      if (hit) S.shots.splice(k, 1); else if (p.x < -40 || p.x > W + 40 || p.y < -40 || p.y > H + 40) { S.shots.splice(k, 1); S.streak = 0 } }
    // 顏色不在場上就換掉
    if (b.length) { const pr = present(S); if (!pr.has(S.cur)) S.cur = rc(S); if (!pr.has(S.nx)) S.nx = rc(S) }
    // 特殊珠：每隔幾秒給一顆看得到的珠子，放著不打會失效
    for (const q of b) if (q.p && (q.pt -= dt) <= 0) q.p = null;
    if ((S.powCD -= dt) <= 0 && !S.rush) { S.powCD = L.powT; const vis = b.filter(q => q.s > 40 && !q.p); if (vis.length) { const q = vis[(S.R() * vis.length) | 0]; q.p = S.tw.bomb ? (S.R() < S.tw.bomb ? 'bomb' : POW[(S.R() * 3) | 0]) : POW[(S.R() * 4) | 0]; q.pt = 14 } }
    // 金幣：出現在空地，射穿拿分
    if (S.coin && (S.coin.t -= dt) <= 0) S.coin = null;
    if (!S.coin && (S.coinCD -= dt) <= 0 && !S.full) { S.coinCD = (14 + S.R() * 8) * (S.tw.coin || 1); for (let tries = 0; tries < 30; tries++) { const x = 50 + S.R() * 380, y = 50 + S.R() * 380; if (Math.hypot(x - tr.sx, y - tr.sy) < 70) continue; let ok = true; for (let s = 0; s < tr.L; s += 8) if (Math.hypot(tr.X[s] - x, tr.Y[s] - y) < 34) { ok = false; break } if (ok) { S.coin = { x, y, t: 7 }; break } } }
    // 進洞
    if (b.length && b[b.length - 1].s >= tr.L) { S.dying = true; S.shots.length = 0; S.ev.push({ k: 'lose' }); return }
    // 過關：進度條滿、珠子清光
    if (S.full && !b.length && !S.shots.length) { const bonus = S.t < L.ace ? Math.round((L.ace - S.t) * 20) * 5 : 0; S.lp = 0; add(S, bonus); S.phase = 'clear'; S.wt = 2.6; S.ev.push({ k: 'clear', bonus, ace: bonus > 0 }) }
  }
  function insert(S, i, p) {
    const b = S.b, [x, y] = pos(S.tr, b[i].s), [fx, fy] = pos(S.tr, b[i].s + 4), front = (p.x - x) * (fx - x) + (p.y - y) * (fy - y) > 0;
    const j = front ? i + 1 : i, s = front ? b[i].s + D * .5 : b[i].s - D * .5; b.splice(j, 0, { c: p.c, s: Math.max(s, j ? b[j - 1].s + 1 : s) });
    if (!front) { /* 撞到的那顆往前讓位 */ }
    S.ev.push({ k: 'ins', x, y });
    if (match(S, j, 0)) { S.streak++; if (S.streak >= 3) { add(S, 10 * S.streak); S.ev.push({ k: 'streak', n: S.streak }) } } else S.streak = 0; S.combo = 0
  }
  G.MB = { TW, valid, variant, W, H, R, D, COL, POW, TRACKS, pos, lv, newGame, start, step, aim, fire, swap, insert, match, present };
})(typeof window !== 'undefined' ? window : globalThis);
