// 便利商店補貨：純邏輯（瀏覽器掛 window.RS，node 用 module.exports）
(function (root) {
  'use strict';
  const P = [
    { id: 'tea', name: '微風烏龍茶', cat: '飲料', price: 25, emo: '🍵', col: '#7bb661' },
    { id: 'soda', name: '檸檬氣泡水', cat: '飲料', price: 30, emo: '🥤', col: '#f2d14c' },
    { id: 'pork', name: '古早排骨便當', cat: '便當', price: 79, emo: '🍱', col: '#d9884a' },
    { id: 'leg', name: '香烤雞腿便當', cat: '便當', price: 89, emo: '🍗', col: '#c8643b' },
    { id: 'milk', name: '晨光鮮奶', cat: '牛奶', price: 45, emo: '🥛', col: '#8cc4f0' },
    { id: 'choco', name: '可可牛奶', cat: '牛奶', price: 35, emo: '🍫', col: '#9a6b4f' }
  ];
  const CAP = 4, TIME = 60, CUST = 2.6, RUSH = 40;   // 最後 20 秒下班人潮：客人兩倍快
  function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }
  function rng(seed) { let a = hash(String(seed)); return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  function newGame(seed) {
    const r = rng('restock-' + seed), ri = n => Math.floor(r() * n);
    const lanes = P.map((_, i) => { const a = [1 + ri(3), 2 + ri(4)].sort((x, y) => x - y); return a.map(d => ({ p: i, d })) });
    const queue = []; for (let k = 0; k < 120; k++) queue.push({ p: ri(6), d: r() < 0.16 ? -1 - ri(3) : 1 + ri(7) });
    const cust = []; for (let k = 0; k < 60; k++) cust.push(ri(6));
    return { lanes, queue, qi: 0, cust, ci: 0, t: 0, nextCust: CUST, score: 0, combo: 0, best: 0, stats: { ok: 0, bad: 0, trash: 0, out: 0 } };
  }
  const cur = g => g.queue[g.qi];
  function sorted(a) { for (let i = 1; i < a.length; i++) if (a[i].d < a[i - 1].d) return false; return true }
  // 放到第 lane 排、插在 pos（0＝最前面）
  function place(g, lane, pos) {
    const it = cur(g), L = g.lanes[lane];
    if (it.d < 0) return fail(g, 'expired', 10);
    if (it.p !== lane) return fail(g, 'wrong', 5);
    if (L.length >= CAP) return { r: 'full', pts: 0 };
    pos = Math.max(0, Math.min(L.length, pos));
    const n = L.slice(); n.splice(pos, 0, it);
    if (!sorted(n)) return fail(g, 'order', 5);
    g.lanes[lane] = n; g.qi++; g.combo++; g.best = Math.max(g.best, g.combo); g.stats.ok++;
    const pts = 10 + Math.min(g.combo, 10) * 2; g.score += pts; return { r: 'ok', pts };
  }
  function trash(g) {
    const it = cur(g); g.qi++;
    if (it.d < 0) { g.combo++; g.best = Math.max(g.best, g.combo); g.stats.trash++; g.score += 15; return { r: 'trash', pts: 15 } }
    g.combo = 0; g.stats.bad++; g.score = Math.max(0, g.score - 10); return { r: 'waste', pts: -10 };
  }
  function fail(g, r, p) { g.combo = 0; g.stats.bad++; g.score = Math.max(0, g.score - p); return { r, pts: -p } }
  // 時間前進：客人來買走某排最前面那個；缺貨扣分
  function tick(g, dt) {
    g.t += dt; const ev = [];
    while (g.t >= g.nextCust && g.t < TIME) {
      g.nextCust += g.t >= RUSH ? CUST / 2 : CUST; let lane = g.cust[g.ci++ % g.cust.length]; const c = cur(g); if (c && c.d >= 0 && g.lanes[c.p].length >= CAP) lane = c.p; const L = g.lanes[lane];
      if (L.length) { L.shift(); g.score += 3; ev.push({ lane, r: 'buy' }) } else { g.score = Math.max(0, g.score - 5); g.stats.out++; ev.push({ lane, r: 'out' }) }
    }
    return ev;
  }
  const over = g => g.t >= TIME;
  // 正確插入位置（給測試與提示用）：最後一個 d<=新品 之後
  function bestPos(g, lane) { const L = g.lanes[lane], d = cur(g).d; let i = 0; while (i < L.length && L[i].d <= d) i++; return i }
  const validScore = s => Number.isInteger(s) && s >= 0 && s <= 5000;
  function twDate(now = Date.now()) { const d = new Date(now + 8 * 3600e3); return d.toISOString().slice(0, 10) }
  const rush = g => g.t >= RUSH && g.t < TIME;
  // 結算評語（成品圖用）
  function verdict(g) {
    const s = g.stats, empty = g.lanes.filter(L => !L.length).length;
    if (s.bad === 0 && s.out === 0 && s.ok >= 20) return { name: '模範店員', say: '效期管理滿分，店長要幫你加薪！' };
    if (s.out >= 6 || empty >= 3) return { name: '空架危機', say: '客人站在空貨架前發呆…' };
    if (s.bad >= 8) return { name: '手忙腳亂', say: '價標跟效期再看清楚一點喔。' };
    if (g.best >= 15) return { name: '補貨快手', say: '連擊 ' + g.best + '，手速驚人！' };
    return { name: '稱職店員', say: '貨架整整齊齊，明天繼續加油。' };
  }
  const api = { P, CAP, TIME, RUSH, rush, verdict, newGame, cur, place, trash, tick, over, bestPos, sorted, validScore, twDate };
  if (typeof module !== 'undefined') module.exports = api; else root.RS = api;
})(this);
