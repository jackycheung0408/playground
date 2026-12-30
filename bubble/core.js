/* 彈珠泡泡：規則（不碰畫面、可帶種子重現）。單位＝泡泡直徑 1；場地寬 8，奇數排 7 顆往右半格。
 * y 從場地頂端往下算；天花板壓下 drop 格時整片泡泡一起往下 drop×RH。 */
(function (root) {
  'use strict';
  const COLS = 8, RH = Math.sqrt(3) / 2, ROWS = 12, LY = 0.5 + ROWS * RH + 0.75, SX = 4, SPEED = 15, AMAX = 1.4, HIT = 0.8;
  const IDLE = 4, COUNT = 5, NCOL = 8;
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
  // 自己排的 24 關：一列一字串，偶數排 8 格、奇數排 7 格；. 空、0～7 顏色（紅 藍 黃 綠 紫 橘 灰 黑）
  const LV = [
    ['00112233', '0011223', '22330011', '2233001'],
    ['11111111', '0000000', '22222222', '3333333', '11111111'],
    ['0..33..1', '.0.3.1.', '.0.3..1.', '2222222', '..2..2..'],
    ['00111100', '0233220', '02311320', '0233220', '00111100'],
    ['30000003', '3111113', '.322223.', '..3443.', '...44...'],
    ['44400555', '4.0..5.', '00000000', '1.1.1.1', '22222222'],
    ['01230123', '1230123', '23012301', '3012301', '01230123'],
    ['5......5', '55....5', '.555555.', '..4444.', '...44...', '...3...'],
    ['22222222', '2.....2', '2.1111.2', '2.333.2', '2.1111.2', '2.....2', '22222222'],
    ['00440044', '0440044', '11551155', '1551155', '22662266'],
    ['6.6.6.6.', '1111111', '33333333', '6.6.6.6', '44444444'],
    ['01234501', '1234501', '23450123', '3450123', '45012345', '5012345'],
    ['....7...', '...77..', '..7007..', '.70007.', '.7000007', '7111117', '77777777'],
    ['33333333', '.......', '00000000', '.......', '11111111', '.......', '22222222'],
    ['04040404', '1414141', '02020202', '3232323', '05050505'],
    ['1......2', '13....2', '1.3..4.2', '1.344.2', '1..44..2', '1.333.2', '11122222'],
    ['55555555', '6666666', '.555555.', '.66666.', '..5555..', '..666..'],
    ['01234567', '7654321', '01234567', '7654321', '01234567'],
    ['00000000', '1.....1', '12222221', '1.....1', '13333331', '1.....1', '14444441'],
    ['2.4.6.0.', '.3.5.7.', '2.4.6.0.', '.3.5.7.', '2.4.6.0.', '.3.5.7.'],
    ['77000077', '7111117', '72222227', '7333337', '74444447', '7555557'],
    ['01020304', '5060702', '10203040', '6070501', '02030405', '0607012'],
    ['66666666', '6011006', '60222206', '6033306', '60444406', '6055506', '60666606'],
    ['12345670', '2345670', '34567012', '4567012', '56701234', '6701234', '70123456']
  ];
  const cols = r => r % 2 ? 7 : 8, cx = (r, c) => c + (r % 2 ? 1 : 0.5);
  const cy = (s, r) => (s.drop + r) * RH + 0.5;
  function nb(r, c) { const o = r % 2 ? [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]] : [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]]; return o.map(([a, b]) => [r + a, c + b]).filter(([a, b]) => a >= 0 && b >= 0 && b < cols(a)) }
  const at = (s, r, c) => (s.g[r] && s.g[r][c] != null) ? s.g[r][c] : -1;
  function put(s, r, c, v) { while (s.g.length <= r) s.g.push(Array(cols(s.g.length)).fill(-1)); s.g[r][c] = v }
  const each = (s, f) => { for (let r = 0; r < s.g.length; r++) for (let c = 0; c < s.g[r].length; c++) if (s.g[r][c] >= 0) f(r, c, s.g[r][c]) };
  const colors = s => { const k = new Set(); each(s, (r, c, v) => k.add(v)); return [...k].sort() };
  const count = s => { let n = 0; each(s, () => n++); return n };
  // ---------- 本局狀況（劇本）：名稱 5 字內、說明 14 字內；mult＝分數倍率（機器人校正過，見 _dev/parity.md） ----------
  const TW = [
    { id: 'normal', n: '平常日', d: '', w: 2 },
    { id: 'leak', n: '天花板漏水', d: '壓得快，但泡泡排數少', ev: -2, rows: -2, mult: 1 },
    { id: 'sale', n: '彩色大拍賣', d: '少一種顏色，泡泡變多', col: -1, rows: 1, mult: 0.62 },
    { id: 'lazy', n: '懶惰天花板', d: '壓得慢，但多一種顏色', ev: 2, col: 1, mult: 1 },
    { id: 'glass', n: '新配的眼鏡', d: '瞄準線超長，壓快一發', aim: 9, ev: -1, mult: 1 },
    { id: 'night', n: '夜市加碼', d: '掉落分數多，天花板急', drop: 1.5, ev: -1, mult: 1 },
    { id: 'typhoon', n: '颱風假', d: '時間獎勵變多，催更兇', tb: 1.5, idle: 1.5, mult: 0.75 }
  ];
  function pickTwist(R, last, force) { if (force) return TW.find(t => t.id === force) || TW[0]; const pool = TW.filter(t => t.id !== last), tot = pool.reduce((a, t) => a + (t.w || 1), 0); let x = R() * tot; for (const t of pool) { x -= t.w || 1; if (x < 0) return t } return pool[0] }
  // ---------- 隨機關卡：形狀樣板 × 左右翻轉 × 顏色重配 × 成團程度；也混原本 24 張的翻轉換色版 ----------
  const SHAPE = {
    full: () => true, vee: (r, c, R) => Math.abs(cx(r, c) - 4) >= r * 0.55 - 0.3, tri: (r, c, R) => Math.abs(cx(r, c) - 4) <= 4 - r * 0.6, diamond: (r, c, R) => Math.abs(cx(r, c) - 4) <= Math.min(r + 1, R - r) * 1.1,
    cols: (r, c) => Math.floor(cx(r, c)) % 3 !== 2 || r === 0, holes: (r, c) => r === 0 || (r + c) % 4 !== 1, stripe: (r, c) => r % 3 !== 2 || c % 2 === 0, side: (r, c, R) => cx(r, c) < 3.6 + r * 0.4 || r === 0,
    arch: (r, c, R) => r < 2 || Math.abs(cx(r, c) - 4) > 1.6, zig: (r, c) => r === 0 || Math.floor((cx(r, c) + r) / 2) % 2 === 0
  };
  const SK = Object.keys(SHAPE), EASY = ['full', 'tri', 'diamond', 'side'];
  function colorsFor(s) { const n = s.n; return Math.max(2, Math.min(NCOL, (n <= 1 ? 3 : n <= 4 ? 4 : n <= 9 ? 5 : n <= 16 ? 6 : 7) + (s.tw.col || 0))) }
  function attach(g) { const t = { g, drop: 0 }; const fl = floating(t); for (const [r, c] of fl) g[r][c] = -1; while (g.length && g[g.length - 1].every(x => x < 0)) g.pop(); return g }
  function genGrid(s) {
    const R = s.R, n = s.n, k = colorsFor(s), pal = Array.from({ length: NCOL }, (_, i) => i).sort(() => R() - .5).slice(0, k), flip = R() < .5;
    if (n > 1 && R() < 0.3) { // 原本的排列：翻轉＋換色，顏色數壓到 k
      let i; do i = Math.floor(R() * LV.length); while (i === s.lastLV && LV.length > 1); s.lastLV = i; s.key = 'lv' + i + flip;
      const g = LV[i].map((t, r) => Array.from({ length: cols(r) }, (_, c) => { const ch = t[flip ? cols(r) - 1 - c : c]; return ch && ch !== '.' ? pal[+ch % k] : -1 })); return attach(g)
    }
    let sh; do sh = n <= 1 ? EASY[Math.floor(R() * EASY.length)] : SK[Math.floor(R() * SK.length)]; while (sh === s.lastShape); s.lastShape = sh; s.key = sh + flip;
    const rows = Math.max(3, Math.min(9, 4 + Math.floor(n / 4) + (s.tw.rows || 0))), clump = Math.max(0.3, 0.68 - (n - 1) * 0.025);
    const g = []; for (let r = 0; r < rows; r++) { g.push([]); for (let c = 0; c < cols(r); c++) { const cc = flip ? cols(r) - 1 - c : c; g[r].push(SHAPE[sh](r, cc, rows) ? -2 : -1) } }
    // 上色：照順序走，有 clump 的機率沿用已上色鄰居的顏色 → 成團
    for (let r = 0; r < rows; r++) for (let c = 0; c < g[r].length; c++) if (g[r][c] === -2) { const ns = nb(r, c).filter(([a, b]) => g[a] && g[a][b] >= 0); const q = ns[Math.floor(R() * ns.length)]; g[r][c] = q && R() < clump ? g[q[0]][q[1]] : pal[Math.floor(R() * k)] }
    return attach(g);
  }
  // 開局有得消：露在外面（下方有空位）的泡泡裡，至少一組同色相連兩顆以上
  function playable(s) { let ok = false; each(s, (r, c, v) => { if (ok) return; const open = r === s.g.length - 1 || nb(r, c).some(([a, b]) => a > r && at(s, a, b) < 0); if (open && nb(r, c).some(([a, b]) => at(s, a, b) === v)) ok = true }); return ok }
  function load(s) {
    for (let i = 0; i < 30; i++) { s.g = genGrid(s); s.drop = 0; if (count(s) >= 6 && playable(s)) break }
    s.drop = Math.min(3, Math.floor((s.n - 1) / 24)); s.shots = 0; s.t = 0; s.idle = 0; s.ball = null; s.phase = 'play'; s.bonus = 0;
    s.cur = pick(s); s.nxt = pick(s);
  }
  // 原作：發射的顏色只從場上還有的顏色裡挑
  function pick(s) { const k = colors(s); return k.length ? k[Math.floor(s.R() * k.length)] : 0 }
  // 天花板間隔：場上顏色越少越快壓（原作「跟剩下顏色數有關」，確切數字未查到）；劇本再加減
  const every = s => Math.max(3, Math.min(11, colors(s).length + 4 + ((s.tw && s.tw.ev) || 0)));
  function newGame(o) { o = o || {}; const s = { R: rng(o.seed != null ? o.seed : Date.now()), n: o.level || 1, score: 0, a: 0, fx: [], cleared: 0 }; s.tw = pickTwist(s.R, o.last, o.twist); s.mult = s.tw.mult || 1; load(s); return s }
  function aim(s, a) { s.a = Math.max(-AMAX, Math.min(AMAX, a)) }
  function fire(s) { if (s.phase !== 'play' || s.ball) return false; s.ball = { x: SX, y: LY, vx: Math.sin(s.a) * SPEED, vy: -Math.cos(s.a) * SPEED, c: s.cur }; s.cur = s.nxt; s.nxt = pick(s); s.idle = 0; s.fx.push({ t: 'fire' }); return true }
  // 沿著角度走一趟，回傳停下的格子與路線（瞄準線、機器人都用這個）
  function trace(s, a, maxLen) {
    let x = SX, y = LY, vx = Math.sin(a), vy = -Math.cos(a); const pts = [[x, y]]; let len = 0; const st = 0.05;
    for (let i = 0; i < 4000; i++) {
      x += vx * st; y += vy * st; len += st;
      if (x < 0.5) { x = 1 - x; vx = -vx; pts.push([0.5, y]) } else if (x > COLS - 0.5) { x = 2 * (COLS - 0.5) - x; vx = -vx; pts.push([COLS - 0.5, y]) }
      if (maxLen && len >= maxLen) { pts.push([x, y]); return { pts } }
      if (hit(s, x, y)) { pts.push([x, y]); return { pts, cell: snap(s, x, y) } }
    }
    return { pts };
  }
  function hit(s, x, y) {
    if (y <= s.drop * RH + 0.5) return true;
    const r0 = Math.round((y - 0.5) / RH - s.drop); for (let r = Math.max(0, r0 - 1); r <= r0 + 1 && r < s.g.length; r++) for (let c = 0; c < cols(r); c++) if (at(s, r, c) >= 0 && Math.hypot(cx(r, c) - x, cy(s, r) - y) < HIT) return true;
    return false;
  }
  // 停下：挑離球心最近、而且黏得住（頂排或旁邊有泡泡）的空格
  function snap(s, x, y) {
    let best = null, bd = 1e9; const r0 = Math.max(0, Math.round((y - 0.5) / RH - s.drop));
    for (let r = Math.max(0, r0 - 2); r <= r0 + 2; r++) for (let c = 0; c < cols(r); c++) {
      if (at(s, r, c) >= 0) continue; if (r > 0 && !nb(r, c).some(([a, b]) => at(s, a, b) >= 0)) continue;
      const d = Math.hypot(cx(r, c) - x, cy(s, r) - y); if (d < bd) { bd = d; best = [r, c] }
    }
    return best;
  }
  function group(s, r, c) { const v = at(s, r, c), seen = new Set([r + ',' + c]), q = [[r, c]]; for (let i = 0; i < q.length; i++) for (const [a, b] of nb(...q[i])) { const k = a + ',' + b; if (!seen.has(k) && at(s, a, b) === v) { seen.add(k); q.push([a, b]) } } return q }
  function floating(s) { const ok = new Set(), q = []; for (let c = 0; c < COLS; c++) if (at(s, 0, c) >= 0) { ok.add('0,' + c); q.push([0, c]) } for (let i = 0; i < q.length; i++) for (const [a, b] of nb(...q[i])) { const k = a + ',' + b; if (!ok.has(k) && at(s, a, b) >= 0) { ok.add(k); q.push([a, b]) } } const out = []; each(s, (r, c) => { if (!ok.has(r + ',' + c)) out.push([r, c]) }); return out }
  // 計分（原作）：破一顆 10 分；掉下來 n 顆＝10×2^n（20、40、80……17 顆以上 1,310,720）
  const dropPts = n => n ? 10 * Math.pow(2, Math.min(n, 17)) : 0;
  // 過關時間獎勵（原作表）：5 秒內 50,000，之後每秒少 840，65 秒以上沒有
  const timeBonus = t => t <= 5 ? 50000 : t < 65 ? 50000 - Math.floor(t - 5) * 840 : 0;
  function land(s, r, c, v) {
    put(s, r, c, v); s.fx.push({ t: 'land', r, c, v }); let popped = 0, dropped = 0;
    const gr = group(s, r, c);
    if (gr.length >= 3) { for (const [a, b] of gr) { s.fx.push({ t: 'pop', r: a, c: b, v: s.g[a][b] }); s.g[a][b] = -1 } popped = gr.length; const fl = floating(s); for (const [a, b] of fl) { s.fx.push({ t: 'fall', r: a, c: b, v: s.g[a][b] }); s.g[a][b] = -1 } dropped = fl.length }
    const pts = Math.round((popped * 10 + dropPts(dropped) * (s.tw.drop || 1)) * s.mult); s.score += pts; if (pts) s.fx.push({ t: 'pts', r, c, pts, popped, dropped });
    while (s.g.length && s.g[s.g.length - 1].every(x => x < 0)) s.g.pop();
    if (!count(s)) { s.bonus = Math.round(timeBonus(s.t) * (s.tw.tb || 1) * s.mult); s.score += s.bonus; s.phase = 'clear'; s.cleared++; s.fx.push({ t: 'clear', bonus: s.bonus }); return }
    s.shots++; if (s.shots >= every(s)) { s.shots = 0; s.drop++; s.fx.push({ t: 'ceil' }) }
    if (dead(s)) { s.phase = 'lose'; s.fx.push({ t: 'lose' }); return }
    // 換掉場上已經沒有的顏色
    const k = colors(s); if (!k.includes(s.cur)) s.cur = pick(s); if (!k.includes(s.nxt)) s.nxt = pick(s);
  }
  // 超過底線：泡泡所在排（含天花板下壓）到第 ROWS 排以下就輸
  function dead(s) { let d = false; each(s, r => { if (r + s.drop >= ROWS) d = true }); return d }
  const idleMax = s => IDLE + COUNT - ((s.tw && s.tw.idle) || 0) * 2;
  const left = s => every(s) - s.shots;
  function step(s, dt) {
    if (s.phase !== 'play') return; s.t += dt;
    if (!s.ball) { s.idle += dt; if (s.idle >= idleMax(s)) fire(s); return }
    const b = s.ball, n = Math.ceil(SPEED * dt / 0.05);
    for (let i = 0; i < n; i++) {
      b.x += b.vx * dt / n; b.y += b.vy * dt / n;
      if (b.x < 0.5) { b.x = 1 - b.x; b.vx = -b.vx; s.fx.push({ t: 'wall' }) } else if (b.x > COLS - 0.5) { b.x = 2 * (COLS - 0.5) - b.x; b.vx = -b.vx; s.fx.push({ t: 'wall' }) }
      if (hit(s, b.x, b.y)) { const cell = snap(s, b.x, b.y); s.ball = null; if (cell) land(s, cell[0], cell[1], b.c); else { s.phase = 'lose'; s.fx.push({ t: 'lose' }) } return }
    }
  }
  function next(s) { s.n++; load(s) }
  const api = { TW, SHAPE, pickTwist, genGrid, playable, idleMax, colorsFor, COLS, RH, ROWS, LY, SX, SPEED, AMAX, IDLE, COUNT, NCOL, LV, cols, cx, cy, nb, at, put, colors, count, newGame, aim, fire, trace, step, next, every, left, dead, dropPts, timeBonus, group, floating, load, rng };
  root.BB = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
