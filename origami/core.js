/* 折紙解謎：規則、BFS 求解、關卡產生器、每日一題（瀏覽器與 node 共用）
 * 紙：f＝正面顏色（每列一字串，'.'＝沒有紙），b＝背面顏色（同形狀；或單一字母＝整張背面同色）。
 * 狀態：{w,h,s}，s[y*w+x]＝這格由下到上的紙層陣列（null＝空），每層＝格子編號*2＋(正面朝上?1:0)。
 * 折：{a:0 直線 x=k / 1 橫線 y=k, k, s:0 低側(左/上)翻過去 / 1 高側(右/下)翻過來}。
 *   翻過去的那半：位置鏡射、層序倒過來、正反面互換，疊在另一半上面。折完平移讓左上角是 (0,0)。
 * 目標：折完的外形＋每格最上層看到的顏色（view）。 */
(function (root) {
  'use strict';
  function parse(lv) {
    const f = lv.f, h = f.length, w = f[0].length, cells = [];
    const s = new Array(w * h).fill(null);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = f[y][x]; if (c === '.') continue;
      const bk = typeof lv.b === 'string' ? lv.b : lv.b[y][x];
      s[y * w + x] = [cells.length * 2 + 1]; cells.push({ f: c, b: bk });
    }
    return { cells, start: { w, h, s } };
  }
  const color = (P, code) => { const c = P.cells[code >> 1]; return code & 1 ? c.f : c.b };
  function moves(S) {
    const r = [];
    for (let k = 1; k < S.w; k++) r.push({ a: 0, k, s: 0 }, { a: 0, k, s: 1 });
    for (let k = 1; k < S.h; k++) r.push({ a: 1, k, s: 0 }, { a: 1, k, s: 1 });
    return r;
  }
  function fold(S, m) {
    const items = []; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) {
      const st = S.s[y * S.w + x]; if (!st) continue;
      const v = m.a === 0 ? x : y, flap = m.s === 0 ? v < m.k : v >= m.k;
      let nx = x, ny = y;
      if (flap) { if (m.a === 0) nx = 2 * m.k - 1 - x; else ny = 2 * m.k - 1 - y }
      items.push([nx, ny, st, flap]);
      if (nx < x0) x0 = nx; if (nx > x1) x1 = nx; if (ny < y0) y0 = ny; if (ny > y1) y1 = ny;
    }
    const w = x1 - x0 + 1, h = y1 - y0 + 1, s = new Array(w * h).fill(null);
    for (const [nx, ny, st, flap] of items) if (!flap) s[(ny - y0) * w + nx - x0] = st.slice();
    for (const [nx, ny, st, flap] of items) if (flap) {
      const i = (ny - y0) * w + nx - x0, add = [];
      for (let j = st.length - 1; j >= 0; j--) add.push(st[j] ^ 1);
      s[i] = s[i] ? s[i].concat(add) : add;
    }
    return { w, h, s };
  }
  // 位置對應：折完後新座標 → 用來做動畫／記錄（回傳 flap 判斷函式與平移量）
  function foldInfo(S, m) {
    let x0 = 1e9, y0 = 1e9;
    for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) {
      if (!S.s[y * S.w + x]) continue;
      const v = m.a === 0 ? x : y, flap = m.s === 0 ? v < m.k : v >= m.k;
      let nx = x, ny = y; if (flap) { if (m.a === 0) nx = 2 * m.k - 1 - x; else ny = 2 * m.k - 1 - y }
      if (nx < x0) x0 = nx; if (ny < y0) y0 = ny;
    }
    return { dx: -x0, dy: -y0 };
  }
  const key = S => S.w + ',' + S.h + '|' + S.s.map(t => t ? t.join('.') : '').join('/');
  function view(P, S) { return { w: S.w, h: S.h, c: S.s.map(t => t ? color(P, t[t.length - 1]) : null) } }
  const vkey = V => V.w + ',' + V.h + '|' + V.c.map(c => c || '.').join('');
  const skey = V => V.w + ',' + V.h + '|' + V.c.map(c => c ? '#' : '.').join('');
  const apply = (P, sol, S) => sol.reduce((a, m) => fold(a, typeof m === 'string' ? dec(m) : m), S || P.start);
  // BFS 最少折數。回傳 {n, sol}；n=-1 表示在 maxD／cap 內找不到
  function solve(P, tKey, from, maxD, cap) {
    from = from || P.start; maxD = maxD == null ? 8 : maxD; cap = cap || 400000;
    if (vkey(view(P, from)) === tKey) return { n: 0, sol: [] };
    const seen = new Map([[key(from), null]]); let layer = [[from, null]], n = 0;
    const path = node => { const r = []; while (node) { r.unshift(node.m); node = node.p } return r };
    while (layer.length && n < maxD) {
      n++; const next = [];
      for (const [S, node] of layer) for (const m of moves(S)) {
        const T = fold(S, m), k = key(T); if (seen.has(k)) continue;
        const nd = { m, p: node }; seen.set(k, 1);
        if (vkey(view(P, T)) === tKey) return { n, sol: path(nd) };
        next.push([T, nd]); if (seen.size > cap) return { n: -1, sol: null, capped: true };
      }
      layer = next;
    }
    return { n: -1, sol: null };
  }
  // 同折數內「外形對、顏色不對」的狀態數（越多＝越要靠顏色推理）
  function decoys(P, tKey, depth) {
    const sk = tKey.replace(/\|.*/, '') + '|' + tKey.split('|')[1].replace(/[^.]/g, '#');
    let layer = [P.start], seen = new Set([key(P.start)]), d = 0;
    for (let n = 1; n <= depth; n++) {
      const next = [];
      for (const S of layer) for (const m of moves(S)) {
        const T = fold(S, m), k = key(T); if (seen.has(k)) continue; seen.add(k); next.push(T);
        const V = view(P, T); if (skey(V) === sk && vkey(V) !== tKey) d++;
      }
      layer = next;
    }
    return d;
  }
  function target(lv) { const P = parse(lv); return view(P, apply(P, lv.sol)) }

  // ── 產生器 ──
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
  const FRONT = 'rybgo', BACK = 'wpk';
  // 紙的花樣：條紋、格子、四塊、亂點
  function makePaper(R, w, h, o) {
    const pick = a => a[Math.floor(R() * a.length)];
    const nc = o.colors || 3, cols = []; const pool = FRONT.split('');
    while (cols.length < nc) { const c = pool.splice(Math.floor(R() * pool.length), 1)[0]; cols.push(c) }
    const kind = pick(o.kinds || ['stripe', 'check', 'quad', 'noise', 'diag']);
    const f = [];
    for (let y = 0; y < h; y++) {
      let row = '';
      for (let x = 0; x < w; x++) {
        let c;
        if (kind === 'stripe') c = cols[(o.vert ? x : y) % nc];
        else if (kind === 'check') c = cols[(x + y) % nc];
        else if (kind === 'quad') c = cols[((x * 2 >= w ? 1 : 0) + (y * 2 >= h ? 2 : 0)) % nc];
        else if (kind === 'diag') c = cols[(x + 2 * y) % nc];
        else c = cols[Math.floor(R() * nc)];
        row += c;
      }
      f.push(row);
    }
    // 亂點：撒幾格不同色，讓圖案不規則
    for (let k = 0; k < (o.spots || 0); k++) { const y = Math.floor(R() * h), x = Math.floor(R() * w); f[y] = f[y].slice(0, x) + pick(cols) + f[y].slice(x + 1) }
    // 挖洞（異形紙）：從邊上挖，保持連通
    if (o.holes) {
      for (let k = 0; k < o.holes; k++) {
        const y = R() < .5 ? 0 : h - 1, x = R() < .5 ? 0 : w - 1, alongX = R() < .5;
        const len = 1 + Math.floor(R() * 2);
        for (let j = 0; j < len; j++) {
          const xx = alongX ? (x === 0 ? x + j : x - j) : x, yy = alongX ? y : (y === 0 ? y + j : y - j);
          f[yy] = f[yy].slice(0, xx) + '.' + f[yy].slice(xx + 1);
        }
      }
    }
    let b;
    if (o.backPattern) {
      const bc = [pick(BACK.split('')), pick('rybgo'.split('').filter(c => !cols.includes(c)).concat(['w']))];
      b = f.map((row, y) => row.split('').map((c, x) => c === '.' ? '.' : bc[(o.backPattern === 'check' ? x + y : y) % 2]).join(''));
    } else b = pick(o.back || ['w']);
    return { f, b };
  }
  // 試著做一關：隨機折 n 次，看 BFS 最少折數是否剛好 n
  function tryLevel(R, o) {
    const w = o.w[0] + Math.floor(R() * (o.w[1] - o.w[0] + 1)), h = o.h[0] + Math.floor(R() * (o.h[1] - o.h[0] + 1));
    const paper = makePaper(R, w, h, o), P = parse(paper);
    if (P.cells.length < 4) return null;
    let S = P.start; const sol = [];
    for (let i = 0; i < o.n; i++) {
      const ms = moves(S); if (!ms.length) return null;
      // 偏好往內折（不讓紙越折越大）
      let m; for (let t = 0; t < 6; t++) {
        m = ms[Math.floor(R() * ms.length)];
        const T = fold(S, m); if (T.w * T.h <= S.w * S.h || R() < (o.grow || .15)) break;
      }
      S = fold(S, m); sol.push(m);
    }
    const V = view(P, S), tk = vkey(V);
    const cs = new Set(V.c.filter(Boolean)); if (cs.size < (o.minColors || 2)) return null;
    if (V.c.filter(Boolean).length < 2) return null;
    const r = solve(P, tk, null, o.n, o.cap || 300000);
    if (r.n !== o.n) return null;
    const lv = { f: paper.f, b: paper.b, sol: r.sol.map(enc), par: r.n };
    if (o.decoy && decoys(P, tk, r.n) < o.decoy) return null;
    return lv;
  }
  const enc = m => 'xy'[m.a] + m.k + '<>'[m.s];
  const dec = s => ({ a: s[0] === 'x' ? 0 : 1, k: +s.slice(1, -1), s: s.slice(-1) === '<' ? 0 : 1 });
  function genLevel(seed, o, tries) {
    const R = rng(seed);
    for (let t = 0; t < (tries || 400); t++) { const lv = tryLevel(R, o); if (lv) return lv }
    return null;
  }
  // 每日一題：四種配方輪替
  const DAILY = [
    { w: [4, 5], h: [4, 5], n: 4, colors: 3, back: ['w', 'p', 'k'], spots: 2, decoy: 1 },
    { w: [4, 5], h: [4, 5], n: 4, colors: 3, backPattern: 'stripe', decoy: 1 },
    { w: [5, 5], h: [4, 5], n: 4, colors: 4, holes: 2, back: ['w', 'k'], spots: 1, decoy: 1 },
    { w: [4, 5], h: [4, 4], n: 5, colors: 3, back: ['w', 'p'], kinds: ['check', 'diag', 'quad'], spots: 1 },
  ];
  function twDate(d) { return new Date((d ? d.getTime() : Date.now()) + 8 * 3600e3).toISOString().slice(0, 10) }
  function daily(date) {
    const h = hashStr('origami' + date), o = DAILY[h % DAILY.length];
    for (let k = 0; ; k++) { const lv = genLevel(h + k * 7919, o, 60); if (lv) return lv }
  }
  // 限時連解：難度隨已解題數往上（紙變大、折數變多、加誘答）；genLevel 內 BFS 驗證最少折數＝n，保證有解
  const RUSH_SEC = 300, SKIP_SEC = 20;
  const RUSH = [
    { w: [2, 3], h: [2, 3], n: 1, colors: 2, back: ['w'], kinds: ['stripe', 'quad'] },
    { w: [2, 3], h: [2, 3], n: 2, colors: 2, back: ['w', 'p'], kinds: ['stripe', 'quad'] },
    { w: [3, 4], h: [2, 3], n: 2, colors: 2, back: ['p', 'k', 'w'], kinds: ['stripe', 'quad', 'check'], decoy: 1 },
    { w: [3, 4], h: [3, 4], n: 3, colors: 3, back: ['w', 'p'], spots: 1, decoy: 1 },
    { w: [4, 4], h: [3, 4], n: 3, colors: 2, backPattern: 'stripe', decoy: 1 },
    { w: [4, 5], h: [4, 5], n: 4, colors: 3, holes: 1, back: ['w', 'k'], decoy: 1 },
    { w: [4, 5], h: [4, 5], n: 4, colors: 4, back: ['w', 'p', 'k'], spots: 2, decoy: 1 },
    { w: [4, 5], h: [4, 4], n: 5, colors: 3, back: ['w', 'p'], kinds: ['check', 'diag', 'quad'], spots: 1 },
  ];
  const STEP = [1, 3, 5, 7, 9, 12, 15]; // 解到第幾題升下一段
  const rushTier = solved => { let t = 0; while (t < STEP.length && solved >= STEP[t]) t++; return t };
  function rush(seed, k, solved) {
    const o = RUSH[rushTier(solved == null ? k : solved)], h = hashStr('origami-rush' + seed + '-' + k);
    for (let t = 0; ; t++) { const lv = genLevel(h + t * 7919, o, 60); if (lv) return lv }
  }
  const stars = (par, n, hint) => hint ? 1 : n <= par ? 3 : n <= par + 2 ? 2 : 1;
  // 每日分數：折數×1000＋秒數（秒數最多 999）
  const score = (n, sec) => n * 1000 + Math.min(999, Math.max(0, Math.round(sec)));
  const validScore = s => Number.isInteger(s) && s >= 1000 && s <= 30999;
  const api = { parse, moves, fold, foldInfo, key, view, vkey, skey, apply, solve, decoys, target, color, rng, hashStr, makePaper, genLevel, enc, dec, daily, DAILY, twDate, rush, rushTier, RUSH, RUSH_SEC, SKIP_SEC, stars, score, validScore };
  if (typeof module !== 'undefined') module.exports = api; else root.OG = api;
})(typeof self !== 'undefined' ? self : this);
