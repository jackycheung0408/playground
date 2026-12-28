// 夜市攤販：純規則（點單、每道菜的步驟、計分），瀏覽器與 node 共用
(function (root) {
  'use strict';
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  function hashStr(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 }
  function twDate(t) { return new Date((t == null ? Date.now() : t) + 8 * 3600e3).toISOString().slice(0, 10) }
  // 步驟種類：stop 火候到金色點一下｜hold 按住倒到線｜swipe 照箭頭撥｜shake 左右搖｜circle 繞圈｜pick 照單選料
  const stop = (say, sp) => ({ t: 'stop', say, sp: sp || .36 }), hold = (say, sp) => ({ t: 'hold', say, sp: sp || .62 }), swipe = (say, dirs) => ({ t: 'swipe', say, dirs }),
    shake = (say, n) => ({ t: 'shake', say, n: n || 900 }), circle = (say, turns) => ({ t: 'circle', say, turns }), pick = (say, from, n) => ({ t: 'pick', say, from, n });
  // 順序＝開攤順序；old＝原本單獨那款的資料夾
  const FOODS = {
    eggcake: { n: '雞蛋糕', p: 40, old: 'eggcake', steps: [hold('按住倒麵糊，到線就放開'), stop('烤到金黃色，點一下')] },
    drink: { n: '手搖飲', p: 50, old: 'shake', steps: [pick('照單加料', ['珍珠', '椰果', '仙草', '布丁', '冰塊', '檸檬'], 2), hold('按住倒茶，到線就放開'), shake('左右來回搖')] },
    pancake: { n: '蔥抓餅', p: 50, old: 'pancake', steps: [stop('煎到金黃色，點一下翻面'), stop('另一面也煎金黃，點一下', .42), pick('照單加料', ['蛋', '起司', '辣醬', '九層塔'], 2)] },
    chicken: { n: '鹽酥雞', p: 55, steps: [stop('炸到金黃色，點一下撈起'), shake('左右搖，撒胡椒鹽', 700)] },
    breakfast: { n: '蛋餅', p: 55, old: 'breakfast', steps: [pick('照單加料', ['蛋', '火腿', '玉米', '起司', '鮪魚', '培根'], 2), stop('煎到金黃色，點一下'), swipe('照箭頭撥，把蛋餅捲起來', ['r', 'r'])] },
    shrimp: { n: '剝蝦', p: 60, old: 'shrimp', steps: [swipe('照箭頭撥：頭、殼、腸泥', ['l', 'd', 'd', 'r', 'u'])] },
    stirfry: { n: '熱炒', p: 65, old: 'stirfry', steps: [pick('照單下鍋', ['空心菜', '牛肉', '蛤蜊', '辣椒', '蔥', '蒜'], 3), swipe('往上撥，甩鍋三下', ['u', 'u', 'u']), stop('火候到金色，點一下起鍋', .5)] },
    apple: { n: '削蘋果', p: 60, old: 'apple', steps: [circle('手指繞圈削皮，太快會斷', 3)] },
    bento: { n: '便當', p: 70, old: 'bento', steps: [pick('照單裝菜', ['雞腿', '滷蛋', '青菜', '豆干', '玉米', '香腸'], 4)] },
    betel: { n: '檳榔', p: 60, old: 'betel', steps: [pick('照單放料', ['菁仔', '荖葉', '荖花', '白灰', '紅灰'], 3), swipe('照箭頭撥，把葉子包起來', ['l', 'r', 'u'])] },
    zongzi: { n: '粽子', p: 75, old: 'zongzi', steps: [pick('照單包餡', ['蛋黃', '香菇', '滷肉', '花生', '栗子', '蝦米'], 3), swipe('照箭頭撥，把葉子蓋起來', ['l', 'r']), circle('手指繞圈，用繩子綁緊', 2)] },
  };
  const ORDER = Object.keys(FOODS), OLD = [['boba', '手搖大亨']];
  const NIGHT_T = 75, DAILY_T = 120, SEATS = 3, GOLD = [.72, .92], LINE = .8;
  const openStalls = night => ORDER.slice(0, Math.min(ORDER.length, 1 + night));
  const target = night => 150 + night * 100;
  function newItem(kind, R) {
    const need = {}; FOODS[kind].steps.forEach((s, i) => { if (s.t !== 'pick') return; const a = s.from.slice(), out = []; while (out.length < s.n) out.push(a.splice(R() * a.length | 0, 1)[0]); need[i] = out });
    return { kind, need, i: 0, v: 0, got: [], miss: 0, q: [], done: false, hot: false };
  }
  // 第 i 位客人只由種子決定：同一天大家遇到一樣的客人
  function customer(seed, i, night) {
    const R = rng((seed + Math.imul(i + 1, 7919) + Math.imul(night, 104729)) >>> 0), open = openStalls(night), n = night >= 4 && R() < Math.min(.5, .12 * (night - 2)) ? 2 : 1, items = [];
    // 新開的攤位第一位客人一定點它，剛好學會
    for (let k = 0; k < n; k++) items.push(newItem(k === 0 && night === 1 && i < 2 ? open[i] : i === 0 && k === 0 && night < ORDER.length ? open[open.length - 1] : open[R() * open.length | 0], R));
    const pat = (30 - Math.min(10, night * .8)) + (n - 1) * 12 + (i === 0 ? 10 : 0);
    return { id: i, look: R() * 1e6 | 0, items, pat, max: pat, mood: 0 };
  }
  const cur = it => FOODS[it.kind].steps[it.i];
  function next(it, q) { it.q.push(Math.max(0, Math.min(1, q))); it.i++; it.v = 0; it.got = []; it.miss = 0; it.hot = false; if (it.i >= FOODS[it.kind].steps.length) it.done = true; return { step: true, q, done: it.done } }
  const heatQ = v => v < GOLD[0] ? Math.max(.1, 1 - (GOLD[0] - v) * 2.4) : v <= GOLD[1] ? 1 : Math.max(.1, 1 - (v - GOLD[1]) * 5);
  const lineQ = v => Math.abs(v - LINE) <= .06 ? 1 : Math.max(.15, 1 - (Math.abs(v - LINE) - .06) * 3.5);
  function tick(it, dt) {
    if (it.done) return null; const s = cur(it);
    if (s.t === 'stop') { it.v += s.sp * dt; if (it.v >= 1.12) return next(it, .05) }   // 焦了
    if (s.t === 'hold' && it.hot) { it.v += s.sp * dt; if (it.v >= 1.05) return next(it, .1) }   // 溢出來
    return null;
  }
  // ev：{tap}｜{hold:true/false}｜{swipe:'l'}｜{dist:像素}｜{ang:弧度, dt}｜{pick:'蛋'}；回傳 null 或 {ok/bad/step}
  function act(it, ev) {
    if (it.done) return null; const s = cur(it);
    if (s.t === 'stop' && ev.tap) return it.v < .12 ? null : next(it, heatQ(it.v));
    if (s.t === 'hold' && 'hold' in ev) { it.hot = ev.hold; return !ev.hold && it.v > .45 ? next(it, lineQ(it.v)) : null }
    if (s.t === 'swipe' && ev.swipe) { if (ev.swipe !== s.dirs[it.v]) { it.miss++; return { bad: true } } it.v++; return it.v >= s.dirs.length ? next(it, 1 - it.miss * .2) : { ok: true } }
    if (s.t === 'shake' && ev.dist) { it.v += Math.min(60, ev.dist) / s.n; return it.v >= 1 ? next(it, 1) : { ok: true, soft: true } }
    if (s.t === 'circle' && ev.ang) { const w = Math.abs(ev.ang), fast = w / Math.max(.004, ev.dt || .016) > 17; if (fast) { it.rush = (it.rush || 0) + w; if (it.rush > 2) { it.rush = 0; it.miss++; return { bad: true } } } it.v += w / (s.turns * Math.PI * 2); return it.v >= 1 ? next(it, 1 - it.miss * .2) : { ok: true, soft: true } }
    if (s.t === 'pick' && ev.pick) { const need = it.need[it.i]; if (it.got.includes(ev.pick)) return null; if (!need.includes(ev.pick)) { it.miss++; return { bad: true } } it.got.push(ev.pick); return it.got.length >= need.length ? next(it, 1 - it.miss * .25) : { ok: true } }
    return null;
  }
  const quality = it => it.q.length ? it.q.reduce((a, b) => a + b, 0) / it.q.length : 0;
  const grade = q => q >= .86 ? 2 : q >= .5 ? 1 : 0;   // 讚／好／普通
  // 一位客人付多少：每樣（原價×品質）＋等得不久的小費，連續「讚」每位多 10%，最多 50%
  function pay(c, combo) { const base = c.items.reduce((a, it) => a + FOODS[it.kind].p * (.4 + .6 * quality(it)), 0), tip = base * .4 * Math.max(0, c.pat / c.max); return Math.round((base + tip) * (1 + Math.min(5, combo) * .1)) }
  function newShift(seed, night, daily) { return { seed, night, daily: !!daily, t: daily ? DAILY_T : NIGHT_T, money: 0, combo: 0, best: 0, n: 0, lost: 0, served: 0, good: 0, seats: Array(SEATS).fill(null), wait: [0, 4, 9], over: false } }
  // 客人來、等、走；回傳事件
  function step(S, dt) {
    const ev = []; if (S.over) return ev; S.t = Math.max(0, S.t - dt);
    for (let i = 0; i < SEATS; i++) { const c = S.seats[i];
      if (c) { c.pat -= dt; if (c.pat <= 0) { S.seats[i] = null; S.wait[i] = 1.2; S.lost++; S.combo = 0; ev.push({ e: 'leave', i }) } }
      else { S.wait[i] -= dt; if (S.wait[i] <= 0 && S.t > 6) { S.seats[i] = customer(S.seed, S.n++, S.night); ev.push({ e: 'come', i }) } } }
    if (S.t <= 0) { S.over = true; ev.push({ e: 'over' }) }
    return ev;
  }
  // 客人的東西都好了就收錢
  function serve(S, i) { const c = S.seats[i]; if (!c || !c.items.every(x => x.done)) return null; const g = Math.min(...c.items.map(x => grade(quality(x)))); if (g === 2) { S.combo++; S.good++ } else S.combo = 0; S.best = Math.max(S.best, S.combo);
    const m = pay(c, Math.max(0, S.combo - 1)); S.money += m; S.served++; S.seats[i] = null; S.wait[i] = 1.2; return { money: m, grade: g, combo: S.combo } }
  const validScore = n => Number.isInteger(n) && n >= 1 && n <= 200000, validDaily = n => Number.isInteger(n) && n >= 1 && n <= 10000;
  const API = { rng, hashStr, twDate, FOODS, ORDER, OLD, NIGHT_T, DAILY_T, SEATS, GOLD, LINE, openStalls, target, newItem, customer, cur, tick, act, quality, grade, pay, newShift, step, serve, validScore, validDaily, DAILY_NIGHT: 11 };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.ST = API;
})(this);
