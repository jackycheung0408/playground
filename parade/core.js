// 陣頭護遶境：純邏輯（地圖、陣頭、妖怪、波次、模擬）
(function (root) {
  'use strict';
  const COLS = 9, ROWS = 13, DT = 1 / 30, WAVES = 15, LIVES = 20, GOLD0 = 250;
  function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296 }
  function hashStr(t) { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }
  function twDate(ms) { return new Date((ms == null ? Date.now() : ms) + 8 * 3600e3).toISOString().slice(0, 10) }

  // 地圖：每條路是一串格子轉折點（直線相連），同起點同終點（廟口）
  const MAPS = [
    { n: '雙巷遶境', paths: [
      [[4, 0], [4, 2], [1, 2], [1, 7], [4, 7], [4, 9], [2, 9], [2, 11], [4, 11], [4, 12]],
      [[4, 0], [4, 2], [7, 2], [7, 5], [5, 5], [5, 7], [4, 7], [4, 9], [6, 9], [6, 11], [4, 11], [4, 12]]] },
    { n: '兩頭進香', paths: [
      [[0, 1], [3, 1], [3, 5], [5, 5], [5, 8], [2, 8], [2, 11], [4, 11], [4, 12]],
      [[8, 3], [6, 3], [6, 5], [5, 5], [5, 8], [7, 8], [7, 11], [4, 11], [4, 12]]] },
    { n: '三岔路口', paths: [
      [[4, 0], [4, 3], [1, 3], [1, 6], [4, 6], [4, 9], [4, 12]],
      [[4, 0], [4, 3], [7, 3], [7, 6], [4, 6], [4, 9], [4, 12]],
      [[4, 0], [4, 3], [7, 3], [7, 10], [4, 10], [4, 12]]] }
  ];
  function expand(wp) { const out = []; for (let i = 0; i < wp.length; i++) { const [x, y] = wp[i]; if (!i) { out.push([x, y]); continue } const [px, py] = wp[i - 1]; const dx = Math.sign(x - px), dy = Math.sign(y - py); let cx = px, cy = py; while (cx != x || cy != y) { cx += dx; cy += dy; out.push([cx, cy]) } } return out }
  function pathCells(map) { const s = new Set(); for (const p of map.paths) for (const [x, y] of expand(p)) s.add(x + ',' + y); return s }

  // 陣頭（原創）：type＝傷害屬性
  const TOWERS = {
    drum: { n: '鑼鼓陣', e: '🥁', cost: 60, range: 1.6, dmg: 9, rate: 1.1, type: 'sound', aoe: true, d: '震波打範圍內全部（含隱身）' },
    lion: { n: '舞獅陣', e: '🦁', cost: 70, range: 1.35, dmg: 30, rate: 0.8, type: 'force', d: '近身猛咬單體' },
    fire: { n: '炮仗陣', e: '🧨', cost: 90, range: 2.4, dmg: 12, rate: 1.5, type: 'fire', splash: 0.9, burn: 6, d: '遠程爆炸＋燒傷' },
    flag: { n: '令旗陣', e: '🚩', cost: 50, range: 2.0, dmg: 4, rate: 0.6, type: 'force', slow: 0.45, d: '緩速、照出霧魅' }
  };
  const UP = [0, 0.8, 1.3]; // 升到 2、3 級的費用倍率
  // 相鄰組合技（上下左右）
  const COMBOS = [
    { a: 'drum', b: 'lion', n: '鼓催獅', d: '舞獅傷害 +50%' },
    { a: 'drum', b: 'fire', n: '鑼炮齊鳴', d: '鑼鼓 20% 機率震暈' },
    { a: 'flag', b: 'fire', n: '旗開炮響', d: '炮仗射程 +0.8' },
    { a: 'flag', b: 'lion', n: '獅旗開路', d: '舞獅能咬隱身、射程 +0.4' }
  ];
  // 妖怪（原創），r＝受傷倍率
  const ENEMIES = {
    imp: { n: '小鬼', hp: 32, sp: 1.35, gold: 4, r: {}, c: '#7ac06a' },
    paper: { n: '紙影', hp: 55, sp: 1.1, gold: 6, r: { force: 0.45, fire: 2 }, c: '#e8e0c8' },
    stone: { n: '石魈', hp: 150, sp: 0.6, gold: 11, r: { force: 0.45, fire: 0.6, sound: 1.7 }, c: '#8a8a96' },
    mist: { n: '霧魅', hp: 65, sp: 1.55, gold: 8, r: { sound: 1.2 }, hide: true, c: '#9ab8e8' },
    king: { n: '鬼王', hp: 1000, sp: 0.45, gold: 70, r: { force: 0.8, fire: 0.8, sound: 0.8 }, boss: true, c: '#c03a5a' }
  };
  const COST_PT = { imp: 6, paper: 10, stone: 22, mist: 14 };

  function makeDay(day) {
    const R = rng(hashStr('parade' + day)), mi = Math.floor(R() * MAPS.length), map = MAPS[mi], np = map.paths.length;
    const waves = [];
    for (let w = 1; w <= WAVES; w++) {
      const pool = ['imp']; if (w >= 2) pool.push('paper'); if (w >= 4) pool.push('stone'); if (w >= 6) pool.push('mist');
      let budget = 50 + 28 * w + 3 * w * w; const list = [];
      if (w % 5 == 0) list.push({ k: 'king', p: Math.floor(R() * np) });
      // 每波偏重一種，逼你調整陣容
      const fav = pool[Math.floor(R() * pool.length)];
      while (budget > 0) { const k = R() < 0.5 ? fav : pool[Math.floor(R() * pool.length)]; budget -= COST_PT[k]; list.push({ k, p: Math.floor(R() * np) }) }
      waves.push(list);
    }
    return { day, mi, waves };
  }
  const hpMul = w => 1 + 0.16 * (w - 1) + 0.012 * (w - 1) * (w - 1);

  function newGame(day) {
    const D = makeDay(day), map = MAPS[D.mi];
    const paths = map.paths.map(p => { const pts = p.map(([x, y]) => [x + 0.5, y + 0.5]); const seg = []; let L = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); L += l } return { pts, seg, L } });
    return { day, D, map, paths, road: pathCells(map), towers: [], foes: [], fx: [], gold: GOLD0, lives: LIVES, wave: 0, spawning: null, kills: 0, score: 0, t: 0, over: false, won: false, uid: 1, R: rng(hashStr('fx' + day)) };
  }
  function posAt(P, d) { let i = 0; while (i < P.seg.length && d > P.seg[i]) { d -= P.seg[i]; i++ } if (i >= P.seg.length) return P.pts[P.pts.length - 1].slice(); const a = P.pts[i], b = P.pts[i + 1], f = d / P.seg[i]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f] }
  const towerAt = (G, x, y) => G.towers.find(t => t.x == x && t.y == y);
  const canBuild = (G, x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS && !G.road.has(x + ',' + y) && !towerAt(G, x, y);
  function neighbors(G, t) { return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => towerAt(G, t.x + dx, t.y + dy)).filter(Boolean) }
  function combosOf(G, t) { const out = []; for (const o of neighbors(G, t)) for (const c of COMBOS) if ((c.a == t.k && c.b == o.k) || (c.b == t.k && c.a == o.k)) if (!out.includes(c)) out.push(c); return out }
  function stats(G, t) {
    const B = TOWERS[t.k], lv = t.lv, cs = combosOf(G, t).map(c => c.n);
    const s = { dmg: B.dmg * Math.pow(1.6, lv - 1), range: B.range + 0.25 * (lv - 1), rate: B.rate * Math.pow(0.9, lv - 1), stun: 0, seeHidden: t.k == 'drum' || t.k == 'flag', slow: B.slow ? B.slow + 0.05 * (lv - 1) : 0, burn: B.burn ? B.burn * Math.pow(1.5, lv - 1) : 0 };
    if (t.k == 'lion' && cs.includes('鼓催獅')) s.dmg *= 1.5;
    if (t.k == 'drum' && cs.includes('鑼炮齊鳴')) s.stun = 0.2;
    if (t.k == 'fire' && cs.includes('旗開炮響')) s.range += 0.8;
    if (t.k == 'lion' && cs.includes('獅旗開路')) { s.seeHidden = true; s.range += 0.4 }
    return s;
  }
  function build(G, k, x, y) { const B = TOWERS[k]; if (!B || !canBuild(G, x, y) || G.gold < B.cost || G.over) return false; G.gold -= B.cost; G.towers.push({ id: G.uid++, k, x, y, lv: 1, cd: 0, spent: B.cost }); return true }
  const upCost = t => t.lv >= 3 ? 0 : Math.round(TOWERS[t.k].cost * UP[t.lv]);
  function upgrade(G, t) { const c = upCost(t); if (!c || G.gold < c) return false; G.gold -= c; t.spent += c; t.lv++; return true }
  const sellVal = t => Math.floor(t.spent * 0.6);
  function sell(G, t) { G.gold += sellVal(t); G.towers = G.towers.filter(o => o !== t) }

  function startWave(G) {
    if (G.spawning || G.over || G.wave >= WAVES) return false;
    G.wave++; G.spawning = { list: G.D.waves[G.wave - 1].slice(), cd: 0 }; return true;
  }
  function wavePreview(G, w) { const L = G.D.waves[w - 1]; if (!L) return null; const by = {}; for (const e of L) by[e.k] = (by[e.k] || 0) + 1; const lanes = G.paths.map((_, i) => L.filter(e => e.p == i).length); return { by, lanes } }

  function dmgTo(f, amt, type) { const m = ENEMIES[f.k].r[type] ?? 1; f.hp -= amt * m; return m }
  function step(G) {
    if (G.over) return;
    G.t += DT;
    const S = G.spawning;
    if (S) { S.cd -= DT; if (S.cd <= 0 && S.list.length) { const e = S.list.shift(), E = ENEMIES[e.k]; const hp = Math.round(E.hp * hpMul(G.wave)); G.foes.push({ id: G.uid++, k: e.k, p: e.p, d: 0, hp, max: hp, slow: 0, stun: 0, burn: 0, burnT: 0, x: 0, y: 0, seen: false }); S.cd = E.boss ? 1.6 : 0.62 } if (!S.list.length) G.spawning = null }
    // 走路
    for (const f of G.foes) {
      const E = ENEMIES[f.k]; if (f.stun > 0) f.stun -= DT; else f.d += E.sp * (f.slow > 0 ? 0.55 : 1) * DT;
      if (f.slow > 0) f.slow -= DT;
      if (f.burnT > 0) { f.burnT -= DT; dmgTo(f, f.burn * DT, 'fire') }
      const P = G.paths[f.p]; [f.x, f.y] = posAt(P, f.d);
      if (f.d >= P.L) { f.hp = -1e9; f.leak = true; G.lives -= E.boss ? 5 : 1 }
    }
    // 隱身：令旗範圍內才看得見
    for (const f of G.foes) { f.seen = !ENEMIES[f.k].hide; if (!f.seen) for (const t of G.towers) if (t.k == 'flag' && Math.hypot(f.x - t.x - 0.5, f.y - t.y - 0.5) <= stats(G, t).range) { f.seen = true; break } }
    // 陣頭出手
    for (const t of G.towers) {
      t.cd -= DT; if (t.cd > 0) continue;
      const s = stats(G, t), B = TOWERS[t.k], cx = t.x + 0.5, cy = t.y + 0.5;
      const inR = G.foes.filter(f => f.hp > 0 && Math.hypot(f.x - cx, f.y - cy) <= s.range && (f.seen || s.seeHidden));
      if (!inR.length) continue;
      t.cd = s.rate;
      if (B.aoe) { for (const f of inR) { dmgTo(f, s.dmg, B.type); if (s.stun && G.R() < s.stun) f.stun = 0.6 } G.fx.push({ k: 'ring', x: cx, y: cy, r: s.range, t: 0.3 }); continue }
      // 單體：打最前面的
      const tg = inR.reduce((a, b) => (b.d / G.paths[b.p].L > a.d / G.paths[a.p].L ? b : a));
      if (B.splash) { for (const f of G.foes) if (f.hp > 0 && Math.hypot(f.x - tg.x, f.y - tg.y) <= B.splash && (f.seen || s.seeHidden || f === tg)) { dmgTo(f, s.dmg, B.type); f.burn = s.burn; f.burnT = 3 } G.fx.push({ k: 'boom', x: tg.x, y: tg.y, r: B.splash, t: 0.3 }) }
      else { dmgTo(tg, s.dmg, B.type); if (s.slow) tg.slow = 1.3 }
      G.fx.push({ k: 'shot', x: cx, y: cy, x2: tg.x, y2: tg.y, c: t.k, t: 0.15 });
    }
    // 結算
    const alive = [];
    for (const f of G.foes) { if (f.hp > 0) { alive.push(f); continue } if (!f.leak) { const E = ENEMIES[f.k]; G.gold += E.gold; G.kills++; G.score += E.gold * 10; G.fx.push({ k: 'pop', x: f.x, y: f.y, t: 0.4, g: E.gold }) } }
    G.foes = alive;
    for (const e of G.fx) e.t -= DT; G.fx = G.fx.filter(e => e.t > 0);
    if (G.lives <= 0) { G.lives = 0; G.over = true; finish(G) }
    else if (G.wave >= WAVES && !G.spawning && !G.foes.length) { G.over = true; G.won = true; finish(G) }
  }
  // 波次之間：清完一波給利息
  const between = G => !G.spawning && !G.foes.length && !G.over;
  function interest(G) { const i = Math.min(30, Math.floor(G.gold * 0.05)); G.gold += 20 + i; return 20 + i }
  function finish(G) { G.score += G.wave * 300 + G.lives * 400 + (G.won ? 5000 : 0); G.score = Math.round(G.score) }
  const validScore = s => Number.isInteger(s) && s >= 0 && s <= 100000;

  const API = { COLS, ROWS, DT, WAVES, LIVES, GOLD0, MAPS, TOWERS, COMBOS, ENEMIES, rng, hashStr, twDate, expand, makeDay, newGame, build, canBuild, towerAt, upgrade, upCost, sell, sellVal, stats, combosOf, startWave, wavePreview, step, between, interest, validScore, hpMul };
  if (typeof module != 'undefined') module.exports = API; else root.PD = API;
})(this);
