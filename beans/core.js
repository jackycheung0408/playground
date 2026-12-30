/* 四張原創迷宮：用「橫向走道＋直向連通」組出左半 14 欄，再鏡射成 28×31。
 * 每張給：各帶的直通欄位 v、要切斷的走道格 cut（[列, 欄]）。中間鬼屋（這裡是狗屋）與左右隧道（第 14 列）共用。 */
(function (root) {
  const ROWS = [1, 4, 8, 20, 23, 26, 29], BANDS = [[1, 4], [4, 8], [20, 23], [23, 26], [26, 29]];
  const C = { 9: '##### #', 10: '##     ', 11: '## ###-', 12: '## #HHH', 13: '## #HHH', 14: '   #HHH', 15: '## #HHH', 16: '## #HHH', 17: '## ####', 18: '##     ', 19: '## ####' };
  const SPEC = [
    { v: [[1, 6, 12], [1, 6, 9], [1, 6, 12], [3, 6, 9, 12], [1, 6, 12]], cut: [[1, 13], [8, 7], [8, 8], [20, 13], [26, 13]] },
    { v: [[1, 5, 8, 12], [1, 3, 10], [1, 4, 8, 12], [1, 6, 10], [1, 3, 8, 12]], cut: [[4, 13], [8, 4], [8, 5], [23, 13], [29, 13], [26, 4], [26, 5]] },
    { v: [[1, 4, 9, 11], [1, 6, 11], [1, 3, 10], [1, 5, 8, 12], [1, 3, 10]], cut: [[1, 10], [20, 4], [20, 5], [26, 13], [8, 13], [23, 2]] },
    { v: [[1, 7, 10, 12], [1, 4, 8, 12], [1, 6, 9], [3, 6, 11], [1, 3, 6, 8, 12]], cut: [[1, 13], [4, 13], [26, 13], [29, 4], [29, 5]] }];
  function build(sp) {
    const g = Array.from({ length: 31 }, () => Array(14).fill('#'));
    for (const r of ROWS) for (let c = 1; c < 14; c++) g[r][c] = '.';
    sp.v.forEach((cs, i) => { const [a, b] = BANDS[i]; for (const c of cs) for (let r = a; r <= b; r++) g[r][c] = '.' });
    for (let r = 8; r <= 20; r++) g[r][6] = '.';                      // 兩條長直路通到隧道
    for (const r in C) for (let c = 7; c < 14; c++) g[r][c] = C[r][c - 7];
    for (let c = 0; c < 6; c++) g[14][c] = ' ';
    for (const [r, c] of sp.cut) g[r][c] = '#';
    g[3][1] = g[22][1] = 'o';
    return g.map(r => r.join(''));
  }
  const mirror = g => g.map(r => r + r.split('').reverse().join(''));
  root.BEANMAZES = SPEC.map(s => mirror(build(s)));
  // 檢查：對稱、沒死路、走道一格寬、全部連通、四片貓薄荷、豆數 240～290
  function ok(m) {
    const P = (x, y) => y >= 0 && y < 31 && !'#H-'.includes(m[y][(x + 28) % 28]); let n = 0, st = null, big = 0, dots = 0;
    for (let y = 0; y < 31; y++) for (let x = 0; x < 28; x++) { const k = m[y][x]; if (k === 'o') big++; if (k === '.' || k === 'o') dots++; if (!P(x, y)) continue; n++; st = st || [x, y];
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => P(x + a, y + b)).length < 2) return false;
      if (x < 27 && y < 30 && P(x + 1, y) && P(x, y + 1) && P(x + 1, y + 1)) return false }
    if (big !== 4 || dots < 240 || dots > 290) return false;
    const seen = new Set([st + '']), q = [st]; while (q.length) { const [x, y] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = (x + a + 28) % 28, Y = y + b; if (P(X, Y) && !seen.has(X + ',' + Y)) { seen.add(X + ',' + Y); q.push([X, Y]) } } }
    return seen.size === n;
  }
  // 隨機迷宮：每帶隨機挑直通欄（不相鄰、四角那兩帶一定有第 1 欄放貓薄荷），再隨機切幾格；不合格就重抽，40 次都不行退回原本 4 張之一
  // 把死路一格一格填掉（左右同時，所以還是對稱）
  function prune(m) {
    const g = m.map(r => r.split('')), P = (x, y) => y >= 0 && y < 31 && !'#H-'.includes(g[y][(x + 28) % 28]); let ch = true;
    while (ch) { ch = false; for (let y = 0; y < 31; y++) for (let x = 0; x < 28; x++) if ('.o'.includes(g[y][x]) && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => P(x + a, y + b)).length < 2) { g[y][x] = '#'; ch = true } }
    return g.map(r => r.join(''));
  }
  function gen(R) {
    const pick = (a, b) => a + Math.floor(R() * (b - a + 1));
    for (let tr = 0; tr < 40; tr++) {
      const v = BANDS.map((_, i) => { const cs = i === 0 || i === 2 || R() < .7 ? [1] : [pick(2, 3)]; let c = cs[0];
        while (true) { c += pick(2, 5); if (c > 12) break; cs.push(c) } return cs });
      const cut = []; for (let k = pick(2, 6); k > 0; k--) { const r = ROWS[pick(0, ROWS.length - 1)]; cut.push([r, pick(2, 13)]) }
      const m = prune(mirror(build({ v, cut }))); if (ok(m)) return m }
    return root.BEANMAZES[Math.floor(R() * 4)];
  }
  root.BEANGEN = { gen, ok, same: (a, b) => a.join('') === b.join('') };
})(typeof window === 'undefined' ? globalThis : window);
/* 貓咪偷魚乾：規則（不碰畫面、可重現）。座標單位＝格，格子中心在整數點。對照原作見 _dev/parity.md */
(function (root) {
  'use strict';
  const MZ = root.BEANMAZES, W = 28, H = 31, V = 75.75757625 / 8;          // 原作 100% 速度＝每秒 9.47 格
  const DX = [0, -1, 0, 1], DY = [-1, 0, 1, 0];                            // 0 上 1 左 2 下 3 右（原作同分時的優先順序）
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
  // 關卡表（原作 Pac-Man Dossier 表 A.1；第一關狗比原作慢一點：75%→70%）
  const SPD = lv => lv === 1 ? [.84, .9, .62, .45, .38] : lv < 5 ? [.9, .95, .62 + lv * .05, .5, .42] : lv < 21 ? [1, 1, .95, .6, .5] : [.9, .9, .95, .6, .5];   // 貓、貓(大力)、狗、狗(怕)、狗(隧道)
  const FRIGHT = [6, 5, 4, 3, 2, 5, 2, 2, 1, 5, 2, 1, 1, 3, 1, 1, 0, 1];
  const fright = lv => lv <= 18 ? FRIGHT[lv - 1] + (lv < 4 ? 2 : 0) : 0;   // 前 3 關多怕 2 秒（比原作簡單）
  const MODES = lv => lv < 4 ? [9, 14, 9, 14, 7, 16, 7] : lv < 5 ? [7, 20, 7, 20, 5, 1033, 1 / 60] : [5, 20, 5, 20, 5, 1037, 1 / 60];   // 散開、追擊輪流，最後一直追
  const ELROY = lv => lv === 1 ? [20, 10] : lv === 2 ? [30, 15] : lv < 5 ? [40, 20] : lv === 5 ? [40, 20] : lv < 9 ? [50, 25] : lv < 12 ? [60, 30] : lv < 15 ? [80, 40] : lv < 19 ? [100, 50] : [120, 60];
  const FRUIT = [100, 300, 500, 500, 700, 700, 1000, 1000, 2000, 2000, 3000, 3000, 5000], fruitPts = lv => FRUIT[Math.min(lv, 13) - 1];
  const HOMES = [[25, -3], [2, -3], [27, 33], [0, 33]];                     // 散開時各自回去的角落
  const DOOR = [13.5, 10], HOUSE = [[13.5, 14], [11.5, 14], [15.5, 14]];
  function wallAt(s, c, r, gate) { if (r < 0 || r >= H) return true; c = ((c % W) + W) % W; const k = s.g[r][c]; return k === '#' || k === 'H' || (k === '-' && !gate) }
  const start = g => [23, 26, 20, 29].find(r => g[r][13] !== '#');
  // 本局狀況：約四分之一是平常日；不跟上一局一樣。k＝效果，app 只拿名字和說明
  const TW = [
    { id: 'normal', n: '平常日', d: '什麼事都沒發生' },
    { id: 'nap', n: '狗狗午睡', d: '狗變慢，貓薄荷只剩兩片', gs: .85, big: 2, dot: 13 },
    { id: 'mint', n: '貓薄荷豐收', d: '害怕變久，但狗早出門', fr: 1, early: true },
    { id: 'dark', n: '停電夜', d: '只看得到身邊，豆豆加分', dot: 12 },
    { id: 'wind', n: '颱風天', d: '大家都被風吹得飛快', ps: 1.1, gs: 1.1 },
    { id: 'market', n: '夜市散場', d: '零食變多，狗也更兇', fruit: [40, 100, 170, 220], elroy: 1.3 },
    { id: 'full', n: '貓吃太飽', d: '貓走慢，零食豆豆都加分', ps: .98, fx: 4, dot: 11 }];
  function pickTw(R, last) { if (R() < .25 && last !== 'normal') return TW[0]; const c = TW.slice(1).filter(t => t.id !== last); return c[Math.floor(R() * c.length)] }
  function setup(s) {
    // 第 1 關從原本 4 張（簡單）抽，之後每關新產生；不連續同一張；牆色每關隨機
    let m; for (let k = 0; k < 6; k++) { m = s.lv === 1 ? MZ[Math.floor(s.R() * 4)] : root.BEANGEN.gen(s.R); if (!s.mz || !root.BEANGEN.same(m, s.mz)) break }
    s.mz = m; s.wc = (s.wc === undefined ? 0 : s.wc + 1 + Math.floor(s.R() * 5)) % 6; if (s.lv === 1) s.wc = Math.floor(s.R() * 6); s.g = m.map(r => r.split('')); s.dots = 0; for (const r of s.g) for (const k of r) if (k === '.' || k === 'o') s.dots++; if (s.tw.big === 2) for (const r of [22]) for (const c of [1, 26]) if (s.g[r][c] === 'o') { s.g[r][c] = '.' }
    s.total = s.dots; s.eaten = 0; s.fruit = null; s.fruitN = 0; reset(s);
  }
  function reset(s) {
    const pr = start(s.g); s.p = { x: 13.5, y: pr, d: 1, want: 1, stall: 0, moving: true }; s.mode = 0; s.mt = 0; s.mi = 0; s.fr = 0; s.chain = 0; s.idle = 0; s.pause = 1.6; s.dead = 0;
    s.gh = [0, 1, 2, 3].map(i => ({ i, x: i ? HOUSE[i - 1][0] : DOOR[0], y: i ? HOUSE[i - 1][1] : DOOR[1], d: i ? (i === 1 ? 2 : 0) : 1, st: i ? 'house' : 'out', fr: false, rev: false, dots: 0, bob: i * .3 }));
    s.lim = s.lv === 1 ? [0, 10, 45, 90] : s.lv < 4 ? [0, 0, 30, 60] : [0, 0, 0, 0]; if (s.died) s.lim = [0, 0, 7, 17]; if (s.tw.early) s.lim = s.lim.map(v => Math.floor(v / 3));   // 掉命後改用全體計數（原作 7／17／32）
  }
  function newGame(o = {}) { const R = rng(o.seed || 1), tw = o.tw ? TW.find(t => t.id === o.tw) || TW[0] : pickTw(R, o.last); const s = { R, tw, lv: o.lv || 1, score: 0, lives: 3, extra: false, t: 0, over: false, ev: [], why: '', died: false }; setup(s); return s }
  function turn(s, d) { s.p.want = d }
  const near = v => Math.round(v), tileOf = e => [((near(e.x) % W) + W) % W, near(e.y)];
  // 貓：能先按轉彎（離路口 0.45 格內就轉，像原作的提前轉彎）、隨時可以回頭、撞牆就停
  function movePac(s, dt, sp) {
    const p = s.p; if (p.stall > 0) { p.stall -= dt; return } let left = sp * dt;
    if (p.want === (p.d + 2) % 4) p.d = p.want;
    for (let n = 0; n < 4 && left > 1e-6; n++) {
      const cx = near(p.x), cy = near(p.y), ax = DX[p.d] !== 0, off = ax ? (p.x - cx) * DX[p.d] : (p.y - cy) * DY[p.d];   // off<0：還沒到中心
      if (p.want !== p.d && !wallAt(s, cx + DX[p.want], cy + DY[p.want]) && Math.abs(off) < .45 && (ax ? Number.isInteger(p.y) || Math.abs(p.y - cy) < .01 : Math.abs(p.x - cx) < .01)) {
        const a = Math.abs(off); p.x = cx + DX[p.want] * a; p.y = cy + DY[p.want] * a; p.d = p.want; p.moving = true; continue }
      const blocked = wallAt(s, cx + DX[p.d], cy + DY[p.d]);
      if (blocked && off >= -1e-6) { if (ax) p.x = cx; else p.y = cy; p.moving = false; return }
      const lim = blocked ? -off : left; const m = Math.min(left, Math.max(0, lim)); p.x += DX[p.d] * m; p.y += DY[p.d] * m; left -= m; p.moving = m > 0; if (!blocked) break
    }
    if (p.x < -1) p.x += W + 1; if (p.x > W) p.x -= W + 1;
  }
  function target(s, e) {
    const p = s.p, [px, py] = tileOf(p);
    if (s.mode === 0 && !(e.i === 0 && s.elroy && s.gh[3].st === 'out')) return HOMES[e.i];
    if (e.i === 0) return [px, py];
    if (e.i === 1) return [px + DX[p.d] * 4 - (p.d === 0 ? 4 : 0), py + DY[p.d] * 4];           // 前方 4 格（原作朝上時連左邊也偏 4 格）
    if (e.i === 2) { const b = s.gh[0], ax = px + DX[p.d] * 2 - (p.d === 0 ? 2 : 0), ay = py + DY[p.d] * 2; return [2 * ax - near(b.x), 2 * ay - near(b.y)] }   // 用一號狗的位置夾擊
    return Math.hypot(near(e.x) - px, near(e.y) - py) >= 8 ? [px, py] : HOMES[3];             // 遠了就追、近了就跑
  }
  function choose(s, e, cx, cy) {
    const back = (e.d + 2) % 4; let best = -1, bd = 1e9; const tg = e.st === 'eaten' ? DOOR.map(Math.floor) : target(s, e);
    const opts = [0, 1, 2, 3].filter(d => d !== back && !wallAt(s, cx + DX[d], cy + DY[d]));
    if (!opts.length) return back;
    if (e.fr && e.st === 'out') return opts[Math.floor(s.R() * opts.length)];
    for (const d of opts) { const q = (cx + DX[d] - tg[0]) ** 2 + (cy + DY[d] - tg[1]) ** 2; if (q < bd) { bd = q; best = d } } return best;
  }
  function moveGhost(s, e, dt, L) {
    const sp = SPD(s.lv), tun = e.y === 14 && (e.x < 6 || e.x > 21);
    let v = e.st === 'eaten' ? 2 : (e.fr ? sp[3] : tun ? sp[4] : sp[2]) * (s.tw.gs || 1); if (e.i === 0 && s.elroy && !e.fr && e.st === 'out') v = Math.max(v, s.elroy === 2 ? (s.lv === 1 ? .7 : s.lv < 5 ? .72 + s.lv * .05 : 1.05) : (s.lv === 1 ? .66 : s.lv < 5 ? .67 + s.lv * .05 : 1));
    if (e.st === 'house') { e.bob += dt * 4; e.y = 14 + Math.sin(e.bob) * .4; if (e.go) { e.st = 'leave'; e.y = 14 } return }
    let left = v * V * dt;
    if (e.st === 'leave') { const dx = DOOR[0] - e.x; if (Math.abs(dx) > .01) { const m = Math.min(Math.abs(dx), left * .5); e.x += Math.sign(dx) * m; return } e.y -= left * .5; if (e.y <= DOOR[1]) { e.y = DOOR[1]; e.st = 'out'; e.d = 1; e.fr = false } return }
    if (e.st === 'enter') { e.y += left; if (e.y >= 14) { e.y = 14; e.st = 'leave'; e.fr = false } return }
    for (let n = 0; n < 4 && left > 1e-6; n++) {
      const cx = near(e.x), cy = near(e.y), off = DX[e.d] ? (e.x - cx) * DX[e.d] : (e.y - cy) * DY[e.d];
      if (e.st === 'eaten' && cy === DOOR[1] && Math.abs(e.x - DOOR[0]) < .6) { e.x = DOOR[0]; e.y = DOOR[1]; e.st = 'enter'; return }
      if (off < -1e-6) { const m = Math.min(left, -off); e.x += DX[e.d] * m; e.y += DY[e.d] * m; left -= m; continue }
      if (off < 1e-6) { e.x = DX[e.d] ? cx : e.x; e.y = DY[e.d] ? cy : e.y; if (e.rev) { e.rev = false; e.d = (e.d + 2) % 4 } else e.d = choose(s, e, ((cx % W) + W) % W, cy) }
      const step = Math.min(left, 1); e.x += DX[e.d] * step; e.y += DY[e.d] * step; left -= step;
      if (e.x < -1) e.x += W + 1; if (e.x > W) e.x -= W + 1;
    }
  }
  function eat(s, dt) {
    const p = s.p, [c, r] = tileOf(p); if (Math.abs(p.x - near(p.x)) > .35 || Math.abs(p.y - near(p.y)) > .35) return; const k = s.g[r] && s.g[r][c];
    if (k === '.' || k === 'o') {
      s.g[r][c] = ' '; s.dots--; s.eaten++; s.idle = 0; const big = k === 'o'; add(s, big ? 50 : s.tw.dot || 10); p.stall = big ? 3 / 60 : 1 / 60; s.ev.push({ k: big ? 'power' : 'dot' });
      const nxt = s.gh.find(e => e.st === 'house' && !e.go); if (nxt) { nxt.dots++; }
      if (big) { s.chain = 0; const f = fright(s.lv) + (s.tw.fr && fright(s.lv) ? s.tw.fr : 0); for (const e of s.gh) if (e.st === 'out' || e.st === 'house' || e.st === 'leave') { if (e.st === 'out') e.rev = true; if (f) e.fr = true } s.fr = f }
      if ((s.tw.fruit || [70, 170]).includes(s.eaten)) { s.fruit = { t: 9 + s.R(), pts: fruitPts(s.lv) * (s.tw.fx || 1), k: Math.min(s.lv, 13) - 1 }; s.ev.push({ k: 'fruit' }) }
      const el = ELROY(s.lv).map(v => Math.round(v * (s.tw.elroy || 1))); s.elroy = s.dots <= el[1] ? 2 : s.dots <= el[0] ? 1 : 0;
      if (!s.dots) { s.ev.push({ k: 'clear' }); s.pause = 2; s.next = true }
    }
    if (s.fruit && r === 17 && Math.abs(p.x - 13.5) < .7) { add(s, s.fruit.pts); s.ev.push({ k: 'eatfruit', pts: s.fruit.pts, x: 13.5, y: 17 }); s.fruit = null }
  }
  function add(s, n) { s.score += n; if (!s.extra && s.score >= 10000) { s.extra = true; s.lives++; s.ev.push({ k: 'life' }) } }
  function step(s, dt) {
    s.ev = []; if (s.over) return; s.t += dt;
    if (s.pause > 0) { s.pause -= dt; if (s.pause <= 0) { if (s.next) { s.next = false; s.lv++; setup(s); s.ev.push({ k: 'level', lv: s.lv }) } else if (s.dead) { s.dead = 0; if (s.lives <= 0) { s.over = true; s.why = '被狗狗抓到了'; s.ev.push({ k: 'over' }) } else reset(s) } } return }
    const sp = SPD(s.lv);
    // 散開／追擊輪流（大力時暫停計時），換模式時狗會回頭
    if (s.fr > 0) { s.fr -= dt; if (s.fr <= 0) { s.fr = 0; for (const e of s.gh) e.fr = false } }
    else { const tb = MODES(s.lv); s.mt += dt; if (s.mi < tb.length && s.mt >= tb[s.mi]) { s.mt = 0; s.mi++; s.mode = s.mi % 2; for (const e of s.gh) if (e.st === 'out') e.rev = true } }
    // 出狗屋：個別豆子數到了，或太久沒吃豆（4 秒，第 5 關起 3 秒）
    s.idle += dt; const wait = s.gh.filter(e => e.st === 'house' && !e.go); if (wait.length) { const e = wait[0]; if (e.dots >= s.lim[e.i] || s.idle >= (s.lv < 5 ? 4 : 3) * (s.tw.early ? .6 : 1)) { e.go = true; s.idle = 0 } }
    movePac(s, dt, (s.fr > 0 ? sp[1] : sp[0]) * V * (s.tw.ps || 1)); eat(s, dt); if (s.pause > 0) return;
    if (s.fruit && (s.fruit.t -= dt) <= 0) s.fruit = null;
    for (const e of s.gh) moveGhost(s, e, dt);
    const p = s.p; for (const e of s.gh) { if (e.st !== 'out') continue; const dx = Math.abs(e.x - p.x), d = Math.min(dx, W + 1 - dx) + Math.abs(e.y - p.y); if (d > .6) continue;
      if (e.fr) { e.fr = false; e.st = 'eaten'; const pts = 200 << s.chain; s.chain = Math.min(3, s.chain + 1); add(s, pts); s.ev.push({ k: 'bite', pts, x: e.x, y: e.y }); s.pause = .7 }
      else { s.lives--; s.died = true; s.dead = 1; s.pause = 1.8; s.ev.push({ k: 'die' }); return } }
  }
  root.BN = { TW, W, H, V, DX, DY, SPD, fright, MODES, FRUIT, newGame, step, turn, wallAt, target, tileOf };
})(typeof window === 'undefined' ? globalThis : window);
