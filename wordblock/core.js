// 拼字方塊：規則核心（瀏覽器與 node 共用）
// 盤面 W×H，cells[y*W+x] = null 或 {c:字, gold:是否成語字}。落下的是兩字一組 cur={a,b,x,y,rot}：a 在 (x,y)，b 在 a 的 右/下/左/上（rot 0..3）。
// 落地後每格各自受重力掉落；任何方向（橫、直、斜，正讀反讀）相鄰連成二、三字詞／四字成語就消除，掉落後再成詞＝連鎖。
(function (G) {
  'use strict';
  var D = G.WB_DICT || (typeof require == 'function' ? require('./words.js') : null);
  var W2 = D.W2.split(' '), W3 = D.W3.split(' '), W4 = D.W4.split(' ');
  // X3／X4：擴充詞，排出來會消，但不拿來發字
  var LONG = W3.concat(W4, D.X3 ? D.X3.split(' ') : [], D.X4 ? D.X4.split(' ') : []);
  var S2 = new Set(W2), SL = new Set(LONG);
  // 會發的成語：前後半組正反讀都不是二字詞，不然一落地就自己消掉（消除判定仍認全部成語）
  var DEAL4 = W4.filter(function (w) { return !isWord(w[0], w[1]) && !isWord(w[2], w[3]) });
  var FIRST = {}, SECOND = {}, DEG = {};
  W2.forEach(function (w) {
    (FIRST[w[0]] = FIRST[w[0]] || []).push(w[1]);
    (SECOND[w[1]] = SECOND[w[1]] || []).push(w[0]);
    DEG[w[0]] = (DEG[w[0]] || 0) + 1; DEG[w[1]] = (DEG[w[1]] || 0) + 1;
  });
  // 常用字：在二字詞裡出現 ≥4 次的字（隨機發字只從這裡抽，之後才接得出詞）
  var COMMON = Object.keys(DEG).filter(function (c) { return DEG[c] >= 4 }).sort();
  var W = 7, H = 12, DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

  function rng(seed) { var s = seed >>> 0; var f = function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 }; f.get = function () { return s }; f.set = function (v) { s = v >>> 0 }; return f }
  function hashStr(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
  function isWord(a, b) { return S2.has(a + b) || S2.has(b + a) }
  function pick(r, arr) { return arr[Math.floor(r() * arr.length)] }

  function newGame(opt) {
    opt = opt || {};
    var seed = opt.seed != null ? opt.seed >>> 0 : (Math.random() * 4294967296) >>> 0;
    var g = { W: W, H: H, cells: new Array(W * H).fill(null), seed: seed, daily: !!opt.daily, r: rng(seed),
      score: 0, words: 0, idioms: 0, level: 1, chain: 0, chainMax: 0, pieces: 0, hold: null, holdUsed: false,
      hints: 3, idiomQ: [], over: false, best: null, log: [] };
    g.next = deal(g); spawn(g);
    return g;
  }
  function daily(date) { return newGame({ seed: hashStr('wb' + date), daily: true }) }
  function at(g, x, y) { return x < 0 || x >= W || y < 0 || y >= H ? undefined : g.cells[y * W + x] }
  function free(g, x, y) { return x >= 0 && x < W && y >= 0 && y < H && !g.cells[y * W + x] }
  function pos(p) { return [[p.x, p.y], [p.x + DX[p.rot], p.y + DY[p.rot]]] }
  function fits(g, p) { var q = pos(p); return free(g, q[0][0], q[0][1]) && free(g, q[1][0], q[1][1]) }
  function heights(g) { var h = []; for (var x = 0; x < W; x++) { var y = 0; while (y < H && !g.cells[y * W + x]) y++; h.push(H - y) } return h }

  // 發字：多數字能跟盤面上「落點旁邊」現有的字湊成詞，少數從常用字隨機抽；偶爾發一組成語（分兩組，金色）
  function slots(g) {
    var cand = [], h = heights(g);
    for (var x = 0; x < W; x++) {
      var ly = H - 1 - h[x]; if (ly < 0) continue;
      DIRS.forEach(function (d) { var t = at(g, x + d[0], ly + d[1]); if (t) cand.push.apply(cand, (FIRST[t.c] || []).concat(SECOND[t.c] || [])) });
    }
    return cand.filter(function (c) { return DEG[c] >= 2 });
  }
  function deal(g) {
    if (g.idiomQ.length) return g.idiomQ.shift();
    var r = g.r;
    if (g.pieces >= 3 && r() < 0.1) {
      var w = pick(r, DEAL4);
      g.idiomQ.push({ a: { c: w[2], gold: 1 }, b: { c: w[3], gold: 1 }, idiom: w, half: 2 });
      return { a: { c: w[0], gold: 1 }, b: { c: w[1], gold: 1 }, idiom: w, half: 1 };
    }
    var cand = slots(g), a, b;
    for (var k = 0; k < 30; k++) {
      a = cand.length && r() < 0.8 ? pick(r, cand) : pick(r, COMMON);
      b = cand.length && r() < 0.4 ? pick(r, cand) : pick(r, COMMON);
      if (!isWord(a, b)) break;
    }
    return { a: { c: a, gold: 0 }, b: { c: b, gold: 0 } };
  }
  function spawn(g) {
    var n = g.next; g.next = deal(g);
    g.cur = { a: n.a, b: n.b, idiom: n.idiom, half: n.half, x: 3, y: 0, rot: 0 };
    g.holdUsed = false; g.pieces++;
    if (!fits(g, g.cur)) { g.over = true; g.cur = null }
  }

  function move(g, dx) { if (!g.cur) return false; var p = Object.assign({}, g.cur, { x: g.cur.x + dx }); if (fits(g, p)) { g.cur = p; return true } return false }
  function rotate(g, dir) {
    if (!g.cur) return false; dir = dir || 1;
    var rot = (g.cur.rot + dir + 4) % 4, kicks = [[0, 0], [-DX[rot], 0], [0, -DY[rot]]];
    for (var i = 0; i < kicks.length; i++) { var p = Object.assign({}, g.cur, { rot: rot, x: g.cur.x + kicks[i][0], y: g.cur.y + kicks[i][1] }); if (fits(g, p)) { g.cur = p; return true } }
    return false;
  }
  function step(g) { if (!g.cur) return false; var p = Object.assign({}, g.cur, { y: g.cur.y + 1 }); if (fits(g, p)) { g.cur = p; return true } return false }
  function ghost(g) { if (!g.cur) return null; var p = Object.assign({}, g.cur); while (fits(g, Object.assign({}, p, { y: p.y + 1 }))) p.y++; return p }
  function holdSwap(g) {
    if (!g.cur || g.holdUsed) return false;
    var c = { a: g.cur.a, b: g.cur.b, idiom: g.cur.idiom, half: g.cur.half };
    if (g.hold) { var h = g.hold; g.cur = { a: h.a, b: h.b, idiom: h.idiom, half: h.half, x: 3, y: 0, rot: 0 }; if (!fits(g, g.cur)) { g.cur = Object.assign({}, g.cur, { a: c.a, b: c.b }); return false } }
    else { var n = g.next; g.next = deal(g); g.cur = { a: n.a, b: n.b, idiom: n.idiom, half: n.half, x: 3, y: 0, rot: 0 }; if (!fits(g, g.cur)) { g.over = true; g.cur = null; return false } }
    g.hold = c; g.holdUsed = true; return true;
  }

  // 重力：每欄往下壓實，回傳 [{x,from,to}]
  function settle(g) {
    var mv = [];
    for (var x = 0; x < W; x++) {
      var y2 = H - 1;
      for (var y = H - 1; y >= 0; y--) { var c = g.cells[y * W + x]; if (c) { if (y !== y2) { g.cells[y2 * W + x] = c; g.cells[y * W + x] = null; mv.push({ x: x, from: y, to: y2 }) } y2-- } }
    }
    return mv;
  }
  function lock(g) {
    if (!g.cur) return null;
    var q = pos(g.cur);
    g.cells[q[0][1] * W + q[0][0]] = g.cur.a; g.cells[q[1][1] * W + q[1][0]] = g.cur.b;
    g.cur = null; g.chain = 0;
    return settle(g);
  }
  function hardDrop(g) { if (!g.cur) return null; while (step(g)); return lock(g) }

  // 找詞：8 個方向都算（橫、直、斜，正讀反讀）。同一組格子只算一次（事故／故事）；短詞完全落在長詞格子內的不另計
  var HEAD = new Set(LONG.map(function (w) { return w.slice(0, 2) }));
  var DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
  function findWords(cells) {
    var all = [], seen = {};
    function add(w, ids, dir) { var k = ids.slice().sort(function (a, b) { return a - b }).join(); if (!seen[k]) { seen[k] = 1; all.push({ w: w, cells: ids, dir: dir }) } }
    DIRS.forEach(function (d, dir) {
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
        var s = '', ids = [];
        for (var k = 0; k < 4; k++) {
          var cx = x + d[0] * k, cy = y + d[1] * k; if (cx < 0 || cx >= W || cy < 0 || cy >= H) break;
          var c = cells[cy * W + cx]; if (!c) break; s += c.c; ids.push(cy * W + cx);
          if (k === 1) { if (S2.has(s)) add(s, ids.slice(), dir); if (!HEAD.has(s)) break }
          else if (k > 1 && SL.has(s)) add(s, ids.slice(), dir);
        }
      }
    });
    all.sort(function (a, b) { return b.w.length - a.w.length });
    return all.filter(function (o, n) { return !all.slice(0, n).some(function (p) { return p.w.length > o.w.length && o.cells.every(function (i) { return p.cells.indexOf(i) >= 0 }) }) });
  }
  var BASE = { 2: 10, 3: 40, 4: 100 };
  function wordScore(words, level, chain) {
    var base = 0; words.forEach(function (o) { base += BASE[o.w.length] });
    return Math.round(base * level * chain * (1 + 0.5 * (words.length - 1)));
  }
  // 一輪消除：沒詞回傳 null；有詞就消、掉落、加分、算升級
  function resolve(g) {
    var ws = findWords(g.cells); if (!ws.length) return null;
    g.chain++; g.chainMax = Math.max(g.chainMax, g.chain);
    var gained = wordScore(ws, g.level, g.chain), gone = {};
    ws.forEach(function (o) { o.cells.forEach(function (i) { gone[i] = 1 }); if (o.w.length === 4) g.idioms++; g.log.push(o.w) });
    var removed = Object.keys(gone).map(Number);
    removed.forEach(function (i) { g.cells[i] = null });
    g.score += gained; g.words += ws.length;
    var lv = levelOf(g.words), up = lv > g.level;
    if (up) { g.hints = Math.min(5, g.hints + (lv - g.level)); g.level = lv }
    if (!g.best || gained > g.best.pts) g.best = { pts: gained, w: ws.map(function (o) { return o.w }).join('・'), chain: g.chain };
    return { words: ws, gained: gained, chain: g.chain, removed: removed, falls: settle(g), levelUp: up };
  }
  function levelOf(words) { return Math.min(20, 1 + Math.floor(words / 6)) }
  function dropMs(level) { return Math.max(110, Math.round(850 * Math.pow(0.86, level - 1))) }
  // 落定一組並跑完所有連鎖、生下一組（測試／模擬用；畫面那邊自己一步步跑動畫）
  function commit(g) { lock(g); var res = [], r; while ((r = resolve(g))) res.push(r); spawn(g); return res }

  // 最佳落點（提示與測試機器人）：每種 x×旋轉 直接落下，算整串連鎖得分，平手偏好盤面低
  function clone(g) { return { W: W, H: H, cells: g.cells.slice(), cur: g.cur && Object.assign({}, g.cur), level: g.level, words: g.words, score: 0, chain: 0, chainMax: 0, idioms: 0, hints: 0, log: [] } }
  function bestMove(g) {
    if (!g.cur) return null;
    var best = null;
    for (var rot = 0; rot < 4; rot++) for (var x = 0; x < W; x++) {
      var t = clone(g); t.cur.rot = rot; t.cur.x = x; t.cur.y = Math.max(g.cur.y, rot === 3 ? 1 : 0);
      if (!fits(t, t.cur) || !reachable(g, t.cur)) continue;
      hardDrop(t); while (resolve(t));
      var h = heights(t), mx = Math.max.apply(null, h), sum = h.reduce(function (a, b) { return a + b }, 0);
      var v = t.score * 10 - sum - mx * 3 + slots(t).length * 0.02;
      if (!best || v > best.v) best = { x: x, rot: rot, v: v, score: t.score };
    }
    return best;
  }
  // 從目前位置平移得到嗎（頂排兩側被堵住就到不了）
  function reachable(g, p) {
    var c = Object.assign({}, g.cur, { rot: p.rot, y: p.y });
    if (!fits(g, c)) { c.x = p.x; return fits(g, c) }
    var d = p.x > c.x ? 1 : -1;
    while (c.x !== p.x) { c.x += d; if (!fits(g, c)) return false }
    return true;
  }
  function validScore(s) { return Number.isInteger(s) && s >= 0 && s <= 9999999 }
  function twDate(d) { d = d || new Date(); var t = new Date(d.getTime() + 8 * 3600e3); return t.toISOString().slice(0, 10) }

  G.WB = { W: W, H: H, W2: W2, W4: W4, W3: W3, S2: S2, SL: SL, DEAL4: DEAL4, COMMON: COMMON, rng: rng, hashStr: hashStr, isWord: isWord, newGame: newGame, daily: daily,
    pos: pos, fits: fits, move: move, rotate: rotate, step: step, ghost: ghost, holdSwap: holdSwap, lock: lock, hardDrop: hardDrop,
    settle: settle, findWords: findWords, wordScore: wordScore, resolve: resolve, spawn: spawn, deal: deal, commit: commit, slots: slots,
    bestMove: bestMove, heights: heights, levelOf: levelOf, dropMs: dropMs, validScore: validScore, twDate: twDate };
})(typeof window != 'undefined' ? window : globalThis);
if (typeof module != 'undefined') module.exports = globalThis.WB;
