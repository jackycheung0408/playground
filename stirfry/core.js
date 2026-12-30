// 熱炒店喊菜：純規則（不碰畫面、存檔、亂數另外種子）
const DISHES = [
  { n: '三杯雞', a: ['三杯', '三杯的'], p: 280 },
  { n: '鳳梨蝦球', a: ['蝦球', '鳳梨那個蝦'], p: 320 },
  { n: '蒼蠅頭', a: ['蒼蠅', '韭菜花炒肉末'], p: 180 },
  { n: '炒水蓮', a: ['水蓮', '一盤水蓮'], p: 150 },
  { n: '宮保雞丁', a: ['宮保', '宮保的'], p: 220 },
  { n: '鹽酥蝦', a: ['酥蝦', '炸的那個蝦'], p: 300 },
  { n: '蛤蜊湯', a: ['蛤蜊', '一碗湯，蛤蜊的'], p: 160 },
  { n: '客家小炒', a: ['小炒', '客家的'], p: 220 },
  { n: '炒高麗菜', a: ['高麗', '高麗菜'], p: 150 },
  { n: '糖醋排骨', a: ['糖醋', '酸酸甜甜那個排骨'], p: 260 },
  { n: '菜脯蛋', a: ['菜脯', '菜脯煎蛋'], p: 120 },
  { n: '麻油腰花', a: ['腰花', '麻油的'], p: 280 }
];
const TABLES = 6, NIGHT = 180, COOK = 3.2, WOKS = 2, PASS = 6;
const SCOLD = 60;                 // 上錯被念扣的錢
const OPEN = ['老闆～', '欸少年耶', '小姐！', '阿弟仔', '來來來'];
const TAIL = ['，謝謝', '，快一點喔', '，先這樣', '', '，啤酒自己拿'];

