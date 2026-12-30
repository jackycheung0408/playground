/* 鐵殼小隊：20 張原創關卡圖，13×13 大格。
 * . 空地  B 磚  L/R 左／右半磚  U/D 上／下半磚  S 鋼  W 水  T 草叢  I 冰
 * 第 0 列的第 0、6、12 格（敵車出生點）、第 12 列第 4 格（我方出生點）、基地周圍會被程式清空或補磚。 */
(function (root) {
  root.TK_MAPS = [
    [ // 1 老街口
      '.............',
      '.BB..BBB..BB.',
      '.B....B....B.',
      '...BB...BB...',
      '.B..B.T.B..B.',
      '.BB...T...BB.',
      '....TTTTT....',
      '.BB...T...BB.',
      '.B..B.T.B..B.',
      '...BB...BB...',
      '.B.........B.',
      '.BB.......BB.',
      '.............'],
    [ // 2 市場走道
      '.............',
      '.B.BBB.BBB.B.',
      '.B...B.B...B.',
      '.BBB.S.S.BBB.',
      '.............',
      'BB.TT.B.TT.BB',
      '...TT.B.TT...',
      'BB.TT.B.TT.BB',
      '.............',
      '.BBB.B.B.BBB.',
      '.B...B.B...B.',
      '.B.B.....B.B.',
      '.............'],
    [ // 3 草叢大陣
      '.............',
      '.TTT.....TTT.',
      '.TBT.B.B.TBT.',
      '.TTT.B.B.TTT.',
      '.....BSB.....',
      'BB.TTTTTTT.BB',
      '...TBBTBBT...',
      'SS.TTTTTTT.SS',
      '.....B.B.....',
      '.TTT.B.B.TTT.',
      '.TBT.....TBT.',
      '.TTT.....TTT.',
      '.............'],
    [ // 4 河道
      '.............',
      '.BB.B...B.BB.',
      '.BB.B.S.B.BB.',
      '.....BBB.....',
      'WWW.......WWW',
      'WWW.B.S.B.WWW',
      '....B...B....',
      'WWW.B.S.B.WWW',
      'WWW.......WWW',
      '.....BBB.....',
      '.BB.B...B.BB.',
      '.BB.......BB.',
      '.............'],
    [ // 5 冰湖
      '.............',
      '.SS.IIIII.SS.',
      '.B..IIIII..B.',
      '.B..IBBBI..B.',
      '....IIIII....',
      'BBB.IIIII.BBB',
      '....I.S.I....',
      'BBB.IIIII.BBB',
      '....IIIII....',
      '.B..IBBBI..B.',
      '.B..IIIII..B.',
      '.SS.......SS.',
      '.............'],
    [ // 6 十字
      '.............',
      '.B.B..B..B.B.',
      '.B.B..B..B.B.',
      '......B......',
      '.BBBB.S.BBBB.',
      '......B......',
      'SBBBBBBBBBBBS',
      '......B......',
      '.BBBB.S.BBBB.',
      '......B......',
      '.B.B.....B.B.',
      '.B.B.....B.B.',
      '.............'],
    [ // 7 碉堡
      '.............',
      '.SSS.....SSS.',
      '.S.S.BBB.S.S.',
      '.SBS.B.B.SBS.',
      '.....BBB.....',
      'TT.........TT',
      'TTBBB.S.BBBTT',
      'TT.........TT',
      '.....BBB.....',
      '.SBS.B.B.SBS.',
      '.S.S.....S.S.',
      '.SSS.....SSS.',
      '.............'],
    [ // 8 斜線
      '.............',
      '.B.........B.',
      '..B..S.S..B..',
      '...B.....B...',
      '....B...B....',
      '.S...B.B...S.',
      '......T......',
      '.S...B.B...S.',
      '....B...B....',
      '...B.....B...',
      '..B.......B..',
      '.B.........B.',
      '.............'],
    [ // 9 水中島
      '.............',
      '.WWWWW.WWWWW.',
      '.W...W.W...W.',
      '.W.B.W.W.B.W.',
      '.W...W.W...W.',
      '.WW.WW.WW.WW.',
      '......S......',
      '.BB.BBBBB.BB.',
      '.............',
      'TT.B.B.B.B.TT',
      'TT.B.....B.TT',
      '...B.....B...',
      '.............'],
    [ // 10 磚海
      '.............',
      'BBB.BBBBB.BBB',
      'BBB.BBSBB.BBB',
      '.............',
      'BB.BBB.BBB.BB',
      'BB.BBB.BBB.BB',
      '.....S.S.....',
      'BB.BBB.BBB.BB',
      'BB.BBB.BBB.BB',
      '.............',
      'BBB.B...B.BBB',
      'BBB.B...B.BBB',
      '.............'],
    [ // 11 四方格
      '.............',
      '.LR.LR.LR.LR.',
      '.UD.SS.SS.UD.',
      '.............',
      '.SS.LR.LR.SS.',
      '.SS.UD.UD.SS.',
      '.............',
      '.LR.SS.SS.LR.',
      '.UD.SS.SS.UD.',
      '.............',
      '.LR.LR.LR.LR.',
      '.UD.......UD.',
      '.............'],
    [ // 12 林間小路
      '.............',
      'TTTTT.T.TTTTT',
      'TBBBT.T.TBBBT',
      'TTTTT...TTTTT',
      '......S......',
      'SS.TTTTTTT.SS',
      '...T.....T...',
      '.B.T.BBB.T.B.',
      '.B.TTTTTTT.B.',
      '.............',
      'TTTT.B.B.TTTT',
      'TTTT.....TTTT',
      '.............'],
    [ // 13 冰河交錯
      '.............',
      '.IIII.S.IIII.',
      '.IBBI...IBBI.',
      '.IIII.B.IIII.',
      '......B......',
      'WW.IIIIIII.WW',
      'WW.I.SSS.I.WW',
      'WW.IIIIIII.WW',
      '......B......',
      '.IIII.B.IIII.',
      '.IBBI...IBBI.',
      '.IIII...IIII.',
      '.............'],
    [ // 14 鋼鐵走廊
      '.............',
      '.S.S.S.S.S.S.',
      '.B.B.B.B.B.B.',
      '.............',
      'SB.BS.S.SB.BS',
      '.............',
      '.BSB.BBB.BSB.',
      '.............',
      'SB.BS.S.SB.BS',
      '.............',
      '.B.B.....B.B.',
      '.S.S.....S.S.',
      '.............'],
    [ // 15 大水塘
      '.............',
      '.B.B.....B.B.',
      '.B.B.WWW.B.B.',
      '....WWWWW....',
      '.SS.WWWWW.SS.',
      '....WWWWW....',
      'BB...WWW...BB',
      '.............',
      '.BBB.B.B.BBB.',
      '.....B.B.....',
      'TTB.......BTT',
      'TTB.......BTT',
      '.............'],
    [ // 16 梳子
      '.............',
      'B.B.B.B.B.B.B',
      'B.B.B.B.B.B.B',
      'B.B.B.B.B.B.B',
      'BBBBBB.BBBBBB',
      '.............',
      'S.S.S.S.S.S.S',
      '.............',
      'BBBBBB.BBBBBB',
      'B.B.B.B.B.B.B',
      'B.B.B...B.B.B',
      'B.B.......B.B',
      '.............'],
    [ // 17 草原冰原
      '.............',
      'TTT.IIIII.TTT',
      'TBT.IIIII.TBT',
      'TTT.IISII.TTT',
      '....IIIII....',
      'BBB.......BBB',
      'TTT.BBBBB.TTT',
      'TTT.......TTT',
      '....IIIII....',
      'BB..IIIII..BB',
      'TT..I...I..TT',
      'TT.........TT',
      '.............'],
    [ // 18 回字
      '.............',
      '.BBBBB.BBBBB.',
      '.B.........B.',
      '.B.SSS.SSS.B.',
      '.B.S.....S.B.',
      '.B.S.BBB.S.B.',
      '...S.BTB.S...',
      '.B.S.BBB.S.B.',
      '.B.S.....S.B.',
      '.B.SSS.SSS.B.',
      '.B.........B.',
      '.BBBB...BBBB.',
      '.............'],
    [ // 19 群島
      '.............',
      'WW.WWW.WWW.WW',
      '.B.......B...',
      '...WW.S.WW...',
      'BB.W..B..W.BB',
      '...W.TTT.W...',
      'S..W.TBT.W..S',
      '...W.TTT.W...',
      'BB.W..B..W.BB',
      '...WW...WW...',
      '.B.........B.',
      'WW.B.....B.WW',
      '.............'],
    [ // 20 最終要塞
      '.............',
      '.SBS.SSS.SBS.',
      '.B.B.....B.B.',
      '.SBS.BBB.SBS.',
      '.....BSB.....',
      'TTWWT...TWWTT',
      'TTWWT.S.TWWTT',
      '.....BBB.....',
      'SB.BS.I.SB.BS',
      '.B.B.III.B.B.',
      '.B.B.....B.B.',
      '.SBS.....SBS.',
      '.............']
  ];
})(typeof window === 'undefined' ? globalThis : window);
/* 鐵殼小隊：規則（不碰畫面、固定亂數種子）。單位＝原作像素：場地 208×208（13×13 大格，一格 16），
 * 地形存成 52×52 小格（一小格 4px；磚一發打掉 4px，鋼要三星）。坦克 16×16，座標是左上角。 */
