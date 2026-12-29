/* 傷心小棧：規則（不碰畫面、可帶種子重現）。牌 0～51：花色 floor(c/13)（0 梅花 1 方塊 2 黑桃 3 紅心），點數 c%13（0＝2 … 12＝A）。
 * 座位 0 自己（下）、1 左、2 上、3 右；出牌順時針 0→1→2→3（照原作，左手邊先接）。 */
(function (root) {
  'use strict';
  const C2 = 0, QS = 2 * 13 + 10, END = 100, DIRS = ['L', 'R', 'A', 'N'];
  const suit = c => Math.floor(c / 13), rank = c => c % 13, pts = c => c === QS ? 13 : suit(c) === 3 ? 1 : 0;
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
  const sort = h => h.sort((a, b) => a - b);
  // 傳牌方向：第 1 手傳左、第 2 手傳右、第 3 手傳對家、第 4 手不傳，之後輪迴（原作）
  const dir = n => DIRS[(n - 1) % 4], target = (p, d) => d === 'L' ? (p + 1) % 4 : d === 'R' ? (p + 3) % 4 : (p + 2) % 4;
  function deal(s) {
    const d = Array.from({ length: 52 }, (_, i) => i); for (let i = 51; i > 0; i--) { const j = Math.floor(s.R() * (i + 1)); [d[i], d[j]] = [d[j], d[i]] }
    s.hands = [0, 1, 2, 3].map(p => sort(d.slice(p * 13, p * 13 + 13))); s.taken = [0, 0, 0, 0]; s.won = [[], [], [], []]; s.trick = []; s.broken = false; s.first = true; s.done = -1; s.played = [];
    s.dir = dir(s.n); s.phase = s.dir === 'N' ? 'play' : 'pass'; if (s.phase === 'play') begin(s);
  }
  function begin(s) { s.leader = s.turn = s.hands.findIndex(h => h.includes(C2)) }
  function newGame(o) { o = o || {}; const s = { R: rng(o.seed != null ? o.seed : Date.now()), n: 1, scores: [0, 0, 0, 0], hist: [], moon: -1 }; deal(s); return s }
  // 傳牌：picks＝四家各三張（電腦的由 aiPass 補）
  function pass(s, picks) {
    if (s.phase !== 'pass') return false; for (let p = 0; p < 4; p++) { if (!picks[p] || picks[p].length !== 3 || picks[p].some(c => !s.hands[p].includes(c))) return false }
    s.got = [[], [], [], []];
    for (let p = 0; p < 4; p++) s.hands[p] = s.hands[p].filter(c => !picks[p].includes(c));
    for (let p = 0; p < 4; p++) { const q = target(p, s.dir); s.hands[q].push(...picks[p]); s.got[q] = picks[p].slice() }
    s.hands.forEach(sort); s.phase = 'play'; begin(s); return true;
  }
  // 能出的牌（原作）：第一墩先出梅花 2；要跟花色；第一墩沒得跟也不能墊分牌（除非手上全是分牌）；紅心沒破不能領（除非只剩紅心）
  function legal(s, p) {
    const h = s.hands[p]; if (!h.length) return [];
    if (!s.trick.length) {
      if (s.first) return h.includes(C2) ? [C2] : [];
      if (!s.broken) { const nh = h.filter(c => suit(c) !== 3); if (nh.length) return nh } return h.slice();
    }
    const led = suit(s.trick[0].c), f = h.filter(c => suit(c) === led); if (f.length) return f;
    if (s.first) { const safe = h.filter(c => !pts(c)); if (safe.length) return safe }
    return h.slice();
  }
  function play(s, p, c) {
    if (s.phase !== 'play' || s.done >= 0 || p !== s.turn || !legal(s, p).includes(c)) return false;
    s.hands[p].splice(s.hands[p].indexOf(c), 1); s.trick.push({ p, c }); s.played.push(c); if (suit(c) === 3) s.broken = true;
    if (s.trick.length < 4) { s.turn = (p + 1) % 4; return true }
    const led = suit(s.trick[0].c); let w = s.trick[0]; for (const t of s.trick) if (suit(t.c) === led && rank(t.c) > rank(w.c)) w = t;
    s.done = w.p; return true;
  }
  // 收牌：贏的人拿走這墩、下一墩由他領出；13 墩打完就結算這一手
  function collect(s) {
    if (s.done < 0) return; const w = s.done; for (const t of s.trick) { s.taken[w] += pts(t.c); s.won[w].push(t.c) } s.lastTrick = s.trick; s.trick = []; s.first = false; s.done = -1; s.leader = s.turn = w;
    if (!s.hands[0].length) endHand(s);
  }
  // 全收（射月）：一個人拿到全部 26 分 → 他 0 分、其他三家各加 26（原作）
  function endHand(s) {
    const add = s.taken.slice(); s.moon = add.indexOf(26); if (s.moon >= 0) for (let p = 0; p < 4; p++) add[p] = p === s.moon ? 0 : 26;
    for (let p = 0; p < 4; p++) s.scores[p] += add[p]; s.hist.push({ add, tot: s.scores.slice(), moon: s.moon });
    s.phase = Math.max(...s.scores) >= END ? 'over' : 'hand';
  }
  function next(s) { if (s.phase !== 'hand') return; s.n++; deal(s) }
  // 名次：分數越低越前面，同分同名次
  const place = (s, p) => 1 + s.scores.filter(v => v < s.scores[p]).length;
  // 排行榜分數（越高越好）：(100 − 自己的分，最低 0) ＋ 名次獎勵（第 1 名 100、第 2 名 40、第 3 名 15、第 4 名 0）＋ 每次射月 26；至少 1
  const BONUS = [100, 40, 15, 0];
  function rankScore(s, p = 0) { const moons = s.hist.filter(h => h.moon === p).length; return Math.max(1, Math.max(0, 100 - s.scores[p]) + BONUS[place(s, p) - 1] + moons * 26) }
  // ---------- 電腦（只看自己的手牌、桌上的牌、已經出過的牌，不偷看） ----------
  function aiPass(s, p) {
    const h = s.hands[p], R = s.R; const w = c => { const r = rank(c), u = suit(c); if (c === QS) return 100; if (u === 2 && r >= 11) return 90 + r; if (u === 3) return 40 + r * 3; return r * 3 + (R() * 6) };
    return h.slice().sort((a, b) => w(b) - w(a)).slice(0, 3);
  }
  function aiPlay(s, p) {
    const L = legal(s, p), R = s.R; if (L.length === 1) return L[0];
    if (R() < 0.7) return L[Math.floor(R() * L.length)]; // 七成隨手出，讓新手也贏得了（使用者偏好簡單）
    const by = (f) => L.slice().sort((a, b) => f(a) - f(b));
    if (!s.trick.length) { // 領出：出最小的非紅心，別先領黑桃大牌
      const safe = L.filter(c => !(suit(c) === 2 && rank(c) >= 10) && suit(c) !== 3); return (safe.length ? safe : L).slice().sort((a, b) => rank(a) - rank(b))[0];
    }
    const led = suit(s.trick[0].c), hi = Math.max(...s.trick.filter(t => suit(t.c) === led).map(t => rank(t.c))), trickPts = s.trick.reduce((a, t) => a + pts(t.c), 0);
    if (suit(L[0]) === led) {
      const under = L.filter(c => rank(c) < hi); if (under.length) return under.sort((a, b) => rank(b) - rank(a))[0]; // 壓不過就出比大牌小的最大張
      if (s.trick.length === 3 && !trickPts) { const noQ = L.filter(c => c !== QS); if (noQ.length) return noQ.sort((a, b) => rank(b) - rank(a))[0] } // 最後一家又沒分：出最大
      return L.slice().sort((a, b) => (a === QS) - (b === QS) || rank(a) - rank(b))[0];
    }
    // 沒得跟：先丟黑桃 Q、黑桃 A/K，再丟最大的紅心，再丟最大張
    if (L.includes(QS)) return QS; const big = L.filter(c => suit(c) === 2 && rank(c) >= 11); if (big.length) return big[0];
    return L.slice().sort((a, b) => (suit(b) === 3) - (suit(a) === 3) || rank(b) - rank(a))[0];
  }
  const api = { QS, C2, END, DIRS, suit, rank, pts, dir, target, newGame, deal, pass, legal, play, collect, next, place, rankScore, BONUS, aiPass, aiPlay, rng };
  root.HT = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
