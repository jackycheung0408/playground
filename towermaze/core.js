// 塔防迷宮核心（瀏覽器 TM／node 共用）：格子地圖、尋路、塔、敵人、波次
(function (root) {
'use strict';
const COLS = 9, ROWS = 13, SPAWN = [4, 0], EXIT = [4, 12], DT = 1 / 30;
// 塔：c 價格、d 傷害、r 射程（格）、t 冷卻（秒）、g 打地面、a 打空中、s 範圍半徑、slow 減速
const TOWERS = {
  wall: { n: '紅龍柵欄', e: '🚧', c: 8, d: 0, r: 0, t: 1, g: 0, a: 0, info: '只擋路，便宜造迷宮' },
  pea: { n: '彈珠台', e: '🎯', c: 35, d: 9, r: 2.4, t: 0.5, g: 1, a: 1, info: '單體連射，地空都打' },
  boom: { n: '鞭炮攤', e: '🧨', c: 80, d: 16, r: 2.2, t: 1.3, g: 1, a: 0, s: 1.1, info: '範圍爆炸，只打地面' },
  ice: { n: '剉冰機', e: '🍧', c: 60, d: 3, r: 1.8, t: 0.9, g: 1, a: 1, slow: 0.5, info: '周圍全減速' },
  sky: { n: '沖天炮', e: '🎆', c: 70, d: 34, r: 3.4, t: 0.8, g: 0, a: 1, info: '專打空中，射程遠' },
  dart: { n: '射飛鏢', e: '🎯', c: 120, d: 60, r: 4, t: 2.0, g: 1, a: 1, pierce: 1, info: '重擊無視護甲，射程最遠' },
};
TOWERS.dart.e = '🏹';
TOWERS.rock = { n: '坑洞', e: '🕳️', c: 0, d: 0, r: 0, t: 1, g: 0, a: 0, info: '不能蓋也不能走' };
const TORDER = ['wall', 'pea', 'boom', 'ice', 'sky', 'dart'];
// 敵人：h 血、v 速度（格/秒）、arm 護甲、fly 飛行、split 死掉分裂、$ 賞金、leak 漏掉扣命
const FOES = {
  imp: { n: '搗蛋小鬼', e: '👺', h: 32, v: 1.0, $: 6 },
  fast: { n: '飛毛腿', e: '💨', h: 20, v: 1.9, $: 5 },
  tank: { n: '石獅', e: '🦁', h: 130, v: 0.6, arm: 4, $: 15 },
  fly: { n: '紙鳶', e: '🪁', h: 30, v: 1.1, fly: 1, $: 8 },
  split: { n: '分身鬼', e: '👻', h: 60, v: 0.9, split: 2, $: 8 },
  mini: { n: '小分身', e: '👻', h: 18, v: 1.4, $: 2 },
  boss: { n: '大頭鬼', e: '🎭', h: 700, v: 0.5, arm: 6, $: 80, leak: 5 },
};
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 } }
// 自由模式每局狀況（劇本）：rocks 坑洞數、money 起始錢、cost 塔價倍率、sell 賣出比例、fly 一般波變紙鳶的比例、v 敵速、hp 敵血、cnt 隻數、$ 賞金
const TWISTS = {
  normal: { n: '平常日', d: '', w: 3 },
  hole: { n: '地上有洞', d: '坑多，但起始錢多', rocks: 11, money: 290 },
  sale: { n: '減價日', d: '塔便宜，賣掉不值錢', cost: 0.8, sell: 0.3 },
  mosq: { n: '飛蚊季', d: '紙鳶多、走的少', fly: 0.32, $: 1.15 },
  slow: { n: '慢郎中', d: '小鬼走慢但很耐打', v: 0.72, hp: 1.3 },
  temple: { n: '廟會人潮', d: '小鬼變多但比較弱', cnt: 1.3, hp: 0.74 },
  typhoon: { n: '颱風天', d: '小鬼跑快，賞金加倍', v: 1.22, $: 1.9 },
};
const TKEYS = Object.keys(TWISTS);
// 抽劇本：平常日約四分之一，不和上一局相同
function pickTwist(seed, last) { const R = rng((seed ^ 0x9e3779b9) >>> 0), tot = TKEYS.reduce((a, k) => a + (k === last ? 0 : TWISTS[k].w || 1), 0); let u = R() * tot; for (const k of TKEYS) { if (k === last) continue; if ((u -= TWISTS[k].w || 1) < 0) return k } return TKEYS.find(k => k !== last) }
const tw$ = (S, k, d = 1) => (S && S.tw && TWISTS[S.tw][k]) ?? d;
const hpMul = w => 1 + 0.17 * (w - 1) + 0.013 * (w - 1) * (w - 1);
// 第 w 波（1 起）的出怪表：[[種類, 間隔秒], …]
function wave(w, S) {
  const seeded = S && S.seed != null, R = rng(seeded ? (S.seed * 31 + w * 7919 + 13) >>> 0 : w * 7919 + 13), list = [], n = Math.round((8 + Math.floor(w * 0.7)) * tw$(S, 'cnt'));
  const theme = w % 10 === 0 ? 'boss' : w % 5 === 0 ? 'fast' : (w % 4 === 3 && w >= 7) ? 'fly' : null;
  for (let i = 0; i < n; i++) {
    let k = 'imp';
    const p = R();
    if (theme === 'fast') k = p < 0.75 ? 'fast' : 'imp';
    else if (theme === 'fly') k = p < 0.7 ? 'fly' : 'imp';
    else {
      if (w >= 3 && p < 0.12 + w * 0.006) k = 'tank';
      else if (w >= 6 && p < 0.3) k = 'split';
      else if (w >= 4 && p < 0.42) k = 'fast';
      else if (w >= 8 && p < 0.5) k = 'fly';
      if (seeded && R() < tw$(S, 'fly', 0)) k = 'fly';
    }
    list.push([k, k === 'fast' ? 0.45 : k === 'tank' ? 1.1 : 0.75]);
  }
  if (theme === 'boss') for (let b = 0; b < Math.max(1, Math.floor(w / 20)); b++) list.push(['boss', 2]);
  return list;
}
function newGame(o = {}) {
  const S = { grid: new Array(COLS * ROWS).fill(null), money: o.money ?? 200, lives: o.lives ?? 20, wave: 0, foes: [], queue: [], qt: 0, t: 0,
    fx: [], dist: null, kills: 0, leaked: 0, uid: 1, active: false, score: 0 };
  if (o.seed != null) { S.seed = o.seed >>> 0; S.tw = o.twist || pickTwist(S.seed, o.last); if (o.money == null) S.money = tw$(S, 'money', 200); rocks(S, tw$(S, 'rocks', 5 + (S.seed % 3))) }
  return S;
}
// 開局隨機坑洞：不能蓋也不能走；不放入口出口旁，路一定通，且每一行至少留 5 格能蓋（還能繞迷宮）
function rocks(S, n) {
  const R = rng((S.seed * 2654435761) >>> 0); let tries = 0;
  while (n > 0 && tries++ < 400) {
    const c = Math.floor(R() * COLS), r = 1 + Math.floor(R() * (ROWS - 2)), j = idx(c, r);
    if (S.grid[j] || (Math.abs(c - SPAWN[0]) <= 1 && r <= 1) || (Math.abs(c - EXIT[0]) <= 1 && r >= ROWS - 2)) continue;
    let row = 0; for (let k = 0; k < COLS; k++) if (S.grid[idx(k, r)]) row++; if (row >= 3) continue;
    S.grid[j] = { type: 'rock', lv: 1, cd: 0, spent: 0, c, r, id: S.uid++ };
    if (bfs(S.grid)[idx(SPAWN[0], SPAWN[1])] === Infinity) { S.grid[j] = null; continue } n--;
  }
  S.dist = bfs(S.grid);
}
const price = (S, type) => Math.round(TOWERS[type].c * tw$(S, 'cost'));
const idx = (c, r) => r * COLS + c;
const inB = (c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS;
// 從出口往回 BFS，算每格到出口的步數；blocked 可額外假設擋住某格
function bfs(grid, extra) {
  const d = new Array(COLS * ROWS).fill(Infinity), q = [EXIT];
  d[idx(EXIT[0], EXIT[1])] = 0;
  for (let h = 0; h < q.length; h++) {
    const [c, r] = q[h], k = d[idx(c, r)];
    for (const [dc, dr] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const nc = c + dc, nr = r + dr; if (!inB(nc, nr)) continue; const j = idx(nc, nr);
      if (grid[j] || j === extra || d[j] <= k + 1) continue; d[j] = k + 1; q.push([nc, nr]);
    }
  }
  return d;
}
function path(S) { // 出生點到出口的格子路徑（畫面預覽用）
  const d = S.dist || (S.dist = bfs(S.grid)); let [c, r] = SPAWN; const out = [[c, r]];
  if (d[idx(c, r)] === Infinity) return out;
  while (d[idx(c, r)] > 0) { const nx = step1(d, c, r); if (!nx) break; [c, r] = nx; out.push([c, r]) }
  return out;
}
function step1(d, c, r) {
  let best = null, bd = d[idx(c, r)];
  for (const [dc, dr] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) { const nc = c + dc, nr = r + dr; if (inB(nc, nr) && d[idx(nc, nr)] < bd) { bd = d[idx(nc, nr)]; best = [nc, nr] } }
  return best;
}
// 能不能蓋：回 null 代表可以，否則回原因字串
function canBuild(S, c, r, type) {
  if (!inB(c, r)) return '超出範圍';
  if ((c === SPAWN[0] && r === SPAWN[1]) || (c === EXIT[0] && r === EXIT[1])) return '入口出口不能蓋';
  const j = idx(c, r); if (S.grid[j]) return '已經有東西';
  if (S.money < price(S, type)) return '錢不夠';
  for (const f of S.foes) if (!f.fly && !f.dead && ((f.c === c && f.r === r) || (f.tc === c && f.tr === r))) return '有敵人在上面';
  const d = bfs(S.grid, j);
  if (d[idx(SPAWN[0], SPAWN[1])] === Infinity) return '不能把路完全堵死！';
  for (const f of S.foes) if (!f.fly && !f.dead && d[idx(f.tc, f.tr)] === Infinity) return '會把敵人關死，不能蓋';
  return null;
}
function build(S, c, r, type) {
  const why = canBuild(S, c, r, type); if (why) return why;
  const k = price(S, type); S.money -= k;
  S.grid[idx(c, r)] = { type, lv: 1, cd: 0, spent: k, c, r, id: S.uid++ };
  S.dist = bfs(S.grid); return null;
}
const upCost = (tw, S) => tw.type === 'wall' || tw.type === 'rock' || tw.lv >= 3 ? null : Math.round(TOWERS[tw.type].c * tw$(S, 'cost') * (tw.lv === 1 ? 0.9 : 1.4));
function upgrade(S, c, r) {
  const tw = S.grid[idx(c, r)]; if (!tw) return '沒有塔'; const k = upCost(tw, S);
  if (k == null) return '已經最高級'; if (S.money < k) return '錢不夠';
  S.money -= k; tw.spent += k; tw.lv++; return null;
}
const sellValue = (tw, S) => tw.type === 'rock' ? 0 : Math.floor(tw.spent * tw$(S, 'sell', 0.7));
function sell(S, c, r) {
  const tw = S.grid[idx(c, r)]; if (!tw) return '沒有塔'; if (tw.type === 'rock') return '坑洞不能賣';
  S.money += sellValue(tw, S); S.grid[idx(c, r)] = null; S.dist = bfs(S.grid); return null;
}
function stats(tw) { // 升級後數值
  const T = TOWERS[tw.type], m = [1, 1.7, 2.8][tw.lv - 1];
  return { d: T.d * m, r: T.r + (tw.lv - 1) * 0.35, t: T.t * (tw.lv === 3 ? 0.85 : 1), s: T.s, slow: T.slow ? T.slow - (tw.lv - 1) * 0.08 : 0 };
}
function startWave(S) {
  if (S.active) return false;
  S.wave++; S.active = true; S.queue = wave(S.wave, S).slice(); S.qt = 0; S.dist = S.dist || bfs(S.grid); return true;
}
function spawn(S, k, at) {
  const F = FOES[k], hp = Math.round(F.h * hpMul(S.wave) * tw$(S, 'hp'));
  const f = { id: S.uid++, k, hp, max: hp, slowT: 0, slowK: 1, dead: false, fly: !!F.fly };
  if (at) { Object.assign(f, { x: at.x, y: at.y, c: at.c, r: at.r, tc: at.tc, tr: at.tr }) }
  else if (f.fly) { const c = Math.floor(S.uid * 2.3) % COLS; Object.assign(f, { x: c + 0.5, y: -0.4, c, r: 0, tc: EXIT[0], tr: EXIT[1] }) }
  else Object.assign(f, { x: SPAWN[0] + 0.5, y: SPAWN[1] - 0.4, c: SPAWN[0], r: SPAWN[1], tc: SPAWN[0], tr: SPAWN[1] });
  S.foes.push(f); return f;
}
function hurt(S, f, dmg, pierce) {
  if (f.dead) return;
  const arm = pierce ? 0 : (FOES[f.k].arm || 0) * (1 + S.wave * 0.02);
  f.hp -= Math.max(1, dmg - arm);
  if (f.hp <= 0) {
    f.dead = true; S.kills++; const F = FOES[f.k]; const $ = Math.round(F.$ * tw$(S, '$')); S.money += $; S.score += $;
    S.fx.push({ k: 'pop', x: f.x, y: f.y, t: 0.4, $ }, { k: 'die', e: F.e, x: f.x, y: f.y, t: 0.35, big: f.k === 'boss' });
    if (F.split) for (let i = 0; i < F.split; i++) { const m = spawn(S, 'mini', f); m.x += (i - 0.5) * 0.3 }
  }
}
const prog = f => f.fly ? Math.hypot(f.x - EXIT[0] - 0.5, f.y - EXIT[1] - 0.5) : f._d;
/* 提早開下一波：這波怪都出完了才能叫；拿這波的過關獎金，再加場上剩幾隻 ×3 */
function earlyBonus(S) { return S.active && !S.queue.length ? 30 + S.wave * 4 + S.foes.filter(f => !f.dead).length * 3 : 0 }
function callEarly(S) {
  const b = earlyBonus(S); if (!b) return 0;
  S.money += b; S.score += b + S.wave * 10; S.wave++; S.queue = wave(S.wave, S).slice(); S.qt = 0; S.early = (S.early || 0) + 1; return b;
}
function tick(S, dt = DT) {
  S.t += dt;
  for (const e of S.fx) e.t -= dt; S.fx = S.fx.filter(e => e.t > 0);
  if (!S.active) return;
  // 出怪
  if (S.queue.length) { S.qt -= dt; if (S.qt <= 0) { const [k, gap] = S.queue.shift(); spawn(S, k); S.qt = gap } }
  const d = S.dist;
  // 移動
  for (const f of S.foes) {
    if (f.dead) continue;
    if (f.slowT > 0) f.slowT -= dt; else f.slowK = 1;
    let mv = FOES[f.k].v * tw$(S, 'v') * f.slowK * dt;
    if (f.fly) {
      const tx = EXIT[0] + 0.5, ty = EXIT[1] + 0.5, dx = tx - f.x, dy = ty - f.y, L = Math.hypot(dx, dy);
      if (L <= mv) f.done = true; else { f.x += dx / L * mv; f.y += dy / L * mv }
      f.c = Math.floor(f.x); f.r = Math.floor(f.y);
    } else {
      while (mv > 0 && !f.done) {
        const tx = f.tc + 0.5, ty = f.tr + 0.5, dx = tx - f.x, dy = ty - f.y, L = Math.hypot(dx, dy);
        if (L > mv) { f.x += dx / L * mv; f.y += dy / L * mv; mv = 0; break }
        f.x = tx; f.y = ty; mv -= L; f.c = f.tc; f.r = f.tr;
        if (f.c === EXIT[0] && f.r === EXIT[1]) { f.done = true; break }
        const nx = step1(d, f.c, f.r); if (!nx) break; f.tc = nx[0]; f.tr = nx[1];
      }
      f._d = d[idx(f.tc, f.tr)] + Math.hypot(f.tc + 0.5 - f.x, f.tr + 0.5 - f.y);
    }
    if (f.done) { f.dead = true; const L = FOES[f.k].leak || 1; S.lives -= L; S.leaked += L; S.fx.push({ k: 'leak', x: f.x, y: f.y, t: 0.6 }) }
  }
  // 塔開火
  for (const tw of S.grid) {
    if (!tw || tw.type === 'wall' || tw.type === 'rock') continue;
    if (tw.kick > 0) tw.kick -= dt; tw.cd -= dt; if (tw.cd > 0) continue;
    const T = TOWERS[tw.type], st = stats(tw), cx = tw.c + 0.5, cy = tw.r + 0.5;
    const inR = S.foes.filter(f => !f.dead && f.y > -0.2 && (f.fly ? T.a : T.g) && Math.hypot(f.x - cx, f.y - cy) <= st.r);
    if (!inR.length) continue;
    tw.cd = st.t;
    if (tw.type === 'ice') {
      for (const f of inR) { f.slowK = Math.min(f.slowK, st.slow); f.slowT = 1.4; hurt(S, f, st.d) }
      S.fx.push({ k: 'ring', x: cx, y: cy, r: st.r, t: 0.3 }); continue;
    }
    inR.sort((a, b) => prog(a) - prog(b) || b.hp - a.hp);
    const tg = inR[0];
    S.fx.push({ k: 'shot', type: tw.type, x0: cx, y0: cy, x: tg.x, y: tg.y, t: 0.15 });
    if (st.s) {
      for (const f of S.foes) if (!f.dead && !f.fly && Math.hypot(f.x - tg.x, f.y - tg.y) <= st.s) hurt(S, f, st.d);
      S.fx.push({ k: 'boom', x: tg.x, y: tg.y, r: st.s, t: 0.3 });
    } else hurt(S, tg, st.d, T.pierce);
    tw.lastA = Math.atan2(tg.y - cy, tg.x - cx); tw.kick = 0.12;
  }
  S.foes = S.foes.filter(f => !f.dead);
  if (S.lives <= 0) { S.lives = 0; S.over = true; S.active = false; return }
  if (!S.queue.length && !S.foes.length) {
    S.active = false; const bonus = 30 + S.wave * 4; S.money += bonus; S.score += bonus + S.wave * 10;
    S.lastBonus = bonus;
  }
}
const API = { TWISTS, pickTwist, price, COLS, ROWS, SPAWN, EXIT, DT, TOWERS, TORDER, FOES, rng, hpMul, wave, newGame, bfs, path, canBuild, build, upgrade, upCost, sell, sellValue, stats, startWave, tick, idx, earlyBonus, callEarly };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.TM = API;
})(this);
