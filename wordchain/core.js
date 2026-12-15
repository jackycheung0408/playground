// 詞語接龍對戰：規則、AI、每日一題。瀏覽器與 node 共用。
(function (G) {
  var WORDS = (typeof WC_WORDS != 'undefined') ? WC_WORDS : require('./words.js');
  var byChar = {}, byPy = {}, info = {};
  WORDS.forEach(function (r, i) {
    var w = r[0], o = { w: w, i: i, f: w[0], l: w[w.length - 1], pf: r[1], pl: r[2] };
    info[w] = o;
    (byChar[o.f] = byChar[o.f] || []).push(o);
    (byPy[o.pf] = byPy[o.pf] || []).push(o);
  });
  function rng(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  function hashStr(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
  // prev：上一個詞物件；homo：同音也算
  function links(prev, w, homo) { if (!prev) return true; return w.f == prev.l || (homo && w.pf == prev.pl) }
  function candidates(prev, used, homo) {
    var list = homo ? (byPy[prev.pl] || []).concat((byChar[prev.l] || []).filter(function (o) { return o.pf != prev.pl })) : (byChar[prev.l] || []);
    return list.filter(function (o) { return !used[o.w] });
  }
  function check(prev, word, used, homo) {
    var o = info[word];
    if (!o) return { ok: false, why: '詞庫裡沒有「' + word + '」' };
    if (used[word]) return { ok: false, why: '「' + word + '」用過了' };
    if (!links(prev, o, homo)) return { ok: false, why: '要用「' + prev.l + '」' + (homo ? '（或同音字）' : '') + '開頭' };
    return { ok: true, o: o };
  }
  // AI：turn＝第幾回合（從 0），越後面越狠，故意接到難接的字
  function aiPick(prev, used, homo, turn, rnd) {
    var c = candidates(prev, used, homo); if (!c.length) return null;
    var u2 = Object.assign({}, used);
    var sc = c.map(function (o) { u2[o.w] = 1; var n = candidates(o, u2, homo).length; delete u2[o.w]; return { o: o, n: n } });
    var floor = turn < 3 ? 4 : turn < 7 ? 2 : turn < 12 ? 1 : 0;
    var ok = sc.filter(function (x) { return x.n >= floor }); if (!ok.length) ok = sc;
    var mercy = turn < 3 ? 0.9 : turn < 7 ? 0.55 : turn < 12 ? 0.3 : 0.12; // 隨便選的機率
    if (rnd() < mercy) return ok[Math.floor(rnd() * ok.length)].o;
    ok.sort(function (a, b) { return a.n - b.n || a.o.i - b.o.i });
    var k = Math.min(ok.length, 3); return ok[Math.floor(rnd() * k)].o;
  }
  // 選項：最多 2 個對的＋陷阱（同音不同字、或只差一點）湊滿 4 個
  function options(prev, used, homo, rnd) {
    var good = candidates(prev, used, homo).slice(); shuffle(good, rnd);
    var pick = good.slice(0, Math.min(2, good.length));
    var traps = [];
    if (!homo) (byPy[prev.pl] || []).forEach(function (o) { if (o.f != prev.l && !used[o.w]) traps.push(o) });
    var tail = (byChar[prev.f] || []).filter(function (o) { return !used[o.w] && o.f != prev.l });
    shuffle(traps, rnd); shuffle(tail, rnd); traps = traps.concat(tail);
    while (pick.length < 4) {
      var t = traps.shift() || WORDS.length && info[WORDS[Math.floor(rnd() * WORDS.length)][0]];
      if (t && !used[t.w] && pick.indexOf(t) < 0) pick.push(t);
    }
    shuffle(pick, rnd); return pick;
  }
  function shuffle(a, rnd) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t } return a }
  function timeLimit(myTurns) { return Math.max(7, 15 - Math.floor(myTurns / 5)) }
  // 起始詞：好接（後面至少 8 個詞）
  var STARTS = WORDS.map(function (r) { return info[r[0]] }).filter(function (o) { return (byChar[o.l] || []).length >= 8 });
  function startWord(rnd) { return STARTS[Math.floor(rnd() * STARTS.length)] }
  function daily(date) { var seed = hashStr('wc' + date); var r = rng(seed); return { seed: seed, start: startWord(r) } }
  // 限時連解：第 n 題的起始詞。越後面尾字越難接（可接的詞越少），但保證詞庫裡至少有 1 個沒用過的詞可接
  var SPRINT_TIME = 180, SPRINT_SKIP = 15, SPRINT_IDIOM = 2, SPRINT_STREAK = 5, SPRINT_BONUS = 3;
  var TIERS = [[8, 1e9], [4, 7], [2, 3], [1, 1]];
  function sprintWord(rnd, n, used) {
    used = used || {};
    for (var t = Math.min(TIERS.length - 1, Math.floor(n / 6)); t >= 0; t--) {
      var lo = TIERS[t][0], hi = TIERS[t][1];
      var pool = WORDS.map(function (r) { return info[r[0]] }).filter(function (o) {
        if (used[o.w]) return false; var c = candidates(o, used, false).filter(function (x) { return x.w != o.w }).length; return c >= lo && c <= hi;
      });
      if (pool.length) return pool[Math.floor(rnd() * pool.length)];
    }
    return null;
  }
  function validScore(n) { return Number.isInteger(n) && n >= 0 && n <= 999 }
  G.WC = { WORDS: WORDS, info: info, byChar: byChar, rng: rng, hashStr: hashStr, links: links, candidates: candidates, check: check, aiPick: aiPick, options: options, timeLimit: timeLimit, startWord: startWord, daily: daily, validScore: validScore, sprintWord: sprintWord, SPRINT_TIME: SPRINT_TIME, SPRINT_SKIP: SPRINT_SKIP, SPRINT_IDIOM: SPRINT_IDIOM, SPRINT_STREAK: SPRINT_STREAK, SPRINT_BONUS: SPRINT_BONUS, STARTS: STARTS };
  if (typeof module != 'undefined') module.exports = G.WC;
})(typeof window != 'undefined' ? window : globalThis);
