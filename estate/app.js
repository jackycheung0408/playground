/* 寶島地產王：畫面、操作、聲音。規則在 core.js（ES），外殼在 ../pg-arcade.js。
 * 構圖照原作：斜角俯視的地圖跟著目前的人走，地產用主人顏色框起來、房子一層層長高；資訊欄有頭像、現金、存款、總資產、物價指數、小地圖和日曆。
 * 直式：上面日期列＋四人資產列，中間大地圖，下面訊息格（也放決定前的資訊卡）與按鈕；橫式：右邊資訊欄像原作。 */
(function () {
  'use strict';
  // 連線時（online.js）客人的回答改傳給房主；ME＝自己的座位，單機固定 0
  const net = () => window.ESOnline, E = Object.assign({}, ES, { answer: (s, a) => s.online && net().guest() ? net().answer(a) : ES.answer(s, a), useCard: (s, k, a) => s.online && net().guest() ? (net().answer({ use: k, arg: a }), true) : ES.useCard(s, k, a) });
  let ME = 0;
  const J = window.PGJuice, F = 'Arial,"PingFang TC","Noto Sans TC",sans-serif', TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
  const COL = ['#e8402c', '#2c74e8', '#28a848', '#e8a818', '#8a4ac8', '#e85a9a', '#12a0a8', '#7a5230'], LIGHT = ['#ffd4cc', '#cce0ff', '#ccf0d4', '#fff0c0', '#e6d4ff', '#ffd6e8', '#c8f0f0', '#ecdcc8'];
  let np = 4;   // 這局幾個人（超過 4 個，上方玩家卡排兩排）
  const WD = ['日', '一', '二', '三', '四', '五', '六'];
  let g, W = 0, H = 0, SA = 0, btns = [], view = { x: 0, y: 0 }, fig = [], hop = null, pops = [], banner = null, modal = null, wait = 0, speed = 1, menu = null, sheet = null, lastCur = -1, saveT = 0, diceT = 0, pan = { x: 0, y: 0 }, drag = null, world = false, meets = [];
  const P = (c, f, w = 0, s = '#2a1a10') => { g.beginPath(); f(); if (c) { g.fillStyle = c; g.fill() } if (w) { g.strokeStyle = s; g.lineWidth = w; g.lineJoin = 'round'; g.stroke() } };
  const rr = (c, x, y, w, h, r = 6, o = 0, s) => P(c, () => g.roundRect(x, y, w, h, r), o, s);
  const el = (x, y, a, b, c, o = 0, s) => P(c, () => g.ellipse(x, y, a, b, 0, 0, TAU), o, s);
  const poly = (c, p, o = 0, s) => P(c, () => { for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); g.closePath() }, o, s);
  const T = (t, x, y, z, c, al = 'center', wt = 700, o = 0, oc = '#fff') => { g.font = `${wt} ${z}px ${F}`; g.textAlign = al; g.textBaseline = 'middle'; if (o) { g.lineWidth = o; g.strokeStyle = oc; g.lineJoin = 'round'; g.strokeText(t, x, y) } g.fillStyle = c; g.fillText(t, x, y) };
  const money = v => v.toLocaleString() + ' 元', short = v => v >= 1e4 ? (v / 1e4).toFixed(v >= 1e5 ? 0 : 1) + ' 萬' : v.toLocaleString();
  const hash = (a, b) => { const q = sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q) };
  const btn = (x, y, w, h, label, f, o = {}) => { const on = !o.off; rr(on ? (o.c || '#fff4d8') : '#b8b0a0', x, y, w, h, 10, 3, '#5a3010'); if (on) rr('rgba(255,255,255,.5)', x + 4, y + 3, w - 8, h * .3, 6); T(label, x + w / 2, y + h / 2 + (o.sub ? -7 : 1), o.z || Math.min(20, h * .42), on ? '#3a1a08' : '#6a6050', 'center', 900); if (o.sub) T(o.sub, x + w / 2, y + h / 2 + 12, 12, '#6a4020', 'center', 700); if (on) btns.push({ x, y, w, h, f }) };

  // ===== 地圖幾何 =====（換地圖後呼叫 geo() 重算；座標本身在 maps.js 的 E.use）
  let cx0, cy0, PLOT, roadSet, ISLAND;
  function geo() {
    cx0 = E.POS.reduce((a, p) => a + p[0], 0) / E.POS.length; cy0 = E.POS.reduce((a, p) => a + p[1], 0) / E.POS.length;
    PLOT = ES.PLOT; roadSet = new Set(E.POS.map(p => p + ''));
    // 陸地：每一列把路線左右各多鋪 2 格草地
    ISLAND = []; const ys = E.POS.map(p => p[1]), y0 = Math.min(...ys) - 2, y1 = Math.max(...ys) + 2; for (let y = y0; y <= y1; y++) { const xs = E.POS.filter(p => Math.abs(p[1] - y) <= 1).map(p => p[0]); if (!xs.length) continue; for (let x = Math.min(...xs) - 2; x <= Math.max(...xs) + 2; x++) ISLAND.push([x, y]) }
  }
  geo();
  let TW = 64, TH = 32;
  const iso = (x, y) => [(x - y) * TW / 2, (x + y) * TH / 2];
  const scr = (x, y) => { const [a, b] = iso(x, y); return [a - view.x + L.mx + L.mw / 2, b - view.y + L.my + L.mh / 2] };
  const dia = (x, y, c, o, s, k = 1) => { const [a, b] = scr(x, y), w = TW / 2 * k, h = TH / 2 * k; poly(c, [a, b - h, a + w, b, a, b + h, a - w, b], o, s) };
  let L = {};
  function layout() {
    const land = W > H * 1.15; TW = Math.max(64, Math.min(96, Math.min(W, H) / 4.3)); TH = TW / 2;
    if (land) { const pw = Math.min(300, W * .36); L = { land, mx: 0, my: 0, mw: W - pw, mh: H, px: W - pw, pw } }
    else { const top = SA + (np > 4 ? 180 : 126); L = { land, mx: 0, my: top, mw: W, mh: H - top - 212, px: 0, pw: W } }
  }

  // ===== 角色（原創）：小方塊身體＋大頭 =====
  function avatar(p, x, y, r) {
    el(x, y, r, r, LIGHT[p], 2, COL[p]); g.save(); g.beginPath(); g.arc(x, y, r - 1, 0, TAU); g.clip();
    const sk = '#ffd8b4', k = r / 20, face = p % 4; el(x, y + 4 * k, 12 * k, 12 * k, sk);
    if (face === 0) { P('#f0c020', () => { g.arc(x, y - 1 * k, 13 * k, Math.PI, 0); g.closePath() }, 1.5); rr('#f0c020', x - 2 * k, y - 2 * k, 18 * k, 4 * k, 2) }
    else if (face === 1) { P('#e8e8e8', () => { g.ellipse(x, y - 6 * k, 13 * k, 6 * k, 0, Math.PI, 0) }); rr('#8a5a30', x - 14 * k, y - 10 * k, 28 * k, 4 * k, 2); el(x, y + 12 * k, 7 * k, 3 * k, '#e8e8e8') }
    else if (face === 2) { P('#2a1a1a', () => { g.ellipse(x, y - 2 * k, 14 * k, 12 * k, 0, Math.PI * .95, Math.PI * 2.05) }); el(x - 13 * k, y + 6 * k, 5 * k, 9 * k, '#2a1a1a'); el(x + 13 * k, y + 6 * k, 5 * k, 9 * k, '#2a1a1a'); el(x + 9 * k, y - 9 * k, 4 * k, 4 * k, '#ff5a8a') }
    else { rr('#2a2a3a', x - 11 * k, y - 16 * k, 22 * k, 10 * k, 3); rr('#2a2a3a', x - 15 * k, y - 7 * k, 30 * k, 3 * k, 1); P(null, () => { g.moveTo(x - 6 * k, y + 10 * k); g.quadraticCurveTo(x, y + 13 * k, x + 6 * k, y + 10 * k) }, 1.5) }
    for (const d of [-5, 5]) el(x + d * k, y + 3 * k, 1.8 * k, 2.4 * k, '#2a1a10'); el(x - 8 * k, y + 8 * k, 2.4 * k, 1.5 * k, 'rgba(255,90,90,.45)'); el(x + 8 * k, y + 8 * k, 2.4 * k, 1.5 * k, 'rgba(255,90,90,.45)');
    g.restore();
  }
  function walker(p, x, y, k, t, moving) {
    const b = moving ? Math.abs(sin(t * 14)) * 5 * k : 0; el(x, y, 13 * k, 6 * k, 'rgba(0,0,0,.25)');
    rr(COL[p], x - 8 * k, y - 26 * k - b, 16 * k, 20 * k, 5 * k, 2, '#3a1a08'); for (const d of [-4, 4]) rr('#3a3040', x + d * k - 2.5 * k, y - 8 * k - b + (moving ? sin(t * 14 + d) * 2 : 0), 5 * k, 8 * k, 2);
    avatar(p, x, y - 38 * k - b, 15 * k);
  }
  function house(x, y, lv, c, k) {
    if (!lv) return; const w = 15 * k, h = (lv <= 2 ? 10 + lv * 6 : lv === 5 ? 44 : 14 + lv * 8) * k, top = y - h;
    poly(lv === 5 ? '#c8d4e8' : '#f4e8d0', [x - w, y - w * .5, x, y, x, top + w * .5, x - w, top], 1.2, '#5a3a20'); poly(lv === 5 ? '#9aacc8' : '#e0ccb0', [x, y, x + w, y - w * .5, x + w, top, x, top + w * .5], 1.2, '#5a3a20');
    if (lv === 5) { poly('#e8eef8', [x - w, top, x, top - w * .5, x + w, top, x, top + w * .5], 1.2, '#5a3a20'); for (let i = 1; i < 6; i++) { g.fillStyle = 'rgba(40,70,120,.5)'; g.fillRect(x - w * .8, top + i * h / 6.5, w * .6, 2.5 * k); g.fillRect(x + w * .2, top + i * h / 6.5 - w * .2, w * .6, 2.5 * k) } }
    else { poly(c, [x - w - 2, top, x, top - w * .9 - (lv > 2 ? 4 * k : 0), x + w + 2, top, x, top + w * .5 + 2], 1.2, '#5a2a10'); g.fillStyle = 'rgba(80,140,200,.8)'; g.fillRect(x - w * .6, top + w * .7, w * .35, w * .4); g.fillRect(x + w * .3, top + w * .5, w * .35, w * .4) }
    for (let i = 0; i < lv; i++) el(x - w + 4 * k + i * 5 * k, y + 5 * k, 2 * k, 2 * k, '#ffd23a', .8, '#8a5a10');
  }
  const ICON = { build: ['建', '#8a6a40'], start: ['起', '#ff8a2a'], bank: ['$', '#2aa858'], fate: ['?', '#c84ae0'], news: ['報', '#2a90e8'], shop: ['店', '#e84a8a'], point: ['點', '#f0b820'], game: ['套', '#7a4ac8'], temple: ['廟', '#c8302a'], jail: ['警', '#3a4a7a'], clinic: ['醫', '#e0402c'] };
  function token(i, x, y, t) {
    const ty = E.TILES[i][0], ic = ICON[ty]; if (!ic) return; const k = TW / 64;
    el(x, y + 2 * k, 22 * k, 11 * k, 'rgba(0,0,0,.2)'); el(x, y - 4 * k, 22 * k, 11 * k, ic[1], 2.5, '#fff'); el(x, y - 6 * k, 15 * k, 7 * k, 'rgba(255,255,255,.25)');
    T(ty === 'start' ? '起點' : ic[0], x, y - 4 * k, (ty === 'start' ? 12 : 15) * k, '#fff', 'center', 900, 3 * k, 'rgba(0,0,0,.35)');
  }

  // ===== 地圖 =====
  // 3D（map3d.js）準備好就畫 3D：主畫布這一塊挖空透出底下的 WebGL，地名、神明、飄字仍畫在這裡
  // 同一格的人左右排開（螢幕水平方向＝地圖的 x+、y−）
  let spread = [[0, 0], [0, 0], [0, 0], [0, 0]];
  function offsets(s) {
    const at = s.pl.map((p, i) => fig[i] || { x: E.POS[p.pos][0], y: E.POS[p.pos][1] });
    s.pl.forEach((p, i) => {
      const same = s.pl.map((q, j) => j).filter(j => s.pl[j].alive && Math.abs(at[j].x - at[i].x) < .5 && Math.abs(at[j].y - at[i].y) < .5), n = Math.max(0, same.indexOf(i)), row = n >> 2, inRow = Math.min(4, same.length - row * 4);
      const k = same.length > 1 ? (n % 4 - (inRow - 1) / 2) * .36 : 0, v = same.length > 4 ? (row - .5) * .42 : 0, o = spread[i] || (spread[i] = [0, 0]);   // k＝左右、v＝前後兩列
      spread[i] = [o[0] + (k + v - o[0]) * .15, o[1] + (v - k - o[1]) * .15];
    });
    return spread;
  }
  function draw3D(s, t) {
    const D = window.ES3D; if (!D || !D.ready) return false;
    const pos = s.pl.map((p, i) => fig[i] || { x: E.POS[p.pos][0], y: E.POS[p.pos][1] }), off = offsets(s), f = s === demo ? { x: E.POS[(t * 1.2 | 0) % E.POS.length][0], y: E.POS[(t * 1.2 | 0) % E.POS.length][1] } : { x: pos[s.cur].x + pan.x, y: pos[s.cur].y + pan.y };
    D.render({ E: ES, island: ISLAND, s, rect: { x: L.mx, y: L.my, w: L.mw, h: L.mh }, focus: f, me: ME, pl: s.pl.map((p, i) => { const mv = !!hop && hop.p === i && s !== demo; return { god: s !== demo && p.god, off: off[i], x: pos[i].x, y: pos[i].y, alive: p.alive && s !== demo, moving: mv, dx: mv ? hop.b[0] - hop.a[0] : 0, dy: mv ? hop.b[1] - hop.a[1] : 0 } }) });
    g.clearRect(L.mx, L.my, L.mw, L.mh); g.save(); g.beginPath(); g.rect(L.mx, L.my, L.mw, L.mh); g.clip();
    const seen = (a, b) => a > L.mx - 40 && a < L.mx + L.mw + 40 && b > L.my - 40 && b < L.my + L.mh + 40;
    E.TILES.forEach((tile, i) => { if (tile[0] !== 'land') return; const T0 = s.tiles[i], [px, py] = PLOT[i], [a, b] = D.at(px, py, .1); if (seen(a, b)) plotCard(s, i, a, b) });
    (s.drops || []).forEach(d => { const [a, b] = D.at(E.POS[d.i][0], E.POS[d.i][1], .45 + sin(t * 3 + d.i) * .08); if (seen(a, b)) dropIcon(a, b) });
    s.gods.forEach(G => { if (G.i < 0) return; const [a, b] = D.at(E.POS[G.i][0], E.POS[G.i][1], 1.25 + sin(t * 3) * .07), good = E.GODS[G.k][1]; if (!seen(a, b)) return; el(a, b, 15, 15, good ? '#ffe07a' : '#a8a0b8', 2, good ? '#c88a10' : '#5a5070'); T(E.GODS[G.k][0][0], a, b, 15, good ? '#b01010' : '#3a3050', 'center', 900); T(E.GODS[G.k][0], a, b - 23, 11, '#fff', 'center', 900, 3, 'rgba(0,0,0,.6)') });
    if (s !== demo) nameTags(s, t, (i, h) => D.at(pos[i].x, pos[i].y, h), pos);
    drawMeets((x, y) => D.at(x, y, .4));
    for (const q of pops) { const [a, b] = D.at(q.x, q.y, .9); g.globalAlpha = Math.min(1, q.t * 2); T(q.s, a, b - (1.4 - q.t) * 40, 19, q.c, 'center', 900, 4); g.globalAlpha = 1 }
    g.restore(); return true;
  }
  // 路段顏色與地名小圖示：空地不再只有名字
  const DIST = ['#e8574a', '#f08a2e', '#d9a400', '#7cab2a', '#2fa36b', '#17a3a3', '#2f8fd8', '#4a6fd8', '#7a5fd0', '#a855c0', '#d0508a', '#a8713c', '#6b7f8f'];
  const EMO = [[/夜市|小吃|饒河|寧夏|華西|臨江|樂華|湳雅|三和|花園|六合|逢甲|忠孝/, 'food'], [/廟|宮|寺|祠|巖|壇/, 'temple'], [/港|漁|碼頭|渡船|海|灣|沙|左岸/, 'anchor'], [/機場/, 'plane'], [/車站|高鐵|捷運/, 'train'], [/山|坪|嶺|岳|峰|崙|坑/, 'mountain'], [/湖|潭|溪|河|水|泉/, 'water'], [/老街|街|大稻埕|府中/, 'lantern'], [/公園|森林|農場|竹|花|樹/, 'tree'], [/博物|美術|紀念|故宮|館|堂|府/, 'museum'], [/大學|研究|科|園區|軟體/, 'lab'], [/燈塔/, 'tower'], [/101|新板|副都|特區|中心/, 'city']];
  const emo = n => (EMO.find(e => e[0].test(n)) || [0, 'home'])[1];
  const ic = (n, x, y, z) => ESIcon.draw(g, n, x, y, z);
  const distOf = i => Object.keys(E.GROUP).indexOf(E.TILES[i][2]) % DIST.length;
  function plotCard(s, i, a, b) {
    const T0 = s.tiles[i], o = T0.o, name = E.TILES[i][1], c = DIST[distOf(i)];
    if (T0.lv) { // 蓋了房子：房子下面一條小牌（地名＋過路費），樓層用點
      g.font = `900 10px ${F}`; const w = Math.max(40, g.measureText(name).width + 12); rr('#fffaf0', a - w / 2, b + 9, w, 25, 6, 2, COL[o] || '#8a6a40'); T(name, a, b + 16, 10, '#3a1a08', 'center', 900); if (E.big(s, i)) ic(E.big(s, i), a - w / 2, b + 9, 15); T(short(E.toll(s, i)), a, b + 27, 9.5, '#b0281c', 'center', 900);
      for (let n = 0; n < T0.lv; n++) el(a - (T0.lv - 1) * 3.5 + n * 7, b + 38, 3, 3, '#ffd23a', 1, '#6a4008'); return }
    if (o < 0) { g.font = `900 10px ${F}`; const w = Math.max(38, g.measureText(name).width + 10); rr('rgba(255,250,240,.94)', a - w / 2, b - 4, w, 26, 6, 1.5, c); T(name, a, b + 4, 10, '#3a1a08', 'center', 900); T('$' + short(E.price(s, i)), a, b + 15, 9.5, '#8a5a10', 'center', 900); return }
    g.font = `900 11px ${F}`; const w = Math.max(46, g.measureText(name).width + 12), y = b - 20;
    rr('rgba(0,0,0,.18)', a - w / 2 + 2, y + 3, w, 44, 7); rr(o >= 0 ? LIGHT[o] : '#fffaf0', a - w / 2, y, w, 44, 7, o >= 0 ? 2.5 : 1.5, o >= 0 ? COL[o] : c); rr(c, a - w / 2 + 2, y + 2, w - 4, 13, 5);
    T(E.GROUP[E.TILES[i][2]][0], a, y + 9, 9, '#fff', 'center', 900); ic(E.big(s, i) || emo(name), a, y - 7, 18); T(name, a, y + 24, 11, '#3a1a08', 'center', 900); T(o < 0 ? '$' + short(E.price(s, i)) : '過路 ' + short(E.toll(s, i)), a, y + 36, 10, o < 0 ? '#8a5a10' : '#b0281c', 'center', 900);
  }
  function dropIcon(a, b) { g.save(); g.translate(a, b); g.rotate(-.18); rr('#7a4ac8', -10, -14, 20, 28, 4, 2, '#fff'); T('卡', 0, 1, 12, '#fff', 'center', 900); g.restore() }
  // 每個人頭上掛名牌；同一格的人往上疊
  function nameTags(s, t, at, pos) {
    const stack = {};
    s.pl.map((p, i) => i).filter(i => s.pl[i].alive).sort((a, b) => (a === s.cur) - (b === s.cur)).forEach(i => {
      const k = Math.round(pos[i].x) + ',' + Math.round(pos[i].y), n = stack[k] = (stack[k] || 0) + 1, [a, b0] = at(i, 1.05), b = b0 - (n - 1) * 17, on = i === s.cur && !s.over, name = s.pl[i].n;
      g.font = `900 11px ${F}`; const w = g.measureText(name).width + 12; rr(COL[i], a - w / 2, b - 16, w, 16, 8, on ? 2.5 : 1, '#fff'); T(name, a, b - 7.5, 11, '#fff', 'center', 900);
      if (on) { const y = b - 28 + sin(t * 5) * 3; poly('#ffd23a', [a - 7, y - 3, a + 7, y - 3, a, y + 7], 2, '#5a3010') } });
  }
  // 全境圖：整張地圖俯視，看誰占了哪裡、人在哪
  function drawWorld(s) {
    rr('#235a86', L.mx, L.my, L.mw, L.mh, 0); const xs = E.POS.map(p => p[0]), ys = E.POS.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), nx = Math.max(...xs) - x0 + 1, ny = Math.max(...ys) - y0 + 1, k = Math.min((L.mw - 20) / nx, (L.mh - 56) / ny), ox = L.mx + (L.mw - nx * k) / 2, oy = L.my + 28 + (L.mh - 56 - ny * k) / 2;
    E.TILES.forEach((tile, i) => { const [x, y] = E.POS[i], T0 = s.tiles[i], a = ox + (x - x0) * k, b = oy + (y - y0) * k; rr(tile[0] === 'land' ? (T0.o >= 0 ? COL[T0.o] : '#f4ead4') : '#9adf7a', a + .5, b + .5, k - 1, k - 1, 2); if (tile[0] === 'land') { g.fillStyle = DIST[distOf(i)]; g.fillRect(a + .5, b + .5, k - 1, Math.max(2, k * .22)); if (T0.lv && k > 9) T(T0.lv, a + k / 2, b + k * .62, k * .6, '#fff', 'center', 900) } });
    const seen = {}; E.TILES.forEach((tile, i) => { if (tile[0] === 'land' && !seen[tile[2]]) seen[tile[2]] = []; if (tile[0] === 'land') seen[tile[2]].push(E.POS[i]) });
    Object.keys(seen).forEach((gid, n) => { const m = seen[gid][seen[gid].length >> 1], cx = xs.reduce((a, v) => a + v, 0) / xs.length, a = ox + (m[0] - x0 + .5) * k + (m[0] > cx ? -1 : 1) * (k * .5 + 14), b = oy + (m[1] - y0 + .5) * k; T(E.GROUP[gid][0], a, b, 11, '#fff', 'center', 900, 3, DIST[n % DIST.length]) });
    const stack = {}; s.pl.forEach((p, i) => { if (!p.alive) return; const [x, y] = E.POS[p.pos], n = stack[p.pos] = (stack[p.pos] || 0) + 1, a = ox + (x - x0 + .5) * k, b = oy + (y - y0 + .5) * k; el(a, b, 7, 7, COL[i], 2, '#fff'); g.font = `900 11px ${F}`; const w = g.measureText(p.n).width + 10; rr(COL[i], a - w / 2, b - 10 - n * 16, w, 15, 7, 1.5, '#fff'); T(p.n, a, b - 2.5 - n * 16, 11, '#fff', 'center', 900) });
    T('全境圖（點一下關閉）', L.mx + L.mw / 2, L.my + L.mh - 13, 14, '#fff', 'center', 900);
  }
  // 地圖右上角的兩顆小鈕
  function mapButtons() {
    const x = L.mx + L.mw - 66; btn(x, L.my + 8, 58, 38, world ? '關閉' : '全境', () => { world = !world }, { z: 15 });
    if (!world && (pan.x || pan.y)) btn(x - 6, L.my + 52, 64, 38, '回到人', () => { pan = { x: 0, y: 0 } }, { z: 14, c: '#ffd23a' });
  }
  function drawMap(s, t) {
    if (draw3D(s, t)) return;
    g.save(); g.beginPath(); g.rect(L.mx, L.my, L.mw, L.mh); g.clip();
    const sea = g.createLinearGradient(0, L.my, 0, L.my + L.mh); const inland = ES.map === 'taipei'; sea.addColorStop(0, inland ? '#4a8a3a' : '#2a8ad8'); sea.addColorStop(1, inland ? '#356a2c' : '#1c64b0'); g.fillStyle = sea; g.fillRect(L.mx, L.my, L.mw, L.mh);
    if (!inland) for (let i = 0; i < 18; i++) { const [a, b] = scr(hash(i, 1) * 40 - 12, hash(i, 2) * 60 - 12); T('～', a + sin(t + i) * 4, b, 16, 'rgba(255,255,255,.35)') }
    for (const [x, y] of ISLAND) { dia(x, y, '#e8d8a0', 0, 0, 1.12) } for (const [x, y] of ISLAND) dia(x, y, hash(x, y) > .5 ? '#7cc850' : '#72be48');
    // 中央山脈：島中間一排小山（台灣味）
    const items = [];
    for (const [x, y] of ISLAND) { if (roadSet.has(x + ',' + y) || PLOT.some(p => p && p[0] === x && p[1] === y)) continue; const hh = hash(x * 3, y * 7); if (ES.map === 'tw' && Math.abs(x - (cx0 + (y - cy0) * -.15)) < 1.2 && hh > .3) items.push({ d: x + y, f: () => { const [a, b] = scr(x, y), k = TW / 64; poly('#5a9a48', [a - 24 * k, b + 6 * k, a, b - 34 * k - hh * 20 * k, a + 24 * k, b + 6 * k], 1.5, '#3a6a30'); poly('#f4f8f0', [a - 6 * k, b - 24 * k - hh * 15 * k, a, b - 34 * k - hh * 20 * k, a + 6 * k, b - 24 * k - hh * 15 * k], 0) } }); else if (hh > .72) items.push({ d: x + y, f: () => { const [a, b] = scr(x, y), k = TW / 64; g.fillStyle = '#7a5030'; g.fillRect(a - 2 * k, b - 12 * k, 4 * k, 12 * k); el(a, b - 18 * k, 10 * k, 11 * k, '#3a9a3a', 1.2, '#2a6a2a') } }) }
    E.POS.forEach(([x, y], i) => {
      items.push({ d: x + y - .01, f: () => { dia(x, y, '#9a9aa4', 1.5, '#6a6a78'); dia(x, y, '#b4b4bc', 0, 0, .82); const [a, b] = scr(x, y); if (E.TILES[i][0] === 'land') { const T0 = s.tiles[i]; dia(x, y, T0.o >= 0 ? COL[T0.o] : '#d8d0b8', 0, 0, .28) } token(i, a, b, t); if (s.blocks.includes(i)) { const k = TW / 64; rr('#ff8a1a', a - 14 * k, b - 16 * k, 28 * k, 9 * k, 2, 1.5, '#5a2a08'); for (let j = 0; j < 3; j++) { g.fillStyle = '#fff'; g.fillRect(a - 12 * k + j * 9 * k, b - 15 * k, 4 * k, 7 * k) } } } });
      if (E.TILES[i][0] === 'land') { const [px, py] = PLOT[i]; items.push({ d: px + py, f: () => { const T0 = s.tiles[i], o = T0.o; dia(px, py, o >= 0 ? LIGHT[o] : '#e8dcb8', 3, o >= 0 ? COL[o] : 'rgba(120,90,40,.5)', .86); const [a, b] = scr(px, py); if (!T0.lv) { const k = TW / 64; T(E.TILES[i][1], a, b - 2 * k, 10 * k, '#5a3a18', 'center', 700, 2.5, 'rgba(255,255,255,.8)'); if (o < 0) T(short(E.price(s, i)), a, b + 9 * k, 9 * k, '#8a5a20', 'center', 700) } house(a, b + 4, T0.lv, o >= 0 ? COL[o] : '#a8a8a8', TW / 64) } }) }
    });
    s.gods.forEach(G => { if (G.i < 0) return; const [x, y] = E.POS[G.i]; items.push({ d: x + y + .3, f: () => { const [a, b] = scr(x, y), k = TW / 64, good = E.GODS[G.k][1], fl = sin(t * 3) * 3 * k; el(a, b - 2, 12 * k, 5 * k, 'rgba(0,0,0,.2)'); el(a, b - 30 * k + fl, 15 * k, 15 * k, good ? '#ffe07a' : '#a8a0b8', 2, good ? '#c88a10' : '#5a5070'); T(E.GODS[G.k][0][0], a, b - 30 * k + fl, 15 * k, good ? '#b01010' : '#3a3050', 'center', 900); T(E.GODS[G.k][0], a, b - 52 * k + fl, 11 * k, '#fff', 'center', 900, 3, 'rgba(0,0,0,.5)') } }) });
    s.pl.forEach((p, i) => { if (!p.alive) return; const f = fig[i] || (fig[i] = { x: E.POS[p.pos][0], y: E.POS[p.pos][1] }); const off = offsets(s)[i]; items.push({ d: f.x + f.y + .5, f: () => { const mv = hop && hop.p === i; const [a, b] = scr(f.x + off[0], f.y + off[1]); walker(i, a, b - (mv ? sin(hop.u * Math.PI) * 14 : 0), TW / 64 * .95, t, mv); if (i === s.cur && !s.over) poly('#fff', [a - 6, b - TW * .95 - 8, a + 6, b - TW * .95 - 8, a, b - TW * .95], 1.5, COL[i]) } }) });
    items.sort((a, b) => a.d - b.d).forEach(o => o.f());
    if (s !== demo) { (s.drops || []).forEach(d => dropIcon(...((p => [p[0], p[1] - 14])(scr(E.POS[d.i][0], E.POS[d.i][1]))))); const pos = s.pl.map((p, i) => fig[i] || { x: E.POS[p.pos][0], y: E.POS[p.pos][1] }); nameTags(s, t, i => { const [a, b] = scr(pos[i].x, pos[i].y); return [a, b - TW * .75] }, pos) }
    drawMeets(scr);
    for (const q of pops) { const [a, b] = scr(q.x, q.y); g.globalAlpha = Math.min(1, q.t * 2); T(q.s, a, b - 60 - (1.4 - q.t) * 40, 18, q.c, 'center', 900, 4); g.globalAlpha = 1 }
    g.restore();
  }
  function minimap(s, x, y, w, h) {
    rr('rgba(20,60,120,.85)', x, y, w, h, 6, 2, '#fff'); const xs = E.POS.map(p => p[0]), ys = E.POS.map(p => p[1]), k = Math.min((w - 12) / (Math.max(...xs) - Math.min(...xs) + 1), (h - 12) / (Math.max(...ys) - Math.min(...ys) + 1)), ox = x + w / 2 - (Math.max(...xs) + Math.min(...xs) + 1) * k / 2, oy = y + h / 2 - (Math.max(...ys) + Math.min(...ys) + 1) * k / 2;
    E.POS.forEach(([a, b], i) => { const T0 = s.tiles[i]; g.fillStyle = T0 && T0.o >= 0 ? COL[T0.o] : E.TILES[i][0] === 'land' ? '#e8e0c8' : '#9adf7a'; g.fillRect(ox + a * k, oy + b * k, k - 1, k - 1) });
    s.pl.forEach((p, i) => { if (!p.alive) return; const f = fig[i] || { x: E.POS[p.pos][0], y: E.POS[p.pos][1] }; el(ox + (f.x + .5) * k, oy + (f.y + .5) * k, k * .7 + 1, k * .7 + 1, COL[i], 1.2, '#fff') });
  }
  // 日期列（放在暫停鈕左邊，不蓋地圖）
  function calendar(s, x, y, w) {
    const d = new Date(2026, 0, 1 + s.day); rr('#fffaf0', x, y, w, 44, 7, 2, '#8a5a20'); rr('#e83a2a', x, y, 58, 44, 7);
    T(`${d.getMonth() + 1}/${d.getDate()}`, x + 29, y + 16, 17, '#fff', 'center', 900); T(`星期${WD[d.getDay()]}`, x + 29, y + 33, 11, '#fff', 'center', 700);
    fit(s.mode ? `第 ${Math.min(s.round, s.mode)}／${s.mode} 天` : `第 ${s.round} 天`, x + 66, y + 14, 15, '#3a1a08', w - 72);
    fit(`物價 ${s.idx.toFixed(1)}　點數 ${s.pl[ME].pts}`, x + 66, y + 32, 12, '#8a3a20', w - 72);
  }
  const fit = (t, x, y, z, c, max, al = 'left') => { g.font = `900 ${z}px ${F}`; while (z > 9 && g.measureText(t).width > max) g.font = `900 ${--z}px ${F}`; T(t, x, y, z, c, al, 900) };
  const godDot = (p, x, y) => { const gd = E.GODS[p.god]; el(x, y, 8, 8, gd[1] ? '#ffe07a' : '#b0a8c0', 1, '#6a4a10'); T(gd[0][0], x, y, 10, gd[1] ? '#b01010' : '#3a3050', 'center', 900) };
  // 一個人的資產卡：上面是自己的顏色和名字、中間頭像＋總資產、下面現金／存款，底下一條跟首富比的長條
  // 一張卡四樣：名次＋總資產、現金（買地只收現金）、狀態（派出所／醫院／神明剩幾天）、手牌數
  function card4(s, i, x, y, w, h) {
    const p = s.pl[i], on = i === s.cur && !s.over, all = s.pl.map((q, j) => E.assets(s, j)), rank = 1 + all.filter(v => v > all[i]).length;
    if (on) rr('rgba(255,210,58,.9)', x - 3, y - 3, w + 6, h + 6, 11);
    rr(p.alive ? (on ? '#fffbe8' : '#f4ead4') : '#9a9488', x, y, w, h, 9, 1.5, '#5a3010'); rr(p.alive ? COL[i] : '#6a6460', x + 1, y + 1, w - 2, 18, 8);
    fit((p.alive ? (rank === 1 && all.filter(v => v === all[i]).length === 1 ? '' : rank + ' ') : '') + p.n, x + w / 2, y + 10.5, 11.5, '#fff', w - 8, 'center');
    if (p.alive && rank === 1 && all.filter(v => v === all[i]).length === 1) ic('crown', x + 11, y + 10, 14);
    const D = window.ES3D, face = D && D.ready && D.portrait(i, i === ME), r = h >= 60 ? 22 : 18, px = x + 2, py = y + 20;
    if (face) g.drawImage(face, px, py, r, r); else avatar(i, px + r / 2, py + r / 2, r / 2 - 2);
    if (!p.alive) { T(p.out ? '沒參加' : '破產', x + (w + r) / 2, py + r / 2, 14, '#8a1a10', 'center', 900); return }
    fit(short(all[i]), x + r + 3, py + r / 2, 16, '#3a1a08', w - r - 5);
    const st = p.skip > 0 ? [p.at === 'jail' ? 'police' : p.at ? 'hospital' : 'sleep', `${p.skip}天`, p.at ? '#b0281c' : '#6a5a4a'] : p.god ? [null, `${E.GODS[p.god][0][0]}${p.gd}天`, E.GODS[p.god][1] ? '#b07a10' : '#6a3a8a'] : null;
    const yy = y + h - 9, cw = p.items.length ? 17 : 0;
    ic('cash', x + 9, yy, 13); fit(short(p.cash), x + 17, yy, 11, '#2a7a3a', w - 20 - (st ? 34 : 0) - (st ? 0 : cw));
    if (st) { const sw = st[0] ? 35 : 29; rr(st[2], x + w - sw - 3, yy - 7.5, sw, 15, 4); if (st[0]) ic(st[0], x + w - sw + 4, yy, 12); fit(st[1], x + w - (st[0] ? 13 : 17.5), yy + .5, 10, '#fff', st[0] ? 21 : 27, 'center') }
    if (cw) { const cx = x + w - 18, cy = st ? py + 1 : yy - 6.5; rr('#7a4ac8', cx, cy, 15, 13, 3); T(p.items.length, cx + 7.5, cy + 7, 9.5, '#fff', 'center', 900) }
  }

  // 銀行：拉桿決定身上要留多少現金，往右＝多領、往左＝多存
  let slider = null, sliding = false, bankCash = 0, bankKey = '';
  function bankPanel(s, bx, bw, by, bh) {
    const me = s.pl[ME], total = me.cash + me.bank, key = s.day + ':' + s.cur + ':' + me.pos + ':' + me.cash;
    if (key !== bankKey) { bankKey = key; bankCash = me.cash }
    const d = bankCash - me.cash, y = by - bh - 8 - 128;
    rr('rgba(255,250,236,.97)', bx, y, bw, 128, 10, 2, '#8a5a20');
    fit('銀行　買地收現金，過路費先扣存款', bx + bw / 2, y + 18, 13.5, '#3a1a08', bw - 16, 'center');
    fit(`現金 ${short(bankCash)}`, bx + bw * .73, y + 46, 20, '#b06a10', bw * .46, 'center'); fit(`存款 ${short(total - bankCash)}`, bx + bw * .27, y + 46, 20, '#2a7a3a', bw * .46, 'center');
    const tx = bx + 22, tw = bw - 44, ty = y + 88, k = total ? bankCash / total : 0;
    rr('#2aa858', tx, ty - 7, tw, 14, 7); if (k > 0) rr('#f0a020', tx, ty - 7, Math.max(14, tw * k), 14, 7); el(tx + tw * k, ty, 17, 17, '#fffaf0', 4, '#8a4a10');
    T('← 多存', tx, y + 116, 12, '#2a7a3a', 'left', 900); T('多領 →', tx + tw, y + 116, 12, '#b06a10', 'right', 900);
    slider = { x: tx, w: tw, y: ty - 26, h: 52, total };
    const hw = (bw - 8) / 2, done = () => { E.answer(s, d > 0 ? { wd: d } : d < 0 ? { dep: -d } : null); J.tone(520, .06, 'square', .06) };
    btn(bx, by - bh - 8, hw, bh, '全部存', () => { bankCash = 0 }, { z: 17 }); btn(bx + hw + 8, by - bh - 8, hw, bh, '全部領', () => { bankCash = total }, { z: 17 });
    btn(bx, by, bw, bh, d > 0 ? `領 ${d.toLocaleString()} 元` : d < 0 ? `存 ${(-d).toLocaleString()} 元` : '不存不領，離開', done, { c: '#ffd23a', z: 18 });
  }
  function slide(x) { const k = Math.max(0, Math.min(1, (x - slider.x) / slider.w)); bankCash = k >= 1 ? slider.total : Math.round(k * slider.total / 100) * 100 }

  // 連線暫停畫面：蓋住整個畫面，只剩這幾顆能按
  function holdScreen(s) {
    btns = []; sheet = null; const w = Math.min(320, W - 32), x = (W - w) / 2, host = !net().guest(), h = host ? 250 : 192, y = (H - h) / 2;
    rr('rgba(20,8,0,.72)', 0, 0, W, H, 0); rr('#fff4dc', x, y, w, h, 14, 4, '#5a3010');
    T('暫停中', x + w / 2, y + 30, 26, '#3a1a08', 'center', 900); fit(`${s.hold}按了暫停`, x + w / 2, y + 58, 14, '#7a4a10', w - 24, 'center');
    btn(x + 16, y + 78, w - 32, 56, '繼續玩', () => net().hold(false), { c: '#ffd23a', z: 24 });
    btn(x + 16, y + 142, w - 32, 40, '回主畫面（之後可回到本局）', () => A.menu(), { z: 14 });
    if (host) btn(x + 16, y + 198, w - 32, 40, '結束這局', () => net().end(), { z: 14, c: '#ffd0c0' });
  }

  // 被挑戰：自己出招（看不到對方選了什麼）
  function replyPanel(s, bx, bw, by, bh) {
    const q = s.q, G = ESDuel.GAMES[q.game], lk = q.lk, list = q.first != null ? G[2] : lk ? (lk.st === 'rps' ? ESDuel.HAND_N : ESDuel.DIR) : ESDuel.REPLY[q.game], cols = Math.min(list.length, list.length === 4 ? 2 : 3), rows = Math.ceil(list.length / cols), w = (bw - (cols - 1) * 8) / cols, y0 = by - (rows - 1) * (bh + 8);
    rr('rgba(255,246,216,.97)', bx, y0 - 66, bw, 58, 10, 2.5, '#e0702a');
    const foe = q.first != null ? q.first : lk ? (lk.p === q.who ? lk.q : lk.p) : s.cur; fit(q.first != null ? `狹路相逢！跟${s.pl[foe].n}比${G[0]}` : lk ? `黑白切第 ${lk.n} 回合・${lk.st === 'rps' ? '猜拳' : lk.pt === q.who ? '你指方向' : '你轉頭'}` : `${s.pl[foe].n}找你玩${G[0]}！`, bx + bw / 2, y0 - 47, 18, '#b0281c', bw - 16, 'center'); fit(`${lk && lk.msg || G[1]}（${Math.max(0, Math.ceil(TURN - used))} 秒）`, bx + bw / 2, y0 - 23, 13, '#5a3a18', bw - 16, 'center');
    list.forEach((label, j) => btn(bx + (j % cols) * (w + 8), y0 + Math.floor(j / cols) * (bh + 8), w, bh, label, () => { E.answer(s, j); J.tone(520, .06, 'square', .06) }, { c: '#ffd23a', z: 17 }));
  }

  // ===== 手牌：卡片直接攤在下面，GO 鈕擲骰子 =====
  const ART = { dice: ['die', '#d8402c'], block: ['block', '#e8801c'], free: ['ticket', '#2a9a5a'], turn: ['turn', '#2a6ad8'], buy: ['house', '#8a4ac8'], avg: ['scales', '#1f8a8a'], wreck: ['boom', '#b0281c'], tax: ['bill', '#6a5a4a'], god: ['incense', '#d89a10'], frame: ['police', '#3a4a7a'], bye: ['wave', '#5a7a2a'] };
  let picked = -1;
  const TURN = 30; let used = 0, turnKey = '';   // 自己回合最多想 30 秒，超過自動擲
  function countdown(s, dt) {
    const mine = s.q && (s.q.k === 'pre' || s.q.k === 'reply') && E.actor(s) === ME && !s.over && !(s.online && net().pending()), key = s.day + ':' + s.cur + ':' + (s.q && s.q.k === 'reply' ? s.q.lk ? s.q.lk.n + s.q.lk.st + (s.q.lk.msg || '') : 'r' : '');
    if (key !== turnKey) { turnKey = key; used = 0 }
    if (!mine || (used += dt) < TURN) return;
    used = 0; sheet = null; picked = -1; E.answer(s, null); fx(s); save(s);
  }
  function useHand(s, c) {
    if (c === 'dice' || c === 'block') sheet = { k: 'pick', c };
    else if (c === 'buy' || c === 'free') banner = { t: '這張會在需要時自己生效', t2: 1.8 };
    else if (!E.useCard(s, c)) banner = { t: '現在用不了這張', t2: 1.4 };
  }
  function recap(s, bx, bw, bottom) {
    if (newsOff || base == null || !news.length) return;
    const lines = news.slice(-5), h = 30 + lines.length * 19, y = bottom - h, d = E.assets(s, ME) - base;
    rr('rgba(255,246,216,.97)', bx, y, bw, h, 10, 2, '#8a4a10');
    fit(`上次擲骰到現在：總資產 ${d >= 0 ? '+' : '−'}${Math.abs(d).toLocaleString()}`, bx + 10, y + 15, 14, d < 0 ? '#b0281c' : '#1f6a3a', bw - 50); T('✕', bx + bw - 16, y + 15, 15, '#7a4a10', 'center', 900);
    lines.forEach((t, i) => fit(t, bx + 10, y + 36 + i * 19, 12.5, '#3a1a08', bw - 20));
    btns.push({ x: bx, y, w: bw, h, f: () => { newsOff = true } });
  }
  function handPanel(s, bx, bw, by, bh) {
    const me = s.pl[ME], n = me.items.length, low = L.land && H < 500, ch = low ? 60 : 66, dh = low ? 56 : 76, dy = H - 12 - dh, sh = low ? 34 : 40, sy = dy - 8 - sh, cy = sy - ch - 8, gap = 6, cw = Math.min(76, (bw - gap * (n - 1)) / Math.max(1, n));
    // 擲骰子是主角：整排大鈕放最下面（放第一顆＝鍵盤空白鍵）；其他三顆縮成上面一排
    btn(bx, dy, bw, dh, '擲骰子', () => { E.answer(s, null); J.tone(520, .06, 'square', .06) }, { c: '#ffd23a', z: 28, sub: `${Math.max(0, Math.ceil(TURN - used))} 秒後自動擲` });
    ic('die', bx + bw / 2 - 82, dy + dh / 2 - 2, 40);
    const sw = (bw - 6) / 2;
    [['地產', () => { sheet = { k: 'mine' } }, { z: 14 }], ['股票', () => { sheet = { k: 'stock' } }, { z: 14 }]].forEach((b, i) => btn(bx + i * (sw + 6), sy, sw, sh, b[0], b[1], b[2]));
    const sel = picked >= 0 && picked < n ? E.CARDS[me.items[picked]] : null, note = sel ? `${sel[1]}：${sel[2]}（再點一次使用）` : banner ? banner.t : '';
    if (note) { const y = (n ? cy - 30 : sy - 30); rr('rgba(255,246,216,.96)', bx, y, bw, 24, 8, 1.5, '#8a4a10'); fit(note, bx + bw / 2, y + 12.5, 12.5, sel ? '#b0281c' : '#3a1a08', bw - 12, 'center') }
    recap(s, bx, bw, (n ? cy : sy) - (note ? 36 : 8));
    for (let i = 0; i < n; i++) {
      const x = bx + i * (cw + gap), c = me.items[i], y = cy - (i === picked ? 6 : 0), [art, col] = ART[c] || ['card', '#6a5a4a'];
      if (i === picked) rr('#ffd23a', x - 3, y - 3, cw + 6, ch + 6, 11);
      rr('#fff6d8', x, y, cw, ch, 9, 2, '#7a4a10'); rr(col, x + 2, y + 2, cw - 4, 18, 7); fit(E.CARDS[c][1], x + cw / 2, y + 11.5, 11.5, '#fff', cw - 6, 'center');
      ic(art, x + cw / 2, y + ch - 22, Math.min(32, cw * .6));
      btns.push({ x, y, w: cw, h: ch, f: () => { if (picked === i) { picked = -1; useHand(s, c) } else picked = i } });
    }
  }

  // ===== 對話與按鈕 =====
  function panel(s, t) {
    btns = []; const me = s.pl[ME], q = s.q, mine = q && E.actor(s) === ME && !modal && !(s.online && net().pending()), land = L.land;
    if ((s.online && sheet && s.cur !== ME) || (q && q.k === 'reply' && q.who === ME)) sheet = null;   // 想太久被代答了
    const bx = land ? L.px + 10 : 12, bw = land ? L.pw - 20 : W - 24, bh = Math.max(48, Math.min(58, H * .085)), by = H - 12 - bh;
    // 訊息格：固定在按鈕正上方（銀行多一排按鈕就往上讓）；買地、加蓋時這格讓給提示
    if (mine && q.k === 'pre' && !sheet && !s.over) return handPanel(s, bx, bw, by, bh);
    picked = -1;
    if (mine && q.k === 'reply') return replyPanel(s, bx, bw, by, bh);
    const asking = mine && (q.k === 'buy' || q.k === 'up'), bank = mine && q.k === 'bank', tall = !land && !bank ? Math.max(68, by - L.my - L.mh - 12) : 68, my = by - 6 - tall - (bank ? bh + 8 : 0);
    slider = null; if (bank && !sheet && !s.over) return bankPanel(s, bx, bw, by, bh); bankKey = '';
    if (!asking && !sheet) { rr('rgba(255,250,236,.97)', bx, my, bw, tall, 8, 2, '#8a5a20');
      { const hide = modal && modal.ph !== 'front', now = hide ? (modal.duel ? '挑戰中…' : `抽到${modal.t}卡…`) : banner ? banner.t : (s.log[s.log.length - 1] || '輪到你了，擲骰子吧'), lines = wrapText(now, bw - 20, 16);
        if (lines.length > 1) lines.slice(0, 2).forEach((l, i) => T(l, bx + 10, my + 22 + i * 24, 16, '#3a1a08', 'left', 900));
        else { const old = !hide && s.log[s.log.length - (s.log[s.log.length - 1] === now ? 2 : 1)]; T(now, bx + 10, my + (old ? 22 : 34), 16, '#3a1a08', 'left', 900); if (old) fit(old, bx + 10, my + 48, 13, '#8a7050', bw - 20) } } }
    const row = (list, y = by) => { const n = list.length, gap = 8, w = (bw - gap * (n - 1)) / n; list.forEach((b, i) => b && btn(bx + i * (w + gap), y, w, bh, b[0], b[1], b[2] || {})) };
    if (s.over) return;
    if (sheet) return drawSheet(s, bx, bw, by, bh);
    if (!mine && s.online) { row([[E.actor(s) === ME ? '移動中' : `等${s.pl[E.actor(s)].n}…`, () => {}]]); return }
    if (!mine) { row([[speed > 1 ? `加速 ×${speed}` : '加速', () => { speed = speed >= 4 ? 1 : speed * 2 }, { c: speed > 1 ? '#ffe07a' : '#fff4d8', sub: s.cur ? `${s.pl[s.cur].n}的回合` : '移動中' }]]); return }
    if (q.k === 'pre') row([['擲骰子', () => { E.answer(s, null); J.tone(520, .06, 'square', .06) }, { c: '#ffd23a', z: 17 }], [`卡片 ${me.items.length}`, () => { sheet = { k: 'cards' } }, { off: !me.items.length }], ['地產', () => { sheet = { k: 'mine' } }], ['股票', () => { sheet = { k: 'stock' } }]]);
    else if (q.k === 'buy') { info(s, q.i, bx, bw, by, false); row([[`買下 ${short(q.c)}`, () => E.answer(s, true), { c: '#ffd23a' }], ['不買', () => E.answer(s, false)]]) }
    else if (q.k === 'up') { info(s, q.i, bx, bw, by, true); row([[`加蓋 ${short(q.c)}`, () => E.answer(s, true), { c: '#ffd23a' }], ['不蓋', () => E.answer(s, false)]]) }
    else if (q.k === 'lap') { sheet = { k: 'lap' } }
    else if (q.k === 'force') row([[`強制購地 ${short(q.c)}`, () => E.answer(s, true), { c: '#ffd23a' }], [`付過路費 ${short(q.f)}`, () => E.answer(s, false)]]);
    else if (q.k === 'shop') sheet = { k: 'shop' };
  }
  // 決定前的資訊卡（蓋住訊息列）：過路費現在→蓋了之後、同縣市誰有地
  function info(s, i, bx, bw, by, up) {
    const gid = E.TILES[i][2], T0 = s.tiles[i], keep = { o: T0.o, lv: T0.lv }, at = lv => { T0.o = 0; T0.lv = lv; const v = E.toll(s, i); T0.o = keep.o; T0.lv = keep.lv; return v };
    const own = [0, 0, 0, 0]; let free = 0, total = 0; E.TILES.forEach((t, j) => { if (t[2] !== gid) return; total++; const o = s.tiles[j].o; if (o < 0) free++; else own[o]++ });
    const y = by - 74; rr('rgba(255,250,236,.98)', bx, y, bw, 68, 8, 2, '#8a5a20');
    const line = (t, yy, z, c) => { let k = z; g.font = `900 ${k}px ${F}`; while (k > 10 && g.measureText(t).width > bw - 16) g.font = `900 ${--k}px ${F}`; T(t, bx + bw / 2, yy, k, c, 'center', 900) };
    line(up ? `${E.TILES[i][1]} ${keep.lv} → ${keep.lv + 1} 層` : `${E.TILES[i][1]}（${E.GROUP[gid][0]}）空地`, y + 14, 15, '#3a1a08');
    line(up ? `過路費 ${short(at(keep.lv))} → ${short(at(keep.lv + 1))}` : `過路費 ${short(at(0))}，蓋 1 層 ${short(at(1))}，3 層 ${short(at(3))}`, y + 34, 14, '#b0281c');
    const who = own.map((n, p) => n ? `${s.pl[p].n} ${n}` : '').filter(Boolean).concat(free ? `空地 ${free}` : []).join('、');
    line(`${E.GROUP[gid][0]} ${total} 塊：${who}（相連的過路費加總）`, y + 54, 12, '#5a3a18');
  }
  function drawSheet(s, bx, bw, by, bh) {
    const me = s.pl[ME], k = sheet.k, sw = L.land ? Math.min(660, W - 24) : W - 16, sx = (W - sw) / 2, ix = sx + 10, iw = sw - 20;
    const close = () => { if (k === 'shop' && s.q && s.q.k === 'shop') E.answer(s, null); sheet = null };
    // 開一張面板：n 格、cols 欄、每格想要的高度 want；回傳第 j 格的位置
    const open = (title, n, cols, want) => { const rows = Math.max(1, Math.ceil(n / cols)), ch = Math.min(want, (H - SA - 60 - 46 - bh - 24) / rows - 8), top = by - 46 - rows * (ch + 8), cw = (iw - 8 * (cols - 1)) / cols;
      rr('rgba(255,248,230,.98)', sx, top, sw, H - top + 20, 14, 3, '#8a5a20'); fit(title, W / 2, top + 22, 17, '#3a1a08', iw, 'center');
      return j => [ix + (j % cols) * (cw + 8), top + 44 + Math.floor(j / cols) * (ch + 8), cw, ch] };
    // 大按鈕格：標題＋兩行小字（不裁字）
    const tile = (r, label, lines, f, off) => { const [x, y, w, h] = r; btn(x, y, w, h, '', f, { off }); const c = off ? '#6a6050' : '#3a1a08', tight = h < 60;
      fit(label, x + w / 2, y + (tight ? 13 : 18), 16, c, w - 10, 'center');
      const room = h - (tight ? 24 : 32), ls = lines.flatMap(t => wrapText(t, w - 14, 12)).slice(0, Math.max(1, Math.floor(room / 14))); ls.forEach((t, i) => T(t, x + w / 2, y + h - 10 - (ls.length - 1 - i) * 14, 12, off ? '#6a6050' : '#6a4020', 'center', 700)) };
    if (k === 'pick') { const n = sheet.c === 'dice' ? [2, 12] : [1, 6], cnt = n[1] - n[0] + 1, at = open(sheet.c === 'dice' ? '要擲出幾點？' : '路障放在前面第幾格？', cnt, L.land ? 6 : Math.min(cnt, 4), 56); for (let v = n[0]; v <= n[1]; v++) btn(...at(v - n[0]), v + '', () => { E.answer(s, { use: sheet.c, arg: v }); sheet = null }, { z: 22 }); btn(ix, by, iw, bh, '取消', () => { sheet = null }, { c: '#ffd23a' }); return }
    if (k === 'lap') {   // 經過起點：挑一塊地加蓋
      const q = s.q; if (!q || q.k !== 'lap') { sheet = null; return }
      const opts = q.o.slice().sort((a, b) => E.price(s, b) - E.price(s, a)).slice(0, 10), at = open(q.d ? '建設公司！半價挑一塊地加蓋' : '經過起點！挑一塊地加蓋', opts.length, L.land ? 4 : 2, 74);
      opts.forEach((i, j) => { const lv = s.tiles[i].lv, now = E.toll(s, i); s.tiles[i].lv++; const nxt = E.toll(s, i); s.tiles[i].lv--;
        tile(at(j), `${E.TILES[i][1]} ${lv}→${Math.min(E.MAXLV, lv + (me.god === 'fu' ? 2 : 1))}層`, [`花 ${short(Math.round(E.upCost(s, i) * (q.d || 1)))}`, `收 ${short(now)}→${short(nxt)}`], () => { E.answer(s, i); sheet = null }) });
      btn(ix, by, iw, bh, '不蓋', () => { E.answer(s, null); sheet = null }, { c: '#ffd23a' }); return;
    }
    if (k === 'stock') {   // 股票：點一支 → 買賣
      const m = E.market(s), h = E.shares(me), pct = i => { const d = Math.round((m.px[i] / m.last[i] - 1) * 100); return d > 0 ? `▲${d}%` : d < 0 ? `▼${-d}%` : '－' };
      if (sheet.i == null) { const at = open(`股市（用存款 ${short(me.bank)}）持股 ${short(E.stockValue(s, ME))}`, 4, 2, 70); E.STOCKS.forEach((n, i) => tile(at(i), n, [`一張 ${short(m.px[i])}　${pct(i)}`, `你有 ${h[i]} 張`], () => { sheet = { k: 'stock', i } })); btn(ix, by, iw, bh, '關閉', () => { sheet = null }, { c: '#ffd23a' }); return }
      const i = sheet.i, have = me.cash + me.bank, at = open(`${E.STOCKS[i]}　${short(m.px[i])}　${pct(i)}（你有 ${h[i]} 張）`, 4, 2, 56);
      [['買 1 張', 1], ['買 5 張', 5], ['賣 1 張', -1], ['全部賣掉', -h[i]]].forEach(([label, n], j) => btn(...at(j), label, () => { E.answer(s, { stock: { k: i, n } }); J.tone(880, .06, 'square', .05) }, { off: n > 0 ? me.bank < m.px[i] * n : !h[i] }));
      btn(ix, by, iw, bh, '返回', () => { sheet = { k: 'stock' } }, { c: '#ffd23a' }); return;
    }
    if (k === 'merge') {   // 合併蓋大樓
      const o = E.mergeOpts(s, ME).slice(0, 4), at = open('合併蓋大樓（相鄰兩塊、都蓋過房子）', o.length * 2, 2, 66);
      o.forEach(([a, b], r) => Object.keys(E.BIG).forEach((id, c) => { const cost = E.mergeCost(s, a, b); tile(at(r * 2 + c), `${E.BIG[id][0]} ${short(cost)}`, [`${E.TILES[a][1]}＋${E.TILES[b][1]}`, E.BIG[id][2]], () => { E.answer(s, { merge: { i: a, kind: id } }); sheet = null }, me.cash < cost) }));
      btn(ix, by, iw, bh, '返回', () => { sheet = { k: 'mine' } }, { c: '#ffd23a' }); return;
    }
    if (k === 'mine') {   // 地產表：四個人各有幾塊地、身價多少、我的地在哪
      const own = j => s.tiles.map((t, i) => i).filter(i => s.tiles[i].o === j), mine = own(ME).sort((a, b) => E.toll(s, b) - E.toll(s, a)), shown = mine.slice(0, L.land ? 8 : 10);
      const at = open(mine.length ? `我的地產 ${mine.length} 塊${mine.length > shown.length ? '（列出最會收錢的）' : ''}` : '你還沒有地，走到空地就能買', Math.max(1, shown.length), L.land ? 4 : 2, 50);
      shown.forEach((i, j) => tile(at(j), `${E.TILES[i][1]}　${E.big(s, i) ? E.BIG[E.big(s, i)][0] : s.tiles[i].lv + '層'}`, [`過路費 ${short(E.toll(s, i))}`], () => { sheet = null; const f = fig[s.cur]; pan = { x: E.POS[i][0] - f.x, y: E.POS[i][1] - f.y } }));
      const can = s.q && s.q.k === 'pre' && s.cur === ME ? E.mergeOpts(s, ME).length : 0, half = (iw - 8) / 2;
      btn(ix, by, half, bh, '合併蓋大樓', () => { sheet = { k: 'merge' } }, { off: !can, sub: can ? `可以蓋 ${can} 處` : '要相鄰兩塊都有房子' }); btn(ix + half + 8, by, half, bh, '關閉', close, { c: '#ffd23a' }); return;
    }
    const list = k === 'shop' ? Object.keys(E.CARDS) : me.items, at = open(k === 'shop' ? `道具店　點數 ${me.pts}（手上 ${me.items.length}／${E.HAND} 張）` : '要用哪張卡？', list.length, L.land ? (list.length > 4 ? 5 : 3) : 2, 74);
    list.forEach((c, j) => { const C = E.CARDS[c], can = k === 'shop' ? me.pts >= C[0] && me.items.length < E.HAND : !(c === 'buy' || c === 'free');
      tile(at(j), k === 'shop' ? `${C[1]} ${C[0]}點` : C[1], [C[2]], () => { if (k === 'shop') { E.answer(s, c); J.tone(880, .06, 'square', .05) } else if (c === 'dice' || c === 'block') sheet = { k: 'pick', c }; else { if (!E.useCard(s, c)) banner = { t: '現在用不了這張', t2: 1.4 }; sheet = null } }, !can) });
    btn(ix, by, iw, bh, k === 'shop' ? '離開' : '取消', close, { c: '#ffd23a' });
  }

  // ===== 事件動畫 =====
  // 累積玩過幾天（解鎖角色裝扮用，map3d.js 讀）
  let seenDay = null;
  function countDay(s) { if (seenDay && seenDay.s === s && s.day > seenDay.d) try { localStorage.setItem('es.days', (+localStorage.getItem('es.days') || 0) + Math.min(5, s.day - seenDay.d)) } catch (e) { } seenDay = { s, d: s.day } }
  let news = [], base = null, newsOff = false;
  function fx(s) {
    countDay(s); const ev = s.ev.splice(0); if (s.online) net().push(s, ev);
    for (const e of ev) {
      if (e.k === 'dice' && s.cur === ME) { news = []; base = E.assets(s, ME); newsOff = false }
      if (e.k === 'msg' && (e.w === ME || e.t.includes(s.pl[ME].n) || /每人|所有人|物價/.test(e.t))) news.push(e.t);
    }
    for (const e of ev) {
      if (e.k === 'step') { s.pl.forEach((q, i) => { if (i !== e.p && q.alive && q.pos === e.i) meet(s, e.p, i, e.i) }); const f = fig[e.p] || (fig[e.p] = { x: 0, y: 0 }); hop = { p: e.p, a: [f.x, f.y], b: E.POS[e.i], u: 0 }; J.tone(300 + (e.i % 4) * 40, .04, 'triangle', .05) }
      else if (e.k === 'dice') { pan = { x: 0, y: 0 }; world = false; diceT = 1.1; dice = e.d; J.tone(200, .15, 'square', .05, 0, 500) }
      else if (e.k === 'msg') banner = { t: e.t, t2: 2.4 };
      else if (e.k === 'buy') { meets.push({ x: E.POS[s.pl[e.p].pos][0], y: E.POS[s.pl[e.p].pos][1], a: e.p, b: e.p, line: [BOAST[(e.i + e.p) % BOAST.length]], t: 1.5 }); window.ES3D && ES3D.emote(e.p, 'emote-yes'); const [x, y] = PLOT[e.i]; pops.push({ x, y, s: '買下！', c: COL[e.p], t: 1.4 }); J.tone(660, .1, 'square', .07); J.tone(990, .12, 'square', .06, .1) }
      else if (e.k === 'up') { window.ES3D && ES3D.emote(e.p, 'emote-yes'); const [x, y] = PLOT[e.i]; pops.push({ x, y, s: '加蓋！', c: COL[e.p], t: 1.4 }); J.tone(520, .08, 'square', .06); J.tone(780, .1, 'square', .06, .08) }
      else if (e.k === 'toll') { if (window.ES3D) { ES3D.emote(e.p, 'emote-no'); ES3D.emote(e.o, 'emote-yes') } const [x, y] = E.POS[s.pl[e.p].pos]; pops.push({ x, y, s: '-' + short(e.a), c: '#e8281c', t: 1.4 }); J.tone(260, .2, 'sawtooth', .06, 0, 120); if (e.p === ME) J.buzz(30) }
      else if (e.k === 'card') { modal = { t: e.t, d: e.d, mine: s.cur === ME, ph: 'in', u: 0 }; J.tone(240, .3, 'sine', .06, 0, 900) }
      else if (e.k === 'god') { const [x, y] = E.POS[s.pl[e.p].pos]; pops.push({ x, y, s: E.GODS[e.g][0] + '附身', c: E.GODS[e.g][1] ? '#d89a10' : '#6a5a8a', t: 1.6 }); J.tone(E.GODS[e.g][1] ? 880 : 220, .3, 'sine', .08, 0, E.GODS[e.g][1] ? 1320 : 140) }
      else if (e.k === 'broke') J.tone(180, .5, 'sawtooth', .08, 0, 60);
      else if (e.k === 'local') { const [x, y] = E.POS[s.pl[e.p].pos]; pops.push({ x, y, s: e.m ? (e.m > 0 ? '+' : '−') + short(Math.abs(e.m)) : '點數 +' + e.pts, c: e.m < 0 ? '#e8281c' : '#1f8a4a', t: 1.4 }) }
      else if (e.k === 'ask') { if (e.q === ME) { sheet = null; J.tone(660, .1, 'square', .08); J.tone(990, .12, 'square', .08, .12); J.buzz(40) } }
      else if (e.k === 'duel') { if (!s.pl[e.p].ai || !s.pl[e.q].ai) modal = { t: '挑戰', duel: e, mine: e.p === ME || e.q === ME, ph: 'duel', u: 0 }; const [x, y] = E.POS[s.pl[e.p].pos]; meets.push({ x, y, a: e.p, b: e.q, line: ['來一場！', '怕你喔！'], t: 1.5 }); if (window.ES3D) { ES3D.emote(e.win === e.q ? e.q : e.p, 'emote-yes'); ES3D.emote(e.win === e.q ? e.p : e.q, 'emote-no') } }
      else if (e.k === 'warp') s.pl.forEach((p, i) => { fig[i] = { x: E.POS[p.pos][0], y: E.POS[p.pos][1] } });
      else if (e.k === 'use') J.tone(600, .08, 'square', .06, 0, 900);
      else if (e.k === 'pick') { const [x, y] = E.POS[s.pl[e.p].pos]; pops.push({ x, y, s: '撿到卡片！', c: '#7a4ac8', t: 1.4 }); J.tone(700, .07, 'triangle', .07); J.tone(1050, .1, 'triangle', .06, .07) }
    }
  }
  const BOAST = ['這塊我要了！', '起厝啦！', '包租公就是我', '先買先贏', '賺到了！'];
  // 兩個人擦身而過：火花、對話、表情
  const HI = [['借過借過！', '走路看路啦～'], ['哎呀，撞到了！', '我的珍奶！'], ['最近發財喔？', '哪有哪有'], ['要不要併一塊地？', '想得美'], ['呷飽未？', '還沒，你請？'], ['下一塊是我的！', '先搶先贏']];
  function meet(s, a, b, i) {
    const [x, y] = E.POS[i], line = HI[(s.day + a * 3 + b + i) % HI.length];
    meets.push({ x, y, a, b, line, t: 1.5 }); J.tone(740, .07, 'square', .06); J.tone(1110, .1, 'triangle', .06, .06); if (a === ME || b === ME) J.buzz(20);
    if (window.ES3D) { ES3D.emote(a, 'emote-yes'); ES3D.emote(b, 'emote-no') }
  }
  function drawMeets(at) {
    for (const m of meets) {
      const [a, b] = at(m.x, m.y), age = 1.5 - m.t; g.globalAlpha = Math.min(1, m.t * 2.5);
      for (let i = 0; i < (m.line.length > 1 ? 12 : 0); i++) { const an = i / 12 * TAU, r = 14 + Math.min(1, age * 2.5) * 40, z = Math.max(0, 7 - age * 6); if (z > 0) star(a + cos(an) * r, b - 18 + sin(an) * r * .7, z, i % 2 ? COL[m.a] : COL[m.b]) }
      [[m.a, m.line[0], m.line.length > 1 ? -1 : 0], [m.b, m.line[1], 1]].slice(0, m.line.length).forEach(([p, text, side], n) => { if (n && age < .45) return; g.font = `900 12px ${F}`; const w = g.measureText(text).width + 14, x = Math.max(L.mx + w / 2 + 4, Math.min(L.mx + L.mw - w / 2 - 4, a + side * 52)), y = b - 96 - n * 28; rr('#fff', x - w / 2, y - 12, w, 24, 11, 2.5, COL[p]); T(text, x, y + 1, 12, '#2a1a10', 'center', 900) });
      g.globalAlpha = 1;
    }
  }
  const star = (x, y, r, c) => { const p = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, d = i % 2 ? r * .45 : r; p.push(x + cos(a) * d, y + sin(a) * d) } poly(c, p, 1.5, '#fff') };
  let dice = [1, 1];
  function drawDice(t) { if (diceT <= 0) return; const k = Math.min(1, diceT * 3), cx = L.mx + L.mw / 2, cy = L.my + L.mh * .4; dice.forEach((v, i) => { const x = cx + (i ? 34 : -34), y = cy - (diceT > .7 ? sin(t * 30) * 8 : 0); g.globalAlpha = k; rr('#fff', x - 24, y - 24, 48, 48, 9, 3, '#3a1a08'); const pip = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[diceT > .7 ? 1 + Math.floor(hash(t * 10 | 0, i) * 6) : v]; for (const [a, b] of pip) el(x + a * 12, y + b * 12, 4.5, 4.5, v === 1 && diceT <= .7 ? '#e8281c' : '#3a1a08'); g.globalAlpha = 1 }) }
  function wrapText(t, max, z, wt = 700) { g.font = `${wt} ${z}px ${F}`; const out = []; let cur = ''; for (const c of t.match(/[0-9][0-9,.]*|[^]/gu) || []) { if (cur && g.measureText(cur + c).width > max) { out.push(cur); cur = c } else cur += c } out.push(cur); return out }
  // 命運／新聞卡：牌背飛入 → 翻牌 → 攤開給人看。自己抽到的等你點（不點也會自己走），電腦的很快帶過
  const cardDur = m => ({ duel: m.mine ? 7 : 4.5, in: m.mine ? .4 : .2, back: m.mine ? 2.5 : .15, flip: m.mine ? .45 : .25, front: m.mine ? 5 : 1.2 })[m.ph];
  function cardNext() {
    const m = modal, ph = { in: 'back', back: 'flip', flip: 'front' }[m.ph]; if (!ph) { modal = null; return } m.ph = ph; m.u = 0;
    if (ph === 'flip') J.tone(420, .18, 'triangle', .07, 0, 1200);
    if (ph === 'front') { (m.t === '命運' ? [660, 880, 1320] : [523, 659, 1047]).forEach((f, i) => J.tone(f, .16, 'square', .05, i * .08)); if (m.mine) J.buzz([40, 40, 60]) }
  }
  // 玩家點一下：牌背→翻開；攤開→收掉；動畫中不理，免得連點跳過
  function cardTap() { if (modal.ph === 'duel') { if (modal.u > 2.4) modal = null } else if (modal.ph === 'back') cardNext(); else if (modal.ph === 'front' && modal.u > .25) modal = null }
  // 挑戰演出：前 1.6 秒蓄力，之後亮結果
  function drawDuel(m, t) {
    const e = m.duel, h = e.show, s = A.S, u = m.u, done = u > 1.6, w = Math.min(W - 24, 360), ht = 430, x = (W - w) / 2, y = Math.max(28, Math.min((H - ht) / 2, H - 215 - ht)), cx = W / 2;
    const grad = (y0, y1, a, b) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q };
    const poly = (c, pts) => { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill() };
    g.fillStyle = 'rgba(12,4,24,.82)'; g.fillRect(0, 0, W, H);
    rr(grad(y, y + ht, '#3a1c5c', '#7a1f3a'), x, y, w, ht, 20, 5, '#ffd23a');
    // 擂台：兩邊各自的顏色＋轉動的光芒
    g.save(); g.beginPath(); g.roundRect(x + 4, y + 4, w - 8, 222, 17); g.clip();
    poly(COL[e.p], [x, y, cx + 24, y, cx - 24, y + 230, x, y + 230]); poly(COL[e.q], [cx + 24, y, x + w, y, x + w, y + 230, cx - 24, y + 230]);
    g.globalAlpha = .16; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + t * .35; poly('#fff', [cx, y + 130, cx + cos(a) * 320, y + 130 + sin(a) * 320, cx + cos(a + .19) * 320, y + 130 + sin(a + .19) * 320]) } g.globalAlpha = 1;
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, y + 190, w, 40); g.restore();
    const lx = x + w * .22, rx = x + w * .78, fy = y + 160, jump = i => done && e.win === i ? -Math.abs(sin(t * 7)) * 16 : 0, emo = (c, ex, ey, z) => ic(c, ex, ey, z * 1.15);
    const slide = Math.max(0, 1 - u * 3) * 120;
    [[e.p, lx - slide], [e.q, rx + slide]].forEach(([i, px]) => {
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(px, fy + 6, 40, 10, 0, 0, Math.PI * 2); g.fill();
      if (done && e.win != null && e.win !== i) g.globalAlpha = .55;
      walker(i, px, fy + jump(i), 1.9, t, false); g.globalAlpha = 1; rr('#fff', px - 46, fy + 18, 92, 26, 13, 3, COL[i]); T(s.pl[i].n, px, fy + 32, 14, '#3a1a08', 'center', 900);
      if (done && e.win === i) emo('crown', px, y + 66 + jump(i) * .4, 34);
    });
    rr('#ffd23a', cx - 70, y - 18, 140, 40, 20, 4, '#7a1f1f'); fit(ESDuel.GAMES[e.game][0], cx, y + 3, 20, '#7a1f1f', 128, 'center');
    const vs = 1 + Math.max(0, .5 - u) * 1.6 + (done ? 0 : sin(t * 12) * .06);
    poly('#ffd23a', [cx + 6, y + 40, cx - 20, y + 106, cx - 4, y + 106, cx - 12, y + 168, cx + 22, y + 88, cx + 4, y + 88, cx + 22, y + 40]);
    T('VS', cx, y + 104, 34 * vs, '#fff', 'center', 900, 6, '#b0181c');
    rr('#fff8e6', x + 12, y + 232, w - 24, 100, 16, 3, '#ffd23a');
    if (done && e.win != null) for (let i = 0; i < 44; i++) { const k = (u - 1.6) * (.35 + hash(i, 3) * .5) + hash(i, 7); g.fillStyle = ['#ffd23a', '#ff6a7a', '#6ad8ff', '#8aff9a'][i % 4]; g.save(); g.translate(x + hash(i, 1) * w, y + (k % 1) * ht); g.rotate(t * 4 + i); g.fillRect(-3, -2, 7, 4); g.restore() }
    const my = y + 278, shake = done ? 0 : sin(u * 16) * 12;
    if (e.game === 'rps') { const H3 = ['scissors', 'rock', 'paper']; emo(done ? H3[h.a] : 'rock', lx, my + shake, 54); emo(done ? H3[h.b] : 'rock', rx, my + shake, 54); if (!done) T(['剪刀…', '石頭…', '布！'][Math.min(2, u * 2 | 0)], cx, my, 20, '#3a1a08', 'center', 900) }
    else if (e.game === 'look') { const A4 = ['up', 'down', 'left', 'right'], spin = (u * 10 | 0) % 4; emo(A4[h.a], lx, my, 54); emo(done ? A4[h.b] : A4[spin], rx, my, 54); T(done ? (h.a === h.b ? '猜中了！' : '沒猜中') : '黑白切…', cx, my, 18, '#3a1a08', 'center', 900) }
    else if (e.game === 'fist') { [[h.a, h.ca, lx], [h.b, h.cb, rx]].forEach(([n, c, px]) => { emo(done ? (n ? 'paper' : 'rock') : 'rock', px, my + shake, 54); if (done) T(`喊 ${c}`, px, my + 44, 16, '#b01010', 'center', 900) }); T(done ? `一共 ${h.a + h.b}` : '喝啊！', cx, my, 20, '#3a1a08', 'center', 900) }
    else if (e.game === 'dice') { [[h.a, lx], [h.b, rx]].forEach(([d, px], side) => { d.forEach((v, i) => { const dx = px + (i ? 23 : -23), n = done ? v : 1 + Math.floor(hash(u * 12 | 0, side * 2 + i) * 6); rr('#fff', dx - 20, my - 20 + shake, 40, 40, 8, 2.5, '#3a1a08'); T(String(n), dx, my + 2 + shake, 23, '#3a1a08', 'center', 900) }); T(done ? `${d[0] + d[1]} 點` : '？ 點', px, my + 44, 20, '#b01010', 'center', 900) }) }
    else if (h.ta != null) { [[h.ta, lx], [h.tb, rx]].forEach(([v, px]) => { rr('#fff', px - 46, my - 32 + shake, 92, 64, 12, 3, '#3a1a08'); fit(done ? v : '？', px, my + 2 + shake, v.length > 2 && done ? 22 : 30, '#3a1a08', 84, 'center') }); if (!done) T('開！', cx, my, 20, '#3a1a08', 'center', 900) }
    else if (e.game === 'treat') { const k = Math.min(1, u / 1.4); emo('tea', lx + (rx - lx) * k, my - sin(k * Math.PI) * 60, 54); if (done) emo('heart', cx, my - 40 - (u - 1.6) * 8, 30) }
    else { const k = Math.min(1, u / 1.5); emo('banana', lx + (rx - lx) * k, my - sin(k * Math.PI) * 50, 44); if (done) emo(e.win === e.p ? 'boom' : 'siren', e.win === e.p ? rx : lx, my, 56) }
    if (done) { wrapText(e.d, w - 36, 16, 900).slice(0, 4).forEach((l, i) => T(l, cx, y + 352 + i * 21, 16, '#fff', 'center', 900)); if (u > 2.4) T('點一下繼續', cx, y + ht - 12, 13, '#ffd23a', 'center', 700) }
  }
  function drawModal(t) {
    if (modal && modal.ph === 'duel') return drawDuel(modal, t);
    if (!modal) return; const m = modal, fate = m.t === '命運', here = m.t === '在地', vs = m.t === '挑戰', c = fate ? '#a83ad0' : here ? '#2f9a5a' : vs ? '#e0702a' : '#2a7ad8', dark = fate ? '#52186a' : here ? '#14502c' : vs ? '#7a3408' : '#123e74', k = Math.min(1, m.u / cardDur(m));
    rr('rgba(10,6,20,.55)', L.mx, L.my, L.mw, L.mh, 0);
    const h = Math.min(340, L.mh - 56), w = Math.min(250, L.mw - 48, h * .74), cx = L.mx + L.mw / 2; let cy = L.my + (L.mh - 30) / 2, sx = 1, rot = 0, front = m.ph === 'front';
    if (m.ph === 'in') { const e = 1 - (1 - k) ** 3; cy += (1 - e) * (H - L.my); rot = (1 - e) * -.5 }
    else if (m.ph === 'back') cy += sin(t * 4) * 5;
    else if (m.ph === 'flip') { sx = Math.max(.03, Math.abs(cos(Math.PI * k))); front = k > .5 }
    if (m.ph === 'front') { g.save(); g.beginPath(); g.rect(L.mx, L.my, L.mw, L.mh); g.clip(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * .25; poly('rgba(255,224,120,.16)', [cx, cy, cx + cos(a - .11) * h, cy + sin(a - .11) * h, cx + cos(a + .11) * h, cy + sin(a + .11) * h]) } g.restore() }
    g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(sx, 1);
    rr('rgba(0,0,0,.35)', -w / 2 + 6, -h / 2 + 8, w, h, 16);
    if (!front) {
      rr(dark, -w / 2, -h / 2, w, h, 16, 5, '#ffd23a'); rr(null, -w / 2 + 11, -h / 2 + 11, w - 22, h - 22, 10, 2, 'rgba(255,210,58,.7)');
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; el(cos(a) * w * .3, sin(a) * w * .3, 4, 4, 'rgba(255,210,58,.7)') }
      el(0, 0, w * .22, w * .22, c, 3, '#ffd23a'); T(m.t[0], 0, 2, w * .24, '#fff', 'center', 900); T(m.t, 0, -h / 2 + 38, 20, '#ffd23a', 'center', 900); T('寶島地產王', 0, h / 2 - 32, 13, 'rgba(255,230,160,.8)', 'center', 900);
    } else {
      rr('#fffaf0', -w / 2, -h / 2, w, h, 16, 5, c); rr(c, -w / 2 + 9, -h / 2 + 9, w - 18, 44, 9); T(m.t, 0, -h / 2 + 32, 23, '#fff', 'center', 900);
      const er = Math.min(30, h * .1), ey = -h / 2 + 66 + er; el(0, ey, er, er, c, 3, '#ffd23a'); T(fate ? '?' : here ? '地' : vs ? '戰' : '報', 0, ey + 1, er, '#fff', 'center', 900);
      // 內文最多四行，放不下就縮字
      let z = 20, lines = wrapText(m.d, w - 32, z); while (lines.length > 4 && z > 13) lines = wrapText(m.d, w - 32, --z);
      const top = ey + er, mid = (top + h / 2) / 2; lines.forEach((l, i) => T(l, 0, mid + (i - (lines.length - 1) / 2) * (z + 8), z, '#2a1a10', 'center', 700));
    }
    g.restore();
    if (m.mine && (m.ph === 'back' || front && m.ph === 'front')) T(front ? '點一下繼續' : '點一下翻開', cx, Math.min(L.my + L.mh - 14, cy + h / 2 + 20), 16, '#fff', 'center', 900, 4, 'rgba(0,0,0,.6)');
  }

  // ===== 開局選單（只選地圖；一律玩到只剩一人） =====
  let mapSel = localStorage.getItem('es.map'); if (!E.MAPS[mapSel]) mapSel = 'tw';
  function useMap(id) { E.use(id); geo(); view.x = iso(...E.POS[0])[0]; view.y = iso(...E.POS[0])[1] }
  function pickMap(id) { mapSel = id; try { localStorage.setItem('es.map', id) } catch (e) { } useMap(id) }
  // 開局選項：[鍵, 名稱, [[值, 顯示]…]]；預設是中間那個
  // 每項：鍵、名稱、全部選項、預設值。選項直接攤開點（不要「點了換」，看不到有什麼可選）
  const OPTS = [['money', '起始資金', [[.5, '窮苦'], [1, '普通'], [2, '富裕']], 1], ['foes', '電腦對手幾個', [1, 2, 3, 4, 5, 6, 7].map(n => [n, String(n)]), 3],
    ['cards', '開局卡片', [[0, '沒有'], [2, '2 張'], [4, '4 張']], 2], ['infl', '物價', [[0, '不漲'], [4, '普通'], [2, '漲很快']], 4]];
  let opts = {}; try { opts = JSON.parse(localStorage.getItem('es.opt')) || {} } catch (e) { }
  const optOf = o => o[2].find(v => v[0] === opts[o[0]]) || o[2].find(v => v[0] === o[3]);
  function drawMenu() {
    btns = []; rr('rgba(30,20,10,.55)', 0, 0, W, H, 0);
    const two = W > H * 1.15, w = Math.min(two ? 700 : 360, W - 20), cw = two ? (w - 36) / 2 : w - 24, h = two ? 318 : 508, x = (W - w) / 2, y = Math.max(6, (H - h) / 2);
    rr('#fff4dc', x, y, w, h, 14, 4, '#5a3010');
    const lx = x + 12, rx = two ? lx + cw + 12 : lx, oy = two ? y + 14 : y + 142, sy = two ? y + 174 : oy + 4 * 60 + 4;
    const start = () => go(E.newGame({ seed: Math.random() * 1e9 | 0, rounds: 0, map: mapSel, ...Object.fromEntries(OPTS.map(o => [o[0], optOf(o)[0]])) }));
    // 先畫開始按鈕：鍵盤空白鍵按的是第一顆
    btn(lx, sy, cw, 58, '開始遊戲', start, { c: '#ffd23a', z: 24, sub: OPTS.every(o => optOf(o)[0] === o[3]) ? '玩到只剩一人' : '自訂開局，不計排行榜' }); btn(lx, sy + 66, cw, 40, '← 返回', () => { menu = null; A.menu() }, { z: 15 });
    T('選地圖', lx + cw / 2, y + 22, 18, '#3a1a08', 'center', 900);
    // 七張地圖同樣大小、4＋3 排列（全台灣獨佔一整排會被看成表頭）
    const mw = (cw - 18) / 4;
    Object.keys(E.MAPS).forEach((id, i) => btn(lx + (i % 4) * (mw + 6), y + 40 + Math.floor(i / 4) * 48, mw, 42, E.MAPS[id].n, () => pickMap(id), { c: id === mapSel ? '#ff8a2a' : '#fff4d8', z: 15 }));
    OPTS.forEach((o, r) => { const ty = oy + r * (two ? 74 : 60), n = o[2].length, cur = optOf(o), gap = n > 4 ? 4 : 6, bw = (cw - gap * (n - 1)) / n;
      T(o[0] === 'foes' ? `${o[1]}（地圖 ${cur[0] <= 2 ? 60 : cur[0] <= 4 ? 80 : 100} 格）` : o[1], rx + 2, ty + 8, 13.5, '#7a4a10', 'left', 900);
      o[2].forEach((v, i) => btn(rx + i * (bw + gap), ty + 18, bw, two ? 44 : 36, v[1], () => { opts[o[0]] = v[0]; try { localStorage.setItem('es.opt', JSON.stringify(opts)) } catch (e) { } }, { c: v === cur ? '#ff8a2a' : '#fff4d8', z: 15 })) });
  }
  // 開始畫面：有存檔才出現「繼續上一局」，並讓它當主要按鈕
  // 按鈕下面寫清楚是哪一局：地圖、第幾天、幾個人、自己的名次和資產
  function about(text, me = 0) { const was = [ES.map, E.TILES.length]; try { const s = JSON.parse(text), money = v => v >= 1e4 ? (v / 1e4).toFixed(1) + ' 萬' : v; E.use(s.map || 'tw', s.size || 100); const order = E.rank(s); return `${E.MAPS[s.map || 'tw'].n}・第 ${s.round} 天・${s.pl.length} 人・你第 ${order.indexOf(me) + 1} 名 ${money(E.assets(s, me))}` } catch (e) { return '' } finally { E.use(was[0] || 'tw', was[1]) } }
  function label(b, title, sub) { b.textContent = title; if (sub) { const d = document.createElement('small'); d.textContent = sub; d.style.cssText = 'display:block;font-size:13px;opacity:.75;margin-top:2px'; b.append(d) } }
  function titleSync() { const save = localStorage.getItem('es.save'), has = !!save; document.querySelector('#cont').hidden = !has; if (has) label(document.querySelector('#cont'), '繼續上一局', about(save)); document.querySelector('#fresh').classList.toggle('main', !has); if (net() && net().titleSync) net().titleSync() }
  function resume() { try { go(E.load(localStorage.getItem('es.save'))) } catch (e) { localStorage.removeItem('es.save') } }
  function aim(f) { const [a, b] = iso(f.x, f.y), [c, d] = iso(cx0, cy0), l = Math.hypot(c - a, d - b) || 1, k = Math.min(l, Math.min(L.mw, L.mh) * .25) / l; return [a + (c - a) * k, b + (d - b) * k] }
  function go(s) { if (!s.online) { news = []; base = null } E.use(s.map || 'tw', s.size || 100); geo(); Object.keys(A.S).forEach(k => delete A.S[k]); Object.assign(A.S, s); menu = null; fig = []; s.pl.forEach((p, i) => fig[i] = { x: E.POS[p.pos][0], y: E.POS[p.pos][1] }); ME = s.online ? net().seat : 0; const f = fig[s.cur]; layout(); const [a, b] = aim(f); view = { x: a, y: b }; wait = .4; lastCur = -1 }
  function save(s) { if (s.online) return; try { if (s.over) localStorage.removeItem('es.save'); else localStorage.setItem('es.save', E.save(s)) } catch (e) { } }

  // ===== 主畫面 =====
  function draw(q, w, h, s, t, safe) {
    g = q; W = w; H = h; SA = safe; np = s && s.pl && !menu ? s.pl.length : 4; layout();
    if (!s || menu || !s.pl) { const d = demo; view.x += (iso(...E.POS[(t * 1.2 | 0) % E.POS.length])[0] - view.x) * .02; view.y += (iso(...E.POS[(t * 1.2 | 0) % E.POS.length])[1] - view.y) * .02; const L0 = L; L = { mx: 0, my: 0, mw: W, mh: H }; drawMap(d, t); L = L0; if (s && menu) drawMenu(); return }
    // 鏡頭跟著目前的人
    const f = fig[s.cur] || { x: 0, y: 0 }, [a, b] = aim(pan.x || pan.y ? { x: f.x + pan.x, y: f.y + pan.y } : f); view.x += (a - view.x) * .12; view.y += (b - view.y) * .12;
    g.fillStyle = '#5a3a1c'; g.fillRect(0, 0, W, H); drawMap(s, t);
    if (L.land) { rr('#f8ecd0', L.px, 0, L.pw, H, 0); g.fillStyle = '#8a5a20'; g.fillRect(L.px, 0, 3, H); const x = L.px + 10, cw = (L.pw - 26) / 2; calendar(s, x, SA + 4, L.pw - 118); for (let i = 0; i < np; i++) card4(s, i, x + (i % (np > 4 ? 4 : 2)) * ((np > 4 ? (L.pw - 38) / 4 : cw) + 6), SA + 56 + Math.floor(i / (np > 4 ? 4 : 2)) * (np > 4 ? 58 : 64), np > 4 ? (L.pw - 38) / 4 : cw, np > 4 ? 54 : 60) }
    else { const cw = (W - 12 - 3 * 4) / 4; calendar(s, 6, SA + 4, W - 118); for (let i = 0; i < np; i++) card4(s, i, 6 + (i % 4) * (cw + 4), SA + 54 + Math.floor(i / 4) * 62, cw, np > 4 ? 58 : 66) }
    if (!world && L.land) minimap(s, 6, L.my + 6, 68, 100);
    if (world) drawWorld(s); else { drawDice(t); drawModal(t) } panel(s, t); if (!modal && !sheet && !s.over) mapButtons();
    if (s.online && s.hold && !s.over) holdScreen(s);
    if (s.over && A.run) { const r = s.rank.indexOf(ME); T(r === 0 ? '你拿第一！' : r === s.pl.length - 1 ? '最後一名' : `第 ${r + 1} 名`, W / 2 - (L.land ? L.pw / 2 : 0), L.my + L.mh * .35, 32, COL[0], 'center', 900, 6) }
  }
  function tick(dt, s) {
    if (menu || !s.pl) return; const sp = speed;
    for (const m of meets) m.t -= dt; meets = meets.filter(m => m.t > 0); for (const q of pops) q.t -= dt; pops = pops.filter(q => q.t > 0); if (banner && (banner.t2 -= dt) <= 0) banner = null; if (diceT > 0) diceT -= dt * sp;
    if (s.online && net().guest()) return guestTick(s, dt, sp);
    if (s.online && s.hold) return;
    if (modal) { modal.u += dt * sp; if (modal.u >= cardDur(modal)) cardNext(); return }
    if (s.q && s.q.k === 'lap' && !s.pl[s.cur].ai && !hop) return; if (hop) { hop.u += dt * sp / .2; const f = fig[hop.p]; const u = Math.min(1, hop.u); f.x = hop.a[0] + (hop.b[0] - hop.a[0]) * u; f.y = hop.a[1] + (hop.b[1] - hop.a[1]) * u; if (hop.u >= 1) hop = null; else return }
    if (diceT > .3) return;
    countdown(s, dt);
    if (s.q && !s.pl[E.actor(s)].ai && !s.over) { if (s.cur !== lastCur) { save(s); lastCur = s.cur } if (s.q.k === 'ring' && s.cur === ME && !ringOn) openRing(s); return }
    if ((wait -= dt * sp) > 0) return;
    if (s.over) { save(s); A.end(1.6); return }
    const ph = s.ph, cur = s.cur; E.tick(s); fx(s);
    wait = ph === 'move' ? 0 : ph === 'end' ? .35 : s.cur !== ME ? .55 : .1; if (s.cur !== cur) { lastCur = -1; save(s) }
  }
  // 連線的客人：不跑規則，照順序套用房主傳來的狀態；落後太多就放快
  function guestTick(s, dt) {
    const n = net().queued(), sp = n > 6 ? 4 : n > 3 ? 2 : 1;
    if (modal) { modal.u += dt * sp; if (modal.u >= cardDur(modal)) cardNext(); return }
    if (hop) { hop.u += dt * sp / .2; const f = fig[hop.p], u = Math.min(1, hop.u); f.x = hop.a[0] + (hop.b[0] - hop.a[0]) * u; f.y = hop.a[1] + (hop.b[1] - hop.a[1]) * u; if (hop.u >= 1) hop = null; else return }
    if (diceT > .3) return;
    if (!s.hold) countdown(s, dt);
    const m = net().pull();
    if (m) { Object.assign(s, m.s, { ev: m.ev }); s.pl.forEach((p, i) => { if (!m.ev.some(e => e.k === 'step' && e.p === i)) fig[i] = { x: E.POS[p.pos][0], y: E.POS[p.pos][1] } }); fx(s); return }
    if (s.over) { A.end(1.6); return }
    if (s.q && s.q.k === 'ring' && s.cur === ME && !net().pending() && !ringOn) openRing(s);
  }
  // 夜市格：開套圈圈小畫面，玩完把點數交給規則
  let ringOn = false;
  // 夜市格：開 Playground 那款遊戲的 15 秒短局（../pg-mini.js）；開不起來（離線、舊快取）就改玩套圈圈
  const STALLS = ['ring', 'balloon', 'mosquito', 'goldfish', 'pachi', 'miner'];
  function openStall(kind, seed, done) {
    const box = document.createElement('iframe'); box.id = 'esstall'; box.src = `../${STALLS[kind]}/?es=15`;
    box.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:60;background:#241634';
    let wait = setTimeout(() => { close(); window.ESRing.play(seed, done) }, 8000);
    const close = () => { clearTimeout(wait); removeEventListener('message', on); box.remove() };
    const on = e => {
      if (e.source !== box.contentWindow || e.origin !== location.origin || !e.data || !e.data.pgMini) return;
      if (e.data.ready) { clearTimeout(wait); wait = setTimeout(() => { close(); done(0) }, 90000); box.focus() }
      else if (Number.isFinite(e.data.pts)) { close(); done(e.data.pts) }
    };
    addEventListener('message', on); document.body.appendChild(box);
  }
  function openRing(s) {
    ringOn = true; save(s);
    openStall(s.q.seed % 6, s.q.seed, n => { ringOn = false; if (A.S !== s || !s.q || s.q.k !== 'ring') return; E.answer(s, n); fx(s); save(s) });
  }
  window.__esb = () => btns.map(b => [b.x + b.w / 2, b.y + b.h / 2]);
  function down(x, y) {
    if (slider && !modal && x >= slider.x - 20 && x <= slider.x + slider.w + 20 && y >= slider.y && y <= slider.y + slider.h) { sliding = true; slide(x); return }
    const b = btns.slice().reverse().find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); if (modal && (modal.mine || !b)) { cardTap(); return } if (b) { b.f(); if (A.S && A.S.pl) fx(A.S); return }
    const s = A.S, inMap = x >= L.mx && x <= L.mx + L.mw && y >= L.my && y <= L.my + L.mh; if (!s || !s.pl || menu || sheet || !inMap) return;
    if (world) { world = false; return } if (x < L.mx + 78 && y < L.my + 110) { world = true; return }   // 點小地圖＝全境圖
    drag = { x, y };
  }
  function move(x, y) {
    if (sliding) { if (slider) slide(x); return }
    if (!drag) return; const dx = x - drag.x, dy = y - drag.y; drag = { x, y };
    const D = window.ES3D; if (D && D.ready) { const [mx, my] = D.drag(dx, dy); pan.x += mx; pan.y += my } else { const a = dx / (TW / 2), b = dy / (TH / 2); pan.x -= (a + b) / 2; pan.y -= (b - a) / 2 }
    pan.x = Math.max(-30, Math.min(30, pan.x)); pan.y = Math.max(-40, Math.min(40, pan.y));
  }
  view.x = iso(...E.POS[0])[0]; view.y = iso(...E.POS[0])[1];   // 開始畫面的鏡頭直接放在地圖上
  const demo = E.newGame({ seed: 7, size: 100 });   // 背景示範局：只用擁有者和樓層，哪張地圖都能畫
  demo.tiles.forEach((T0, i) => { if (E.TILES[i][0] === 'land' && i % 3) { T0.o = i % 4; T0.lv = i % 6 } });
  const A = PGArcade({ id: 'estate', menu() { if (A.S && A.S.pl) save(A.S); titleSync(); if (net()) net().menu() }, start(opt) { if (opt.c) queueMicrotask(resume); else if (!opt.net) useMap(mapSel); if (opt.net) queueMicrotask(net().begin); menu = 1; pan = { x: 0, y: 0 }; world = false; drag = null; meets = []; sheet = null; modal = null; banner = null; pops = []; hop = null; speed = 1; diceT = 0; return {} },
    tick, draw, down, move, up() { drag = null; sliding = false }, key(c, d) { if (!d) return; if (c === 'Space' || c === 'Enter') { if (modal) { cardTap(); return } const b = btns[btns.length && menu ? 0 : 0]; if (b) { b.f(); if (A.S && A.S.pl) fx(A.S) } } else if (/^Digit/.test(c) && sheet && sheet.k === 'pick') { const v = +c.slice(5); if (v) { E.answer(A.S, { use: sheet.c, arg: v }); sheet = null; fx(A.S) } } },
    over(s) { const r = s.rank ? s.rank.indexOf(ME) : 3, v = E.score(s), [b, nw] = PGArcade.best('es', v || 0);
        const table = () => s.rank.filter(i => !s.pl[i].out).map((i, j) => `${j + 1}. ${s.pl[i].n}　${s.pl[i].alive ? money(E.assets(s, i)) : '破產'}`).join('\n');
        if (s.online) return { t: s.pl[ME].alive ? ['你贏了！', '第二名', '第三名', '最後一名'][r] : '破產了…', d: `${s.pl[s.rank[0]].n} 第一`, p: table() + '\n連線對戰不計入排行榜' };
      return { t: !s.pl || !s.pl[0].alive ? '破產了…' : [s.map === 'tw' ? '你是環島首富！' : `你是${E.MAPS[s.map].n}首富！`, '第二名', '第三名', '最後一名'][r], d: v ? v.toLocaleString() + ' 分' : '沒有上榜', p: (s.rank ? table() + '\n' : '') + `玩了 ${Math.min(s.round - 1, s.mode || 999)} 天・` + (v ? (nw ? '個人新紀錄' : `個人最佳 ${b.toLocaleString()} 分`) : s.custom ? '自訂開局不計排行榜' : '要玩滿 10 天、沒破產才上榜'), score: v, submit: (v2, e) => PGBoard.submit('estate', v2, e) } } });
  window.ESApp = { about, label, A, go, fx: () => fx(A.S) };
  titleSync();
  // 離開時存檔
  addEventListener('pagehide', () => { if (A.S && A.S.pl && !A.S.over) save(A.S) });
  window.__icon = (c, m) => { g = c; const k = m ? .8 : 1; rr('#2a8ad8', 0, 0, 512, 512, 0); g.save(); g.translate(256, 256); g.scale(k, k); g.translate(-256, -256); poly('#7cc850', [256, 90, 470, 250, 256, 410, 42, 250], 6, '#3a6a20'); poly('#f4e8d0', [170, 300, 256, 345, 256, 200, 170, 160], 5, '#5a3a20'); poly('#e0ccb0', [256, 345, 342, 300, 342, 160, 256, 200], 5, '#5a3a20'); poly('#e8402c', [150, 165, 256, 90, 362, 165, 256, 215], 5, '#5a2a10'); el(380, 380, 70, 70, '#ffd23a', 8, '#8a5a10'); T('$', 380, 384, 90, '#8a5a10', 'center', 900); g.restore() };
})();
