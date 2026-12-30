// 魔王城經營：純邏輯（地圖、擺放、勇者 AI、戰鬥模擬、遺物、分數）。瀏覽器 window.DL，node 用 require。
(function (root) {
  'use strict';
  // 地城：0 號是原本那張，1～5 是同尺寸的另外五張（入口到王座 13～16 步、走道 47～51 格、沒有死路）
  const MAPS = [
    ['####S####','#.......#','#.#.#.#.#','#.#.#.#.#','#.#...#.#','#.###.#.#','#...#...#','###.#.###','#...#...#','#.#####.#','#...T...#','#########'],
    ['##S######','#.......#','#.###.#.#','#...#...#','###.#.#.#','#...#.#.#','#.###.#.#','#.....#.#','#...#...#','#.#####.#','#...T...#','#########'],
    ['######S##','#.......#','#.#.###.#','#...#...#','#.#.#.###','#.#.....#','#.###.#.#','#...#...#','###.#.#.#','#.....#.#','#...T...#','#########'],
    ['####S####','#.......#','#.#.#.#.#','#.#.#.#.#','#...#...#','##.###.##','#.......#','#.##.##.#','#.......#','#.#####.#','#...T...#','#########'],
    ['#S#######','#.......#','#.#.###.#','#.#...#.#','#.###.#.#','#...#...#','###.#.###','#...#...#','#.#.#.#.#','#.#...#.#','#...T...#','#########'],
    ['#######S#','#.....#.#','#.###.#.#','#.#.....#','#.#.###.#','#...#...#','#.#.#.#.#','#.#...#.#','#.......#','#.#####.#','#...T...#','#########']];
  const MAP = MAPS[0], H = MAP.length, W = MAP[0].length, N = W * H;
  const idx = (r, c) => r * W + c, rc = i => [Math.floor(i / W), i % W];
  let SPAWN = 0, THRONE = 0, CUR = -1;
  const WALK = new Array(N).fill(false), ROOMSLOT = new Array(N).fill(false);
  const NB = []; // 4 方向鄰居
  for (let i = 0; i < N; i++) { const [r, c] = rc(i), a = []; for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < H && cc >= 0 && cc < W) a.push(idx(rr, cc)) } NB.push(a) }
  // 換地圖：就地改 WALK／ROOMSLOT（畫面拿的是同一個陣列），房間只能蓋在「貼著走道的內牆」
  function setMap(k) {
    if (k === CUR) return; CUR = k; const m = MAPS[k];
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { const ch = m[r][c], i = idx(r, c); WALK[i] = ch != '#'; if (ch == 'S') SPAWN = i; if (ch == 'T') THRONE = i }
    for (let i = 0; i < N; i++) { const [r, c] = rc(i); ROOMSLOT[i] = !WALK[i] && r > 0 && r < H - 1 && c > 0 && c < W - 1 && NB[i].some(j => WALK[j] && j != SPAWN) }
  }
  setMap(0);
  const use = st => setMap(st.map || 0);
  const cheb = (a, b) => { const [r1, c1] = rc(a), [r2, c2] = rc(b); return Math.max(Math.abs(r1 - r2), Math.abs(c1 - c2)) };

  // ---------- 資料 ----------
  // 陷阱 trap、怪物 mon（擋路）、房間 room（蓋在牆上，有範圍效果）；un：第幾波解鎖
  const DEF = {
    spike: { t: 'trap', n: '尖刺', e: '🔺', cost: 30, dmg: 15, rate: 1, area: 0, un: 1, d: '踩到就刺，每秒一次' },
    frost: { t: 'trap', n: '冰霜符', e: '❄️', cost: 40, dmg: 5, rate: 1.5, area: 1, slow: .5, slowT: 2.5, un: 1, d: '周圍一格減速 50%' },
    flame: { t: 'trap', n: '火焰口', e: '🔥', cost: 65, dmg: 22, rate: 2, area: 1, un: 3, d: '周圍一格範圍燒' },
    poison: { t: 'trap', n: '毒霧', e: '🟣', cost: 50, dmg: 0, rate: 3, area: 1, dot: 6, dotT: 5, un: 4, d: '周圍一格中毒 5 秒' },
    pit: { t: 'trap', n: '落穴', e: '🕳️', cost: 55, dmg: 75, rate: 5, area: 0, single: true, un: 6, d: '單體重擊，5 秒一次' },
    slime: { t: 'mon', n: '史萊姆', e: '🟢', cost: 40, hp: 70, atk: 7, rate: 1, range: 1.3, un: 1, d: '便宜的擋路肉盾' },
    skel: { t: 'mon', n: '骷髏兵', e: '💀', cost: 75, hp: 110, atk: 13, rate: 1, range: 1.3, un: 1, d: '擋路、打得痛' },
    archer: { t: 'mon', n: '哥布林弓手', e: '🏹', cost: 65, hp: 50, atk: 10, rate: 1.1, range: 2.6, un: 2, d: '射程 2 格，放在旁支最安全' },
    golem: { t: 'mon', n: '石魔像', e: '🗿', cost: 160, hp: 340, atk: 19, rate: 1.5, range: 1.3, un: 6, d: '超厚的牆' },
    vault: { t: 'room', n: '寶庫', e: '💰', cost: 80, income: 25, lure: .7, radius: 1, un: 2, d: '每波 +25 金；盜賊會被引過來' },
    altar: { t: 'room', n: '血祭壇', e: '🩸', cost: 100, heal: .05, radius: 2, un: 4, d: '兩格內怪物每秒回 5% 血' },
    barracks: { t: 'room', n: '兵營', e: '⛺', cost: 90, respawn: 9, radius: 2, un: 5, d: '兩格內怪物倒下 9 秒後復活' },
    eye: { t: 'room', n: '恐懼之眼', e: '👁️', cost: 90, weaken: .25, slow: .2, radius: 2, un: 7, d: '兩格內勇者攻擊 -25%、慢 20%' }
  };
  const LV = lv => 1 + .55 * (lv - 1); // 升級倍率
  const HERO = {
    warrior: { n: '戰士', e: '⚔️', hp: 110, atk: 11, rate: 1, range: 1.3, spd: 1, threat: 2, bounty: 12 },
    rogue: { n: '盜賊', e: '🗝️', hp: 65, atk: 8, rate: .8, range: 1.3, spd: 1.35, threat: 1, bounty: 10, disarm: 2.2 },
    mage: { n: '法師', e: '🔮', hp: 55, atk: 15, rate: 1.6, range: 2.6, spd: .9, threat: 2, bounty: 14, splash: 1 },
    cleric: { n: '牧師', e: '✨', hp: 70, atk: 5, rate: 1, range: 1.3, spd: .9, threat: 1, bounty: 14, heal: 14, healRate: 2 },
    paladin: { n: '聖騎士', e: '🛡️', hp: 200, atk: 14, rate: 1.2, range: 1.3, spd: .8, threat: 3, bounty: 24, armor: .4 },
    hero: { n: '勇者', e: '👑', hp: 520, atk: 24, rate: 1, range: 1.3, spd: 1, threat: 6, bounty: 80, armor: .25, boss: true }
  };
  const SKILLS = [
    { id: 'rock', n: '落石', e: '🪨', cd: 15, target: 'any', d: '3×3 範圍重擊' },
    { id: 'fear', n: '魔王咆哮', e: '😱', cd: 25, target: 'none', d: '全體勇者暈 2.5 秒、受傷 +25%' },
    { id: 'summon', n: '召喚骷髏', e: '🦴', cd: 20, target: 'floor', d: '空地叫一隻骷髏兵 15 秒' }
  ];
  const RELICS = [
    { id: 'heal', n: '城心修復', e: '❤️‍🩹', d: '魔王回 8 血', rep: true },
    { id: 'blood', n: '血之契約', e: '🩸', d: '魔王血上限 +6 並回 6' },
    { id: 'sharp', n: '淬毒尖刃', e: '🗡️', d: '所有陷阱傷害 +30%', rep: true },
    { id: 'shadow', n: '暗影帷幕', e: '🌑', d: '每波開始所有陷阱重新隱形' },
    { id: 'tough', n: '魔物韌性', e: '💪', d: '怪物血量 +30%', rep: true },
    { id: 'fury', n: '魔物狂暴', e: '😡', d: '怪物攻擊 +25%', rep: true },
    { id: 'greed', n: '貪婪之袋', e: '👛', d: '擊殺掠奪 +30%', rep: true },
    { id: 'interest', n: '利滾利', e: '🏦', d: '每波結束拿手上金幣 10%（最多 60）' },
    { id: 'wrath', n: '魔王怒火', e: '🌋', d: '技能冷卻 -30%' },
    { id: 'quake', n: '崩山', e: '⛰️', d: '落石傷害 ×2' },
    { id: 'gears', n: '精密機關', e: '⚙️', d: '盜賊拆陷阱時間 ×2' },
    { id: 'chill', n: '寒冰之心', e: '🧊', d: '所有陷阱附帶 1 秒緩速' },
    { id: 'mason', n: '黑市建材', e: '🧱', d: '商店與升級 -15%' },
    { id: 'bones', n: '不死軍團', e: '☠️', d: '怪物每波第一次倒下 6 秒後復活' }
  ];

  // ---------- 亂數 ----------
  function rngOf(seed) { let h = 1779033703 ^ String(seed).length; for (const ch of String(seed)) { h = Math.imul(h ^ ch.charCodeAt(0), 3432918353); h = h << 13 | h >>> 19 } let a = h >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

  // ---------- 一局 ----------
  // 本局狀況（自由模式）：約四分之一平常日、不跟上一局一樣
  const TWISTS = [
    { id: 'normal', n: '平常日', d: '今天勇者照常上門' },
    { id: 'group', n: '勇者團購', d: '勇者變多，但比較弱', cnt: 1.4, hp: .8, gold: .9, ks: .6 },
    { id: 'strike', n: '公會罷工', d: '勇者變少，但都是菁英', cnt: .65, hp: 1.25, atk: 1.05, gold: 1.3, ks: 1.5, ws: .7 },
    { id: 'leak', n: '地下室漏水', d: '陷阱便宜，升級變貴', trap: .85, up: 1.5 },
    { id: 'tour', n: '觀光團來了', d: '盜賊變多，寶庫賺翻', rogue: 3, vault: 2.2 },
    { id: 'typhoon', n: '颱風停班', d: '開局多錢，每波少拿', start: 140, inc: .65 },
    { id: 'cold', n: '魔王感冒', d: '魔王血多，但開局少錢', lord: 5, start: -50, ws: .8 }];
  function newRun(seed, o) {
    o = o || {}; const rng = rngOf(seed), free = !!o.free;
    const map = o.map != null ? o.map : free ? Math.floor(rng() * MAPS.length) : 0;
    let tw = TWISTS[0]; if (o.tw) tw = TWISTS.find(t => t.id == o.tw) || tw; else if (free) { if (rng() < .25 && o.last != 'normal') tw = TWISTS[0]; else { const c = TWISTS.slice(1).filter(t => t.id != o.last); tw = c[Math.floor(rng() * c.length)] } }
    setMap(map);
    const st = { seed, map, tw, rng, wave: 0, phase: 'build', gold: 160, lord: 20, lordMax: 20, items: {}, heroes: [], queue: [], rel: {}, score: 0, kills: 0, escaped: 0, t: 0, cd: [0, 0, 0], fx: [], offer: null, nid: 1, dirty: true, log: [] };
    if (tw.start) st.gold += tw.start; if (tw.lord) { st.lord += tw.lord; st.lordMax += tw.lord } st.next = makeParty(st, 1); return st;
  }
  const relN = (st, id) => st.rel[id] || 0;
  const price = (st, base, k) => Math.round(base * (relN(st, 'mason') ? .85 : 1) * (k && DEF[k].t == 'trap' && st.tw && st.tw.trap || 1));
  function makeParty(st, w) {
    const tw = st.tw || {};
    if (w == 1) return tw.rogue ? ['rogue', 'rogue', 'warrior'] : ['warrior', 'rogue', 'warrior'];
    const n = Math.max(1, Math.round(Math.min(10, 3 + Math.floor((w - 1) / 2)) * (tw.cnt || 1))), pool = [['warrior', 3], ['rogue', 2 * (tw.rogue || 1)], ['mage', 2]];
    if (w >= 3) pool.push(['cleric', 1.6]); if (w >= 6) pool.push(['paladin', 1.5 + w / 10]);
    const tot = pool.reduce((s, p) => s + p[1], 0), out = [];
    for (let k = 0; k < n; k++) { let x = st.rng() * tot; for (const [id, wt] of pool) { if ((x -= wt) <= 0) { out.push(id); break } } if (out.length <= k) out.push('warrior') }
    if (w % 5 == 0) out.push('hero');
    return out;
  }
  const unlocked = (st, k) => DEF[k].un <= st.wave + 1;
  function canPlace(st, k, i) { use(st);
    const d = DEF[k]; if (!d || st.items[i]) return false;
    if (d.t == 'room') return ROOMSLOT[i];
    return WALK[i] && i != SPAWN && i != THRONE;
  }
  function place(st, k, i) {
    if (st.phase != 'build' || !unlocked(st, k) || !canPlace(st, k, i)) return false;
    const c = price(st, DEF[k].cost, k); if (st.gold < c) return false;
    st.gold -= c; st.items[i] = freshItem(st, k, i, c); st.dirty = true; return true;
  }
  function freshItem(st, k, i, spent) {
    const d = DEF[k], it = { k, i, lv: 1, spent, known: false, off: false, cd: 0 };
    if (d.t == 'mon') { it.max = it.hp = monMax(st, it) }
    return it;
  }
  const monMax = (st, it) => Math.round(DEF[it.k].hp * LV(it.lv) * (1 + .3 * relN(st, 'tough')) * (st.tw && st.tw.mon || 1));
  const upCost = (st, it) => it.lv >= 3 ? 0 : Math.round(price(st, DEF[it.k].cost * it.lv) * (st.tw && st.tw.up || 1));
  function upgrade(st, i) {
    const it = st.items[i]; if (!it || it.temp || st.phase != 'build' || it.lv >= 3) return false;
    const c = upCost(st, it); if (st.gold < c) return false;
    st.gold -= c; it.spent += c; it.lv++; if (DEF[it.k].t == 'mon') it.max = it.hp = monMax(st, it); st.dirty = true; return true;
  }
  const sellValue = it => Math.floor(it.spent * .6);
  function sell(st, i) { const it = st.items[i]; if (!it || it.temp || st.phase != 'build') return false; st.gold += sellValue(it); delete st.items[i]; st.dirty = true; return true }

  // ---------- 勇者 AI：路徑評估 ----------
  // 隊伍性格：盜賊不怕陷阱又貪財、坦克不怕怪、法師牧師比較謹慎
  function partyMind(list) {
    const has = k => list.filter(x => x == k).length;
    return { caution: 1 + .3 * (has('mage') + has('cleric')), trap: has('rogue') ? .35 : 1, mon: (has('warrior') + has('paladin') * 2 + has('hero') * 3) >= 3 ? .5 : 1, greed: has('rogue') ? 1 : 0 };
  }
  function trapDanger(st, it) { const d = DEF[it.k]; return (d.dmg + (d.dot || 0) * (d.dotT || 0) + (d.slow ? 10 : 0)) * LV(it.lv) * (1 + .3 * relN(st, 'sharp')) }
  function tileCost(st, mind, i) {
    let trap = 0, mon = 0, lure = 0;
    for (const k in st.items) {
      const it = st.items[k], d = DEF[it.k], j = +k;
      if (d.t == 'trap') { if (it.known && !it.off && cheb(i, j) <= d.area) trap += trapDanger(st, it) }
      else if (d.t == 'mon') { if (it.hp > 0) { if (j == i) mon += (it.hp + d.atk * LV(it.lv) * 8); else if (d.range > 2 && dist(i, j) <= d.range) mon += d.atk * LV(it.lv) * 4 } }
      else if (it.k == 'vault' && NB[j].includes(i)) lure += d.lure * LV(it.lv);
    }
    return Math.max(.15, 1 + mind.caution * (mind.trap * trap / 25 + mind.mon * mon / 80) - mind.greed * lure);
  }
  const dist = (a, b) => { const [r1, c1] = rc(a), [r2, c2] = rc(b); return Math.hypot(r1 - r2, c1 - c2) };
  function field(st, mind) { use(st);
    const cost = new Array(N).fill(Infinity), D = new Array(N).fill(Infinity);
    for (let i = 0; i < N; i++) if (WALK[i]) cost[i] = i == THRONE ? 0 : tileCost(st, mind, i);
    D[THRONE] = 0; const done = new Array(N).fill(false);
    for (;;) { let u = -1, b = Infinity; for (let i = 0; i < N; i++) if (!done[i] && D[i] < b) { b = D[i]; u = i } if (u < 0) break; done[u] = true; for (const v of NB[u]) if (WALK[v] && !done[v] && D[u] + cost[u] < D[v]) D[v] = D[u] + cost[u] }
    return { D, cost };
  }
  const step = (F, i) => { let best = -1, bv = Infinity; for (const j of NB[i]) if (WALK[j] && F.cost[j] + F.D[j] < bv) { bv = F.cost[j] + F.D[j]; best = j } return best };
  function route(st, list) { use(st); const F = field(st, partyMind(list || st.next)), out = [SPAWN]; let i = SPAWN, g = 0; while (i != THRONE && g++ < 80) { i = step(F, i); if (i < 0) break; out.push(i) } return out }

  // ---------- 開戰 ----------
  function startWave(st) { use(st);
    if (st.phase != 'build' || st.offer) return false;
    st.wave++; st.phase = 'fight'; st.t = 0; st.cd = [0, 0, 0]; st.heroes = []; st.fx = [];
    const w = st.wave, tw = st.tw || {}, hpM = (1 + .12 * (w - 1)) * 1.1 ** (w - 1) * (tw.hp || 1), atkM = 1.06 ** (w - 1) * (tw.atk || 1);
    st.party = st.next; st.mind = partyMind(st.party);
    st.queue = st.party.map((k, n) => ({ k, at: n * 1.3, hpM, atkM }));
    for (const k in st.items) { const it = st.items[k]; it.off = false; it.cd = 0; it.revived = false; it.respawn = 0; if (relN(st, 'shadow') && DEF[it.k].t == 'trap') it.known = false; if (DEF[it.k].t == 'mon') it.max = it.hp = monMax(st, it) }
    st.dirty = true; return true;
  }
  function spawnHero(st, q) {
    const d = HERO[q.k], hp = Math.round(d.hp * q.hpM);
    st.heroes.push({ id: st.nid++, k: q.k, hp, max: hp, atk: d.atk * q.atkM, i: SPAWN, n: -1, p: 0, cd: .5, hcd: 1, slow: 0, slowAmt: 0, stun: 0, dot: 0, dotT: 0, dis: 0, feared: 0, gone: false });
  }
  const heroPos = h => { const [r, c] = rc(h.i); if (h.n < 0) return [r, c]; const [r2, c2] = rc(h.n); return [r + (r2 - r) * h.p, c + (c2 - c) * h.p] };
  const heroTile = h => h.n >= 0 && h.p >= .5 ? h.n : h.i;
  const pd = (h, j) => { const [r, c] = heroPos(h), [r2, c2] = rc(j); return Math.hypot(r - r2, c - c2) };
  function hurtHero(st, h, dmg, src) {
    if (h.gone || dmg <= 0) return;
    if (src == 'trap' && HERO[h.k].armor) dmg *= 1 - HERO[h.k].armor;
    if (h.feared > 0) dmg *= 1.25;
    h.hp -= dmg; st.fx.push({ t: 'dmg', i: heroTile(h), v: Math.round(dmg), id: h.id });
    if (h.hp <= 0) {
      h.gone = true; h.dead = true; const d = HERO[h.k];
      const g = Math.round(d.bounty * (1 + .1 * (st.wave - 1)) * (1 + .3 * relN(st, 'greed')) * (st.tw && st.tw.gold || 1));
      st.gold += g; st.score += d.bounty * 10 * st.wave * (st.tw && st.tw.ks || 1); st.kills++;
      st.fx.push({ t: 'kill', i: heroTile(h), v: g, k: h.k });
    }
  }
  function hurtMon(st, it, dmg) {
    if (it.hp <= 0) return; it.hp -= dmg; st.fx.push({ t: 'mdmg', i: it.i, v: Math.round(dmg) });
    if (it.hp <= 0) {
      it.hp = 0; st.dirty = true; st.fx.push({ t: 'mdie', i: it.i });
      if (it.temp) { delete st.items[it.i]; return }
      if (relN(st, 'bones') && !it.revived) { it.revived = true; it.respawn = 6 }
      else if (nearRoom(st, it.i, 'barracks')) it.respawn = DEF.barracks.respawn;
    }
  }
  function nearRoom(st, i, k) { for (const j in st.items) { const it = st.items[j]; if (it.k == k && cheb(i, +j) <= DEF[k].radius + (it.lv - 1)) return it } return null }
  const skillCd = (st, s) => SKILLS[s].cd * (relN(st, 'wrath') ? .7 : 1) * (st.tw && st.tw.cd || 1);

  // ---------- 模擬一格（dt 秒） ----------
  const DT = .1;
  function tick(st) { use(st);
    if (st.phase != 'fight') return;
    const dt = DT; st.t += dt;
    for (let s = 0; s < 3; s++) st.cd[s] = Math.max(0, st.cd[s] - dt);
    while (st.queue.length && st.queue[0].at <= st.t) spawnHero(st, st.queue.shift());
    if (st.dirty) { st.F = field(st, st.mind); st.dirty = false }
    const items = st.items, live = st.heroes.filter(h => !h.gone);
    // 房間光環
    for (const h of live) { const e = nearRoom(st, heroTile(h), 'eye'); h.weak = e ? DEF.eye.weaken * LV(e.lv) : 0; h.eyeSlow = e ? DEF.eye.slow : 0 }
    // 勇者
    for (const h of live) {
      const d = HERO[h.k];
      if (h.dotT > 0) { h.dotT -= dt; hurtHero(st, h, h.dot * dt, 'dot'); if (h.gone) continue }
      h.feared = Math.max(0, h.feared - dt); h.slow = Math.max(0, h.slow - dt);
      if (h.stun > 0) { h.stun -= dt; continue }
      h.cd -= dt; h.hcd -= dt;
      const atk = h.atk * (1 - (h.weak || 0));
      // 牧師補血
      if (d.heal && h.hcd <= 0) { const t = live.filter(o => !o.gone && o.hp < o.max * .85 && pd(o, heroTile(h)) <= 2.6).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (t) { t.hp = Math.min(t.max, t.hp + d.heal * (1 + .1 * (st.wave - 1))); h.hcd = d.healRate; st.fx.push({ t: 'heal', i: heroTile(t) }) } }
      // 選下一格
      if (h.p == 0) { const nn = step(st.F, h.i); if (nn != h.n) h.dis = 0; h.n = nn; if (h.n < 0) continue }
      const nx = items[h.n], blocker = nx && DEF[nx.k].t == 'mon' && nx.hp > 0 ? nx : null;
      // 盜賊拆陷阱：下一格有陷阱就停下來拆
      if (d.disarm && h.p == 0 && nx && DEF[nx.k].t == 'trap' && !nx.off) {
        if (!h.dis) h.dis = d.disarm * (relN(st, 'gears') ? 2 : 1) * (1 + .35 * (nx.lv - 1));
        h.dis -= dt; if (h.dis <= 0) { h.dis = 0; nx.off = true; nx.known = true; st.dirty = true; st.fx.push({ t: 'disarm', i: nx.i }) }
        continue;
      }
      // 攻擊
      if (h.cd <= 0) {
        let tgt = blocker;
        if (d.range > 2) { let bd = d.range; for (const k in items) { const it = items[k]; if (DEF[it.k].t == 'mon' && it.hp > 0) { const dd = pd(h, +k); if (dd <= bd) { bd = dd; tgt = it } } } }
        if (tgt) {
          h.cd = d.rate;
          if (d.splash) { for (const k in items) { const it = items[k]; if (DEF[it.k].t == 'mon' && it.hp > 0 && cheb(+k, tgt.i) <= d.splash) hurtMon(st, it, it == tgt ? atk : atk * .5) } st.fx.push({ t: 'bolt', i: tgt.i, from: heroTile(h) }) }
          else hurtMon(st, tgt, atk);
        }
      }
      if (blocker) continue;
      // 移動
      const sp = d.spd * (h.slow > 0 ? 1 - h.slowAmt : 1) * (1 - (h.eyeSlow || 0));
      if (h.n >= 0) {
        h.p += sp * dt;
        if (h.p >= 1) {
          h.i = h.n; h.n = -1; h.p = 0; h.dis = 0;
          if (h.i == THRONE) {
            h.gone = true; st.escaped++; st.lord -= d.threat; st.fx.push({ t: 'hit', v: d.threat, k: h.k });
            if (h.k == 'rogue') { const s = Math.min(st.gold, 15 + 3 * st.wave); st.gold -= s; if (s) st.fx.push({ t: 'steal', v: s }) }
            if (st.lord <= 0) { st.lord = 0; st.phase = 'over'; st.over = true; return }
          }
        }
      }
    }
    // 陷阱
    const now = st.heroes.filter(h => !h.gone);
    for (const k in items) {
      const it = items[k], dd = DEF[it.k]; if (dd.t != 'trap') continue;
      it.cd -= dt; if (it.off || it.cd > 0) continue;
      const hit = now.filter(h => !h.gone && cheb(heroTile(h), it.i) <= dd.area); if (!hit.length) continue;
      const mul = LV(it.lv) * (1 + .3 * relN(st, 'sharp')) * (it.known ? 1 : 1.5);
      for (const h of dd.single ? [hit.sort((a, b) => b.hp - a.hp)[0]] : hit) {
        if (dd.dmg) hurtHero(st, h, dd.dmg * mul, 'trap');
        if (dd.slow) { h.slow = dd.slowT; h.slowAmt = Math.min(.75, dd.slow + .05 * (it.lv - 1)) }
        else if (relN(st, 'chill') && !(h.slow > 0)) { h.slow = 1; h.slowAmt = .3 }
        if (dd.dot) { h.dot = dd.dot * LV(it.lv) * (1 + .3 * relN(st, 'sharp')); h.dotT = dd.dotT }
      }
      st.fx.push({ t: 'trap', i: it.i, k: it.k });
      if (!it.known) { it.known = true; st.dirty = true }
      it.cd = dd.rate;
    }
    // 怪物
    for (const k in items) {
      const it = items[k], dd = DEF[it.k]; if (dd.t != 'mon') continue;
      if (it.temp) { it.ttl -= dt; if (it.ttl <= 0) { delete items[k]; st.dirty = true; continue } }
      if (it.hp <= 0) { if (it.respawn > 0) { it.respawn -= dt; if (it.respawn <= 0) { it.hp = it.max; st.dirty = true; st.fx.push({ t: 'revive', i: it.i }) } } continue }
      const al = nearRoom(st, it.i, 'altar'); if (al) it.hp = Math.min(it.max, it.hp + it.max * DEF.altar.heal * LV(al.lv) * dt);
      it.cd -= dt; if (it.cd > 0) continue;
      const cand = now.filter(h => !h.gone && pd(h, it.i) <= dd.range);
      if (!cand.length) continue;
      const tgt = cand.find(h => h.n == it.i && h.p == 0) || cand.sort((a, b) => pd(a, it.i) - pd(b, it.i))[0];
      hurtHero(st, tgt, dd.atk * LV(it.lv) * (1 + .25 * relN(st, 'fury')), 'mon'); it.cd = dd.rate;
      if (dd.range > 2) st.fx.push({ t: 'arrow', i: tgt.i, from: it.i });
    }
    // 結束
    if (!st.queue.length && st.heroes.every(h => h.gone)) endWave(st);
    else if (st.t > 150) { for (const h of st.heroes) if (!h.gone) { h.gone = true; st.fx.push({ t: 'flee', i: heroTile(h) }) } endWave(st) }
  }
  function endWave(st) {
    st.phase = 'build';
    for (const k in st.items) { const it = st.items[k]; if (it.temp) delete st.items[k] }
    const tw = st.tw || {}; let inc = Math.round((40 + 10 * st.wave) * (tw.inc || 1));
    for (const k in st.items) { const it = st.items[k]; if (it.k == 'vault') inc += Math.round(DEF.vault.income * LV(it.lv) * (tw.vault || 1)) }
    if (relN(st, 'interest')) inc += Math.min(60, Math.floor(st.gold * .1));
    st.gold += inc; st.lastInc = inc;
    st.score += (100 * st.wave + st.lord * 20) * (tw.ws || 1);
    st.offer = relicOffer(st); st.next = makeParty(st, st.wave + 1); st.dirty = true;
  }
  function relicOffer(st) {
    const pool = RELICS.filter(r => r.rep || !st.rel[r.id]), out = [];
    while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(st.rng() * pool.length), 1)[0]);
    return out;
  }
  function pickRelic(st, n) {
    if (!st.offer) return false; const r = st.offer[n]; st.offer = null; if (!r) return true;
    st.rel[r.id] = (st.rel[r.id] || 0) + 1;
    if (r.id == 'heal') st.lord = Math.min(st.lordMax, st.lord + 8);
    if (r.id == 'blood') { st.lordMax += 6; st.lord += 6 }
    if (r.id == 'tough') for (const k in st.items) { const it = st.items[k]; if (DEF[it.k].t == 'mon') it.max = it.hp = monMax(st, it) }
    return true;
  }
  // 魔王技能：i 為目標格（咆哮不用）
  function cast(st, s, i) { use(st);
    if (st.phase != 'fight' || st.cd[s] > 0) return false;
    const sk = SKILLS[s];
    if (sk.id == 'rock') {
      const dmg = (45 + 9 * st.wave) * (relN(st, 'quake') ? 2 : 1);
      for (const h of st.heroes) if (!h.gone && cheb(heroTile(h), i) <= 1) hurtHero(st, h, dmg, 'skill');
      st.fx.push({ t: 'rock', i });
    } else if (sk.id == 'fear') {
      for (const h of st.heroes) if (!h.gone) { h.stun = 2.5; h.feared = 4 }
      st.fx.push({ t: 'fear' });
    } else {
      if (!WALK[i] || i == SPAWN || i == THRONE || st.items[i] || st.heroes.some(h => !h.gone && heroTile(h) == i)) return false;
      const it = freshItem(st, 'skel', i, 0); it.lv = Math.min(3, 1 + Math.floor(st.wave / 5)); it.max = it.hp = monMax(st, it); it.temp = true; it.ttl = 15;
      st.items[i] = it; st.dirty = true; st.fx.push({ t: 'summon', i });
    }
    st.cd[s] = skillCd(st, s); return true;
  }
  const SCORE_MAX = 3000000;
  const score = st => Math.min(SCORE_MAX, Math.round(st.score));

  const api = { MAP, MAPS, TWISTS, setMap, W, H, N, WALK, ROOMSLOT, NB, DEF, HERO, SKILLS, RELICS, DT, SCORE_MAX, idx, rc, cheb, rngOf, newRun, makeParty, unlocked, canPlace, place, upgrade, upCost, sell, sellValue, price, partyMind, field, route, startWave, tick, cast, skillCd, pickRelic, score, heroPos, heroTile, LV, nearRoom };
  Object.defineProperty(api, 'SPAWN', { get: () => SPAWN, enumerable: true }); Object.defineProperty(api, 'THRONE', { get: () => THRONE, enumerable: true }); api.curMap = () => CUR;
  if (typeof module != 'undefined') module.exports = api; else root.DL = api;
})(this);
