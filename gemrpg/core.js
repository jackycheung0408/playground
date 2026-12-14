// 寶石地城：純邏輯（盤面、連鎖、戰鬥、敵人意圖、獎勵）。瀏覽器掛 window.GR，node 用 require。
(function (root) {
  'use strict';
  const W = 7, N = W * W, GEMS = 'rbgyp', FLOORS = 12;
  const rngOf = seed => { let h = 2166136261; for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
  const pick = (a, R) => a[Math.floor(R() * a.length)];

  // ---------- 盤面 ----------
  const SKULL = 0.05;
  const rndGem = R => R() < SKULL ? 'k' : GEMS[Math.floor(R() * 5)];
  function runs(b) {
    const out = [];
    for (let y = 0; y < W; y++) for (let x = 0; x < W;) { const c = b[y * W + x]; let e = x; while (e < W && b[y * W + e] == c) e++;
      if (c && e - x >= 3) out.push({ c, cells: Array.from({ length: e - x }, (_, k) => y * W + x + k) }); x = e }
    for (let x = 0; x < W; x++) for (let y = 0; y < W;) { const c = b[y * W + x]; let e = y; while (e < W && b[e * W + x] == c) e++;
      if (c && e - y >= 3) out.push({ c, cells: Array.from({ length: e - y }, (_, k) => (y + k) * W + x) }); y = e }
    return out;
  }
  const adj = (i, j) => (Math.abs(i - j) == 1 && Math.floor(i / W) == Math.floor(j / W)) || Math.abs(i - j) == W;
  const swapped = (b, i, j) => { const c = b.slice(); [c[i], c[j]] = [c[j], c[i]]; return c };
  const canSwap = (b, i, j) => adj(i, j) && b[i] != b[j] && runs(swapped(b, i, j)).length > 0;
  function moves(b) { const m = []; for (let i = 0; i < N; i++) for (const j of [i + 1, i + W]) if (j < N && adj(i, j) && canSwap(b, i, j)) m.push([i, j]); return m }
  function newBoard(R) {
    for (;;) { const b = [];
      for (let i = 0; i < N; i++) { let c; do c = rndGem(R); while ((i % W >= 2 && b[i - 1] == c && b[i - 2] == c) || (i >= 2 * W && b[i - W] == c && b[i - 2 * W] == c)); b.push(c) }
      if (moves(b).length >= 3) return b }
  }
  // 消除＋掉落＋補充直到穩定；回傳每一步（給畫面播動畫）與每色累計
  function cascade(b, R, chainBonus) {
    const steps = [], tally = { r: 0, b: 0, g: 0, y: 0, p: 0, k: 0 }; let chain = 0, big = 0;
    for (;;) {
      const rs = runs(b); if (!rs.length) break; chain++;
      const mult = 1 + chainBonus * (chain - 1), clear = new Set();
      for (const r of rs) { r.cells.forEach(c => clear.add(c)); if (r.cells.length >= 4) tally[r.c] += mult; big = Math.max(big, r.cells.length) }
      for (const c of clear) tally[b[c]] += mult;
      steps.push({ board: b.slice(), clear: [...clear], chain });
      const nb = b.slice(), fresh = [];
      for (const c of clear) nb[c] = null;
      for (let x = 0; x < W; x++) { const col = []; for (let y = W - 1; y >= 0; y--) if (nb[y * W + x]) col.push(nb[y * W + x]);
        for (let y = W - 1, k = 0; y >= 0; y--, k++) { if (k < col.length) nb[y * W + x] = col[k]; else { nb[y * W + x] = rndGem(R); fresh.push(y * W + x) } } }
      b = nb; steps[steps.length - 1].fresh = fresh;
    }
    let shuffled = false;
    if (!moves(b).length) { b = newBoard(R); shuffled = true }
    return { board: b, steps, tally, chain, big, shuffled };
  }

  // ---------- 職業、技能、遺物 ----------
  const CLASSES = {
    knight: { n: '劍士', e: '🛡️', hp: 70, pow: { r: 2, b: 2, g: 1, y: 1, p: 1 }, d: '血厚、紅寶石傷害高。',
      sk: [{ n: '重斬', c: 6, d: '造成 18 傷害（會被格擋）' }, { n: '鐵壁', c: 5, d: '護盾 +15' }] },
    mage: { n: '法師', e: '🧙', hp: 50, pow: { r: 1, b: 1, g: 1, y: 1, p: 3 }, d: '紫寶石魔法穿透格擋。',
      sk: [{ n: '火球', c: 6, d: '造成 16 魔法傷害（穿透）' }, { n: '淨化', c: 3, d: '所有骷髏變紫寶石' }] },
    rogue: { n: '盜賊', e: '🗡️', hp: 58, pow: { r: 2, b: 1, g: 1, y: 2, p: 1 }, d: '集氣快，毒與暈眩。',
      sk: [{ n: '毒刃', c: 4, d: '敵人中毒 +6（每回合扣血）' }, { n: '煙霧彈', c: 8, d: '敵人暈眩，跳過下次行動' }] }
  };
  const RELICS = {
    fang: { n: '吸血牙', e: '🦷', d: '紅寶石傷害的 25% 回血' },
    hide: { n: '厚皮甲', e: '🧥', d: '每場戰鬥開始有 10 護盾' },
    ring: { n: '骷髏戒', e: '💍', d: '消骷髏不會傷到自己' },
    bell: { n: '連鎖鈴', e: '🔔', d: '連鎖加成 ×2' },
    glass: { n: '星沙漏', e: '⏳', d: '每場戰鬥開始有 5 氣' },
    thorn: { n: '荊棘環', e: '🌵', d: '每次被打，反彈 3 傷害' },
    tome: { n: '魔導書', e: '📖', d: '每顆紫寶石另外 +1 氣' },
    tree: { n: '生命樹苗', e: '🌱', d: '每場戰鬥勝利回 10 血' },
    rage: { n: '狂怒面具', e: '👺', d: '血量低於 40% 時紅寶石傷害 ×1.5' },
    charm: { n: '守護符', e: '🧿', d: '每場戰鬥第一次受到的攻擊無效' },
    clover: { n: '四葉草', e: '🍀', d: '消 4 顆也能再動一次（原本要 5 顆）' },
    glove: { n: '蓄力護手', e: '🧤', d: '技能消耗 -1' }
  };
  const MAXE = 12;

  // ---------- 敵人 ----------
  // 意圖：atk 攻擊、multi 連擊、block 格擋、buff 力量、skull 塞骷髏、drain 吸氣、heal 回血、poison 下毒（玩家）
  const A = (v) => ({ t: 'atk', v }), M = (v, k) => ({ t: 'multi', v, k }), B = v => ({ t: 'block', v }), U = v => ({ t: 'buff', v }),
    S = v => ({ t: 'skull', v }), D = v => ({ t: 'drain', v }), H = v => ({ t: 'heal', v });
  const ACTS = [
    [{ n: '果凍史萊姆', e: '🟢', hp: 30, pat: [A(5), A(6), B(6)] }, { n: '洞窟蝙蝠', e: '🦇', hp: 24, pat: [M(2, 3), A(5)] },
     { n: '哥布林', e: '👺', hp: 34, pat: [A(6), U(2), A(7)] }],
    [{ n: '骷髏兵', e: '💀', hp: 50, pat: [A(9), S(3), A(10)] }, { n: '毒蜘蛛', e: '🕷️', hp: 44, pat: [D(4), A(8), M(3, 3)] },
     { n: '暗影術士', e: '🧛', hp: 42, pat: [A(12), H(10), B(8)] }],
    [{ n: '黑鐵騎士', e: '🤺', hp: 68, pat: [B(14), A(15), A(12)] }, { n: '小惡魔', e: '😈', hp: 60, pat: [S(5), A(13), M(3, 5)] },
     { n: '巫妖', e: '☠️', hp: 64, pat: [D(5), H(14), A(16)] }]
  ];
  const BOSSES = [
    { n: '石像魔', e: '🗿', hp: 90, boss: 1, pat: [A(8), B(12), S(4), A(14)] },
    { n: '雙頭龍', e: '🐉', hp: 130, boss: 1, pat: [M(4, 4), U(3), A(16), B(15)] },
    { n: '深淵之王', e: '👹', hp: 210, boss: 1, pat: [A(18), S(6), M(5, 4), U(3), B(20), A(24)] }
  ];
  function makeEnemy(floor, R) {
    const act = Math.floor((floor - 1) / 4), boss = floor % 4 == 0;
    const t = boss ? BOSSES[act] : pick(ACTS[act], R), sc = boss ? 1 : 1 + 0.12 * ((floor - 1) % 4);
    const hp = Math.round(t.hp * sc);
    return { n: t.n, e: t.e, boss: !!t.boss, hp, max: hp, pat: t.pat, i: boss ? 0 : Math.floor(R() * t.pat.length), block: 0, str: 0, poison: 0, stun: false, sc };
  }
  const intent = en => { const p = en.pat[en.i % en.pat.length]; const v = ['atk', 'multi'].includes(p.t) ? Math.round(p.v * (en.sc || 1)) + en.str : p.v; return { ...p, v } };

  // ---------- 一局 ----------
  function newRun(cls, seed) {
    const C = CLASSES[cls], R = rngOf(seed);
    const st = { cls, seed, R, hp: C.hp, max: C.hp, shield: 0, energy: 0, pow: { ...C.pow }, skMul: 1, cost: 0, relics: [], floor: 0, turns: 0, over: false, won: false, maxChain: 0 };
    nextFloor(st); return st;
  }
  const has = (st, r) => st.relics.includes(r);
  function nextFloor(st) {
    st.floor++; st.en = makeEnemy(st.floor, st.R); st.board = newBoard(st.R);
    st.shield = has(st, 'hide') ? 10 : 0; st.energy = Math.min(MAXE, has(st, 'glass') ? 5 : 0); st.charmUsed = false; st.done = false;
  }
  const skillCost = (st, k) => Math.max(1, CLASSES[st.cls].sk[k].c - st.cost - (has(st, 'glove') ? 1 : 0));
  function hurtEnemy(st, v, pierce, ev) {
    const en = st.en; v = Math.round(v); if (v <= 0) return 0;
    if (!pierce && en.block) { const a = Math.min(en.block, v); en.block -= a; v -= a; if (a) ev.push({ t: 'eblock', v: a }) }
    en.hp = Math.max(0, en.hp - v); if (v) ev.push({ t: 'ehit', v }); return v;
  }
  function healMe(st, v, ev) { v = Math.min(Math.round(v), st.max - st.hp); if (v > 0) { st.hp += v; ev.push({ t: 'heal', v }) } }
  function hurtMe(st, v, ev) {
    if (v <= 0) return;
    const a = Math.min(st.shield, v); st.shield -= a; v -= a; if (a) ev.push({ t: 'shield', v: a });
    st.hp = Math.max(0, st.hp - v); if (v) ev.push({ t: 'hit', v });
  }
  function checkEnd(st, ev) {
    if (st.en.hp <= 0 && !st.done) { st.done = true; ev.push({ t: 'win' }); if (has(st, 'tree')) healMe(st, 10, ev);
      if (st.floor >= FLOORS) { st.over = true; st.won = true } }
    if (st.hp <= 0) { st.over = true; ev.push({ t: 'dead' }) }
  }
  function useSkill(st, k) {
    const ev = [], c = skillCost(st, k), m = st.skMul; if (st.energy < c || st.done || st.over) return null;
    st.energy -= c; const cls = st.cls;
    if (cls == 'knight') { if (k == 0) hurtEnemy(st, 18 * m, false, ev); else { st.shield += Math.round(15 * m); ev.push({ t: 'gain', v: Math.round(15 * m) }) } }
    if (cls == 'mage') { if (k == 0) hurtEnemy(st, 16 * m, true, ev); else { let n = 0; st.board = st.board.map(g => g == 'k' ? (n++, 'p') : g);
      const r = cascade(st.board, st.R, chainBonus(st)); st.board = r.board; ev.push({ t: 'purify', v: n, steps: r.steps }); applyTally(st, r, ev) } }
    if (cls == 'rogue') { if (k == 0) { st.en.poison += Math.round(6 * m); ev.push({ t: 'poison', v: Math.round(6 * m) }) } else { st.en.stun = true; ev.push({ t: 'stun' }) } }
    checkEnd(st, ev); return ev;
  }
  const chainBonus = st => has(st, 'bell') ? 0.5 : 0.25;
  function applyTally(st, r, ev) {
    const t = r.tally, P = st.pow;
    let red = t.r * P.r; if (has(st, 'rage') && st.hp < st.max * 0.4) red *= 1.5;
    const dealt = hurtEnemy(st, red, false, ev);
    if (has(st, 'fang') && dealt) healMe(st, dealt * 0.25, ev);
    hurtEnemy(st, t.p * P.p, true, ev);
    if (t.k) { hurtEnemy(st, t.k * 3, true, ev); if (!has(st, 'ring')) hurtMe(st, Math.round(t.k * 2), ev) }
    const sh = Math.round(t.b * P.b); if (sh) { st.shield += sh; ev.push({ t: 'gain', v: sh }) }
    if (t.g) healMe(st, t.g * P.g, ev);
    const en = Math.round(t.y * P.y + (has(st, 'tome') ? t.p : 0)); if (en) { st.energy = Math.min(MAXE, st.energy + en); ev.push({ t: 'energy', v: en }) }
    st.maxChain = Math.max(st.maxChain, r.chain);
  }
  // 玩家換一次寶石：回傳 {steps, ev, extra}；沒有再動一次就輪到敵人
  function swap(st, i, j) {
    if (st.done || st.over || !canSwap(st.board, i, j)) return null;
    st.turns++;
    const r = cascade(swapped(st.board, i, j), st.R, chainBonus(st)); st.board = r.board;
    const ev = []; applyTally(st, r, ev);
    const extra = r.big >= 5 || (r.big >= 4 && has(st, 'clover'));
    if (extra) ev.push({ t: 'extra' });
    checkEnd(st, ev);
    let eev = [];
    if (!extra && !st.done && !st.over) eev = enemyTurn(st);
    return { steps: r.steps, shuffled: r.shuffled, ev, eev, extra };
  }
  function enemyTurn(st) {
    const en = st.en, ev = [];
    if (en.stun) { en.stun = false; ev.push({ t: 'stunned' }) }
    else {
      en.block = 0; const it = intent(en);
      const hit = v => { if (has(st, 'charm') && !st.charmUsed) { st.charmUsed = true; ev.push({ t: 'charm' }); return }
        hurtMe(st, v, ev); if (has(st, 'thorn')) hurtEnemy(st, 3, true, ev) };
      if (it.t == 'atk') hit(it.v);
      if (it.t == 'multi') for (let k = 0; k < it.k && st.hp > 0; k++) hit(it.v);
      if (it.t == 'block') { en.block = it.v; ev.push({ t: 'eguard', v: it.v }) }
      if (it.t == 'buff') { en.str += it.v; ev.push({ t: 'ebuff', v: it.v }) }
      if (it.t == 'heal') { const v = Math.min(it.v, en.max - en.hp); en.hp += v; ev.push({ t: 'eheal', v }) }
      if (it.t == 'drain') { const v = Math.min(st.energy, it.v); st.energy -= v; ev.push({ t: 'drain', v }) }
      if (it.t == 'skull') { const cells = []; let tries = 0;
        while (cells.length < it.v && tries++ < 200) { const c = Math.floor(st.R() * N); if (st.board[c] == 'k' || cells.includes(c)) continue;
          const old = st.board[c]; st.board[c] = 'k'; if (runs(st.board).length) st.board[c] = old; else cells.push(c) }
        if (!moves(st.board).length) st.board = newBoard(st.R);
        ev.push({ t: 'skulls', cells }) }
      en.i++;
    }
    if (en.poison > 0) { hurtEnemy(st, en.poison, true, ev); ev.push({ t: 'ptick', v: en.poison }); en.poison--; }
    st.shield = Math.floor(st.shield / 2);
    checkEnd(st, ev); return ev;
  }

  // ---------- 層間獎勵 ----------
  const UPS = [
    { id: 'hp', n: '強壯', e: '❤️', d: '最大血量 +12，並回 12 血' },
    { id: 'r', n: '磨利', e: '🗡️', d: '紅寶石威力 +1' }, { id: 'b', n: '加固', e: '🛡️', d: '藍寶石護盾 +1' },
    { id: 'g', n: '草藥學', e: '🌿', d: '綠寶石回血 +1' }, { id: 'y', n: '冥想', e: '⭐', d: '黃寶石集氣 +1' },
    { id: 'p', n: '奧術', e: '🔮', d: '紫寶石魔法 +1' }, { id: 'sk', n: '技能精通', e: '📜', d: '技能效果 +30%' },
    { id: 'cost', n: '熟練', e: '⚡', d: '技能消耗 -1' }, { id: 'rest', n: '營火休息', e: '🔥', d: '回復 40% 血量' }
  ];
  function rewards(st) {
    const R = st.R, boss = st.floor % 4 == 0, free = Object.keys(RELICS).filter(k => !has(st, k)), out = [];
    const relic = () => { const k = free.splice(Math.floor(R() * free.length), 1)[0]; return k && { kind: 'relic', id: k, ...RELICS[k] } };
    const ups = UPS.filter(u => !(u.id == 'cost' && st.cost >= 2));
    const up = () => { const u = ups.splice(Math.floor(R() * ups.length), 1)[0]; return { kind: 'up', ...u } };
    if (boss) { for (let k = 0; k < 3; k++) { const r = relic(); out.push(r || up()) } }
    else { out.push(up(), up()); out.push((R() < 0.5 && relic()) || up()) }
    return out;
  }
  function take(st, r) {
    if (r.kind == 'relic') { st.relics.push(r.id); if (r.id == 'hide') {} }
    else if (r.id == 'hp') { st.max += 12; st.hp += 12 }
    else if (r.id == 'sk') st.skMul += 0.3;
    else if (r.id == 'cost') st.cost++;
    else if (r.id == 'rest') st.hp = Math.min(st.max, st.hp + Math.round(st.max * 0.4));
    else st.pow[r.id]++;
    nextFloor(st);
  }
  // 分數：通過層數×1000＋（通關）3000＋剩餘血量×20；死掉時算打到的層 ×1000＋敵人扣血比例
  function score(st) {
    const cleared = st.floor - (st.won ? 0 : 1);
    let s = cleared * 1000;
    if (st.won) s += 3000 + st.hp * 20;
    else s += Math.round(700 * (1 - st.en.hp / st.en.max));
    return s;
  }
  root.GR = { W, N, FLOORS, MAXE, rngOf, runs, canSwap, moves, newBoard, cascade, CLASSES, RELICS, UPS, ACTS, BOSSES, makeEnemy, intent,
    newRun, useSkill, swap, enemyTurn, rewards, take, score, skillCost, nextFloor };
  if (typeof module != 'undefined') module.exports = root.GR;
})(typeof window != 'undefined' ? window : globalThis);
