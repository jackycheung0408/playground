// 刮刮樂老闆：規則核心。不碰畫面、存檔與亂數函式（測試直接拿來跑）。
// 全部是遊戲幣模擬，彩券名稱、獎項都是自創的。
"use strict";
const START_CASH = 3000, WHOLE = 0.8, PACK = 10, DAYS = 7;

function hashStr(s) { let h = 2166136261 >>> 0; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
function rngOf(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const R = (...k) => rngOf(hashStr(k.join("|")));
function pickW(w, u) { const s = w.reduce((a, b) => a + b, 0); let x = u * s; for (let i = 0; i < w.length; i++) { x -= w[i]; if (x < 0) return i } return w.length - 1 }
function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a }
// 台灣日期（UTC+8）
function dayKeyAt(ms) { return new Date(ms + 8 * 3600e3).toISOString().slice(0, 10) }
const dailySeed = dk => "scratch-" + dk;

// ---- 彩券（全部自創） ----
// tri：刮出 3 個相同金額就得該金額；num：你的號碼對中「中獎號碼」就得那格的金額
const TICKETS = [
  { id: "mango", name: "芒果冰冰", face: 20, kind: "tri", cells: 6, top: 2000, lvl: 1, icon: "🥭", c1: "#ffe27a", c2: "#ff9a2e", ink: "#6b3300" },
  { id: "chick", name: "鹹酥雞連線", face: 50, kind: "num", cells: 6, top: 10000, lvl: 1, icon: "🍗", c1: "#ffe1b0", c2: "#d97b2b", ink: "#552700" },
  { id: "boba", name: "珍珠爆爆", face: 100, kind: "tri", cells: 9, top: 50000, lvl: 2, icon: "🧋", c1: "#f1d5b0", c2: "#8a5a33", ink: "#3a2210" },
  { id: "typh", name: "颱風假", face: 200, kind: "num", cells: 8, top: 200000, lvl: 3, icon: "🌀", c1: "#b6e3ff", c2: "#2a6fd6", ink: "#0b2f66" },
  { id: "moon", name: "月老紅線", face: 500, kind: "tri", cells: 9, top: 200000, lvl: 4, icon: "💞", c1: "#ffc2d3", c2: "#d6336c", ink: "#5c0a26" },
  { id: "pot", name: "火鍋九宮格", face: 1000, kind: "tri", cells: 9, top: 500000, lvl: 5, icon: "🍲", c1: "#ffc1ad", c2: "#c0392b", ink: "#4a0d05" },
];
const TT = Object.fromEntries(TICKETS.map(t => [t.id, t]));
const TIERS = [1, 2, 5, 10, 50], TP = [.15, .10, .05, .02, .004], TOPP = .0008;
function prizeOf(t, u) { let acc = TOPP; if (u < acc) return t.top; for (let i = TIERS.length - 1; i >= 0; i--) { acc += TP[i]; if (u < acc) return t.face * TIERS[i] } return 0 }
function winRate() { return TOPP + TP.reduce((a, b) => a + b, 0) }
function payoutRate(t) { return (TOPP * t.top + TIERS.reduce((a, m, i) => a + TP[i] * m * t.face, 0)) / t.face }

// 票面排法：同一張票的格子內容
function layoutOf(t, prize, r) {
  const pool = [...new Set([1, 2, 5, 10, 20, 50, 100].map(m => m * t.face).concat(t.top))];
  if (t.kind === "tri") {
    const a = [], cnt = {};
    if (prize) { a.push(prize, prize, prize); cnt[prize] = 3 }
    while (a.length < t.cells) { const v = pool[Math.floor(r() * pool.length)]; if (v === prize || (cnt[v] || 0) >= 2) continue; cnt[v] = (cnt[v] || 0) + 1; a.push(v) }
    return { cells: shuffle(a, r).map(v => ({ v })) };
  }
  const k = t.cells >= 8 ? 3 : 2, nums = shuffle(Array.from({ length: 39 }, (_, i) => i + 1), r);
  const win = nums.slice(0, k).sort((a, b) => a - b), rest = nums.slice(k);
  const cells = rest.slice(0, t.cells).map(n => ({ n, v: pool[Math.floor(r() * pool.length)] }));
  if (prize) { const j = Math.floor(r() * t.cells); cells[j] = { n: win[Math.floor(r() * k)], v: prize } }
  return { win, cells };
}
// 從票面算出中多少（測試用來核對；畫面也用它標出中獎格）
function judge(t, lay) {
  if (t.kind === "tri") {
    const cnt = {}; for (const c of lay.cells) cnt[c.v] = (cnt[c.v] || 0) + 1;
    const hit = Object.keys(cnt).filter(v => cnt[v] >= 3).map(Number);
    const prize = hit.reduce((a, b) => a + b, 0);
    return { prize, hl: lay.cells.map(c => hit.includes(c.v)) };
  }
  const hl = lay.cells.map(c => lay.win.includes(c.n));
  return { prize: lay.cells.reduce((a, c, i) => a + (hl[i] ? c.v : 0), 0), hl };
}

// ---- 客人 ----
const CUST = [
  { id: "stu", name: "學生", face: "🧑‍🎓", w: 3, bud: [20, 60], q: [1, 2], help: .65, tip: [10, 25] },
  { id: "work", name: "上班族", face: "🧑‍💼", w: 3, bud: [50, 220], q: [1, 2], help: .5, tip: [15, 40] },
  { id: "ama", name: "阿嬤", face: "👵", w: 2, bud: [20, 120], q: [1, 3], help: .95, tip: [25, 60] },
  { id: "tour", name: "觀光客", face: "🧳", w: 1.5, bud: [20, 600], q: [2, 3], help: .8, tip: [20, 50] },
  { id: "boss", name: "大老闆", face: "🤵", w: 0, bud: [200, 1200], q: [1, 3], help: .6, tip: [60, 150] },
];
const CT = Object.fromEntries(CUST.map(c => [c.id, c]));

// ---- 升級 ----
const UPS = [
  { id: "lvl", name: "擴大店面", icon: "🏪", costs: [1500, 4000, 10000, 25000], desc: "貨架多一格、解鎖更貴的彩券、客人 +1" },
  { id: "light", name: "霓虹招牌", icon: "💡", costs: [800, 2500, 6000], desc: "每級每天客人 +2" },
  { id: "nail", name: "金指甲", icon: "💅", costs: [600, 2000], desc: "一次刮更寬，刮得更快" },
  { id: "cat", name: "招財貓", icon: "🐱", costs: [1000, 3000], desc: "每級小費 +25%" },
  { id: "board", name: "中獎紅榜", icon: "📜", costs: [1500], desc: "開出大獎時人氣加倍" },
  { id: "ac", name: "冷氣", icon: "❄️", costs: [1200], desc: "人氣掉得慢，手速判定放寬" },
];
const UT = Object.fromEntries(UPS.map(u => [u.id, u]));

function newShop(mode, seed, dayKey) {
  return { v: 1, mode, seed: String(seed), dayKey: dayKey || null, day: 1, cash: START_CASH, pop: 10, up: { lvl: 0, light: 0, nail: 0, cat: 0, board: 0, ac: 0 }, spent: 0, stock: {}, hot: null, phase: "prep", open: null, done: false, stats: { sold: 0, helped: 0, wins: 0, best: 0, tips: 0, lost: 0 }, hist: [] };
}
const lvlOf = S => 1 + S.up.lvl, slotsOf = S => 2 + S.up.lvl;
const custCount = S => Math.min(18, 5 + lvlOf(S) + 2 * S.up.light + Math.floor(S.pop / 8));
const fastSec = S => S.up.ac ? 7 : 5.5;
const packCost = t => Math.round(t.face * PACK * WHOLE);
const usedSlots = S => TICKETS.filter(t => S.stock[t.id] > 0).length;
function canBuyPack(S, id) {
  const t = TT[id]; if (!t || S.phase !== "prep") return "phase"; if (t.lvl > lvlOf(S)) return "locked";
  if (!(S.stock[id] > 0) && usedSlots(S) >= slotsOf(S)) return "slots"; if (S.cash < packCost(t)) return "cash"; return "";
}
function buyPack(S, id) { if (canBuyPack(S, id)) return false; S.cash -= packCost(TT[id]); S.stock[id] = (S.stock[id] || 0) + PACK; return true }
function returnStock(S, id) { const n = S.stock[id] || 0; if (!n || S.phase !== "prep") return false; S.cash += Math.round(n * TT[id].face * WHOLE); S.stock[id] = 0; return true }
function upCost(S, id) { const u = UT[id], k = S.up[id]; return k < u.costs.length ? u.costs[k] : null }
function buyUp(S, id) { const c = upCost(S, id); if (c == null || S.cash < c || S.phase !== "prep") return false; S.cash -= c; S.spent += c; S.up[id]++; return true }
function assets(S) { let v = S.cash + S.spent * .5; for (const t of TICKETS) v += (S.stock[t.id] || 0) * t.face * WHOLE; return Math.round(v) }

function openDay(S) {
  if (S.phase !== "prep" || S.done) return false;
  S.phase = "open"; S.open = { n: custCount(S), ci: 0, sales: 0, sold: 0, tips: 0, bonus: 0, wins: 0, big: 0, lost: 0, helped: 0, fast: 0, start: assets(S) };
  return true;
}
// 第 i 位客人（只看種子、天數、店面等級，同一天大家一樣）
function custAt(S, i) {
  const r = R(S.seed, S.day, i, "c");
  const w = CUST.map(c => c.id === "boss" ? Math.max(0, lvlOf(S) - 2) * 1.2 : c.w), ty = CUST[pickW(w, r())];
  const bud = Math.round(ty.bud[0] + r() * (ty.bud[1] - ty.bud[0])), qty = ty.q[0] + Math.floor(r() * (ty.q[1] - ty.q[0] + 1));
  const help = r() < ty.help, tip = Math.round(ty.tip[0] + r() * (ty.tip[1] - ty.tip[0]));
  return { i, ty: ty.id, bud, qty, help, tip, r2: r(), r3: r(), us: [r(), r(), r(), r()] };
}
function orderOf(S, c) {
  const stocked = TICKETS.filter(t => S.stock[t.id] > 0);
  if (!stocked.length) return { leave: "empty" };
  let cand = stocked.filter(t => t.face <= c.bud);
  if (!cand.length && c.r2 < .5) cand = stocked.filter(t => t.face <= c.bud * 2.5);
  if (!cand.length) return { leave: "pricey" };
  const t = cand[pickW(cand.map(t => Math.sqrt(t.face) * (S.hot === t.id ? 2 : 1)), c.r3)];
  return { t: t.id, qty: Math.min(c.qty, S.stock[t.id]) };
}
function ticketsFor(S, c, o) {
  if (o.leave) return [];
  const t = TT[o.t];
  return Array.from({ length: o.qty }, (_, k) => { const prize = prizeOf(t, c.us[k]); return { t: t.id, prize, lay: layoutOf(t, prize, R(S.seed, S.day, c.i, k, t.id)), no: hashStr([S.seed, S.day, c.i, k].join(":")) % 900000 + 100000 } });
}
// 現在這位客人要什麼（不改狀態）
function current(S) { if (!S.open || S.open.ci >= S.open.n) return null; const c = custAt(S, S.open.ci), o = orderOf(S, c); return { c, o, tix: ticketsFor(S, c, o) } }
// 結帳：secPer＝幫刮時平均每張幾秒（客人自己刮就不用）
function settle(S, secPer) {
  const cur = current(S); if (!cur) return null;
  const { c, o, tix } = cur, D = S.open, out = { c, o, tix, tip: 0, bonus: 0, fast: false, pop: 0 };
  if (o.leave) { D.lost++; S.stats.lost++; S.pop = Math.max(0, S.pop - 2); out.pop = -2; D.ci++; return out }
  const t = TT[o.t]; S.stock[o.t] -= o.qty; S.cash += t.face * o.qty; D.sales += t.face * o.qty; D.sold += o.qty; S.stats.sold += o.qty;
  if (c.help) { out.fast = secPer != null && secPer <= fastSec(S); out.tip = Math.round(c.tip * (1 + .25 * S.up.cat) * (out.fast ? 1.5 : 1)); D.helped++; S.stats.helped++; if (out.fast) { D.fast++; out.pop += 1 } }
  for (const x of tix) if (x.prize > 0) {
    D.wins++; S.stats.wins++; S.stats.best = Math.max(S.stats.best, x.prize);
    out.bonus += c.help ? Math.min(5000, Math.round(x.prize * .05)) : Math.min(2500, Math.round(x.prize * .025));
    const m = x.prize / t.face, g = (x.prize === t.top ? 15 : m >= 50 ? 5 : m >= 10 ? 2 : m >= 5 ? 1 : 0) * (S.up.board ? 2 : 1);
    if (m >= 10) { S.hot = t.id; D.big++ } out.pop += g;
  }
  S.pop = Math.min(100, S.pop + out.pop); S.cash += out.tip + out.bonus; D.tips += out.tip; D.bonus += out.bonus; S.stats.tips += out.tip + out.bonus; D.ci++;
  return out;
}
function endDay(S) {
  if (S.phase !== "open" || S.open.ci < S.open.n) return null;
  const D = S.open, sum = { day: S.day, sales: D.sales, sold: D.sold, tips: D.tips, bonus: D.bonus, wins: D.wins, big: D.big, lost: D.lost, helped: D.helped, fast: D.fast, n: D.n, gain: assets(S) - D.start, assets: assets(S) };
  S.hist.push(sum); if (S.hist.length > 30) S.hist.shift();
  S.pop = Math.max(0, Math.round(10 + (S.pop - 10) * (S.up.ac ? .85 : .7))); S.day++; S.open = null; S.phase = "prep";
  if (S.mode === "daily" && S.day > DAYS) { S.done = true; S.phase = "done" }
  return sum;
}
