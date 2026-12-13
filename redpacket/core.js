// 搶紅包：純規則（不碰畫面與存檔，亂數用種子）。世界座標 360×640。
const W = 360, H = 640, TIME = 60, STUN = 1.0, COMBO_GAP = 1.2;
const PACKETS = [ // 金額、半徑、權重
  { val: 100, r: 30, w: 40, tag: '' },
  { val: 200, r: 30, w: 28, tag: '' },
  { val: 600, r: 32, w: 14, tag: '' },
  { val: 1200, r: 36, w: 5, tag: '金' },
  { val: 66, r: 24, w: 13, tag: '小' }
];
const ASKS = ['什麼時候結婚？', '薪水多少啊？', '有對象沒？', '怎麼又胖了？', '房子買了嗎？', '幾時生小孩？',
  '隔壁阿明考上台大', '工作穩定嗎？', '要不要介紹？', '還在租房子喔？', '過年怎麼瘦了？', '你表哥升經理了'];

function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 } }
function newGame(seed) { return { t: 0, left: TIME, money: 0, grabbed: 0, asked: 0, combo: 0, best: 0, last: -9, stun: 0, stunText: '', objs: [], next: 0.3, r: rng(seed), id: 0, over: false, fx: [] } }
function pick(r, arr) { let s = 0; for (const a of arr) s += a.w; let x = r() * s; for (const a of arr) { x -= a.w; if (x < 0) return a } return arr[0] }
function spawn(G) {
  const r = G.r, p = Math.min(1, G.t / TIME), qChance = .16 + p * .2;
  const fromLeft = r() < .5, x = 40 + r() * 280;
  const o = { id: ++G.id, x, y: H + 40, vx: (fromLeft ? 1 : -1) * (20 + r() * 60), vy: -(640 + r() * 150), alive: true };
  if (r() < qChance) { o.kind = 'q'; o.r = 44; o.text = ASKS[Math.floor(r() * ASKS.length)]; o.vy *= .92 }
  else { const k = pick(r, PACKETS); o.kind = 'pk'; o.r = k.r; o.val = k.val; o.tag = k.tag; o.rot = (r() - .5) * .6 }
  G.objs.push(o);
}
function step(G, dt) {
  if (G.over) return;
  G.t += dt; G.left = Math.max(0, TIME - G.t);
  if (G.stun > 0) G.stun = Math.max(0, G.stun - dt);
  G.next -= dt;
  while (G.next <= 0) { spawn(G); const p = Math.min(1, G.t / TIME); G.next += .55 - p * .3 + G.r() * .2 }
  for (const o of G.objs) { o.vy += 520 * dt; o.x += o.vx * dt; o.y += o.vy * dt; if (o.x < o.r || o.x > W - o.r) o.vx = -o.vx; if (o.y > H + 80 && o.vy > 0) o.alive = false }
  G.objs = G.objs.filter(o => o.alive);
  for (const f of G.fx) f.t += dt; G.fx = G.fx.filter(f => f.t < .8);
  if (G.left <= 0) G.over = true;
}
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy; let u = L ? ((px - ax) * dx + (py - ay) * dy) / L : 0;
  u = Math.max(0, Math.min(1, u)); const x = ax + u * dx - px, y = ay + u * dy - py; return Math.sqrt(x * x + y * y);
}
// 一段滑動：回傳事件陣列 {type:'grab',val,o} / {type:'ask',o}
function swipe(G, ax, ay, bx, by) {
  const ev = [];
  if (G.over || G.stun > 0) return ev;
  for (const o of G.objs) {
    if (!o.alive || segDist(o.x, o.y, ax, ay, bx, by) > o.r) continue;
    if (o.kind === 'q') {
      o.alive = false; G.stun = STUN; G.stunText = o.text; G.combo = 0; G.asked++;
      ev.push({ type: 'ask', o }); break;
    }
    G.combo = G.t - G.last <= COMBO_GAP ? G.combo + 1 : 1; G.last = G.t; G.best = Math.max(G.best, G.combo);
    const val = Math.round(o.val * (1 + Math.min(G.combo - 1, 10) * .1));
    o.alive = false; G.money += val; G.grabbed++;
    G.fx.push({ x: o.x, y: o.y, val, t: 0 }); ev.push({ type: 'grab', val, o });
  }
  G.objs = G.objs.filter(o => o.alive);
  return ev;
}
const MAX_SCORE = 400000;
