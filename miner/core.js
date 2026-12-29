/* 黃金礦坑：規則（不碰畫面、可重現）。世界 400×600，鉤子支點在 (200, 84)，地面線 y=100。 */
(function (root) {
  'use strict';
  const W = 400, H = 600, PX = 200, PY = 84, TOP = 112, TIME = 60, AMAX = 1.22;
  // r 半徑、w 重量（拉回速度＝260/w）、v 價值
  const KIND = {
    g1: { r: 9, w: 1.25, v: 50, n: '小金塊' }, g2: { r: 15, w: 2.1, v: 100, n: '金塊' }, g3: { r: 22, w: 4, v: 250, n: '大金塊' }, g4: { r: 31, w: 7, v: 500, n: '超大金塊' },
    r1: { r: 12, w: 4, v: 11, n: '石頭' }, r2: { r: 20, w: 7.2, v: 20, n: '大石頭' }, d: { r: 8, w: 1.1, v: 600, n: '鑽石' }, bag: { r: 12, w: 1.6, v: 0, n: '神祕袋' },
    rat: { r: 9, w: 1.2, v: 2, n: '地鼠' }, ratd: { r: 10, w: 1.2, v: 602, n: '含鑽地鼠' }, bone: { r: 10, w: 1.4, v: 7, n: '骨頭' }, skull: { r: 11, w: 1.6, v: 20, n: '頭骨' }, tnt: { r: 13, w: 1.3, v: 1, n: '火藥桶' }
  };
  const ITEM = {
    bomb: { n: '炸藥', t: '勾到爛東西時炸掉，馬上收鉤', p: [40, 260] }, tea: { n: '力氣飲料', t: '下一關拉東西快很多', p: [100, 380] }, leaf: { n: '幸運草', t: '下一關神祕袋比較容易開到好東西', p: [30, 150] },
    book: { n: '石頭圖鑑', t: '下一關石頭價錢變 3 倍', p: [20, 130] }, wax: { n: '鑽石亮光蠟', t: '下一關鑽石多賣 300', p: [180, 480] }
  };
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
  // 每關目標（原作，累計制）：650、1195、2010、3095……差額 545 起每關多 270
  const goal = n => { let s = 650; for (let i = 1; i < n; i++) s += 545 + 270 * (i - 1); return s };
  // 原作關卡：1～3 關固定，之後 7 關一輪（見 _dev/parity.md）。[種類, 數量]
  const LAY = [
    [['g1', 5], ['g2', 3], ['g3', 2], ['g4', 1], ['r1', 3], ['r2', 2], ['bag', 2]],                                   // 1 金塊入門
    [['g1', 6], ['g2', 4], ['g3', 1], ['g4', 1], ['r1', 5], ['r2', 4], ['bag', 1]],                                   // 2 石頭多
    [['g1', 4], ['g2', 3], ['g3', 2], ['g4', 1], ['r1', 3], ['r2', 2], ['d', 2], ['bag', 2], ['bone', 1]],             // 3 第一次出鑽石
    [['g1', 2], ['g3', 2], ['r1', 3], ['r2', 2], ['bag', 6], ['rat', 3]],                                               // 4 神祕袋多
    [['g1', 4], ['g2', 2], ['g3', 3], ['r1', 3], ['r2', 2], ['rat', 2], ['d', 2], ['bag', 1]],                          // 5 地鼠＋鑽石
    [['g1', 5], ['g2', 3], ['g4', 1], ['r1', 3], ['r2', 2], ['ratd', 4], ['bag', 1]],                                   // 6 含鑽地鼠
    [['g1', 2], ['r1', 4], ['r2', 2], ['rat', 7], ['skull', 2], ['bone', 2], ['bag', 1]],                               // 7 整關只有地鼠（最難熬）
    [['g4', 2], ['g3', 3], ['r1', 7], ['r2', 6], ['tnt', 2], ['d', 4]],                                                 // 8 石頭陣＋大金塊＋火藥桶
    [['g1', 1], ['rat', 6], ['ratd', 4], ['tnt', 1], ['bag', 1]],                                                       // 9 滿地地鼠
    [['tnt', 4], ['d', 6], ['bone', 1], ['skull', 1], ['bag', 1]]                                                       // 10 火藥桶＋鑽石
  ];
  const kind = n => n <= 3 ? n - 1 : 3 + (n - 4) % 7;
  // 土的顏色（原作三種）：0 金黃、1 橘黃、2 深咖啡
  const pal = n => [0, 0, 1, 0, 2, 1, 2, 0, 2, 2][kind(n)];
  function level(s) {
    s.t = TIME; s.goal = goal(s.n); s.a = 0; s.ph = 0; s.len = 0; s.mode = 'swing'; s.got = null; s.obs = []; s.phase = 'play'; const R = s.R, L = LAY[kind(s.n)].slice(), ex = Math.min(4, Math.floor((s.n - 1) / 10)); if (ex) L.push(['d', ex], ['r1', ex], ['g3', ex >> 1]);
    const all = []; for (const [k, c] of L) for (let i = 0; i < c; i++) all.push(k); all.sort((a, b) => KIND[b].r - KIND[a].r);
    for (const k of all) { const r = KIND[k].r, deep = { g4: .5, g3: .3, d: .55, ratd: .4 }[k] || .06; for (let q = 0; q < 200; q++) { const x = r + 6 + R() * (W - 2 * r - 12), y = TOP + 34 + r + (deep + R() * (1 - deep)) * (H - TOP - 44 - 2 * r); if (Math.abs(Math.atan2(x - PX, y - PY)) > AMAX - .06 || s.obs.some(o => Math.hypot(o.x - x, o.y - y) < o.r + r + 6)) continue; s.obs.push({ k, x, y, r, dir: R() < .5 ? 1 : -1, x0: x }); break } }
  }
  const newGame = (o = {}) => { const s = { n: 1, money: 0, earned: 0, bombs: 0, buff: {}, R: rng(o.seed || 1), ev: [], hits: 0 }; level(s); return s };
  const val = (s, o) => { const k = o.k; let v = KIND[k].v; if (s.buff.book && k[0] === 'r' && k.length === 2) v *= 3; if (s.buff.wax && (k === 'd' || k === 'ratd')) v += 300; return v };
  function drop(s) { if (s.phase === 'play' && s.mode === 'swing') { s.mode = 'down'; s.ev.push({ k: 'drop' }) } }
  function blast(s) { if (s.phase !== 'play' || s.mode !== 'up' || !s.got || !s.bombs) return false; s.bombs--; s.ev.push({ k: 'blast', x: hx(s), y: hy(s) }); s.got = null; return true }
  const hx = s => PX + Math.sin(s.a) * (s.len + 16), hy = s => PY + Math.cos(s.a) * (s.len + 16);
  function boom(s, o) { s.ev.push({ k: 'tnt', x: o.x, y: o.y }); s.obs = s.obs.filter(q => q !== o && Math.hypot(q.x - o.x, q.y - o.y) > 78 + q.r * .4) }
  function sell(s, o) {
    let v = val(s, o), n = KIND[o.k].n, x = null;
    if (o.k === 'bag') { const q = s.R(), l = s.buff.leaf ? .3 : 0; if (q < .2) { s.bombs++; x = '炸藥 +1' } else if (q < .32) { s.buff.tea = 1; x = '力氣變大了！' } else { const u = Math.min(1, s.R() + l); v = u > .97 ? 800 : Math.max(2, Math.round(u * u * 800 / 10) * 10) } }
    s.money += v; s.earned += v; s.ev.push({ k: 'sell', v, n, x, o: o.k });
  }
  // 原作右上的 Exit Level：隨時可按，時間直接歸零結算
  function exit(s) { if (s.phase === 'play') { s.t = 0; s.got = null; s.mode = 'swing'; s.len = 0 } }
  function step(s, dt) {
    s.ev = []; if (s.phase !== 'play') return; s.t -= dt;
    for (const o of s.obs) if (o.k[0] === 'r' && o.k[1] === 'a') { o.x += o.dir * (o.k === 'ratd' ? 46 : 34) * dt; if (o.x < 16 || o.x > W - 16) { o.dir *= -1; o.x = Math.max(16, Math.min(W - 16, o.x)) } }
    if (s.mode === 'swing') { s.ph += dt * 1.9; s.a = Math.sin(s.ph) * AMAX }
    else if (s.mode === 'down') {
      s.len += 290 * dt; const x = hx(s), y = hy(s), o = s.obs.find(o => Math.hypot(o.x - x, o.y - y) < o.r + 6);
      if (o) { if (o.k === 'tnt') { boom(s, o); s.got = { k: 'tnt', r: 8, scrap: 1 } } else { s.obs.splice(s.obs.indexOf(o), 1); s.got = o } s.mode = 'up'; s.hits++; s.ev.push({ k: 'grab', o: o.k }) }
      else if (x < 4 || x > W - 4 || y > H - 4) { s.mode = 'up'; s.ev.push({ k: 'miss' }) }
    } else { s.len -= (s.got ? 260 / KIND[s.got.k].w * (s.buff.tea ? 1.7 : 1) : 420) * dt; if (s.len <= 0) { s.len = 0; s.mode = 'swing'; if (s.got) { sell(s, s.got); s.got = null } } }
    if (s.t <= 0 || (!s.obs.length && s.mode === 'swing')) { s.t = Math.max(0, s.t); s.got = null; s.phase = s.money >= s.goal ? 'win' : 'lose'; s.ev.push({ k: s.phase }) }
  }
  function shop(s) { s.phase = 'shop'; s.buff = {}; const R = s.R, ks = Object.keys(ITEM).filter(k => k === 'bomb' || R() < .72); s.shop = ks.map(k => { const [a, b] = ITEM[k].p; return { k, p: Math.round((a + R() * (b - a)) * (1 + Math.min(1, s.n * .05))), got: 0 } }) }
  function buy(s, i) { const q = s.shop[i]; if (!q || q.got || s.money < q.p) return false; s.money -= q.p; q.got = 1; if (q.k === 'bomb') s.bombs++; else s.buff[q.k] = 1; return true }
  function next(s) { const b = s.buff; s.n++; level(s); s.buff = b }
  root.MN = { W, H, PX, PY, TOP, TIME, AMAX, KIND, ITEM, goal, kind, pal, exit, newGame, step, drop, blast, shop, buy, next, hx, hy, val };
})(typeof window === 'undefined' ? globalThis : window);