function rngOf(seed) {
  let h = 1779033703 ^ String(seed).length;
  for (const c of String(seed)) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = h << 13 | h >>> 19 }
  let s = h >>> 0;
  return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
}
function dayKeyAt(ms) { const d = new Date(ms + 8 * 3600e3); return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0') }
const dailySeed = ms => 'stirfry-' + dayKeyAt(ms);

// 自由模式的本局狀況（劇本）：今日挑戰不用（newGame 沒給就是平常日，亂數順序和以前一模一樣）
// more 單多幾道、short 單最多幾道、abbr 講簡稱機率、fix 改口機率加多少、gap 來客間隔倍率、pat 耐心倍率、price 菜價倍率（機器人校正，見 _dev/twist.md）、tip 小費倍率、woks 炒鍋、pass 出菜口
const TWISTS = [
  { id: 'normal', n: '平常日', d: '', w: 2 },
  { id: 'party', n: '尾牙包場', d: '一桌點一大串，很有耐心', more: 1, pat: 1.35, gap: 1.35, price: 1 },
  { id: 'ball', n: '球賽轉播', d: '愛改口，但不太催', fix: 0.35, pat: 1.5, price: 1 },
  { id: 'deliv', n: '外送爆單', d: '單超多，但都點簡單的', short: 2, abbr: 0, gap: 0.6, price: 0.9 },
  { id: 'treat', n: '老闆請客', d: '菜價打折，客人不生氣', pat: 3, price: 0.85 },
  { id: 'uncle', n: '阿伯團', d: '全講簡稱，小費加倍', abbr: 1, tip: 2, price: 1 },
  { id: 'wok', n: '新炒鍋到貨', d: '三口鍋，出菜口變小', woks: 3, pass: 4, price: 1 }
];
function pickTwist(R, last) { const pool = TWISTS.filter(t => t.id !== last), tot = pool.reduce((a, t) => a + (t.w || 1), 0); let x = R() * tot; for (const t of pool) { x -= t.w || 1; if (x < 0) return t } return pool[0] }
// 依時間點產生一桌的點菜：order＝最後真正要的菜；speech＝客人講的話
function makeOrder(R, t, tw) {
  tw = tw || TWISTS[0];
  const k = t / NIGHT, pick = (n, not) => { const pool = []; for (let i = 0; i < DISHES.length; i++) if (!not.includes(i)) pool.push(i); const o = []; while (o.length < n) { const j = Math.floor(R() * pool.length); o.push(pool.splice(j, 1)[0]) } return o };
  let n = Math.min(4, 1 + Math.floor(R() * (1.6 + k * 2.6))); if (tw.more) n = Math.min(5, n + tw.more); if (tw.short) n = Math.min(n, tw.short);
  const order = pick(n, []);
  const say = i => R() < (tw.abbr != null ? tw.abbr : 0.35 + k * 0.45) ? DISHES[i].a[Math.floor(R() * DISHES[i].a.length)] : DISHES[i].n;
  const parts = order.map(say);
  let speech = OPEN[Math.floor(R() * OPEN.length)] + '，' + parts.join('、');
  if (R() < 0.15 + k * 0.5 + (tw.fix || 0)) {          // 改口
    const j = Math.floor(R() * order.length), [rep] = pick(1, order);
    speech += '……啊' + say(order[j]) + '不要了，換' + say(rep);
    order[j] = rep;
  }
  return { order, speech: speech + TAIL[Math.floor(R() * TAIL.length)] };
}

function newGame(seed, tw) {
  tw = tw || TWISTS[0];
  const R = rngOf(seed), G = { seed, R, tw, woks: tw.woks || WOKS, passMax: tw.pass || PASS, t: 0, money: 0, scold: 0, served: 0, happy: 0, left: 0, next: 1.2, uid: 1, tables: [], cook: [], pass: [], log: [], over: false };
  for (let i = 0; i < TABLES; i++) G.tables.push({ id: i + 1, st: 'empty', order: [], speech: '', want: [], pat: 0, max: 1 });
  return G;
}
const say = (G, m) => { G.log.push(m) };
const gap = t => Math.max(3.5, 13 - t / NIGHT * 9.5);

function step(G, dt) {
  if (G.over) return;
  G.t += dt;
  if (G.t >= NIGHT) { G.t = NIGHT; G.over = true; return }
  G.next -= dt;
  if (G.next <= 0) {
    const free = G.tables.filter(x => x.st === 'empty');
    if (free.length) { const T = free[Math.floor(G.R() * free.length)], o = makeOrder(G.R, G.t, G.tw), P = 26 * (G.tw.pat || 1); Object.assign(T, o, { st: 'call', want: [], pat: P, max: P }) }
    G.next = gap(G.t) * (G.tw.gap || 1);
  }
  for (const T of G.tables) {
    if (T.st === 'call' || T.st === 'wait') {
      T.pat -= dt;
      if (T.pat <= 0) { G.left++; G.scold++; if (T.st === 'wait') G.money = Math.max(0, G.money - SCOLD); say(G, { k: 'leave', t: T.id }); T.st = 'empty'; T.want = [] }
    }
  }
  let busy = 0;
  for (const c of G.cook) if (busy < G.woks) { busy++; c.left -= dt }
  for (const c of G.cook.filter(c => c.left <= 0)) { if (G.pass.length < G.passMax) { G.pass.push({ uid: G.uid++, d: c.d }); G.cook.splice(G.cook.indexOf(c), 1) } else c.left = 0 }
}

// 點開一桌聽菜（只有 call 狀態可以）
function listen(G, tid) { const T = G.tables[tid - 1]; return T && T.st === 'call' ? T.speech : null }
// 把記下來的菜喊給廚房：桌子開始等這張單（以客人真正要的為準，不在單上的菜永遠等不到）
function shout(G, tid, dishes) {
  const T = G.tables[tid - 1]; if (!T || T.st !== 'call' || !dishes.length) return false;
  T.st = 'wait'; T.want = T.order.slice(); T.pat = (34 + T.order.length * 9) * (G.tw.pat || 1); T.max = T.pat;
  for (const d of dishes) G.cook.push({ d, left: COOK });
  return true;
}
// 出菜口第 i 盤端到某桌
function serve(G, uid, tid) {
  const k = G.pass.findIndex(x => x.uid === uid), T = G.tables[tid - 1]; if (k < 0 || !T) return null;
  const d = G.pass[k].d; G.pass.splice(k, 1);
  const j = T.st === 'wait' ? T.want.indexOf(d) : -1;
  if (j < 0) { G.money = Math.max(0, G.money - SCOLD); G.scold++; say(G, { k: 'wrong', t: tid, d }); return 'wrong' }
  T.want.splice(j, 1); G.money += Math.round(DISHES[d].p * (G.tw.price || 1)); G.served++;
  if (!T.want.length) { const tip = Math.round(T.pat / T.max * 100 * (G.tw.tip || 1)); G.money += tip; G.happy++; T.st = 'empty'; say(G, { k: 'done', t: tid, tip }); return 'done' }
  return 'ok';
}
// 倒掉出菜口的菜（喊錯的）
function toss(G, uid) { const k = G.pass.findIndex(x => x.uid === uid); if (k >= 0) G.pass.splice(k, 1) }
const score = G => G.money;
