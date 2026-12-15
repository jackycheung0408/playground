// 鑼鼓打妖：純邏輯（瀏覽器與 node 共用）
(function (root) {
  'use strict';
  const PERFECT = .06, GOOD = .12, HOLD_REL = .16;
  function RNG(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 };
  const pick = (r, a) => a[Math.floor(r() * a.length)];

  // 8 個八分音符一小節：T 打、S 閃、H 蓄（按住兩拍）、. 空
  const PAT = [
    ['T...T...', 'T.T.T...', 'T...S...', 'S...T.T.', 'T.T.S...', 'H....T..', 'T.T.T.T.', 'H.......'],
    ['T.T.S.T.', 'TT.T.S..', 'S.T.S.T.', 'H.....T.', 'T.S.T.S.', 'TT.TT.S.', 'T.H.....', 'S.H....T'],
    ['TTT.S.T.', 'S.S.TT.T', 'H.....TT', 'T.TS.TT.', 'TTSTT.S.', 'S.H.....', 'TS.TS.TT', 'H.....S.']
  ];
  const ENEMIES = {
    imp: { n: '搗蛋小鬼', e: '👻', hp: 140, atk: 9, bpm: 104, tier: 0 },
    lantern: { n: '燈籠精', e: '🏮', hp: 170, atk: 10, bpm: 108, tier: 0 },
    broom: { n: '竹掃把妖', e: '🧹', hp: 190, atk: 11, bpm: 112, tier: 1 },
    mat: { n: '草蓆捲捲怪', e: '🌀', hp: 210, atk: 11, bpm: 112, tier: 1 },
    lion: { n: '歪嘴石獅', e: '🦁', hp: 330, atk: 15, bpm: 118, tier: 1, elite: 1 },
    gong: { n: '破鑼將軍', e: '👺', hp: 360, atk: 16, bpm: 122, tier: 2, elite: 1 },
    boss: { n: '萬年鼓魔', e: '🐲', hp: 720, atk: 18, bpm: 116, tier: 2, boss: 1, bpm2: 132, tier2: 2 }
  };
  const CHARMS = {
    gong: { n: '銅鑼符', d: '打的傷害 +30%' },
    tiger: { n: '虎爺符', d: '蓄力傷害 +60%' },
    peace: { n: '平安符', d: '血量上限 +25，並補滿 25' },
    mazu: { n: '海神符', d: '沒閃掉時少扣 40%' },
    combo: { n: '連綿符', d: '連擊加成上限提高' },
    eye: { n: '判官眼', d: '「完美」判定變寬' },
    lotus: { n: '蓮花符', d: '每個完美補 1 血' },
    thunder: { n: '雷公符', d: '每 10 連擊劈一道雷 30 傷害' },
    turtle: { n: '龜甲符', d: '每場戰鬥擋下前 2 次攻擊' }
  };
  const NODE = { fight: '⚔️ 小妖', elite: '💀 精英', rest: '🍵 廟埕歇腳', shrine: '🧧 求符' };
  const FLOORS = 7;

  function makeMap(seed) {
    const r = RNG(seed), floors = [];
    for (let f = 0; f < FLOORS; f++) {
      if (f === 0) floors.push([{ type: 'fight' }]);
      else if (f === FLOORS - 1) floors.push([{ type: 'boss' }]);
      else {
        const pool = f < 2 ? ['fight', 'fight', 'shrine'] : ['fight', 'elite', 'rest', 'shrine', 'elite'];
        const n = f < 2 ? 2 : 2 + (r() < .5 ? 1 : 0), seen = new Set(), row = [];
        while (row.length < n) { const t = pick(r, pool); if (!seen.has(t) || (t === 'fight' && row.length < 2)) { seen.add(t); row.push({ type: t }) } }
        if (!row.some(x => x.type === 'fight' || x.type === 'elite')) row[0] = { type: 'fight' };
        floors.push(row);
      }
      for (const nd of floors[f]) {
        if (nd.type === 'fight') nd.foes = f < 2 ? [pick(r, ['imp', 'lantern'])] : [pick(r, ['imp', 'lantern', 'broom', 'mat']), pick(r, ['broom', 'mat'])];
        if (nd.type === 'elite') nd.foes = [pick(r, ['lion', 'gong'])];
        if (nd.type === 'boss') nd.foes = ['boss'];
        nd.seed = Math.floor(r() * 1e9);
      }
    }
    return floors;
  }

  const SPEEDS = { slow: { n: '慢', k: .85, mul: .8 }, std: { n: '標準', k: 1, mul: 1 }, fast: { n: '快', k: 1.15, mul: 1.25 } };
  function newRun(seed, spd = 'std') { return { seed, spd: SPEEDS[spd] ? spd : 'std', map: makeMap(seed), floor: 0, hp: 100, maxHp: 100, charms: {}, dmg: 0, kills: 0, perfect: 0, good: 0, miss: 0, bestCombo: 0, won: false, dead: false, r: RNG(seed ^ 0x5bd1e995) } }
  const has = (run, k) => run.charms[k] || 0;
  function addCharm(run, k) { run.charms[k] = (run.charms[k] || 0) + 1; if (k === 'peace') { run.maxHp += 25; run.hp = Math.min(run.maxHp, run.hp + 25) } }
  function charmOffer(run) { const ks = Object.keys(CHARMS), out = []; while (out.length < 3) { const k = pick(run.r, ks); if (!out.includes(k)) out.push(k) } return out }
  function rest(run) { run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * .35)) }
  function judge(dt, run) { const a = Math.abs(dt); if (a <= PERFECT + .025 * has(run, 'eye')) return 'perfect'; if (a <= GOOD) return 'good'; return null }
  const comboMul = (run, c) => 1 + Math.min(c, 20 + 20 * has(run, 'combo')) / 40;

  // 一場戰鬥：照小節產生譜面，打完一隻換下一隻
  function Battle(run, node) {
    const r = RNG(node.seed), foes = node.foes.map(id => ({ id, ...ENEMIES[id], max: ENEMIES[id].hp }));
    const b = { run, foes, i: 0, notes: [], measures: [], cursor: 0, combo: 0, shield: 2 * has(run, 'turtle'), restNext: true, over: false, win: false, log: [] };
    b.foe = () => foes[b.i];
    b.gen = () => {
      const f = b.foe(), late = f.boss && f.hp < f.max / 2, bpm = Math.round((late ? f.bpm2 : f.bpm) * SPEEDS[run.spd || 'std'].k), beat = 60 / bpm, start = b.cursor, m = { start, bpm, dur: beat * 4, notes: [] };
      b.cursor += m.dur; b.measures.push(m);
      if (b.restNext) { b.restNext = false; m.rest = true; return m }
      const tier = Math.min(2, f.tier + (late ? 1 : 0)), pool = PAT[tier].concat(b.measures.length > 6 && tier < 2 ? PAT[tier + 1].slice(0, 3) : []), p = pick(r, pool);
      for (let s = 0; s < 8; s++) if (p[s] !== '.') { const n = { t: start + s * beat / 2, type: p[s], foe: b.i }; if (p[s] === 'H') n.end = n.t + beat * 2; m.notes.push(n); b.notes.push(n) }
      return m;
    };
    b.hit = (n, grade, extra) => { // extra：蓄力放開的判定（'perfect'|'good'|'early'）
      if (b.over || n.done) return 0; n.done = true; n.grade = grade;
      const f = b.foe(); b.combo++; run.bestCombo = Math.max(run.bestCombo, b.combo); run[grade]++;
      if (grade === 'perfect' && has(run, 'lotus')) run.hp = Math.min(run.maxHp, run.hp + has(run, 'lotus'));
      if (n.type === 'S') return 0;
      let d = n.type === 'T' ? 10 * (1 + .3 * has(run, 'gong')) : 26 * (1 + .6 * has(run, 'tiger')) * (extra === 'early' ? .35 : extra === 'good' ? .8 : 1);
      d *= (grade === 'perfect' ? 1 : .6) * comboMul(run, b.combo);
      if (has(run, 'thunder') && b.combo % 10 === 0) d += 30 * has(run, 'thunder');
      d = Math.round(d); return dealt(d);
    };
    function dealt(d) {
      const f = b.foe(); d = Math.min(d, f.hp); f.hp -= d; run.dmg += d;
      if (f.hp <= 0) { run.kills++; for (const x of b.notes) if (!x.done) { x.done = true; x.void = true } b.log.push('kill'); b.i++; if (b.i >= foes.length) { b.over = b.win = true; if (f.boss) run.won = true } else b.restNext = true }
      return d;
    }
    b.miss = n => { // 錯過或按錯
      if (b.over || n.done) return 0; n.done = true; n.grade = 'miss'; b.combo = 0; run.miss++;
      let d = n.type === 'S' ? b.foe().atk * (1 - .4 * Math.min(1, has(run, 'mazu'))) : 3;
      if (n.type === 'S' && b.shield > 0) { b.shield--; d = 0 }
      d = Math.round(d); run.hp -= d; if (run.hp <= 0) { run.hp = 0; run.dead = true; b.over = true }
      return d;
    };
    b.stray = () => { b.combo = 0 };
    return b;
  }

  const score = run => Math.round((run.dmg + run.kills * 300 + run.floor * 500 + (run.won ? 3000 + run.hp * 20 : 0)) * SPEEDS[run.spd || 'std'].mul);
  const MAX_SCORE = 30000;
  const validScore = s => Number.isInteger(s) && s >= 0 && s <= MAX_SCORE;
  const twDate = (d = new Date()) => new Date(d.getTime() + 8 * 3600e3).toISOString().slice(0, 10);
  const dailySeed = date => hash('drumfight:' + date);

  const api = { SPEEDS, PERFECT, GOOD, HOLD_REL, PAT, ENEMIES, CHARMS, NODE, FLOORS, RNG, makeMap, newRun, addCharm, charmOffer, rest, judge, comboMul, Battle, score, MAX_SCORE, validScore, twDate, dailySeed };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DF = api;
})(this);