(function (root) {
  'use strict';
  const N = 52, C = 4, F = 208, TS = 16, MAPS = root.TK_MAPS;
  const E = 0, BR = 1, ST = 2, WA = 3, TR = 4, IC = 5;
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];          // 0 上 1 右 2 下 3 左
  // 四種敵車（原作：普通、快、快砲、重甲）。速度 px/秒、子彈 px/秒、血、分數
  const FOE = [
    { n: '普通車', sp: 30, bs: 110, hp: 1, pts: 100 },
    { n: '快車', sp: 60, bs: 120, hp: 1, pts: 200 },
    { n: '快砲車', sp: 36, bs: 220, hp: 1, pts: 300 },
    { n: '重甲車', sp: 30, bs: 120, hp: 4, pts: 400 }
  ];
  const ITEMS = ['helmet', 'clock', 'shovel', 'star', 'bomb', 'life'];
  const ME = { sp: 45, bs: [150, 260, 260, 260], nb: [1, 1, 2, 2] }; // 星星 0～3 級：1 級子彈變快、2 級可連兩發、3 級可打鋼牆
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
  const BASE = { x: 96, y: 192 }, SPAWN = [96, 192, 0], PSP = { x: 64, y: 192 };
  const ring = [[11, 5], [11, 6], [11, 7], [12, 5], [12, 7]];   // 基地外圍（大格的列、行）

  // 第 n 關 20 台的組成（四種的台數）；越後面重甲、快砲越多
  function roster(n) { const k = n - 1, a = Math.min(10, Math.floor(k / 2)), p = Math.min(8, Math.floor((k + 1) / 2)), f = Math.min(8, 2 + Math.floor(k / 3)); let b = Math.max(0, 20 - a - p - f); const L = []; for (const [t, c] of [[0, b], [1, f], [2, p], [3, 20 - b - f - p]]) for (let i = 0; i < c; i++) L.push(t); return L }
  function fillTile(m, r, c, v, mask) { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (!mask || mask(x, y)) m[(r * 4 + y) * N + c * 4 + x] = v }
  function loadMap(s) {
    const src = s.grid || MAPS[(s.n - 1) % MAPS.length], m = new Uint8Array(N * N);
    for (let r = 0; r < 13; r++) for (let c = 0; c < 13; c++) { const ch = src[r][c];
      if (ch === 'B') fillTile(m, r, c, BR); else if (ch === 'S') fillTile(m, r, c, ST); else if (ch === 'W') fillTile(m, r, c, WA); else if (ch === 'T') fillTile(m, r, c, TR); else if (ch === 'I') fillTile(m, r, c, IC);
      else if (ch === 'L') fillTile(m, r, c, BR, x => x < 2); else if (ch === 'R') fillTile(m, r, c, BR, x => x > 1); else if (ch === 'U') fillTile(m, r, c, BR, (x, y) => y < 2); else if (ch === 'D') fillTile(m, r, c, BR, (x, y) => y > 1) }
    for (const c of [0, 6, 12]) fillTile(m, 0, c, E); fillTile(m, 12, 4, E); fillTile(m, 12, 6, E); fortify(m, BR); s.map = m;
  }
  // 基地外圍：磚，鏟子時變鋼（只補外圍半圈，跟原作一樣是一圈 8px 厚）
  function fortify(m, v) { for (const [r, c] of ring) fillTile(m, r, c, E); const put = (x, y) => { m[y * N + x] = v };
    for (let x = 22; x < 30; x++) for (let y = 44; y < 46; y++) put(x, y); for (let y = 46; y < 52; y++) for (const x of [22, 23, 28, 29]) put(x, y) }

  // ---------- 每局隨機：地圖順序、左右翻轉、小範圍換地形、敵車比例、閃紅車、本局狀況 ----------
  // 本局狀況：有好有壞；mul＝分數倍率（機器人跑過，見 _dev/parity.md）
  const TWISTS = [
    { id: 'normal', n: '平常日', t: '一切照舊', mul: 1 },
    { id: 'fog', n: '大霧天', t: '草叢變多，誰都看不清', mul: 1 },
    { id: 'supply', n: '補給日', t: '道具加倍，敵車也趕', mul: .9 },
    { id: 'rush', n: '早安尖峰', t: '快車滿街，重甲請假', mul: .75 },
    { id: 'eco', n: '省電日', t: '大家子彈都變慢', mul: 1 },
    { id: 'flood', n: '颱風天', t: '到處淹水，敵車慢吞吞', mul: .9 },
    { id: 'demo', n: '拆除日', t: '磚牆少一半', mul: 1 }
  ];
  const EASY = [0, 1, 7];                                  // 前兩關從這幾張抽
  function pickTwist(R, last) { if (R() < .25 && last !== 'normal') return TWISTS[0]; const L = TWISTS.slice(1).filter(t => t.id !== last); return L[Math.floor(R() * L.length)] }
  function shuffle(R, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
  function nextMap(s) {   // 抽下一張，同一局不連續同一張；前兩關只抽簡單的
    if (s.n <= 2) { const L = EASY.filter(i => i !== s.lastMap); return L[Math.floor(s.R() * L.length)] }
    if (!s.bag || !s.bag.length) { s.bag = shuffle(s.R, MAPS.map((_, i) => i)); if (s.bag[s.bag.length - 1] === s.lastMap) s.bag.unshift(s.bag.pop()) }
    let i = s.bag.pop(); if (i === s.lastMap && s.bag.length) { const j = s.bag.pop(); s.bag.push(i); i = j } return i }
  // 從上方三個出生點都走得到旗台旁邊（磚打得掉算通；鋼、水算牆）
  const PROT = (r, c) => r === 0 && (c <= 1 || (c >= 5 && c <= 7) || c >= 11) || (r >= 10 && c >= 3 && c <= 9);
  function reach(G) { const ok = (r, c) => r >= 0 && c >= 0 && r < 13 && c < 13 && G[r][c] !== 'S' && G[r][c] !== 'W'; const seen = new Set(['11,4', '11,8', '10,6', '12,4']); const st = [[11, 4], [11, 8], [10, 6], [12, 4]].filter(([r, c]) => ok(r, c));
    if (!st.length) return false; const q = st.slice(); while (q.length) { const [r, c] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (r + a) + ',' + (c + b); if (!seen.has(k) && ok(r + a, c + b)) { seen.add(k); q.push([r + a, c + b]) } } } return [0, 6, 12].every(c => seen.has('0,' + c)) }
  function makeGrid(s, idx) {
    const R = s.R, flip = R() < .5, tw = s.twist.id; let G = MAPS[idx].map(r => [...(flip ? [...r].reverse().join('').replace(/[LR]/g, c => c === 'L' ? 'R' : 'L') : r)]);
    const swaps = 6 + Math.floor(R() * 5), want = tw === 'fog' ? 'T' : tw === 'flood' ? 'W' : null, extra = want ? (s.n === 1 ? 6 : 12) : 0;
    for (let i = 0, tries = 0; i < swaps + extra && tries < 300; tries++) { const r = Math.floor(R() * 13), c = Math.floor(R() * 13), ch = G[r][c]; if (PROT(r, c) || !'.BT'.includes(ch)) continue;
      const to = i >= swaps ? want : '.BTB.T'[Math.floor(R() * 6)]; if (to === ch) continue; G[r][c] = to; if (to === 'W' && !reach(G)) { G[r][c] = ch; continue } i++ }
    if (tw === 'demo') for (let r = 0; r < 13; r++) for (let c = 0; c < 13; c++) if ('BLRUD'.includes(G[r][c]) && !PROT(r, c) && R() < (s.n === 1 ? .3 : .5)) G[r][c] = '.';
    if (!reach(G)) G = MAPS[idx].map(r => [...r]); return G.map(r => r.join('')) }
  // 敵車比例在原本附近浮動（重甲、快砲、快車互換最多 3 台），閃紅車三台的位置也隨機
  function mixRoster(s) { const R = s.R, q = roster(s.n), tw = s.twist.id; for (let i = 0, k = Math.floor(R() * 4); i < k; i++) { const a = Math.floor(R() * 20), b = Math.floor(R() * 20); if (Math.abs(q[a] - q[b]) <= 1) [q[a], q[b]] = [q[b], q[a]]; const j = Math.floor(R() * 20); if (q[j] > 0 && R() < .5) q[j] += R() < .5 ? -1 : (q[j] < 3 ? 1 : 0) }
    if (tw === 'rush') for (let i = 0; i < 20; i++) if (q[i] === 3 || (q[i] === 0 && R() < .45)) q[i] = 1;
    if (s.n === 1) { for (let i = 0; i < 20; i++) if (q[i] > 1) q[i] = 1 }   // 第 1 關只有普通車和快車
    shuffle(R, q); const fl = new Set([2 + Math.floor(R() * 5), 8 + Math.floor(R() * 5), 14 + Math.floor(R() * 5)]); if (tw === 'supply') for (let i = 0; fl.size < 6 && i < 40; i++) fl.add(Math.floor(R() * 20)); return { q, fl } }
  function newGame(o = {}) { const s = { R: rng(o.seed || 1), n: o.stage || 1, score: 0, lives: 3, star: 0, nextLife: 20000, ev: [], over: 0 }; s.twist = o.twist ? TWISTS.find(t => t.id === o.twist) || TWISTS[0] : pickTwist(s.R, o.last); s.maps = []; stage(s); return s }
  function stage(s) {
    const idx = nextMap(s); s.lastMap = idx; s.maps.push(idx); s.grid = makeGrid(s, idx); const mx = mixRoster(s);
    loadMap(s); s.flashAt = mx.fl; s.phase = 'play'; s.t = 0; s.q = mx.q; s.qi = 0; s.foes = []; s.shots = []; s.item = null; s.kills = [0, 0, 0, 0]; s.freeze = 0; s.shovel = 0; s.spawnT = 0; s.spot = 0; s.base = 1; s.endT = 0; s.booms = [];
    s.me = null; spawnMe(s); s.lvMul = 1 + Math.floor((s.n - 1) / MAPS.length) * .15;   // 地圖繞一圈後敵車再快一點
  }
  function spawnMe(s) { s.me = { x: PSP.x, y: PSP.y, d: 0, me: 1, shield: 3, born: .6, moving: 0, slide: 0, cool: 0 } }
  const solidAt = (s, x, y) => { if (x < 0 || y < 0 || x >= F || y >= F) return 1; const v = s.map[(y / C | 0) * N + (x / C | 0)]; return v === BR || v === ST || v === WA };
  function blocked(s, t, x, y) {
    if (x < 0 || y < 0 || x > F - TS || y > F - TS) return true;
    for (let yy = Math.floor(y / C); yy <= Math.floor((y + TS - .01) / C); yy++) for (let xx = Math.floor(x / C); xx <= Math.floor((x + TS - .01) / C); xx++) { const v = s.map[yy * N + xx]; if (v === BR || v === ST || v === WA) return true }
    if (x < BASE.x + TS && x + TS > BASE.x && y < BASE.y + TS && y + TS > BASE.y) return true;
    for (const o of all(s)) if (o !== t && !o.born && x < o.x + TS && x + TS > o.x && y < o.y + TS && y + TS > o.y) { if (!(t.x < o.x + TS && t.x + TS > o.x && t.y < o.y + TS && t.y + TS > o.y)) return true }
    return false;
  }
  const all = s => s.me ? [s.me, ...s.foes] : s.foes;
  // 轉彎：換到垂直方向時，另一軸對齊半格（8px）——原作手感的關鍵
  function turn(s, t, d) { if (d === t.d) return; if ((d & 1) !== (t.d & 1)) { if (d & 1) { const ny = Math.round(t.y / 8) * 8; if (!blocked(s, t, t.x, ny)) t.y = ny } else { const nx = Math.round(t.x / 8) * 8; if (!blocked(s, t, nx, t.y)) t.x = nx } } t.d = d }
  function move(s, t, dist) { let left = dist, moved = 0; while (left > 0) { const st = Math.min(1, left); left -= st; const nx = t.x + DX[t.d] * st, ny = t.y + DY[t.d] * st; if (blocked(s, t, nx, ny)) return moved; t.x = nx; t.y = ny; moved += st } return moved }
  const onIce = (s, t) => s.map[((t.y + 8) / C | 0) * N + ((t.x + 8) / C | 0)] === IC;

  function fire(s, t) { if (!t || t.born) return false; const mine = s.shots.filter(b => b.from === t).length, lim = t.me ? ME.nb[s.star] : 1; if (mine >= lim || t.cool > 0) return false;
    t.cool = t.me ? .12 : .3; const sp = (t.me ? ME.bs[s.star] : FOE[t.k].bs * s.lvMul) * (s.twist.id === 'eco' ? .6 : 1); s.shots.push({ x: t.x + 8 + DX[t.d] * 8, y: t.y + 8 + DY[t.d] * 8, d: t.d, sp, from: t, me: !!t.me, pow: t.me && s.star >= 3 }); s.ev.push({ k: 'fire', me: !!t.me }); return true }
  // 子彈打到地形：垂直於飛行方向清掉一條 16px 寬、4px 深（三星 8px、能打鋼）
  function hitWall(s, b) {
    const cx = b.x / C | 0, cy = b.y / C | 0, deep = b.pow ? 2 : 1; let hit = 0, hard = 0;
    for (let i = -2; i < 2; i++) for (let j = 0; j < deep; j++) { const x = b.d & 1 ? cx + DX[b.d] * j : cx + i + (b.x % C < 2 ? 0 : 0), y = b.d & 1 ? cy + i : cy + DY[b.d] * j; if (x < 0 || y < 0 || x >= N || y >= N) continue; const k = y * N + x, v = s.map[k]; if (v === BR || (v === ST && b.pow)) { s.map[k] = E; hit = 1 } else if (v === ST) hard = 1 }
    if (hit || hard) s.ev.push({ k: hit ? 'brick' : 'steel', me: b.me, x: b.x, y: b.y }); return hit || hard;
  }
  function kill(s, o, byMe) {
    s.foes.splice(s.foes.indexOf(o), 1); s.booms.push({ x: o.x + 8, y: o.y + 8, t: .5, big: 1 }); s.ev.push({ k: 'boom', x: o.x + 8, y: o.y + 8 });
    if (byMe) { s.kills[o.k]++; add(s, FOE[o.k].pts); s.ev.push({ k: 'pts', v: FOE[o.k].pts, x: o.x + 8, y: o.y + 8 }) }
  }
  function add(s, v) { s.score += Math.round(v * s.twist.mul); while (s.score >= s.nextLife) { s.lives++; s.nextLife += 20000; s.ev.push({ k: 'life' }) } }
  function dropItem(s) { const R = s.R; for (let i = 0; i < 50; i++) { const x = Math.floor(R() * 12) * 16, y = Math.floor(R() * 11) * 16; if (y >= 176 && x >= 80 && x <= 112) continue; s.item = { k: ITEMS[Math.floor(R() * ITEMS.length)], x, y, t: 20 }; s.ev.push({ k: 'item' }); return } }
  function takeItem(s) { const it = s.item; s.item = null; add(s, 500); s.ev.push({ k: 'take', i: it.k, x: it.x + 8, y: it.y + 8 });
    switch (it.k) { case 'helmet': s.me.shield = 10; break; case 'clock': s.freeze = 10; break; case 'shovel': s.shovel = 20; fortify(s.map, ST); break;
      case 'star': s.star = Math.min(3, s.star + 1); break; case 'bomb': for (const o of s.foes.slice()) if (!o.born) kill(s, o, 0); break; case 'life': s.lives++; break } }
  function hurtMe(s) { if (s.me.shield > 0) return; s.booms.push({ x: s.me.x + 8, y: s.me.y + 8, t: .6, big: 1 }); s.ev.push({ k: 'dead' }); s.me = null; s.star = 0; s.lives--; if (s.lives > 0) s.respawn = 1.2; else lose(s) }
  function lose(s) { if (s.phase !== 'play') return; s.phase = 'lost'; s.endT = 2.2; s.ev.push({ k: 'gameover' }) }

  // 輸入：dir＝-1 或 0～3，fire＝true 時想開火（被子彈數限制擋住就留 0.3 秒再試）
  function step(s, dt, inp = {}) {
    s.ev = []; for (const b of s.booms) b.t -= dt; s.booms = s.booms.filter(b => b.t > 0);
    if (s.phase === 'lost') { if ((s.endT -= dt) <= 0) s.phase = 'over'; return }
    if (s.phase === 'clear') { if ((s.endT -= dt) <= 0) { s.phase = 'tally'; s.ev.push({ k: 'tally' }) } return }
    if (s.phase !== 'play') return; s.t += dt;
    if (s.freeze > 0) s.freeze -= dt; if (s.shovel > 0 && (s.shovel -= dt) <= 0) fortify(s.map, BR);
    if (s.item && (s.item.t -= dt) <= 0) s.item = null;
    // 我方
    if (!s.me && s.respawn > 0 && (s.respawn -= dt) <= 0) spawnMe(s);
    const me = s.me;
    if (me) { if (me.born > 0) me.born = Math.max(0, me.born - dt); else { if (me.shield > 0) me.shield -= dt; me.cool -= dt;
      if (inp.dir >= 0) { turn(s, me, inp.dir); me.moving = move(s, me, ME.sp * dt) > 0; me.slide = onIce(s, me) ? .3 : 0 } else if (me.slide > 0) { me.slide -= dt; move(s, me, ME.sp * dt) } else me.moving = 0;
      if (inp.fire) inp.want = .3; if (inp.want > 0) { if (fire(s, me)) inp.want = 0; else inp.want -= dt }
      if (s.item && Math.abs(me.x - s.item.x) < 14 && Math.abs(me.y - s.item.y) < 14) takeItem(s) } }
    // 敵車出場：場上最多 4 台，從上方三個點輪流
    s.spawnT -= dt; const gap = Math.max(1.2, (s.n < 4 ? 4.6 - s.n * .4 : 3.2 - s.n * .06)) / s.lvMul * (s.twist.id === 'supply' ? .72 : 1), most = s.n < 3 ? 3 : 4; // 前兩關場上最多 3 台（原作 4 台），讓新手過得去
   
    if (s.qi < 20 && s.foes.length < most && s.spawnT <= 0) { const x = SPAWN[s.spot % 3]; const probe = { x, y: 0 }; if (!all(s).some(o => Math.abs(o.x - x) < TS && o.y < TS)) { const k = s.q[s.qi], idx = s.qi; s.qi++; s.spot++; s.spawnT = gap; s.foes.push({ x, y: 0, d: 2, k, hp: FOE[k].hp, born: .8, flash: s.flashAt.has(idx), cool: 1, think: 0, id: idx }) } void probe }
    // 敵車 AI：直走，撞到或走到大格交界時偶爾換方向，偏向往下（基地）和我方
    for (const o of s.foes) { if (o.born > 0) { o.born = Math.max(0, o.born - dt); continue } if (s.freeze > 0) continue; o.cool -= dt;
      const sp = FOE[o.k].sp * s.lvMul * (s.twist.id === 'flood' ? .8 : 1) * dt, mv = move(s, o, sp), al = o.x % 16 < 1 && o.y % 16 < 1; o.think -= dt;
      if (mv < sp * .5 || (al && o.think <= 0 && s.R() < .25)) { o.think = .4; const R = s.R(), tg = R < .1 + Math.min(.15, s.n * .006) ? BASE : me || BASE; let d;
        if (R < .3 + Math.min(.3, s.n * .015)) { const ax = tg.x - o.x, ay = tg.y - o.y; d = Math.abs(ax) > Math.abs(ay) ? (ax > 0 ? 1 : 3) : (ay > 0 ? 2 : 0); if (s.R() < .35) d = (d + (s.R() < .5 ? 1 : 3)) % 4 } else d = Math.floor(s.R() * 4); turn(s, o, d) }
      if (o.cool <= 0 && s.R() < dt * (s.n === 1 ? .04 : Math.min(1.2, .03 + s.n * .035))) { fire(s, o); o.cool = .5 } }
    // 子彈
    for (const b of s.shots.slice()) { if (!s.shots.includes(b)) continue; const steps = Math.ceil(b.sp * dt / 2); let dead = 0;
      for (let i = 0; i < steps && !dead; i++) { b.x += DX[b.d] * b.sp * dt / steps; b.y += DY[b.d] * b.sp * dt / steps;
        if (b.x < 0 || b.y < 0 || b.x >= F || b.y >= F) { dead = 1; s.ev.push({ k: 'edge', me: b.me }); break }
        if (b.x >= BASE.x && b.x < BASE.x + TS && b.y >= BASE.y && b.y < BASE.y + TS && s.base) { s.base = 0; dead = 1; s.booms.push({ x: BASE.x + 8, y: BASE.y + 8, t: 1, big: 1 }); s.ev.push({ k: 'base' }); lose(s); break }
        const v = s.map[(b.y / C | 0) * N + (b.x / C | 0)]; if ((v === BR || v === ST) && hitWall(s, b)) { dead = 1; break }
        for (const c of s.shots) if (c !== b && c.me !== b.me && Math.abs(c.x - b.x) < 4 && Math.abs(c.y - b.y) < 4) { s.shots.splice(s.shots.indexOf(c), 1); dead = 1; break } if (dead) break;
        if (b.me) { for (const o of s.foes) if (!o.born && b.x >= o.x && b.x < o.x + TS && b.y >= o.y && b.y < o.y + TS) { dead = 1; if (o.flash) { o.flash = 0; dropItem(s) } if (--o.hp <= 0) kill(s, o, 1); else s.ev.push({ k: 'clang' }); break } }
        else if (s.me && !s.me.born && b.x >= s.me.x && b.x < s.me.x + TS && b.y >= s.me.y && b.y < s.me.y + TS) { dead = 1; hurtMe(s) } }
      if (dead) s.shots.splice(s.shots.indexOf(b), 1) }
    if (s.phase === 'play' && s.qi >= 20 && !s.foes.length) { s.phase = 'clear'; s.endT = 2.5; s.ev.push({ k: 'clear' }) }
  }
  function next(s) { s.n++; stage(s); if (!s.me) spawnMe(s) }
  const tile = (s, x, y) => s.map[y * N + x];
  root.TK = { N, C, F, TS, E, BR, ST, WA, TR, IC, DX, DY, FOE, ITEMS, ME, BASE, PSP, MAPS, roster, TWISTS, reach, newGame, step, next, fire, turn, tile, blocked, all };
})(typeof window === 'undefined' ? globalThis : window);
