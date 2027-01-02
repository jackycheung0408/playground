/* 寶島地產王：規則（不碰畫面、可存檔、可重現）。對照原作見 _dev/parity.md。
 * 流程：每個人輪流 pre（擲骰前可用卡）→ move（一格一格走）→ land（處理格子，可能要問人）→ end。
 * 人要決定的事放在 s.q（{k, …}），用 answer(s, 選項) 回答；電腦由 ai() 自己答。所有錢都經過 pay()，s.mint／s.burn 記錄銀行進出，測試拿來對帳。 */
(function (root) {
  'use strict';
  // 地圖：台灣環島一圈 100 格。路線用方向字串畫（R 右 D 下 L 左 U 上），起點在北邊。
  const PATH = 'RRRRRRDDDDRRDDDDDDDDDDDDDDDDLLDDDDDDDDDDDDLLLLDDDDDDLLUUUUUUUULLLLUUUUUUUUUUUUUURRUUUUUUUUUUUURRUUUU';
  const GROUP = { // 路段：名稱、地價
    tp: ['台北', 4000], kl: ['基隆', 1800], yl: ['宜蘭', 2000], hl: ['花蓮', 1600], rv: ['縱谷', 1200], tt: ['台東', 1400], pt: ['屏東', 2200],
    kh: ['高雄', 3200], tn: ['台南', 2800], cy: ['嘉義', 1800], cw: ['彰雲', 1600], tc: ['台中', 3400], th: ['桃竹苗', 2400]
  };
  // 格子：[種類, 名稱, 路段]
  const TILES = [
    ['start', '起點'], ['land', '信義', 'tp'], ['land', '大稻埕', 'tp'], ['land', '北投', 'tp'], ['news', '新聞'], ['land', '士林', 'tp'], ['land', '艋舺', 'tp'], ['land', '天母', 'tp'],
    ['fate', '命運'], ['game', '夜市'], ['land', '和平島', 'kl'], ['land', '八斗子', 'kl'], ['land', '正濱', 'kl'], ['land', '暖暖', 'kl'], ['bank', '銀行'], ['shop', '道具店'],
    ['land', '頭城', 'yl'], ['land', '礁溪', 'yl'], ['land', '羅東', 'yl'], ['fate', '命運'], ['land', '冬山', 'yl'], ['land', '蘇澳', 'yl'], ['build', '建設公司'], ['game', '夜市'],
    ['land', '太魯閣', 'hl'], ['land', '七星潭', 'hl'], ['land', '鯉魚潭', 'hl'], ['news', '新聞'], ['land', '吉安', 'hl'], ['land', '壽豐', 'hl'], ['temple', '土地廟'], ['shop', '道具店'],
    ['land', '光復', 'rv'], ['land', '瑞穗', 'rv'], ['fate', '命運'], ['land', '玉里', 'rv'], ['land', '富里', 'rv'], ['temple', '土地廟'], ['point', '點數'], ['fate', '命運'],
    ['land', '池上', 'tt'], ['land', '鹿野', 'tt'], ['news', '新聞'], ['land', '都蘭', 'tt'], ['land', '成功', 'tt'], ['land', '知本', 'tt'], ['bank', '銀行'], ['game', '夜市'],
    ['land', '墾丁', 'pt'], ['land', '恆春', 'pt'], ['fate', '命運'], ['land', '東港', 'pt'], ['land', '小琉球', 'pt'], ['build', '建設公司'], ['temple', '土地廟'], ['land', '旗津', 'kh'],
    ['land', '鹽埕', 'kh'], ['news', '新聞'], ['land', '左營', 'kh'], ['land', '旗山', 'kh'], ['land', '美濃', 'kh'], ['bank', '銀行'], ['fate', '命運'], ['land', '安平', 'tn'],
    ['land', '赤崁', 'tn'], ['point', '點數'], ['land', '新化', 'tn'], ['land', '鹽水', 'tn'], ['shop', '道具店'], ['temple', '土地廟'], ['land', '阿里山', 'cy'], ['land', '奮起湖', 'cy'],
    ['fate', '命運'], ['land', '檜意村', 'cy'], ['land', '布袋', 'cy'], ['news', '新聞'], ['game', '夜市'], ['land', '鹿港', 'cw'], ['land', '田尾', 'cw'], ['fate', '命運'],
    ['land', '西螺', 'cw'], ['land', '北港', 'cw'], ['bank', '銀行'], ['build', '建設公司'], ['land', '逢甲', 'tc'], ['land', '勤美', 'tc'], ['news', '新聞'], ['land', '高美', 'tc'],
    ['land', '后里', 'tc'], ['land', '大甲', 'tc'], ['temple', '土地廟'], ['shop', '道具店'], ['land', '大溪', 'th'], ['land', '龍潭', 'th'], ['fate', '命運'], ['land', '內灣', 'th'],
    ['land', '北埔', 'th'], ['point', '點數'], ['land', '南庄', 'th'], ['land', '三義', 'th']];
  // 設施格：兩間派出所、兩間醫院
  for (const [i, k, n] of [[37, 'jail', '派出所'], [69, 'jail', '派出所'], [39, 'clinic', '醫院'], [79, 'clinic', '醫院']]) TILES[i] = [k, n];
  const POS = []; { let x = 2, y = 0; for (const c of PATH) { POS.push([x, y]); x += c === 'R' ? 1 : c === 'L' ? -1 : 0; y += c === 'D' ? 1 : c === 'U' ? -1 : 0 } }
  const CARDS = { // 點數價格、說明
    dice: [30, '遙控骰子', '下一次擲出你指定的點數'], block: [20, '路障', '放在前方 1～6 格，有人經過會被擋下'], buy: [60, '強制購地', '停在別人的地上時，照地價買下來'],
    free: [30, '免費通行', '下一次過路費免付（自動使用）'], avg: [50, '均富', '所有人的現金平分'], wreck: [40, '拆除', '附近 8 格內別人最高的房子降一級'],
    turn: [20, '迴轉', '換方向走'], tax: [40, '查稅', '最有錢的對手繳現金三成給國庫'], god: [50, '請神', '馬上請一位好神明附身'], frame: [50, '陷害', '把身價最高的對手送進派出所兩天'], bye: [30, '送神', '送走身上的神明']
  };
  // 效果參考大富翁4（萌娘百科條目）；原作多數附身 7 天，這裡使用者嫌久縮成 3 天
  const GODS = { cai: ['財神', 1, '送一筆錢、過路費免付'], fu: ['福神', 1, '送一張卡、蓋房多一層、不會坐牢住院'], tu: ['土地公', 1, '停在誰的地就免費拿走'], qiong: ['窮神', 0, '掉一筆錢、付錢加倍'], shuai: ['衰神', 0, '掉一張卡、不能買地蓋房、坐牢住院多一天'] };
  const START_CASH = 21000, START_BANK = 14000, MAXLV = 5, GOD_DAYS = 3, HAND = 6;
  const NAMES = ['你', '旺伯', '珍珠妹', '胖老闆', '阿嬤', '里長伯', '夜市哥', '麵攤嫂'], STYLE = [null, 'land', 'safe', 'card', 'safe', 'land', 'card', 'safe'], MAXP = NAMES.length;

  // 亂數：狀態存在 s.rs，存檔後可接著用
  const R = s => { let a = s.rs = (s.rs + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const ri = (s, n) => Math.floor(R(s) * n), pick = (s, a) => a[ri(s, a.length)];

  function newGame(o = {}) {
    const map = o.map || 'tw', players = 1 + Math.max(1, Math.min(MAXP - 1, o.foes || 3)), size = o.size || (players <= 3 ? 60 : players <= 5 ? 80 : 100);   // 人少地圖小，比較快碰到彼此
    if (root.ES.use) root.ES.use(map, size);   // 地圖在 maps.js
    const s = { map, size, rs: (o.seed || 1) | 0, mode: o.rounds == null ? 30 : o.rounds, round: 1, day: 0, cur: 0, ph: 'pre', q: null, left: 0, dice: [], idx: 1, mint: 0, burn: 0, log: [], ev: [], over: false, outs: [], gods: [], blocks: [], boom: {},
      online: !!o.seats, tiles: TILES.map(t => ({ o: -1, lv: 0 })), pl: NAMES.slice(0, players).map((n, i) => ({ n: o.seats ? o.seats[i].n : n, ai: o.seats ? o.seats[i].ai : i ? STYLE[i] : (o.me || null), cash: START_CASH, bank: START_BANK, pts: 50, items: [], pos: 0, dir: 1, god: null, gd: 0, skip: 0, fix: 0, alive: true })) };
    for (let i = 0; i < 2; i++) placeGod(s, i ? 'qiong' : 'cai');
    s.gods[0].k = pick(s, ['cai', 'fu', 'tu']); s.gods[1].k = pick(s, ['qiong', 'shuai']);
    // 像大富翁6：開局每人先拿 2 張小卡，路上隨時有卡可以撿
    for (const P of s.pl) while (P.items.length < (o.cards == null ? 2 : o.cards)) P.items.push(pick(s, LIGHT_CARDS));
    s.drops = []; dropCards(s);
    // 開局選項：起始資金倍數、對手人數、物價幾天漲一次（0＝不漲）。改過就不上排行榜
    const money = o.money || 1, foes = o.foes || 3; s.infl = o.infl == null ? 4 : o.infl; s.custom = money !== 1 || foes !== 3 || s.infl !== 4 || (o.cards != null && o.cards !== 2);
    for (const P of s.pl) { P.cash = Math.round(P.cash * money); P.bank = Math.round(P.bank * money) }
    begin(s); return s;
  }
  const LIGHT_CARDS = ['dice', 'block', 'free', 'turn'], DROPS = 5;   // 路上同時最多幾張
  function dropCards(s) { s.drops = s.drops || []; for (let tries = 0; s.drops.length < DROPS && tries < 40; tries++) { const i = ri(s, TILES.length); if (TILES[i][0] === 'start' || s.drops.some(d => d.i === i) || s.pl.some(P => P.alive && P.pos === i)) continue; s.drops.push({ i, k: pick(s, Object.keys(CARDS)) }) } }
  function grab(s, p) { const P = s.pl[p], at = (s.drops || []).findIndex(d => d.i === P.pos); if (at < 0 || P.items.length >= HAND) return; const k = s.drops.splice(at, 1)[0].k; P.items.push(k); say(s, `${P.n}撿到一張${CARDS[k][1]}`, p); s.ev.push({ k: 'pick', p }) }
  const say = (s, t, w) => { s.log.push(t); if (s.log.length > 40) s.log.shift(); s.ev.push({ k: 'msg', t, w }) };
  const tile = i => TILES[(i % TILES.length + TILES.length) % TILES.length], wrap = i => (i % TILES.length + TILES.length) % TILES.length;
  const price = (s, i) => Math.round(GROUP[tile(i)[2]][1] * s.idx * (s.boom[tile(i)[2]] ? 1.5 : 1) / 10) * 10;
  const upCost = (s, i) => Math.round(price(s, i) * .6 / 10) * 10;
  const value = (s, i) => price(s, i) + upCost(s, i) * s.tiles[i].lv;
  const BIG = { mall: ['百貨公司', 1.6, '過路費 ×1.6'], hotel: ['大飯店', 1.25, '過路費 ×1.25，客人住一晚休息一天'] };
  // 合併蓋的大樓：兩塊都還是同一個主人才算
  const big = (s, i) => { const T = s.tiles[i], U = T.big && s.tiles[T.big.with]; return U && U.o === T.o && T.o >= 0 && U.big && U.big.with === wrap(i) ? T.big.k : null };
  const toll1 = (s, i) => Math.round(price(s, i) * (.5 + 2 * s.tiles[i].lv) * (big(s, i) ? BIG[big(s, i)][1] : 1) / 10) * 10;
  const mergeCost = (s, i, j) => Math.round((upCost(s, i) + upCost(s, j)) * 1.2 / 10) * 10;
  // 可以合併的地：相鄰、同區、都是自己的、都蓋過房子、還沒合併
  const mergeOpts = (s, p) => s.tiles.map((t, i) => [i, wrap(i + 1)]).filter(([i, j]) => tile(i)[0] === 'land' && tile(j)[0] === 'land' && tile(i)[2] === tile(j)[2] && [i, j].every(x => s.tiles[x].o === p && s.tiles[x].lv > 0 && !big(s, x)));
  function merge(s, p, i, kind) {
    const pair = mergeOpts(s, p).find(o => o[0] === i), P = s.pl[p]; if (!pair || !BIG[kind] || s.cur !== p || s.ph !== 'pre') return false;
    const [a, b] = pair, c = mergeCost(s, a, b); if (P.cash < c) return false; pay(s, p, -1, c); if (!P.alive) return false;
    s.tiles[a].big = { k: kind, with: b }; s.tiles[b].big = { k: kind, with: a }; say(s, `${P.n}把${tile(a)[1]}和${tile(b)[1]}合併蓋成${BIG[kind][0]}！`, p); s.ev.push({ k: 'up', i: a, p }); return true;
  }
  // 股票：四家虛構公司，每天漲跌，自己回合擲骰前買賣（以「張」為單位）
  const STOCKS = ['珍奶大王', '環島客運', '廟口電子', '阿嬤食品'], BASE = 1000;
  const shares = P => P.sh || (P.sh = [0, 0, 0, 0]);
  const market = s => s.stk || (s.stk = { px: STOCKS.map(() => BASE), last: STOCKS.map(() => BASE) });
  const stockValue = (s, p) => shares(s.pl[p]).reduce((a, n, k) => a + n * market(s).px[k], 0);
  function trade(s, p, k, n) {
    const P = s.pl[p], h = shares(P), px = market(s).px[k]; n |= 0; if (!px || !n) return false;
    if (n > 0) { const c = px * n; if (P.bank < c) return false; P.bank -= c; s.burn += c; h[k] += n; say(s, `${P.n}買了 ${n} 張${STOCKS[k]}`, p) }
    else { n = Math.min(-n, h[k]); if (!n) return false; h[k] -= n; P.bank += px * n; s.mint += px * n; say(s, `${P.n}賣掉 ${n} 張${STOCKS[k]}，存回 ${(px * n).toLocaleString()} 元`, p) }
    return true;
  }
  function moveMarket(s) { const m = market(s); m.last = m.px.slice(); m.px = m.px.map(v => Math.max(200, Math.min(5000, Math.round(v * (1 + (R(s) - .49) * .16 + (BASE - v) / BASE * .02) / 10) * 10))) }
  // 同一路段、同一個主人、連在一起的地，過路費加總
  function run(s, i) { const o = s.tiles[i].o, g = tile(i)[2], r = [i]; for (const d of [-1, 1]) for (let j = wrap(i + d); s.tiles[j].o === o && tile(j)[2] === g && !r.includes(j); j = wrap(j + d)) r.push(j); return r }
  const toll = (s, i) => run(s, i).reduce((a, j) => a + toll1(s, j), 0);
  const assets = (s, p) => { const P = s.pl[p]; if (!P.alive) return 0; let v = P.cash + P.bank; s.tiles.forEach((t, i) => { if (t.o === p) v += value(s, i) }); return v + stockValue(s, p) };
  const alive = s => s.pl.map((p, i) => i).filter(i => s.pl[i].alive);

  // 付錢：from／to 為 -1 表示銀行。付不出就先動存款、再賣地，還不夠就破產。回傳實際付出的錢
  function pay(s, from, to, amt) {
    amt = Math.max(0, Math.round(amt)); if (!amt) return 0;
    if (from >= 0 && s.pl[from].god === 'qiong') amt *= 2;
    if (from < 0) { s.mint += amt; s.pl[to].cash += amt; return amt }
    const P = s.pl[from]; raise(s, from, amt); const got = Math.min(amt, P.cash); P.cash -= got;
    if (to < 0) s.burn += got; else s.pl[to].cash += got;
    if (got < amt) bankrupt(s, from, to); return got;
  }
  // 過路費、罰款、賠錢：先扣存款，不夠才用現金（買東西只收現金，走 pay）
  function fee(s, from, to, amt) {
    const P = s.pl[from], w = Math.min(P.bank, amt * (P.god === 'qiong' ? 2 : 1)); P.bank -= w; P.cash += w;
    return pay(s, from, to, amt);
  }
  function raise(s, p, amt) {
    const P = s.pl[p]; if (P.cash >= amt) return; const w = Math.min(P.bank, amt - P.cash); P.bank -= w; P.cash += w; if (w) say(s, `${P.n}從存款領出 ${w.toLocaleString()} 元`);
    shares(P).forEach((n, k) => { if (n && P.cash < amt) trade(s, p, k, -Math.ceil((amt - P.cash) / market(s).px[k])) });
    while (P.cash < amt) { let b = -1; s.tiles.forEach((t, i) => { if (t.o === p && (b < 0 || value(s, i) > value(s, b))) b = i }); if (b < 0) break; const v = Math.round(value(s, b) / 2); s.tiles[b] = { o: -1, lv: 0 }; s.mint += v; P.cash += v; say(s, `${P.n}賤賣了${tile(b)[1]}，拿回 ${v.toLocaleString()} 元`, p) }
  }
  function bankrupt(s, p, to) {
    const P = s.pl[p]; P.alive = false; s.outs.push(p); s.burn += P.bank; P.bank = 0; s.tiles.forEach(t => { if (t.o === p) { t.o = -1; t.lv = 0 } });
    s.burn += P.cash; P.cash = 0; P.items = []; P.god = null; P.sh = [0, 0, 0, 0]; say(s, `${P.n}破產了！`, p); s.ev.push({ k: 'broke', p });
    if ((s.online ? !s.pl.some(x => x.alive && !x.ai) : p === 0) || alive(s).length <= 1) finish(s);   // 連線：真人全倒才結束
  }
  function finish(s) { if (s.over) return; s.over = true; s.ph = 'over'; s.q = null; s.rank = rank(s); s.ev.push({ k: 'over' }) }
  // 名次：活著的照總資產，破產的照破產先後（越晚越前面）
  function rank(s) { const a = alive(s).sort((x, y) => assets(s, y) - assets(s, x)); return a.concat(s.outs.slice().reverse()) }

  function placeGod(s, k, slot) {
    let i; do i = 1 + ri(s, TILES.length - 1); while (s.gods.some(g => g && g.i === i) || TILES[i][0] === 'start');
    const g = { k, i, wait: 0 }; if (slot == null) s.gods.push(g); else s.gods[slot] = g;
  }
  function possess(s, p, k) { const P = s.pl[p]; P.god = k; P.gd = GOD_DAYS; say(s, `${GODS[k][0]}附身在${P.n}身上！（${GODS[k][2]}）`, p); s.ev.push({ k: 'god', p, g: k });
    const money = (lo, hi) => Math.round((lo + R(s) * (hi - lo)) * s.idx / 100) * 100;   // 附身當下的效果
    if (k === 'cai') { const a = money(1000, 5000); P.cash += a; s.mint += a; say(s, `財神送${P.n} ${a.toLocaleString()} 元`, p) }
    else if (k === 'qiong') { const a = Math.min(P.cash + P.bank, money(500, 3000)), w = Math.min(P.bank, a); P.bank -= w; P.cash -= a - w; s.burn += a; say(s, `窮神上身，${P.n}掉了 ${a.toLocaleString()} 元`, p) }
    else if (k === 'fu') { if (P.items.length < HAND) { const c = pick(s, Object.keys(CARDS)); P.items.push(c); say(s, `福神送${P.n}一張「${CARDS[c][1]}」`, p) } }
    else if (k === 'shuai' && P.items.length) { const c = P.items.splice(ri(s, P.items.length), 1)[0]; say(s, `衰神作祟，${P.n}掉了「${CARDS[c][1]}」`, p) }
  }

  // 送進派出所／醫院：人移到最近的那一格，停幾天；這段時間收不到過路費
  const AT = { jail: '派出所', clinic: '醫院' };
  function sendTo(s, p, kind, days) {
    const P = s.pl[p]; if (P.god === 'fu') { say(s, `福神保佑，${P.n}躲過一劫`, p); return false } if (P.god === 'shuai') days++;
    const d = i => Math.min(wrap(i - P.pos), wrap(P.pos - i)), to = TILES.map((t, i) => i).filter(i => TILES[i][0] === kind).sort((a, b) => d(a) - d(b))[0];
    P.pos = to; P.skip = days; P.at = kind; say(s, `${P.n}被送進${AT[kind]}，${days} 天不能動、也收不到過路費`, p); s.ev.push({ k: 'warp' }); return true;
  }
  // 一個人回合開始
  function begin(s) {
    if (s.over) return; const P = s.pl[s.cur]; s.ph = 'pre'; s.q = null; s.dice = [];
    if (P.god) { if (--P.gd <= 0) { say(s, `${GODS[P.god][0]}離開了${P.n}`, s.cur); P.god = null } }
    if (P.skip > 0) { P.skip--; say(s, `${P.n}${P.at ? '還在' + AT[P.at] : '在休息'}，停一天`, s.cur); s.ph = 'end'; return }
    P.at = null;
    s.q = { k: 'pre' };
    if (s.day > 0 && canDuel(s, s.cur) && R(s) < .1) meet(s, s.cur);   // 挑戰不是按出來的，是突然遇上
  }
  // 狹路相逢：隨機找一個人、隨機一種要分勝負的比賽。真人先出招（s.q.first＝對手）
  const MEET = ['rps', 'look', 'fist', 'dice', 'coin', 'odd', 'hand', 'palm', 'card', 'wheel', 'red', 'ghost'];
  function meet(s, p) {
    const q = pick(s, alive(s).filter(x => x !== p)), g = pick(s, MEET), G = root.ESDuel.GAMES[g];
    if (s.pl[p].ai) return void duel(s, p, q, g, ri(s, G[2].length));
    s.q = { k: 'reply', who: p, game: g, first: q, back: { k: 'pre' } }; say(s, `${s.pl[p].n}在路上遇到${s.pl[q].n}，比一場${G[0]}！`, p); s.ev.push({ k: 'ask', p, q: p });
  }
  function roll(s) {
    const P = s.pl[s.cur]; let d;
    if (P.fix) { d = [Math.ceil(P.fix / 2), Math.floor(P.fix / 2)]; P.fix = 0 } else d = [1 + ri(s, 6), 1 + ri(s, 6)];
    s.dice = d; s.left = d[0] + d[1]; s.ph = 'move'; s.q = null; s.ev.push({ k: 'dice', d }); say(s, `${P.n}擲出 ${d[0]}＋${d[1]}＝${s.left}`, s.cur);
  }
  // 走一格；經過起點領薪水、經過銀行可以存提款（路過不問人，停下才問）、碰到神明附身、碰到路障停下
  function step1(s) {
    const P = s.pl[s.cur]; P.pos = wrap(P.pos + P.dir); s.left--; s.ev.push({ k: 'step', p: s.cur, i: P.pos });
    const t = TILES[P.pos]; let lap = false;
    if (t[0] === 'start') { const w = Math.round(2500 * s.idx); pay(s, -1, s.cur, w); P.pts += 10; lap = true; say(s, `${P.n}經過起點，領薪水 ${w.toLocaleString()} 元、點數 10`, s.cur) }
    grab(s, s.cur);
    const gi = s.gods.findIndex(g => g && g.wait <= 0 && g.i === P.pos); if (gi >= 0) { possess(s, s.cur, s.gods[gi].k); s.gods[gi].wait = 3; s.gods[gi].i = -1 }
    const bi = s.blocks.indexOf(P.pos); if (bi >= 0 && s.left > 0) { s.blocks.splice(bi, 1); s.left = 0; say(s, `${P.n}被路障擋下來了`, s.cur); s.ev.push({ k: 'blocked', i: P.pos }) }
    if (s.left <= 0) { s.ph = 'land'; land(s) }
    // 經過起點：可以挑自己一塊地加蓋一層（移動會停在這裡等回答）
    if (lap && s.pl[s.cur].god !== 'shuai') { const o = lapOpts(s, s.cur); if (o.length) s.q = { k: 'lap', o } }
    // 經過銀行也能存提（買地只收現金，不能只靠剛好停在銀行）
    else if (t[0] === 'bank' && s.left > 0 && s.ph === 'move') s.q = { k: 'bank' };
  }
  const lapOpts = (s, p, d = 1) => s.tiles.map((T, i) => i).filter(i => s.tiles[i].o === p && s.tiles[i].lv < MAXLV && s.pl[p].cash >= (upCost(s, i)) * d);
  function land(s) {
    const p = s.cur, P = s.pl[p], i = P.pos, t = TILES[i], T = s.tiles[i];
    s.ph = 'end'; s.q = null;
    if (t[0] === 'land') localEvent(s, p, t[1]);
    if (t[0] === 'land') {
      if (P.god === 'tu' && T.o !== p && !T.big) { const was = T.o; T.o = p; say(s, was < 0 ? `土地公保佑，${P.n}免費得到${t[1]}` : `土地公出手，${s.pl[was].n}的${t[1]}歸${P.n}了`, p); s.ev.push({ k: 'buy', i, p }) }
      else if (T.o < 0) { const c = price(s, i); if (P.god === 'shuai') say(s, `衰神纏身，${P.n}不能買地`, p); else if (P.cash >= c) s.q = { k: 'buy', i, c }; else say(s, `${P.n}現金不夠買${t[1]}，先去銀行領`, p) }
      else if (T.o === p) { if (T.lv < MAXLV && P.god !== 'shuai') { const c = upCost(s, i); if (P.cash >= c) s.q = { k: 'up', i, c } } }
      else if (s.pl[T.o].alive) {
        const f = toll(s, i), O = s.pl[T.o];
        if (O.at && O.skip >= 0) { say(s, `${O.n}在${AT[O.at]}，收不到過路費`, p); return }
        if (P.items.includes('buy') && P.cash >= value(s, i)) { s.q = { k: 'force', i, c: value(s, i), f }; return }
        payToll(s, p, i, f); stay(s, p, i);
      }
    } else if (t[0] === 'bank') s.q = { k: 'bank' };
    else if (t[0] === 'shop') s.q = { k: 'shop' };
    else if (t[0] === 'build') { const o = P.god === 'shuai' ? [] : lapOpts(s, p, .5); if (o.length) s.q = { k: 'lap', o, d: .5 }; else say(s, `${P.n}路過建設公司，沒有可蓋的地`, p) }
    else if (t[0] === 'fate') fate(s, p);
    else if (t[0] === 'news') news(s);
    else if (t[0] === 'point') { const n = pick(s, [10, 20, 30]); P.pts += n; say(s, `${P.n}得到點數 ${n}`, p) }
    else if (t[0] === 'game') { const seed = ri(s, 1e6); if (P.ai) ringPay(s, p, ringAuto(s), seed % 6); else s.q = { k: 'ring', seed } }
    else if (t[0] === 'jail') { if (P.god !== 'cai' && R(s) < .35) sendTo(s, p, 'jail', 2); else say(s, `${P.n}路過派出所，打聲招呼`, p) }
    else if (t[0] === 'clinic') { const a = Math.min(P.cash + P.bank, Math.round(800 * s.idx / 10) * 10); if (a) fee(s, p, -1, a); say(s, `${P.n}到醫院健檢，花了 ${a.toLocaleString()} 元`, p) }
    else if (t[0] === 'temple') { if (R(s) < .6) possess(s, p, pick(s, ['cai', 'fu', 'tu'])); else say(s, `${P.n}拜了土地公，求個平安`, p) }
  }
  // 挑戰（duel.js）：一天一次
  const canDuel = (s, p) => !!root.ESDuel && s.pl[p].duel !== s.day + 1 && alive(s).length > 1;
  // 被挑戰的是真人：先問他（s.q.who＝現在要回答的人），選完才分勝負
  const actor = s => s.q && s.q.who != null ? s.q.who : s.cur;
  function duel(s, p, q, game, choice) {
    const Q = s.pl[q], G = root.ESDuel && root.ESDuel.GAMES[game];
    if (!canDuel(s, p) || s.cur !== p || s.ph !== 'pre' || (s.q && s.q.k === 'reply') || !G || !Q || p === q || !Q.alive) return false;
    s.pl[p].duel = s.day + 1;
    if (game === 'look') return look(s, { p, q, st: 'rps', a: choice == null ? null : choice % 3, b: null, n: 1 }, s.q);
    if (!Q.ai) { s.q = { k: 'reply', who: q, game, c: choice, back: s.q }; say(s, `${s.pl[p].n}找${Q.n}玩${G[0]}，等${Q.n}出招`, p); s.ev.push({ k: 'ask', p, q }); return true }
    return settle(s, p, q, game, choice);
  }
  // 黑白切：先猜拳，贏的人指方向；指中就贏，沒指中重新猜拳，比到分出勝負
  function look(s, k, back) {
    const D = root.ESDuel, P = s.pl[k.p], Q = s.pl[k.q];
    for (;;) {
      for (const [key, i] of [['a', k.p], ['b', k.q]]) if (k[key] == null) {
        if (s.pl[i].ai) { k[key] = ri(s, k.st === 'rps' ? 3 : 4); continue }
        s.q = { k: 'reply', who: i, game: 'look', back, lk: { ...k } }; s.ev.push({ k: 'ask', p: i === k.p ? k.q : k.p, q: i }); return true;
      }
      const { a, b } = k; k.a = k.b = null;
      if (k.st === 'rps') {
        const d = (a - b + 3) % 3, hands = `${P.n}出${D.HAND_N[a]}、${Q.n}出${D.HAND_N[b]}`;
        if (!d) { k.msg = `${hands}，平手再猜`; continue }
        k.pt = d === 1 ? k.p : k.q; k.st = 'dir'; k.msg = `${hands}，${s.pl[k.pt].n}指方向`; continue;
      }
      const head = k.pt === k.p ? k.q : k.p, dirs = `${s.pl[k.pt].n}指${D.DIR[k.pt === k.p ? a : b]}、${s.pl[head].n}轉${D.DIR[k.pt === k.p ? b : a]}`;
      if (a !== b && k.n < 12) { k.n++; k.st = 'rps'; k.msg = `${dirs}，沒中，重新猜拳`; continue }
      s.q = back; const text = `${dirs}，比了 ${k.n} 回合，${s.pl[k.pt].n}贏！${D.effect({ R, ri, pick, pay, fee, HAND, GODS }, s, k.pt, head, 2)}`, title = `${P.n}和${Q.n}玩黑白切`;
      say(s, `${title}：${text}`, k.p); s.ev.push({ k: 'duel', p: k.p, q: k.q, win: k.pt, game: 'look', show: { a, b }, title, d: text }); return true;
    }
  }
  function settle(s, p, q, game, choice, reply) {
    const r = root.ESDuel.play({ R, ri, pick, pay, fee, HAND, GODS }, s, p, q, game, choice, reply); if (!r) return false;
    const title = `${s.pl[p].n}找${s.pl[q].n}玩${root.ESDuel.GAMES[game][0]}`;
    say(s, `${title}：${r.text}`, p); s.ev.push({ k: 'duel', p, q, win: r.win, game, show: r.show || {}, title, d: r.text });
    return true;
  }
  // 在地事件（local.js）：走到某地三成機率遇到當地的事。只動小錢和點數，付不出就付到剩 0
  function localEvent(s, p, name) {
    if (!root.ESLocal || R(s) >= .3) return; const list = root.ESLocal.filter(e => e[0].test(name)); if (!list.length) return;
    const [, text, money, pts] = pick(s, list), P = s.pl[p]; let m = Math.round(money * 2 * s.idx / 10) * 10;
    if (m > 0) pay(s, -1, p, m); else if (m < 0) { m = -Math.min(P.cash + P.bank, -m); const w = Math.min(P.bank, -m); P.bank -= w; P.cash -= -m - w; s.burn -= m }
    P.pts += pts;
    const d = `${text}${m ? `（${m > 0 ? '+' : '−'}${Math.abs(m).toLocaleString()} 元）` : ''}${pts ? `（點數 +${pts}）` : ''}`;
    say(s, `${name}：${P.n}${d}`, p); if (!P.ai) s.ev.push({ k: 'card', t: '在地', d }); else s.ev.push({ k: 'local', p, m, pts });
  }
  // 夜市套圈圈：玩家在畫面上丟（ring.js），電腦抽分。獎品同一個只能套一次，最多 20＋10＋10＝40 點
  const MINI = ['套圈圈', '射氣球', '打蚊子', '撈金魚', '彈珠台', '黃金礦坑'];   // 畫面是 Playground 那幾款的 15 秒短局（../pg-mini.js）
  const ringPay = (s, p, n, g = 0) => { n = Math.max(0, Math.min(40, n | 0)); s.pl[p].pts += n; say(s, n ? `${s.pl[p].n}玩${MINI[g]}贏到點數 ${n}` : `${s.pl[p].n}玩${MINI[g]}槓龜了`, p) };
  function ringAuto(s) {
    const left = [20, 10, 10, 5, 5, 5]; let n = 0;
    for (let i = 0; i < 3; i++) { const x = R(s), v = x < .55 ? 0 : x < .8 ? 5 : x < .95 ? 10 : 20, at = left.indexOf(v); if (at >= 0) { left.splice(at, 1); n += v } }
    return n;
  }
  const floors = (s, p, i) => Math.min(MAXLV - s.tiles[i].lv, s.pl[p].god === 'fu' ? 2 : 1);   // 福神：多蓋一層
  function payToll(s, p, i, f) {
    const P = s.pl[p], o = s.tiles[i].o, O = s.pl[o];
    if (P.god === 'cai') { say(s, `財神保佑，${P.n}免付過路費`, p); return }
    const k = P.items.indexOf('free'); if (k >= 0) { P.items.splice(k, 1); say(s, `${P.n}用了免費通行，不用付${O.n}過路費`, p); return }
    const g = fee(s, p, o, f); say(s, `${P.n}付給${O.n}過路費 ${g.toLocaleString()} 元`, p); s.ev.push({ k: 'toll', p, o, a: g });
  }
  const stay = (s, p, i) => { const P = s.pl[p]; if (P.alive && big(s, i) === 'hotel' && P.god !== 'cai') { P.skip = Math.max(P.skip || 0, 1); say(s, `${P.n}在大飯店住了一晚`, p) } };
  // 命運：台灣日常。金額在範圍內隨機（乘物價指數）
  const amt = (s, lo, hi) => Math.round((lo + R(s) * (hi - lo)) * s.idx / 100) * 100;
  const gain = (text, lo, hi) => (s, p) => { const a = amt(s, lo, hi); pay(s, -1, p, a); return `${text}，拿到 ${a.toLocaleString()} 元` };
  const lose = (text, lo, hi) => (s, p) => { const a = amt(s, lo, hi); fee(s, p, -1, a); return `${text}，花了 ${a.toLocaleString()} 元` };
  const points = (text, n) => (s, p) => { s.pl[p].pts += n; return `${text}，得到點數 ${n}` };
  const rest = (text, n) => (s, p) => { s.pl[p].skip = n; return `${text}，休息 ${n} 天` };
  const admit = (text, kind, days) => (s, p) => { return sendTo(s, p, kind, days) ? `${text}，進${AT[kind]}` : `${text}，但有福神罩著` };
  const fromAll = (text, lo, hi) => (s, p) => { const a = amt(s, lo, hi); for (const q of alive(s)) if (q !== p) fee(s, q, p, a); return `${text}，每人給 ${a.toLocaleString()} 元` };
  const toAll = (text, lo, hi) => (s, p) => { const a = amt(s, lo, hi); for (const q of alive(s)) if (q !== p && s.pl[p].alive) fee(s, p, q, a); return `${text}，每人 ${a.toLocaleString()} 元` };
  const card = text => (s, p) => { const P = s.pl[p]; if (P.items.length >= HAND) { P.pts += 20; return `${text}，手上滿了，換點數 20` } const k = pick(s, Object.keys(CARDS)); P.items.push(k); return `${text}，抽到「${CARDS[k][1]}」` };
  const bless = text => (s, p) => { possess(s, p, pick(s, ['cai', 'fu', 'tu'])); return text };
  const FATE = [
    gain('統一發票中獎', 1000, 10000), gain('撿到錢包送派出所，領謝禮', 1000, 3000), gain('尾牙摸彩中獎', 3000, 8000), gain('老家頂樓出租給基地台', 2000, 4000), gain('排隊名店代買賺跑腿費', 1000, 2000),
    gain('夜市套圈圈套中大獎轉賣', 1000, 2500), gain('阿嬤偷偷塞給你零用錢', 1500, 3500),
    lose('機車違停被拖吊', 600, 1500), lose('手機掉進火鍋', 1500, 3000), lose('冷氣開整個夏天，電費單來了', 1000, 3000), lose('喜帖一次收到三張', 1800, 3600), lose('超速被測速照相拍到', 800, 2000), lose('手搖飲揪團，結果你付錢', 300, 900),
    (s, p) => { let n = 0; s.tiles.forEach(t => { if (t.o === p) n += t.lv }); const each = Math.round(300 * s.idx), a = each * n; fee(s, p, -1, a); return `房屋稅單來了，每層 ${each} 元，共 ${a.toLocaleString()} 元` },
    admit('吃壞肚子掛急診', 'clinic', 2), rest('颱風假睡過頭', 1), admit('追垃圾車扭到腳', 'clinic', 1), admit('闖紅燈還拒絕臨檢', 'jail', 2),
    points('幫忙推攤車', 30), points('捷運上讓座被讚美', 20), points('淨灘一整天', 40),
    fromAll('生日到了收紅包', 300, 1000), toAll('請大家喝珍奶', 200, 600), toAll('中秋烤肉你出肉錢', 300, 700),
    card('廟口摸彩'), card('超商集點換到好東西'),
    bless('過年搶到頭香，好神明跟著你'), bless('媽祖遶境幫忙扛轎，神明保佑'),
    (s, p) => { const P = s.pl[p], a = Math.round(P.bank * .1); P.bank += a; s.mint += a; return `銀行週年慶，存款加一成 ${a.toLocaleString()} 元` }
  ];
  function fate(s, p) { const f = pick(s, FATE), t = f(s, p); say(s, `命運：${s.pl[p].n}${t}`, p); s.ev.push({ k: 'card', t: '命運', d: t }) }
  // 新聞：影響全部人或某個縣市
  const floorDown = (s, g) => { let c = 0; s.tiles.forEach((T, i) => { if (tile(i)[2] === g && T.lv > 0) { T.lv--; c++ } }); return c };
  const boom = (s, text, days) => { const g = pick(s, Object.keys(GROUP)); s.boom[g] = days; return `${GROUP[g][0]}${text}，地價和過路費漲五成（${days} 天）` };
  const everyone = (s, text, lo, hi, sign) => { const a = amt(s, lo, hi); for (const q of alive(s)) { if (sign > 0) pay(s, -1, q, a); else if (!s.over && s.pl[q].alive) fee(s, q, -1, a) } return `${text}，每人${sign > 0 ? '領' : '付'} ${a.toLocaleString()} 元` };
  const NEWS = [
    s => boom(s, '要蓋捷運', 6), s => boom(s, '辦燈會，人擠人', 3), s => boom(s, '夜市上美食節目', 4), s => boom(s, '媽祖遶境經過，香客塞爆', 3),
    s => { const g = pick(s, Object.keys(GROUP)), c = floorDown(s, g); return `颱風掃過${GROUP[g][0]}，${c ? c + ' 間房子各少一層' : '還好沒有災情'}` },
    s => { const g = pick(s, Object.keys(GROUP)), c = floorDown(s, g); return `${GROUP[g][0]}地震，${c ? c + ' 間房子各少一層' : '虛驚一場'}` },
    s => everyone(s, '政府發消費券', 600, 2000, 1), s => everyone(s, '普發現金', 1000, 3000, 1), s => everyone(s, '油電雙漲', 500, 1500, -1),
    s => { for (const q of alive(s)) { const P = s.pl[q], a = Math.round(P.bank * .05); P.bank += a; s.mint += a } return '央行升息，大家存款多半成' },
    s => { s.idx = Math.round((s.idx + .1) * 10) / 10; return `菜價飆漲，物價指數變成 ${s.idx}` },
    s => { for (const q of alive(s)) { const P = s.pl[q]; if (P.items.length < HAND) P.items.push(pick(s, Object.keys(CARDS))) } return '百貨週年慶抽獎，每人送一張卡片' },
    s => { for (const q of alive(s)) s.pl[q].pts += 20; return '全民集點活動，每人點數 20' }
  ];
  function news(s) { const t = pick(s, NEWS)(s); say(s, '新聞：' + t); s.ev.push({ k: 'card', t: '新聞', d: t }) }
  // 用卡（擲骰前）。arg：遙控骰子＝點數 2～12、路障＝前方幾格
  function useCard(s, k, arg) {
    const p = s.cur, P = s.pl[p], at = P.items.indexOf(k); if (at < 0 || s.ph !== 'pre') return false; let t = '';
    if (k === 'dice') { P.fix = Math.max(2, Math.min(12, arg | 0 || 7)); t = `用遙控骰子，指定 ${P.fix} 點` }
    else if (k === 'block') { const i = wrap(P.pos + P.dir * Math.max(1, Math.min(6, arg | 0 || 3))); if (!s.blocks.includes(i)) s.blocks.push(i); t = `在${TILES[i][1]}放了路障` }
    else if (k === 'avg') { const a = alive(s), m = Math.floor(a.reduce((x, q) => x + s.pl[q].cash, 0) / a.length); let r = a.reduce((x, q) => x + s.pl[q].cash, 0) - m * a.length; for (const q of a) s.pl[q].cash = m; s.burn += r; t = `用均富卡，大家現金都變成 ${m.toLocaleString()} 元` }
    else if (k === 'wreck') { let b = -1; for (let d = -8; d <= 8; d++) { const i = wrap(P.pos + d), T = s.tiles[i]; if (T.o >= 0 && T.o !== p && T.lv > 0 && (b < 0 || T.lv > s.tiles[b].lv || T.lv === s.tiles[b].lv && price(s, i) > price(s, b))) b = i } if (b < 0) return false; s.tiles[b].lv--; t = `拆了${s.pl[s.tiles[b].o].n}在${TILES[b][1]}的房子一層`; s.ev.push({ k: 'wreck', i: b }) }
    else if (k === 'turn') { P.dir = -P.dir; t = '用迴轉卡，換方向走' }
    else if (k === 'tax') { const q = alive(s).filter(x => x !== p).sort((x, y) => s.pl[y].cash + s.pl[y].bank - s.pl[x].cash - s.pl[x].bank)[0]; if (q == null) return false; const Q = s.pl[q], a = Math.round((Q.cash + Q.bank) * .3), w = Math.min(Q.bank, a); Q.bank -= w; Q.cash -= a - w; s.burn += a; t = `查${s.pl[q].n}的稅，罰了 ${a.toLocaleString()} 元` }
    else if (k === 'frame') { const q = alive(s).filter(x => x !== p && !s.pl[x].at).sort((x, y) => assets(s, y) - assets(s, x))[0]; if (q == null) return false; sendTo(s, q, 'jail', 2); t = `檢舉${s.pl[q].n}` }
    else if (k === 'god') { possess(s, p, pick(s, ['cai', 'fu', 'tu'])); t = '用請神卡' }
    else if (k === 'bye') { if (!P.god) return false; t = `把${GODS[P.god][0]}送走了`; P.god = null }
    else return false;
    P.items.splice(at, 1); say(s, `${P.n}${t}`, p); s.ev.push({ k: 'use', c: k }); return true;
  }
  // 回答問題。buy/up/force：true＝要；bank：{dep:存入金額, wd:領出金額}；shop：卡片代號或 null
  function answer(s, a) {
    const q = s.q, p = s.cur, P = s.pl[p]; if (!q) return;
    if (q.k === 'reply' && q.first != null) { const n = root.ESDuel.GAMES[q.game][2].length; s.q = q.back; duel(s, p, q.first, q.game, Number.isInteger(a) ? a : ri(s, n)); return }
    if (q.k === 'reply' && q.lk) { const k = { ...q.lk }, n = k.st === 'rps' ? 3 : 4; k[q.who === k.p ? 'a' : 'b'] = Number.isInteger(a) && a >= 0 && a < n ? a : ri(s, n); look(s, k, q.back); return }
    if (q.k === 'reply') { s.q = q.back; settle(s, p, q.who, q.game, q.c, Number.isInteger(a) ? a : ri(s, root.ESDuel.REPLY[q.game].length)); return }
    if (q.k === 'pre') { if (a && a.use) { useCard(s, a.use, a.arg); return } if (a && a.duel) { duel(s, p, a.duel.q, a.duel.game, a.duel.pick); return } if (a && a.stock) { trade(s, p, a.stock.k, a.stock.n); return } if (a && a.merge) { merge(s, p, a.merge.i, a.merge.kind); return } roll(s); return }
    s.q = null;
    if (q.k === 'ring') { ringPay(s, p, a, q.seed % 6); return }
    if (q.k === 'lap') { if (a != null && a !== false && q.o.includes(a)) { pay(s, p, -1, upCost(s, a) * (q.d || 1)); if (P.alive) { s.tiles[a].lv += floors(s, p, a); say(s, `${P.n}在${TILES[a][1]}蓋到 ${s.tiles[a].lv} 層`, p); s.ev.push({ k: 'up', i: a, p }) } } return }
    if (q.k === 'buy' && a) { pay(s, p, -1, q.c); if (P.alive) { s.tiles[q.i].o = p; say(s, `${P.n}買下${TILES[q.i][1]}`, p); s.ev.push({ k: 'buy', i: q.i, p }) } }
    else if (q.k === 'up' && a) { pay(s, p, -1, q.c); if (P.alive) { s.tiles[q.i].lv += floors(s, p, q.i); say(s, `${P.n}在${TILES[q.i][1]}蓋到 ${s.tiles[q.i].lv} 層`, p); s.ev.push({ k: 'up', i: q.i, p }) } }
    else if (q.k === 'force') { const o = s.tiles[q.i].o; if (a) { P.items.splice(P.items.indexOf('buy'), 1); pay(s, p, o, q.c); if (P.alive) { s.tiles[q.i].o = p; say(s, `${P.n}用強制購地買下${s.pl[o].n}的${TILES[q.i][1]}`, p); s.ev.push({ k: 'buy', i: q.i, p }) } } else payToll(s, p, q.i, q.f), stay(s, p, q.i) }
    else if (q.k === 'bank' && a) { const d = Math.max(0, Math.min(P.cash, a.dep | 0)), w = Math.max(0, Math.min(P.bank, a.wd | 0)); P.cash += w - d; P.bank += d - w; if (d) say(s, `${P.n}存了 ${d.toLocaleString()} 元`, p); if (w) say(s, `${P.n}領了 ${w.toLocaleString()} 元`, p) }
    else if (q.k === 'shop' && a && CARDS[a]) { const c = CARDS[a][0]; if (P.pts >= c && P.items.length < HAND) { P.pts -= c; P.items.push(a); say(s, `${P.n}用 ${c} 點買了${CARDS[a][1]}`, p); s.q = { k: 'shop' } } }
  }
  // 回合結束：換下一個；所有人都走過一輪＝過一天（存款利息 1%、每 4 天物價漲一成）
  function next(s) {
    if (s.over) return; const a = alive(s); let n = s.cur; do n = (n + 1) % s.pl.length; while (!s.pl[n].alive);
    if (n <= s.cur) newDay(s); if (s.over) return; s.cur = n; begin(s);
  }
  function newDay(s) {
    s.day++; s.round++;
    for (const q of alive(s)) { const P = s.pl[q], a = Math.floor(P.bank * .01); P.bank += a; s.mint += a }
    const every = s.infl == null ? 4 : s.infl; if (every && s.day % every === 0) { s.idx = Math.round((s.idx + .1) * 10) / 10; say(s, `物價上漲，物價指數 ${s.idx}`) }
    moveMarket(s);
    for (const g in s.boom) if (--s.boom[g] <= 0) delete s.boom[g];
    s.gods.forEach((g, i) => { if (g.i < 0 && --g.wait <= 0) { placeGod(s, pick(s, i ? ['qiong', 'shuai'] : ['cai', 'fu', 'tu']), i) } });
    if (s.day % 3 === 0) dropCards(s);
    if (s.mode && s.round > s.mode) finish(s); else if (s.round > 400) finish(s);
  }
  // 推進一步（沒有要等人回答時）。回傳 true＝有動作
  function tick(s) {
    if (s.over) return false;
    if (s.q) { if (s.pl[actor(s)].ai) { ai(s); return true } return false }
    if (s.ph === 'move') { step1(s); return true }
    if (s.ph === 'end') { next(s); return true }
    return false;
  }

  // ===== 電腦：只看公開資訊，不偷看骰子 =====
  // land 愛買地、safe 保守（留現金、愛存錢）、card 愛用卡片；rand＝亂玩（測試用）、smart＝認真玩（測試用）
  const AIW = { lb: .5, lu: .35, sb: .35, su: .2, cb: .45, cu: .2 };
  function ai(s) {
    if (s.q && s.q.k === 'reply') { answer(s); return }
    if (s.q && s.q.k === 'pre' && s.pl[s.cur].ai !== 'rand') { const p = s.cur, P = s.pl[p], m = market(s), h = shares(P);
      const k = h.findIndex((n, i) => n && m.px[i] > BASE * 1.25); if (k >= 0) trade(s, p, k, -h[k]);
      else if (P.bank > 8000 * s.idx && R(s) < .08) trade(s, p, m.px.indexOf(Math.min(...m.px)), 2);
      const o = mergeOpts(s, p)[0]; if (o && P.cash >= mergeCost(s, ...o) && P.cash + P.bank > mergeCost(s, ...o) * 2.5) merge(s, p, o[0], R(s) < .6 ? 'mall' : 'hotel');
    }
    const p = s.cur, P = s.pl[p], q = s.q, st = P.ai, tot = P.cash + P.bank, rnd = st === 'rand';
    const reserve = { land: 1750, safe: 6300, card: 3500, smart: 2800, rand: 0 }[st] * s.idx;
    if (q.k === 'pre') {
      const want = rnd ? (P.items.length && R(s) < .3 ? pick(s, P.items) : null) : pickCard(s, p);
      if (want && useCard(s, want.k || want, want.arg)) return; roll(s); return;
    }
    // 電腦有個性也會猶豫（買地／加蓋的意願），認真玩的測試機器人不猶豫
    const will = { land: [AIW.lb, AIW.lu], safe: [AIW.sb, AIW.su], card: [AIW.cb, AIW.cu], smart: [1, 1] }[st];
    if (q.k === 'buy') return answer(s, rnd ? R(s) < .55 : tot - q.c > reserve * (st === 'land' ? .5 : 1) && R(s) < will[0]);
    if (q.k === 'lap') {   // 挑加蓋後過路費最高的那塊
      const keep = reserve * (st === 'safe' ? 1.6 : st === 'smart' ? .8 : 1.1), best = q.o.filter(i => tot - (upCost(s, i)) > keep).sort((a, b) => run(s, b).length * price(s, b) - run(s, a).length * price(s, a) || s.tiles[b].lv - s.tiles[a].lv)[0];
      return answer(s, rnd ? (R(s) < .45 && q.o.length ? pick(s, q.o) : null) : best != null && R(s) < Math.min(1, will[1] * 2) ? best : null);
    }
    if (q.k === 'up') return answer(s, rnd ? R(s) < .45 : tot - q.c > reserve * (st === 'safe' ? 1.6 : st === 'smart' ? .8 : 1.1) && R(s) < will[1]);
    if (q.k === 'force') return answer(s, rnd ? R(s) < .5 : tot - q.c > reserve);
    if (q.k === 'bank') { if (rnd) return answer(s, R(s) < .5 ? { dep: Math.floor(P.cash / 2) } : { wd: Math.floor(P.bank / 2) }); const keep = (st === 'safe' ? 9000 : 13500) * s.idx; return answer(s, P.cash > keep ? { dep: P.cash - keep } : { wd: Math.min(P.bank, keep - P.cash) }) }
    if (q.k === 'shop') { const k = rnd ? (R(s) < .5 ? pick(s, Object.keys(CARDS)) : null) : shopPick(s, p); return answer(s, k && P.pts >= CARDS[k][0] && P.items.length < HAND ? k : null) }
    answer(s, q.k === 'ring' ? ringAuto(s) : null);
  }
  function shopPick(s, p) { const P = s.pl[p], want = P.ai === 'card' ? ['free', 'wreck', 'tax', 'dice', 'avg', 'buy', 'block', 'god'] : P.ai === 'smart' ? ['free', 'dice', 'wreck', 'god', 'buy'] : ['free', 'dice']; for (const k of want) if (P.pts >= CARDS[k][0] && P.items.filter(x => x === k).length < 2) return k; return null }
  function pickCard(s, p) {
    const P = s.pl[p], has = k => P.items.includes(k), st = P.ai;
    if (P.god && !GODS[P.god][1] && has('bye')) return 'bye';
    if (has('god') && !P.god) return 'god';
    if (st === 'land' && P.items.length < 2 && R(s) < .5) return null;
    if (has('dice')) { let b = 0, bv = -1; for (let n = 2; n <= 12; n++) { const i = wrap(P.pos + P.dir * n), T = s.tiles[i], t = TILES[i]; let v = 0; if (t[0] === 'land') v = T.o < 0 ? 3 : T.o === p ? 2 : -toll(s, i) / 1000; else if (t[0] === 'fate' || t[0] === 'news') v = .5; else if (t[0] === 'point' || t[0] === 'shop' || t[0] === 'game') v = 1; if (v > bv) { bv = v; b = n } } let danger = 0; for (let n = 2; n <= 12; n++) { const i = wrap(P.pos + P.dir * n), T = s.tiles[i]; if (T.o >= 0 && T.o !== p) danger++ } if (danger >= 4 || st === 'card') return { k: 'dice', arg: b } }
    if (has('wreck') && (st === 'card' || st === 'smart')) { for (let d = -8; d <= 8; d++) { const T = s.tiles[wrap(P.pos + d)]; if (T.o >= 0 && T.o !== p && T.lv >= 2) return 'wreck' } }
    if (has('tax') && st !== 'land') return 'tax';
    if (has('frame') && st !== 'land') return 'frame';
    if (has('avg')) { const a = alive(s), m = a.reduce((x, q) => x + s.pl[q].cash, 0) / a.length; if (P.cash < m * .6) return 'avg' }
    if (has('block') && st === 'card') return { k: 'block', arg: 2 + ri(s, 4) };
    return null;
  }
  // 排行榜分數：總資產每 100 元 1 分（上限 3000）＋名次獎勵（1000／400／150／0）；不滿 10 天或你破產＝不上榜
  function score(s) { if (!s.over || s.online || s.custom || s.round < 11 || !s.pl[0].alive) return null; const r = s.rank.indexOf(0); return Math.min(3000, Math.floor(assets(s, 0) / 100)) + ([1000, 400, 150][r] || 0) }
  const save = s => JSON.stringify(Object.assign({}, s, { ev: [] })), load = t => { const s = JSON.parse(t); s.map = s.map || 'tw'; s.size = s.size || 100; if (root.ES.use) root.ES.use(s.map, s.size); if (s.tiles.length !== TILES.length) throw new Error('舊地圖的存檔'); s.ev = []; return s };
  root.ES = { BIG, big, merge, mergeOpts, mergeCost, STOCKS, market, shares, stockValue, trade, canDuel, duel, actor, N: TILES.length, TILES, POS, PATH, GROUP, CARDS, GODS, NAMES, MAXP, MAXLV, HAND, START_CASH, START_BANK, newGame, tick, answer, useCard, roll, price, upCost, value, toll, toll1, run, assets, rank, score, alive, save, load, ai, wrap, AIW };
})(typeof window === 'undefined' ? globalThis : window);
