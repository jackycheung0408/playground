// 廟會自走棋：全部規則（Node／頁面共用；確定性：同種子＋同操作＝同結果）
(function (root) {
  'use strict';
  function hash(s) { s = String(s); let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19 } h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^ h >>> 16) >>> 0 }
  function rnd(o) { let t = (o.rs = (o.rs + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  const pick = (o, a) => a[Math.floor(rnd(o) * a.length)];

  // 羈絆：門檻 2/4/6；origin＝種族（小吃／甜品／陣頭），cls＝職業
  const TR = {
    fry:    { n: '炸物', e: '🍤', k: 'o', d: ['炸物攻擊 +20%', '炸物攻擊 +45%', '炸物攻擊 +80%'], v: [.2, .45, .8] },
    sweet:  { n: '甜品', e: '🍬', k: 'o', d: ['甜品每秒回 2% 血', '甜品每秒回 4% 血', '甜品每秒回 7% 血'], v: [.02, .04, .07] },
    temple: { n: '陣頭', e: '🏮', k: 'o', d: ['全隊開場護盾 10% 血', '全隊開場護盾 25% 血', '全隊開場護盾 45% 血'], v: [.1, .25, .45] },
    guard:  { n: '守攤', e: '🛡️', k: 'c', d: ['守攤護甲 +30', '守攤護甲 +70', '守攤護甲 +120'], v: [30, 70, 120] },
    shooter:{ n: '飛鏢', e: '🎯', k: 'c', d: ['飛鏢攻速 +25%', '飛鏢攻速 +55%', '飛鏢攻速 +90%'], v: [.25, .55, .9] },
    mage:   { n: '喊聲', e: '📣', k: 'c', d: ['喊聲開場氣 +30、技能 +20%', '喊聲開場氣 +60、技能 +50%', '喊聲開場氣 +100、技能 +90%'], v: [[30, .2], [60, .5], [100, .9]] },
  };
  const TH = [2, 4, 6];
  const CLS = { guard: { hp: 650, atk: 48, spd: 11, rng: 1, arm: 30 }, shooter: { hp: 440, atk: 56, spd: 8, rng: 3, arm: 10 }, mage: { hp: 470, atk: 42, spd: 10, rng: 2, arm: 10 } };
  const SK = {
    nuke: p => `對目標造成 ${p}× 攻擊傷害`, aoe: p => `對目標與周圍造成 ${p}× 攻擊傷害`, volley: (p, n) => `丟 ${n} 個隨機敵人各 ${p}× 攻擊`,
    stun: p => `${p}× 攻擊並暈 2 秒`, slam: p => `震周圍 ${p}× 攻擊並暈 1.2 秒`, shield: p => `自己得到 ${Math.round(p * 100)}% 血的護盾`,
    heal: p => `補血最少的隊友 ${p}× 攻擊×3`, healall: p => `全隊補 ${p}× 攻擊`, rally: p => `全隊攻擊 +${Math.round(p * 100)}%`,
  };
  // [id, 名字, 圖, 費, 種族, 職業, 技能, 參數, 氣]
  const RAW = [
    ['chick', '雞排阿伯', '🍗', 1, 'fry', 'guard', 'shield', .3, 70],
    ['ball', '地瓜球妹', '🟠', 1, 'fry', 'shooter', 'volley', 1.2, 80],
    ['tofu', '臭豆腐仙', '🧆', 2, 'fry', 'mage', 'aoe', 1.8, 90],
    ['sausage', '大腸包小腸', '🌭', 3, 'fry', 'guard', 'stun', 1.5, 80],
    ['oyster', '蚵仔煎嬸', '🍳', 4, 'fry', 'mage', 'aoe', 2.6, 90],
    ['scallion', '蔥油餅俠', '🥞', 5, 'fry', 'shooter', 'volley', 2, 90],
    ['haw', '糖葫蘆囡仔', '🍡', 1, 'sweet', 'mage', 'heal', 1.6, 80],
    ['eggcake', '雞蛋糕阿姨', '🧁', 2, 'sweet', 'guard', 'shield', .4, 80],
    ['ice', '剉冰少年', '🍧', 2, 'sweet', 'shooter', 'stun', 1.2, 80],
    ['boba', '珍奶店長', '🧋', 3, 'sweet', 'mage', 'healall', 1.4, 100],
    ['mochi', '麻糬婆婆', '🍙', 4, 'sweet', 'guard', 'slam', 1.6, 90],
    ['candy', '棉花糖大叔', '🍭', 5, 'sweet', 'shooter', 'nuke', 4.5, 90],
    ['fire', '鞭炮小子', '🧨', 1, 'temple', 'shooter', 'aoe', 1.2, 80],
    ['lion', '舞獅頭', '🦁', 1, 'temple', 'guard', 'stun', 1, 70],
    ['medium', '起乩阿兄', '🔮', 2, 'temple', 'mage', 'nuke', 2.6, 80],
    ['general', '花臉將爺', '👺', 3, 'temple', 'guard', 'slam', 1.4, 90],
    ['drum', '大鼓手', '🥁', 4, 'temple', 'shooter', 'rally', .25, 100],
    ['giant', '大仙尪仔', '🎎', 5, 'temple', 'mage', 'slam', 2.4, 100],
  ];
  const U = {};
  for (const [id, n, e, c, o, cl, sk, p, mana] of RAW) {
    const b = CLS[cl], m = 1 + .38 * (c - 1);
    U[id] = { id, n, e, c, o, cl, sk, p, mana, hp: Math.round(b.hp * m / 10) * 10, atk: Math.round(b.atk * m), spd: b.spd, rng: b.rng, arm: b.arm + c * 3 };
  }
  const STAR = [1, 1.8, 3.24], SKSTAR = [1, 1.25, 1.6];
  function skDesc(id, star) { const u = U[id], p = +(u.p * SKSTAR[(star || 1) - 1]).toFixed(2); return SK[u.sk](p, u.c >= 5 ? 5 : 3) }
  const ODDS = [null, [100, 0, 0, 0, 0], [100, 0, 0, 0, 0], [75, 25, 0, 0, 0], [55, 30, 15, 0, 0], [45, 33, 20, 2, 0], [30, 40, 25, 5, 0], [19, 30, 35, 15, 1], [16, 20, 35, 25, 4], [9, 15, 30, 30, 16]];
  const XPN = [0, 2, 2, 6, 10, 20, 36, 56, 80, Infinity];
  const BY = [null, [], [], [], [], []]; for (const id in U) BY[U[id].c].push(id);
  const REFRESH = 2, XPCOST = 4, BENCH = 8, MAXLV = 9;

  function rollCost(o, lv) { const od = ODDS[lv]; let x = rnd(o) * 100; for (let i = 0; i < 5; i++) { x -= od[i]; if (x < 0) return i + 1 } return 1 }
  function rollShop(r) { r.shop = []; for (let i = 0; i < 5; i++) r.shop.push(pick(r, BY[rollCost(r, r.lvl)])) }

  function newRun(seed, daily) {
    const r = { v: 1, seed: String(seed), daily: daily || '', rs: hash('shop' + seed), round: 1, hp: 100, gold: 5, lvl: 1, exp: 0, shop: [], lock: false,
      bench: Array(BENCH).fill(null), board: Array(15).fill(null), wins: 0, streak: 0, over: false, last: null, uid: 1 };
    rollShop(r); return r;
  }
  const mk = (r, id, star) => ({ id, star: star || 1, u: r.uid++ });
  const onBoard = r => r.board.filter(Boolean).length;
  const pop = r => r.lvl;
  const sellVal = x => U[x.id].c * Math.pow(3, x.star - 1) - (x.star > 1 ? 1 : 0);

  function merge(r) {
    for (let again = true; again;) {
      again = false;
      for (const id in U) for (let s = 1; s < 3; s++) {
        const loc = [];
        r.board.forEach((x, i) => { if (x && x.id === id && x.star === s) loc.push(['board', i]) });
        r.bench.forEach((x, i) => { if (x && x.id === id && x.star === s) loc.push(['bench', i]) });
        if (loc.length >= 3) { const keep = loc[0]; for (const [w, i] of loc.slice(0, 3)) r[w][i] = null; r[keep[0]][keep[1]] = mk(r, id, s + 1); r.merged = (r.merged || 0) + 1; again = true }
      }
    }
  }
  function buy(r, i) {
    const id = r.shop[i]; if (!id || r.over) return false; const c = U[id].c; if (r.gold < c) return false;
    const slot = r.bench.indexOf(null);
    if (slot < 0) { const same = [...r.bench, ...r.board].filter(x => x && x.id === id && x.star === 1).length; if (same < 2) return false;
      // 板凳滿但湊得成三：直接合成
      r.gold -= c; r.shop[i] = null; const loc = []; r.board.forEach((x, j) => { if (x && x.id === id && x.star === 1) loc.push(['board', j]) }); r.bench.forEach((x, j) => { if (x && x.id === id && x.star === 1) loc.push(['bench', j]) });
      const keep = loc[0]; r[loc[0][0]][loc[0][1]] = null; r[loc[1][0]][loc[1][1]] = null; r[keep[0]][keep[1]] = mk(r, id, 2); merge(r); return true }
    r.gold -= c; r.shop[i] = null; r.bench[slot] = mk(r, id, 1); merge(r); return true;
  }
  function refresh(r) { if (r.gold < REFRESH || r.over) return false; r.gold -= REFRESH; rollShop(r); r.lock = false; return true }
  function addXp(r, n) { r.exp += n; while (r.lvl < MAXLV && r.exp >= XPN[r.lvl]) { r.exp -= XPN[r.lvl]; r.lvl++ } if (r.lvl >= MAXLV) r.exp = 0 }
  function buyXp(r) { if (r.gold < XPCOST || r.lvl >= MAXLV || r.over) return false; r.gold -= XPCOST; addXp(r, 4); return true }
  function sell(r, w, i) { const x = r[w][i]; if (!x) return false; r.gold += sellVal(x); r[w][i] = null; return true }
  // 移動／交換：板凳→棋盤要有人口空位（交換不算）
  function move(r, fw, fi, tw, ti) {
    const a = r[fw][fi], b = r[tw][ti]; if (!a || (fw === tw && fi === ti)) return false;
    if (tw === 'board' && fw === 'bench' && !b && onBoard(r) >= pop(r)) return false;
    r[fw][fi] = b; r[tw][ti] = a; return true;
  }
  // 人口有空、板凳有人：自動補上（開打前用，防忘記放）
  function autofill(r) {
    while (onBoard(r) < pop(r)) { const bi = r.bench.findIndex(Boolean); if (bi < 0) break; const best = r.bench.reduce((b, x, i) => x && (b < 0 || U[x.id].c * x.star > U[r.bench[b].id].c * r.bench[b].star) ? i : b, -1);
      const x = r.bench[best]; const ti = firstCell(r.board, U[x.id].cl === 'guard'); r.board[ti] = x; r.bench[best] = null }
  }
  const FRONT = [2, 1, 3, 0, 4, 7, 6, 8, 5, 9, 12, 11, 13, 10, 14], BACK = [12, 11, 13, 10, 14, 7, 6, 8, 5, 9, 2, 1, 3, 0, 4];
  function firstCell(bd, front) { return (front ? FRONT : BACK).find(i => !bd[i]) }

  function traits(units) {
    const seen = {}, cnt = {}; for (const x of units) { if (!x || seen[x.id]) continue; seen[x.id] = 1; const u = U[x.id]; cnt[u.o] = (cnt[u.o] || 0) + 1; cnt[u.cl] = (cnt[u.cl] || 0) + 1 }
    const lv = {}; for (const k in TR) { const n = cnt[k] || 0; lv[k] = TH.filter(t => n >= t).length } return { cnt, lv };
  }

  // AI 對手：只看種子＋回合（跟玩家怎麼買無關，所以每日題大家打同一批）
  function aiBoard(seed, round) {
    const o = { rs: hash(seed + '|ai|' + round) }, n = Math.min(9, 1 + Math.floor(round * .45)), lv = Math.min(9, 1 + Math.floor(round / 2.2));
    const fav = [pick(o, ['fry', 'sweet', 'temple']), pick(o, ['guard', 'shooter', 'mage'])];
    const p2 = Math.max(0, Math.min(.9, (round - 4) / 10)), p3 = Math.max(0, Math.min(.6, (round - 15) / 20));
    const list = [];
    for (let k = 0; k < n; k++) {
      const c = rollCost(o, lv); let pool = BY[c].filter(id => fav.includes(U[id].o) || fav.includes(U[id].cl));
      if (!pool.length || rnd(o) < .35) pool = BY[c];
      const id = pick(o, pool); let star = 1; if (rnd(o) < p2) { star = 2; if (rnd(o) < p3) star = 3 }
      list.push({ id, star, u: k + 1 });
    }
    const bd = Array(15).fill(null);
    list.sort((a, b) => (U[a.id].cl === 'guard' ? 0 : 1) - (U[b.id].cl === 'guard' ? 0 : 1));
    for (const x of list) bd[firstCell(bd, U[x.id].cl === 'guard')] = x;
    return { board: bd, mult: round > 20 ? 1 + .08 * (round - 20) : 1 };
  }

  /* ---------- 戰鬥：6×5 格，上 3 排敵人（y 0..2，前排 y=2），下 3 排自己（前排 y=3）；1 tick＝0.1 秒 ---------- */
  function mkUnit(x, side, i, mult, tl) {
    const u = U[x.id], s = STAR[x.star - 1], r = Math.floor(i / 5), c = i % 5;
    const o = { id: x.id, e: u.e, side, star: x.star, x: c, y: side ? 3 + r : 2 - r, hp: 0, mhp: Math.round(u.hp * s * mult), atk: u.atk * s * mult, spd: u.spd, rng: u.rng, arm: u.arm,
      mana: 0, mm: u.mana, sh: 0, cd: 0, mv: 0, stun: 0, reg: 0, spm: 1, tg: -1, k: 0 };
    const lv = tl.lv;
    if (lv.fry && u.o === 'fry') o.atk *= 1 + TR.fry.v[lv.fry - 1];
    if (lv.sweet && u.o === 'sweet') o.reg = TR.sweet.v[lv.sweet - 1];
    if (lv.guard && u.cl === 'guard') o.arm += TR.guard.v[lv.guard - 1];
    if (lv.shooter && u.cl === 'shooter') o.spd = Math.max(3, Math.round(o.spd / (1 + TR.shooter.v[lv.shooter - 1])));
    if (lv.mage && u.cl === 'mage') { o.mana += TR.mage.v[lv.mage - 1][0]; o.spm += TR.mage.v[lv.mage - 1][1] }
    o.hp = o.mhp; if (lv.temple) o.sh = Math.round(o.mhp * TR.temple.v[lv.temple - 1]);
    return o;
  }
  function battle(r) {
    const ai = aiBoard(r.seed, r.round), us = [];
    const mt = traits(r.board), et = traits(ai.board);
    r.board.forEach((x, i) => { if (x) us.push(mkUnit(x, 1, i, 1, mt)) });
    ai.board.forEach((x, i) => { if (x) us.push(mkUnit(x, 0, i, ai.mult, et)) });
    us.forEach((u, i) => u.n = i);
    return { us, t: 0, rs: hash(r.seed + '|b|' + r.round + '|' + r.uid), res: null, fx: [] };
  }
  const dist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  function hit(b, s, t, d) {
    if (t.hp <= 0) return; d = d * 100 / (100 + t.arm); d = Math.max(1, Math.round(d));
    const ab = Math.min(t.sh, d); t.sh -= ab; t.hp -= d - ab; t.mana = Math.min(t.mm, t.mana + 4);
    s.dmg = (s.dmg || 0) + d; b.fx.push({ k: 'd', n: t.n, v: d });
    if (t.hp <= 0) { t.hp = 0; s.k++ }
  }
  function cast(b, s, t) {
    const u = U[s.id], p = u.p * SKSTAR[s.star - 1] * s.spm, foes = b.us.filter(x => x.hp > 0 && x.side !== s.side), al = b.us.filter(x => x.hp > 0 && x.side === s.side);
    b.fx.push({ k: 'sk', n: s.n });
    switch (u.sk) {
      case 'nuke': hit(b, s, t, s.atk * p); break;
      case 'aoe': for (const f of foes) if (dist(f, t) <= 1) hit(b, s, f, s.atk * p); break;
      case 'volley': { const n = u.c >= 5 ? 5 : 3; for (let i = 0; i < n; i++) { const a = foes.filter(x => x.hp > 0); if (!a.length) break; hit(b, s, pick(b, a), s.atk * p) } break }
      case 'stun': hit(b, s, t, s.atk * p); t.stun = Math.max(t.stun, 20); break;
      case 'slam': for (const f of foes) if (dist(f, s) <= 1 || f === t) { hit(b, s, f, s.atk * p); f.stun = Math.max(f.stun, 12) } break;
      case 'shield': s.sh += Math.round(s.mhp * p * (s.spm > 1 ? s.spm : 1)); break;
      case 'heal': { const w = al.reduce((a, x) => x.hp / x.mhp < a.hp / a.mhp ? x : a, s); w.hp = Math.min(w.mhp, w.hp + Math.round(s.atk * p * 3)); break }
      case 'healall': for (const x of al) x.hp = Math.min(x.mhp, x.hp + Math.round(s.atk * p)); break;
      case 'rally': for (const x of al) x.atk *= 1 + p; break;
    }
  }
  function step(b) {
    if (b.res) return b.res; b.t++; b.fx = [];
    for (const s of b.us) {
      if (s.hp <= 0) continue;
      if (s.reg && b.t % 10 === 0) s.hp = Math.min(s.mhp, s.hp + Math.round(s.mhp * s.reg));
      if (s.stun > 0) { s.stun--; continue }
      let t = b.us[s.tg]; const foes = b.us.filter(x => x.hp > 0 && x.side !== s.side); if (!foes.length) break;
      if (!t || t.hp <= 0 || (dist(s, t) > s.rng && b.t % 10 === 0)) { t = foes.reduce((a, x) => dist(s, x) < dist(s, a) ? x : a); s.tg = t.n }
      if (s.cd > 0) s.cd--; if (s.mv > 0) s.mv--;
      if (dist(s, t) <= s.rng) {
        if (s.cd <= 0) { if (s.mana >= s.mm) { s.mana = 0; cast(b, s, t) } else { hit(b, s, t, s.atk); s.mana = Math.min(s.mm, s.mana + 20); b.fx.push({ k: 'a', n: s.n, t: t.n }) } s.cd = s.spd }
      } else if (s.mv <= 0) {
        let best = null, bd = dist(s, t);
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const x = s.x + dx, y = s.y + dy; if ((!dx && !dy) || x < 0 || x > 4 || y < 0 || y > 5) continue;
          if (b.us.some(o => o.hp > 0 && o.x === x && o.y === y)) continue; const d = Math.max(Math.abs(x - t.x), Math.abs(y - t.y)); if (d < bd) { bd = d; best = [x, y] } }
        if (best) { s.x = best[0]; s.y = best[1] } s.mv = 5;
      }
    }
    const a = b.us.some(x => x.hp > 0 && x.side === 1), e = b.us.some(x => x.hp > 0 && x.side === 0);
    if (!e && a) b.res = 'win'; else if (!a) b.res = 'lose'; else if (b.t >= 900) b.res = 'draw';
    return b.res;
  }
  function simulate(b) { while (!step(b)); return b.res }
  // 結算：扣血、收入、利息、連勝連敗、經驗、下回合商店
  function finish(r, b) {
    const res = b.res, left = b.us.filter(x => x.hp > 0 && x.side === 0);
    let dmg = 0;
    if (res === 'win') { r.wins++; r.streak = r.streak > 0 ? r.streak + 1 : 1 }
    else { dmg = 2 + Math.floor(r.round / 4) + left.reduce((a, x) => a + x.star, 0); if (res === 'draw') dmg = Math.ceil(dmg / 2); r.streak = r.streak < 0 ? r.streak - 1 : -1 }
    r.hp = Math.max(0, r.hp - dmg);
    const interest = Math.min(5, Math.floor(r.gold / 10)), st = Math.abs(r.streak), sb = st >= 5 ? 3 : st >= 3 ? 2 : st >= 2 ? 1 : 0, wb = res === 'win' ? 1 : 0;
    r.last = { res, dmg, round: r.round, interest, sb, wb, base: 5 };
    if (r.hp <= 0) { r.over = true; return r.last }
    r.round++; r.gold += 5 + interest + sb + wb; addXp(r, 2);
    if (!r.lock) rollShop(r); r.lock = false;
    return r.last;
  }
  function score(r) { const rounds = r.over ? r.round - 1 : r.round; return Math.max(0, rounds) * 100 + Math.min(99, r.wins) }

  const API = { TR, TH, U, BY, ODDS, XPN, REFRESH, XPCOST, BENCH, MAXLV, hash, newRun, rollShop, buy, refresh, buyXp, sell, move, merge, autofill, traits, aiBoard, battle, step, simulate, finish, score, skDesc, sellVal, onBoard, pop, firstCell };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.AC = API;
})(this);
