/* 上班戰隊：規則（固定步長 1/60 秒，不碰畫面）。y 往上為正，地面 y=0。
 * SQ.newGame({stage,free,seed}) → s；SQ.step(s, 輸入)；輸入 {l,r,u,d:按住, jump,atk,sp,sw:剛按下, gd:按住防禦}。
 * s.ev 是這一步發生的事（音效、特效用），每步清空。 */
(function (root) {
  'use strict';
  const DT = 1 / 60, G = 900, ARENA = 380, LIVES = 3;
  const HEROES = [
    { id: 'a', n: '紅業務', job: '上班族', sp: 116, dmg: 10, rg: 40, tm: .28, s: { n: 'cards', u: 'upper', d: 'slam', j: 'dive' } },
    { id: 'b', n: '黃店員', job: '店員', sp: 102, dmg: 13, rg: 58, tm: .36, s: { n: 'spin', u: 'heat', d: 'heal', j: 'crate' } },
    { id: 'c', n: '藍外送', job: '外送員', sp: 142, dmg: 7, rg: 34, tm: .19, s: { n: 'ram', u: 'drop', d: 'freeze', j: 'parcel' } },
    { id: 'd', n: '綠會計', job: '會計', sp: 110, dmg: 9, rg: 46, tm: .26, s: { n: 'beads', u: 'bills', d: 'audit', j: 'ledger' } },
    { id: 'e', n: '粉護理', job: '護理師', sp: 124, dmg: 8, rg: 42, tm: .23, s: { n: 'shot', u: 'bed', d: 'aid', j: 'drip' } },
    { id: 'f', n: '黑保全', job: '保全', sp: 98, dmg: 13, rg: 50, tm: .36, s: { n: 'shield', u: 'baton', d: 'torch', j: 'quake' } }
  ];
  const SP = {
    cards: { n: '名片連發', cost: 30, tm: .5 }, upper: { n: '加班衝天', cost: 35, tm: .6 }, slam: { n: '影印重壓', cost: 35, tm: .7 },
    spin: { n: '拖地旋風', cost: 35, tm: .8 }, heat: { n: '微波加熱', cost: 35, tm: .7 }, heal: { n: '全店八折', cost: 50, tm: .6 },
    ram: { n: '準時送達', cost: 30, tm: .5 }, drop: { n: '空投便當', cost: 35, tm: .6 }, freeze: { n: '紅燈停', cost: 40, tm: .5 },
    dive: { n: '早退飛踢', cost: 30, tm: .7 }, crate: { n: '整箱砸下', cost: 35, tm: .4 }, parcel: { n: '急件連丟', cost: 30, tm: .45 },
    beads: { n: '算盤飛珠', cost: 30, tm: .55 }, bills: { n: '發票風暴', cost: 35, tm: .8 }, audit: { n: '年底結算', cost: 40, tm: .6 }, ledger: { n: '帳本空投', cost: 30, tm: .4 },
    shot: { n: '打一針', cost: 30, tm: .45 }, bed: { n: '推床快跑', cost: 35, tm: .5 }, aid: { n: '急救箱', cost: 50, tm: .6 }, drip: { n: '點滴迴旋', cost: 30, tm: .7 },
    shield: { n: '盾牌推進', cost: 30, tm: .6 }, baton: { n: '甩棍連打', cost: 35, tm: .7 }, torch: { n: '巡邏強光', cost: 40, tm: .6 }, quake: { n: '重踩落地', cost: 35, tm: .9 }
  };
  // 道具：打倒戰鬥員會掉、打魔王時天上會掉；走過去就拿。w＝出現的比重
  const ITEMS = {
    bento: { n: '便當', d: '回血', w: 4 }, coffee: { n: '咖啡', d: '能量', w: 4 }, tonic: { n: '提神飲', d: '攻擊變強', w: 3 }, card: { n: '悠遊卡', d: '跑更快', w: 2 },
    brolly: { n: '雨傘', d: '擋一次', w: 3 }, memo: { n: '緊急公文', d: '全場受傷', w: 2 }, bonus: { n: '獎金袋', d: '+2000', w: 2 }, alarm: { n: '鬧鐘', d: '時間 +8 秒', w: 2 }
  };
  const FOES = {
    grunt: { hp: 26, sp: 52, rg: 30, dmg: 7, wind: .5, h: 40 },
    toss: { hp: 20, sp: 44, rg: 170, dmg: 6, wind: .65, h: 40 },
    fly: { hp: 16, sp: 70, rg: 34, dmg: 6, wind: .55, h: 30 },
    tank: { hp: 60, sp: 34, rg: 36, dmg: 12, wind: .75, h: 50 }
  };
  const STAGES = [
    { n: '起床大作戰', boss: '鬧鐘魔', k: 'clock', hp: 330, mv: ['jump', 'charge'], w: [['grunt', 'grunt'], ['grunt', 'grunt', 'grunt']] },
    { n: '路上大塞車', boss: '塞車獸', k: 'car', hp: 400, mv: ['charge', 'charge', 'shoot'], w: [['grunt', 'grunt', 'toss'], ['grunt', 'toss', 'grunt']] },
    { n: '趕不上晨會', boss: '會議魔', k: 'paper', hp: 460, mv: ['shoot', 'summon', 'sweep'], w: [['toss', 'toss', 'grunt'], ['grunt', 'grunt', 'fly', 'toss']] },
    { n: '早餐又漲價', boss: '漲價怪', k: 'coin', hp: 520, mv: ['rain', 'jump', 'rain'], w: [['fly', 'fly', 'grunt'], ['tank', 'grunt', 'grunt']] },
    { n: '車上冷氣太強', boss: '冷氣妖', k: 'ac', hp: 580, mv: ['shoot', 'sweep', 'rain'], w: [['tank', 'toss'], ['fly', 'fly', 'toss', 'grunt']] },
    { n: '颱風照上班', boss: '颱風王', k: 'storm', hp: 640, mv: ['charge', 'rain', 'jump', 'charge'], w: [['tank', 'fly', 'fly'], ['tank', 'toss', 'toss', 'grunt']] },
    { n: '最後一分鐘打卡', boss: '加班大魔王', k: 'boss', hp: 760, mv: ['sweep', 'shoot', 'jump', 'summon', 'rain', 'charge'], w: [['tank', 'tank'], ['fly', 'toss', 'grunt', 'tank']] }
  ];
  const MV = { jump: { wind: .55, dmg: 14 }, charge: { wind: .75, dmg: 15 }, shoot: { wind: .55, dmg: 9 }, sweep: { wind: .6, dmg: 15 }, rain: { wind: .6, dmg: 11 }, summon: { wind: .7, dmg: 0 } };
  const GM = { punch: { wind: .75, dmg: 18, rg: 100 }, beam: { wind: 1, dmg: 20, rg: 999 }, stomp: { wind: .9, dmg: 24, rg: 999 } };
  const BOSS_T = 80, ROBO_T = 60, STUN_T = 8, MOB_T = 22, MOB_MAX = 3;   // 原作：固定場地，戰鬥員湧出一段時間後魔王才登場

  // 本局狀況（自由模式每局抽一種；平常日約四分之一）。mul＝分數倍率，用機器人量過讓各狀況分數接近平常日（見 _dev/parity.md）
  const TW = [
    { id: 'normal', n: '平常日', d: '', w: 2 },
    { id: 'rush', n: '月底趕工', d: '雜兵變多，能量補很快', mob: 1, enK: 1.7, mul: .82 },
    { id: 'makeup', n: '補班日', d: '時間變短，分數加成', tK: .8, mul: 1.25 },
    { id: 'trip', n: '老闆出差', d: '魔王血少但出招快', bossHp: .75, bossSpd: .7, mul: .78 },
    { id: 'tea', n: '下午茶', d: '過關回滿血，雜兵耐打', heal: 100, gruntHp: 1.5, mul: .96 },
    { id: 'payday', n: '發薪日', d: '每關能量全滿，挨打更痛', en0: 100, dmg: 1.25, mul: 1.33 },
    { id: 'nap', n: '午睡時間', d: '雜兵變少，魔王起床氣', mob: -1, bossDmg: 1.3, mul: 1.38 }
  ];
  const twOf = id => TW.find(t => t.id === id) || TW[0];
  function pickTw(s, last) { const all = TW.reduce((a, t) => a + (t.w || 1), 0); for (let k = 0; k < 20; k++) { let q = rnd(s) * all; for (const t of TW) { q -= t.w || 1; if (q < 0) { if (t.id !== last) return t; break } } } return TW.find(t => t.id !== last) }
  const rnd = s => { let t = s.rs = (s.rs + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ev = (s, k, o) => s.ev.push(Object.assign({ k }, o));
  const sk = s => s.order[s.stage], st = s => STAGES[sk(s)], hero = s => HEROES[s.hero];
  const hpK = s => Math.pow(1.35, s.loop), dmK = s => (1 + s.stage * .05) * Math.pow(1.25, s.loop) * (s.tw.dmg || 1);   // 難度跟著第幾關，不跟哪一隻魔王

  function newGame(o) {
    o = o || {};
    const s = { rs: (o.seed == null ? Date.now() : o.seed) | 0, free: !!o.free, stage: o.stage || 0, loop: 0, score: 0, lives: LIVES, hp: 100, en: 30, hero: 0, t: 0, combo: 0, comboT: 0, best: 0, kills: 0, cleared: 0, items: [], pow: 0, fast: 0, guard: 0, drop: 0, ev: [], lastL: -9, lastR: -9, lastSw: -9, pl: 0, pr: 0 };
    s.team = Array.isArray(o.team) && o.team.length === 3 && new Set(o.team).size === 3 && o.team.every(i => HEROES[i]) ? o.team.slice() : [0, 1, 2]; s.hero = s.team[0];
    s.tw = o.twist ? twOf(o.twist) : s.free ? pickTw(s, o.last) : TW[0]; s.mul = s.tw.mul || 1; deal(s); if (s.tw.en0) s.en = s.tw.en0;
    enter(s); return s;
  }
  // 自由模式：第 1 關從簡單的兩隻抽、最後一關固定加班大魔王、中間打散；選關練習照原本順序
  function deal(s) {
    const n = STAGES.length; if (!s.free) { s.order = STAGES.map((_, i) => i); return }
    const first = rnd(s) < .5 ? 0 : 1, mid = STAGES.map((_, i) => i).filter(i => i !== first && i !== n - 1);
    for (let i = mid.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [mid[i], mid[j]] = [mid[j], mid[i]] }
    s.order = [first, ...mid, n - 1];
  }
  // 雜兵組合：照第幾關決定能出哪幾種，順序每局不同
  function mixOf(s) {
    const L = s.stage + s.loop * 7, pool = ['grunt', 'grunt', 'grunt'].concat(L >= 1 ? ['toss'] : [], L >= 2 ? ['fly', 'toss'] : [], L >= 3 ? ['tank'] : [], L >= 5 ? ['fly', 'tank'] : []);
    return Array.from({ length: 16 }, (_, i) => i < 2 && L < 1 ? 'grunt' : pool[Math.floor(rnd(s) * pool.length)]);
  }
  function enter(s) {
    s.phase = 'walk'; s.pt = 0; s.wave = 0; s.x0 = 0; s.lock = true; s.spawn = 1.2; s.time = MOB_T * (s.tw.tK || 1); s.mix = mixOf(s); if (s.tw.en0) s.en = s.tw.en0; s.foes = []; s.shots = []; s.items = []; s.drop = 9; s.boss = null; s.hurt = 0;
    s.p = { x: 110, y: 0, vy: 0, f: 1, act: null, inv: 1, stun: 0, dash: 0, swc: 0, run: 0, buf: 0 };
    ev(s, 'stage', { n: s.stage });
  }
  function foe(s, k, x) { const d = FOES[k]; s.foes.push({ k, x, y: k === 'fly' ? 52 : 0, vy: 0, vx: 0, f: -1, hp: d.hp * hpK(s) * (1 + s.stage * .06) * (s.tw.gruntHp || 1), h: d.h, max: d.hp * hpK(s) * (1 + s.stage * .06) * (s.tw.gruntHp || 1), st: 'go', t: rnd(s) * .6, fr: 0, fl: 0, sd: rnd(s) }) }
  const targets = s => s.boss && s.phase === 'boss' ? s.foes.concat(s.boss) : s.foes;
  const add = (s, n) => { s.score += Math.round(n * s.mul) };

  function hitFoe(s, f, dmg, dir, o) {
    o = o || {}; if (f.hp <= 0) return; if (s.pow > 0) dmg *= 1.4;
    f.hp -= dmg; f.fl = .12; s.combo++; s.comboT = 2; s.best = Math.max(s.best, s.combo);
    if (!o.sp) s.en = Math.min(100, s.en + 4 * (s.tw.enK || 1));
    add(s, 10 + Math.min(40, s.combo)); ev(s, 'hit', { x: f.x, y: f.y + f.h * .55, d: Math.round(dmg), big: !!o.big });
    if (!f.boss) { f.vx = dir * (o.big ? 210 : 70); if (o.big) f.vy = 150; if (f.k !== 'tank' || o.big) { f.st = 'ow'; f.t = o.big ? .5 : .26 } }
    if (f.hp <= 0) {
      if (f.boss) { f.hp = 0; f.st = 'down'; f.t = 0; f.y = 0; s.phase = 'stun'; s.pt = 0; s.shots = []; ev(s, 'stun'); }
      else { s.kills++; add(s, f.k === 'toss' ? 1200 : 1000); ev(s, 'kill', { x: f.x, y: f.y + 20, t: f.k }); if (rnd(s) < .16 && s.items.length < 3) drop(s, f.x, f.y + 20) }
    }
  }
  function area(s, x0, x1, y0, y1, dmg, dir, seen, o) {
    let n = 0;
    for (const f of targets(s)) { if (f.hp <= 0 || (seen && seen.includes(f))) continue; const w = f.boss ? 26 : 10;
      if (f.x + w < x0 || f.x - w > x1 || f.y + f.h < y0 || f.y > y1) continue; if (seen) seen.push(f); hitFoe(s, f, dmg, dir || Math.sign(f.x - s.p.x) || 1, o); n++ }
    return n;
  }
  function drop(s, x, y, k) { if (!k) { const L = Object.keys(ITEMS).filter(q => q !== 'alarm' || s.phase === 'boss'); let w = rnd(s) * L.reduce((a, q) => a + ITEMS[q].w, 0); k = L.find(q => (w -= ITEMS[q].w) < 0) || L[0] } s.items.push({ k, x: clamp(x, s.x0 + 24, s.x0 + ARENA - 24), y, vy: 150, t: 0 }) }
  function take(s, q) { s.got = (s.got || 0) + 1; const k = q.k; ev(s, 'item', { id: k, n: ITEMS[k].n, d: ITEMS[k].d, x: q.x, y: q.y + 20 });
    if (k === 'bento') s.hp = Math.min(100, s.hp + 20); if (k === 'coffee') s.en = Math.min(100, s.en + 40); if (k === 'tonic') s.pow = 8; if (k === 'card') s.fast = 10; if (k === 'brolly') s.guard = 1; if (k === 'bonus') add(s, 2000); if (k === 'alarm') s.time += 8;
    if (k === 'memo') for (const f of targets(s)) hitFoe(s, f, 26, Math.sign(f.x - s.p.x) || 1, { sp: 1, big: !f.boss }) }
  function stepItems(s) { const p = s.p; s.pow = Math.max(0, s.pow - DT); s.fast = Math.max(0, s.fast - DT);
    if (s.phase === 'boss' && (s.drop -= DT) <= 0) { s.drop = 15 + rnd(s) * 5; if (s.items.length < 2) { drop(s, s.x0 + 40 + rnd(s) * (ARENA - 80), 230); s.items[s.items.length - 1].vy = 0 } }
    s.items = s.items.filter(q => { q.t += DT; if (q.y > 0 || q.vy > 0) { q.vy = Math.max(-170, q.vy - G * .6 * DT); q.y = Math.max(0, q.y + q.vy * DT) } if (q.t > .25 && Math.abs(q.x - p.x) < 20 && Math.abs(q.y - p.y) < 40) { take(s, q); return false } return q.t < 10 }) }
  function loseLife(s, why) {
    s.lives--; ev(s, 'life', { why });
    if (s.lives <= 0) { s.phase = 'over'; s.why = why; ev(s, 'over'); return true }
    s.hp = 100; s.p.inv = 2.2; s.p.act = null; return false;
  }
  function hurt(s, dmg, dir) {
    const p = s.p; if (p.inv > 0 || p.dash > 0 || s.phase === 'over') return false;
    if (s.guard > 0) { s.guard = 0; p.inv = 1; ev(s, 'guard', { x: p.x, y: p.y + 30 }); return false }
    dmg *= dmK(s); s.hp -= dmg; s.hurt += dmg; p.inv = .9; p.stun = .22; p.act = null; p.kx = dir * 130; s.combo = 0; s.en = Math.min(100, s.en + 5); ev(s, 'hurt', { x: p.x, y: p.y + 24, d: Math.round(dmg) });
    if (s.hp <= 0) loseLife(s, 'hp'); return true;
  }

  function useSp(s, inp) {
    const p = s.p, id = hero(s).s[p.y > 4 ? 'j' : inp.u ? 'u' : inp.d ? 'd' : 'n'], q = SP[id];
    if (s.en < q.cost) { ev(s, 'noen'); return }
    s.en -= q.cost; p.act = { k: 'sp', id, t: 0, n: 0, seen: [] }; p.inv = Math.max(p.inv, ['cards', 'heat', 'drop', 'beads', 'bills', 'bed', 'torch', 'crate', 'parcel', 'ledger'].includes(id) ? .25 : q.tm); ev(s, 'sp', { id, n: q.n, x: p.x, y: p.y });
    if (id === 'upper') p.vy = 330; if (id === 'dive') p.vy = Math.min(p.vy, 40); if (id === 'drip') p.vy = 190; if (id === 'quake') p.vy = -520; if (['crate', 'parcel', 'ledger'].includes(id)) p.vy = Math.max(p.vy, 130);
  }
  const own = (s, k, x, y, vx, vy, dmg, r, o) => { s.shots.push(Object.assign({ own: 1, k, x, y, vx, vy, dmg, r, t: 0 }, o)); ev(s, 'throw') };
  function runSp(s, a) {
    const p = s.p, d = p.f, at = t => a.t >= t && a.t - DT < t;
    switch (a.id) {
      case 'cards': for (const t of [.08, .18, .28]) if (at(t)) { s.shots.push({ own: 1, k: 'card', x: p.x + d * 16, y: p.y + 24, vx: d * 340, vy: 0, dmg: 20, r: 8, t: 0 }); ev(s, 'throw') } break;
      case 'upper': area(s, p.x - 34, p.x + 34, p.y - 10, p.y + 66, 46, 0, a.seen, { sp: 1, big: 1 }); break;
      case 'slam': if (at(.34)) { area(s, p.x - 100, p.x + 100, 0, 44, 42, 0, null, { sp: 1, big: 1 }); ev(s, 'boom', { x: p.x, r: 100 }) } break;
      case 'spin': if (Math.floor(a.t / .15) > a.n) { a.n++; area(s, p.x - 62, p.x + 62, p.y - 6, p.y + 56, 13, 0, null, { sp: 1 }) } break;
      case 'heat': if (a.t > .15 && Math.floor((a.t - .15) / .12) >= a.n && a.n < 4) { a.n++; area(s, p.x + d * 62 - 30, p.x + d * 62 + 30, 0, 140, 15, d, null, { sp: 1, big: a.n === 4 }); ev(s, 'heat', { x: p.x + d * 62 }) } break;
      case 'heal': if (at(.3)) { s.hp = Math.min(100, s.hp + 24); ev(s, 'heal', { x: p.x, y: p.y + 40 }) } break;
      case 'ram': if (a.t < .42) { p.x += d * 430 * DT; area(s, p.x - 24, p.x + 24, p.y - 6, p.y + 50, 42, d, a.seen, { sp: 1, big: 1 }) } break;
      case 'drop': if (at(.12)) for (let i = 0; i < 5; i++) s.shots.push({ own: 1, k: 'lunch', x: p.x + d * (20 + i * 26), y: 150 + i * 26, vx: 0, vy: -330, dmg: 17, r: 17, t: 0 }); break;
      case 'freeze': if (at(.15)) { for (const f of targets(s)) { f.fr = f.boss ? 1.6 : 2.6; hitFoe(s, f, 14, 0, { sp: 1 }) } ev(s, 'freeze') } break;
      // 空中必殺
      case 'dive': if (p.y > 0) { p.x += d * 300 * DT; p.vy = Math.min(p.vy, -130); area(s, p.x - 20, p.x + 30, p.y - 14, p.y + 46, 40, d, a.seen, { sp: 1, big: 1 }) } else a.t = Math.max(a.t, .62); break;
      case 'crate': if (at(.08)) own(s, 'crate', p.x + d * 26, p.y + 34, d * 90, -60, 44, 20, { g: 700, boom: 54 }); break;
      case 'parcel': for (const t of [.06, .16, .26]) if (at(t)) { own(s, 'parcel', p.x + d * 14, p.y + 22, d * (150 + a.n * 90), -170, 19, 11, { big: 1 }); a.n++ } break;
      case 'ledger': if (at(.08)) for (let i = -1; i <= 1; i++) own(s, 'ledger', p.x + d * 40 + i * 46, p.y + 60 + Math.abs(i) * 14, 0, -260, 21, 14, { big: 1 }); break;
      case 'drip': if (Math.floor(a.t / .13) > a.n) { a.n++; p.x += d * 7; area(s, p.x - 50, p.x + 50, p.y - 34, p.y + 52, 11, 0, null, { sp: 1 }) } break;
      case 'quake': if (p.y <= 0 && !a.n) { a.n = 1; a.t = .68; area(s, p.x - 92, p.x + 92, 0, 46, 46, 0, null, { sp: 1, big: 1 }); ev(s, 'boom', { x: p.x, r: 92 }) } break;
      // 會計
      case 'beads': for (let i = 0; i < 5; i++) if (at(.07 + i * .08)) own(s, 'bead', p.x + d * 16, p.y + 14 + i % 3 * 12, d * 360, 0, 13, 7); break;
      case 'bills': if (Math.floor(a.t / .14) > a.n) { a.n++; area(s, p.x - 72, p.x + 72, p.y, p.y + 110, 12, 0, null, { sp: 1, big: a.n === 5 }) } break;
      case 'audit': if (at(.3)) { const n = Math.min(30, s.combo); area(s, p.x - 110, p.x + 110, 0, 90, 30 + n, 0, null, { sp: 1, big: 1 }); ev(s, 'boom', { x: p.x, r: 110 }); ev(s, 'audit', { x: p.x, y: 96, d: n }) } break;
      // 護理師
      case 'shot': if (a.t > .1 && a.t < .3) { p.x += d * 150 * DT; area(s, d > 0 ? p.x : p.x - 78, d > 0 ? p.x + 78 : p.x, p.y + 4, p.y + 50, 50, d, a.seen, { sp: 1, big: 1 }) } break;
      case 'bed': if (at(.12)) own(s, 'bed', p.x + d * 30, 16, d * 250, 0, 38, 22, { big: 1, pierce: [] }); break;
      case 'aid': if (at(.3)) { s.hp = Math.min(100, s.hp + 16); p.inv = Math.max(p.inv, 2); ev(s, 'heal', { x: p.x, y: p.y + 40 }) } break;
      // 保全
      case 'shield': if (a.t < .5) { p.x += d * 230 * DT; if (Math.floor(a.t / .12) > a.n) { a.n++; area(s, d > 0 ? p.x : p.x - 40, d > 0 ? p.x + 40 : p.x, p.y - 4, p.y + 54, a.n === 4 ? 20 : 11, d, null, { sp: 1, big: a.n === 4 }) } s.shots = s.shots.filter(b => b.own || Math.abs(b.x - p.x) > 46) } break;
      case 'baton': if (Math.floor(a.t / .1) > a.n) { a.n++; p.x += d * 4; area(s, d > 0 ? p.x - 6 : p.x - 62, d > 0 ? p.x + 62 : p.x + 6, p.y - 4, p.y + 64, 11, d, null, { sp: 1, big: a.n === 6 }) } break;
      case 'torch': if (a.t > .14 && Math.floor((a.t - .14) / .13) >= a.n && a.n < 3) { a.n++; for (const f of targets(s)) if ((f.x - p.x) * d > -10 && f.y < 70) { f.fr = Math.max(f.fr, f.boss ? .5 : 1.3); hitFoe(s, f, 14, d, { sp: 1 }) } } break;
    }
  }
  function stepHero(s, inp, fight) {
    const p = s.p, h = hero(s); p.inv = Math.max(0, p.inv - DT); p.swc = Math.max(0, p.swc - DT); p.buf = Math.max(0, p.buf - DT);
    // 連按兩下方向＝快衝（途中無敵）
    let dash = 0; if (inp.l && !s.pl) { if (s.t - s.lastL < .28) dash = -1; s.lastL = s.t } if (inp.r && !s.pr) { if (s.t - s.lastR < .28) dash = 1; s.lastR = s.t }
    if (p.stun > 0) { p.stun -= DT; p.x += p.kx * DT }
    else {
      if (inp.sw && fight && p.swc <= 0 && !(p.act && p.act.k === 'sp')) { s.hero = s.team[(s.team.indexOf(s.hero) + 1) % 3]; p.swc = .3; p.act = null; p.inv = Math.max(p.inv, .2); ev(s, 'swap', { x: p.x, y: p.y }) }
      if (dash && !(p.act && p.act.k === 'sp') && p.dash <= 0) { p.dash = .2; p.dd = dash; p.f = dash; p.act = null; ev(s, 'dash', { x: p.x, y: p.y }) }
      if (inp.atk) p.buf = .18;
      if (inp.sp && fight && !(p.act && p.act.k === 'sp')) useSp(s, inp);
      if (!p.act && p.buf > 0 && fight) { p.act = { k: 'atk', i: 0, t: 0, seen: [] }; p.buf = 0; ev(s, 'swing', { i: 0 }) }
      const mv = (inp.r ? 1 : 0) - (inp.l ? 1 : 0), a = p.act;
      if (p.dash > 0) { p.dash -= DT; p.x += p.dd * 330 * DT }
      else if (!a || a.k === 'atk' && p.y > 0) { if (mv) { p.f = mv; p.x += mv * hero(s).sp * (s.fast > 0 ? 1.3 : 1) * DT } p.run = mv ? p.run + DT : 0 }
      if (inp.jump && p.y <= 0 && !(a && a.k === 'sp')) { p.vy = 330; ev(s, 'jump') }
      if (a) {
        a.t += DT;
        if (a.k === 'atk') {
          const big = a.i === 2, T = h.tm * (big ? 1.35 : 1);
          if (a.t > T * .3 && a.t < T * .75) area(s, p.f > 0 ? p.x - 8 : p.x - h.rg - (big ? 8 : 0), p.f > 0 ? p.x + h.rg + (big ? 8 : 0) : p.x + 8, p.y - 14, p.y + 58, h.dmg * (big ? 1.8 : 1), p.f, a.seen, { big });
          if (p.y <= 0 && a.t < T * .4) p.x += p.f * 46 * DT;
          if (a.t >= T) { if (p.buf > 0 && a.i < 2) { if (mv) p.f = mv; p.act = { k: 'atk', i: a.i + 1, t: 0, seen: [] }; p.buf = 0; ev(s, 'swing', { i: a.i + 1 }) } else p.act = null }
        } else { runSp(s, a); if (a.t >= SP[a.id].tm) p.act = null }
      }
    }
    if (p.y > 0 || p.vy > 0) { p.vy -= G * DT; p.y += p.vy * DT; if (p.y <= 0) { p.y = 0; p.vy = 0; ev(s, 'land') } }
  }
  function stepFoe(s, f) {
    const p = s.p, d = FOES[f.k], dx = p.x - f.x, base = f.k === 'fly' ? 52 : 0; f.fl = Math.max(0, f.fl - DT);
    if (f.fr > 0) { f.fr -= DT; return }
    f.t -= DT; f.x += f.vx * DT; f.vx *= .9;
    if (f.y > base || f.vy > 0) { f.vy -= G * DT; f.y += f.vy * DT; if (f.y < base) { f.y = base; f.vy = 0 } } else if (f.y < base) f.y = Math.min(base, f.y + 90 * DT);
    if (f.st === 'ow') { if (f.t <= 0) { f.st = 'go'; f.t = .3 } return }
    f.f = Math.sign(dx) || 1;
    if (f.st === 'go') {
      const busy = s.foes.filter(o => o !== f && (o.st === 'wind')).length, ad = Math.abs(dx), want = f.k === 'toss' ? 120 : d.rg - 6 + f.sd * 10;
      const off = f.x < s.x0 + 24 ? 1 : f.x > s.x0 + ARENA - 24 ? -1 : 0;   // 還在場外就先走進來，不在畫面外出招
      if (off) { f.x += off * Math.max(60, d.sp) * DT; f.t = Math.max(f.t, .2) }
      else if (ad > want) f.x += f.f * d.sp * DT; else if (f.k === 'toss' && ad < 80) f.x -= f.f * d.sp * .7 * DT;
      if (f.t <= 0 && ad < d.rg + 14 && busy < 2) { f.st = 'wind'; f.t = d.wind; ev(s, 'tell') }
    } else if (f.st === 'wind') { if (f.k === 'fly') f.y = Math.max(22, f.y - 60 * DT); if (f.t <= 0) {
      if (f.k === 'toss') s.shots.push({ k: 'junk', x: f.x + f.f * 12, y: 28, vx: f.f * 165, vy: 0, dmg: d.dmg, r: 8, t: 0 });
      else if (Math.abs(p.x - f.x) < d.rg + 12 && p.y < f.y + 34) hurt(s, d.dmg, f.f);
      f.st = 'rest'; f.t = .9 + rnd(s) * .8 } }
    else if (f.t <= 0) { f.st = 'go'; f.t = .2 }
  }
  function stepBoss(s, b) {
    const p = s.p; b.fl = Math.max(0, b.fl - DT); if (b.fr > 0) { b.fr -= DT; return }
    b.t -= DT; const near = Math.abs(p.x - b.x), rage = b.hp < b.max * .4;
    if (b.st === 'go') {
      b.f = Math.sign(p.x - b.x) || 1; if (near > 56) b.x += b.f * (rage ? 58 : 44) * DT;
      if (b.t <= 0) { let m; do m = st(s).mv[Math.floor(rnd(s) * st(s).mv.length)]; while (m === 'summon' && s.foes.length > 1); b.mv = m; b.st = 'wind'; b.t = MV[m].wind * (rage ? .85 : 1) * (s.tw.bossSpd || 1); ev(s, 'tell', { boss: 1 }) }
    } else if (b.st === 'wind') { if (b.t <= 0) { b.st = 'act'; b.n = 0; b.seen = 0; b.t = { jump: 3, charge: .75, shoot: .75, sweep: .3, rain: .9, summon: .3 }[b.mv]; if (b.mv === 'jump') { b.vy = 400; b.vx = clamp((p.x - b.x) / .89, -230, 230) } ev(s, 'bact', { m: b.mv }) } }
    else if (b.st === 'act') {
      const m = b.mv, D = MV[m].dmg * (s.tw.bossDmg || 1); let end = b.t <= 0;
      if (m === 'jump') { b.vy -= G * DT; b.y += b.vy * DT; b.x += b.vx * DT; if (b.y <= 0) { b.y = 0; end = true; ev(s, 'boom', { x: b.x, r: 70, foe: 1 }); if (Math.abs(p.x - b.x) < 74 && p.y < 16) hurt(s, D, Math.sign(p.x - b.x) || 1) } }
      if (m === 'charge') { b.x += b.f * 330 * DT; if (!b.seen && Math.abs(p.x - b.x) < 36 && p.y < 46) { if (hurt(s, D, b.f)) b.seen = 1 } }
      if (m === 'shoot' && b.n < 3 && b.t < .72 - b.n * .24) { s.shots.push({ k: 'boss', x: b.x + b.f * 24, y: b.n % 2 ? 46 : 20, vx: b.f * 190, vy: 0, dmg: D, r: 10, t: 0 }); b.n++; ev(s, 'throw') }
      if (m === 'sweep' && !b.seen) { if ((p.x - b.x) * b.f > -20 && (p.x - b.x) * b.f < 96 && p.y < 40) { if (hurt(s, D, b.f)) b.seen = 1 } }
      if (m === 'rain' && b.n < 5 && b.t < .9 - b.n * .17) { s.shots.push({ k: 'drop', x: clamp(p.x + (b.n % 2 ? (rnd(s) - .5) * 170 : 0), s.x0 + 12, s.x0 + ARENA - 12), y: 270, vx: 0, vy: -290, dmg: D, r: 14, t: 0 }); b.n++ }
      if (m === 'summon' && !b.n) { b.n = 1; foe(s, rnd(s) < .5 ? 'grunt' : 'toss', s.x0 + 20); foe(s, 'grunt', s.x0 + ARENA - 20) }
      if (end) { b.st = 'rest'; b.t = rage ? .75 : 1.05 }
    } else if (b.t <= 0) { b.st = 'go'; b.t = (rage ? .35 : .7) + rnd(s) * .5 }
    b.x = clamp(b.x, s.x0 + 30, s.x0 + ARENA - 30);
  }
  function burst(s, b, hit) { area(s, b.x - b.boom, b.x + b.boom, 0, 60, b.dmg * .6, 0, hit ? [hit] : null, { sp: 1, big: 1 }); ev(s, 'boom', { x: b.x, r: b.boom }) }
  function stepShots(s) {
    const p = s.p;
    s.shots = s.shots.filter(b => {
      b.t += DT; if (b.g) b.vy -= b.g * DT; b.x += b.vx * DT; b.y += b.vy * DT;
      if (b.own) { for (const f of targets(s)) if (f.hp > 0 && !(b.pierce && b.pierce.includes(f)) && Math.abs(f.x - b.x) < b.r + (f.boss ? 26 : 11) && b.y > f.y - b.r && b.y < f.y + f.h + b.r) { hitFoe(s, f, b.dmg, Math.sign(b.vx) || s.p.f, { sp: 1, big: b.big || b.k === 'lunch' }); if (b.pierce) { b.pierce.push(f); continue } if (b.boom) burst(s, b, f); return false } }
      else if (Math.abs(p.x - b.x) < b.r + 8 && b.y > p.y - b.r && b.y < p.y + 40 + b.r * .4) { if (p.dash > 0 || p.inv > 0) return true; hurt(s, b.dmg, Math.sign(b.vx) || 1); return false }
      if (b.y <= 0) { if (b.boom) burst(s, b); ev(s, 'splat', { x: b.x, own: b.own }); return false }
      return b.t < 3 && b.x > s.x0 - 60 && b.x < s.x0 + ARENA + 60;
    });
  }
  function dbl(s, inp) { let y = false; if (inp.sw) { y = s.t - s.lastSw < .45; s.lastSw = s.t } return y }

  function startRobo(s) {
    s.phase = 'robo'; s.pt = 0; s.time = ROBO_T * (s.tw.tK || 1); const m = (230 + s.stage * 32) * hpK(s) * (s.tw.bossHp || 1);
    s.rb = { x: 90, hp: 100, act: null, gd: 0, stun: 0, fl: 0 }; s.gb = { x: 270, hp: m, max: m, st: 'go', t: 1.2, fl: 0, mv: '' }; ev(s, 'robo');
  }
  function hitGiant(s, d, big) { const g = s.gb; if (g.hp <= 0) return; g.hp = Math.max(0, g.hp - d); g.fl = .12; add(s, 30); ev(s, 'ghit', { x: g.x, d: Math.round(d), big }); if (g.hp <= 0) { s.phase = 'rstun'; s.pt = 0; g.st = 'down'; ev(s, 'stun', { robo: 1 }) } }
  function stepRobo(s, inp) {
    const r = s.rb, g = s.gb; s.time -= DT; r.fl = Math.max(0, r.fl - DT); g.fl = Math.max(0, g.fl - DT); r.stun = Math.max(0, r.stun - DT);
    const can = r.stun <= 0; r.gd = can && inp.gd && !r.act ? r.gd + DT : 0;
    if (can && !r.gd) {
      if (!r.act && inp.atk) { r.act = { k: 'atk', t: 0, hit: 0 }; ev(s, 'swing', { i: 2 }) }
      else if (!r.act && inp.sp) { if (s.en >= 40) { s.en -= 40; r.act = { k: 'beam', t: 0, hit: 0 }; ev(s, 'sp', { id: 'beam', n: '下車鈴光束' }) } else ev(s, 'noen') }
      if (!r.act) r.x = clamp(r.x + ((inp.r ? 1 : 0) - (inp.l ? 1 : 0)) * 90 * DT, 40, g.x - 62);
    }
    if (r.act) { const a = r.act; a.t += DT;
      if (a.k === 'atk') { if (!a.hit && a.t > .16) { a.hit = 1; if (g.x - r.x < 104) { hitGiant(s, 13); s.en = Math.min(100, s.en + 7) } } if (a.t > .36) r.act = null }
      else { if (!a.hit && a.t > .35) { a.hit = 1; hitGiant(s, 58, 1) } if (a.t > .8) r.act = null } }
    if (s.phase !== 'robo') return;
    g.t -= DT;
    if (g.st === 'go') { if (g.x - r.x > 88) g.x -= 42 * DT; if (g.t <= 0) { const far = g.x - r.x > 100, q = rnd(s); g.mv = far ? (q < .5 ? 'beam' : 'stomp') : q < .6 ? 'punch' : q < .8 ? 'beam' : 'stomp'; g.st = 'wind'; g.t = GM[g.mv].wind; ev(s, 'tell', { boss: 1 }) } }
    else if (g.st === 'wind') { if (g.t <= 0) { const m = GM[g.mv]; g.st = 'rest'; g.t = .9 + rnd(s) * .5; ev(s, 'bact', { m: g.mv, robo: 1 });
      if (g.x - r.x < m.rg) {
        if (r.gd > 0 && r.gd < .28) { g.st = 'dizzy'; g.t = 1.5; s.en = Math.min(100, s.en + 20); add(s, 300); ev(s, 'parry', { x: r.x }) }
        else { const d = m.dmg * dmK(s) * (r.gd > 0 ? 0 : 1); r.hp -= d; r.fl = .2; s.hurt += d; if (!r.gd) { r.stun = .35; r.act = null } ev(s, r.gd ? 'block' : 'rhurt', { x: r.x, d: Math.round(d) }); if (r.hp <= 0 && !loseLife(s, 'hp')) r.hp = 100 }
      } } }
    else if (g.t <= 0) { g.st = 'go'; g.t = .5 + rnd(s) * .6 }
    if (s.phase === 'robo' && s.time <= 0 && !loseLife(s, 'time')) s.time = ROBO_T;
  }

  const NO = {};
  function step(s, inp) {
    s.ev = []; if (s.phase === 'over') return s; inp = inp || NO; s.t += DT; s.pt += DT;
    s.comboT -= DT; if (s.comboT <= 0) s.combo = 0;
    const p = s.p, d2 = dbl(s, inp);
    switch (s.phase) {
      case 'walk': {
        stepHero(s, inp, true); for (const f of s.foes) stepFoe(s, f); stepShots(s); stepItems(s); s.foes = s.foes.filter(f => f.hp > 0);
        p.x = clamp(p.x, s.x0 + 14, s.x0 + ARENA - 14); for (const f of s.foes) if (f.x > s.x0 + 8 && f.x < s.x0 + ARENA - 8) f.x = clamp(f.x, s.x0 + 10, s.x0 + ARENA - 10);
        s.time -= DT; s.spawn -= DT;
        if (s.time > 0 && s.spawn <= 0 && s.foes.length < MOB_MAX + (s.loop ? 1 : 0) + (s.tw.mob || 0)) { const w = s.mix; foe(s, w[s.wave++ % w.length], rnd(s) < .5 ? s.x0 - 10 : s.x0 + ARENA + 10); s.spawn = 1.6 + rnd(s) * 1.4 - Math.min(.6, s.stage * .08) }
        if (s.time <= 0) { for (const f of s.foes) ev(s, 'kill', { x: f.x, y: f.y + 20, t: f.k }); s.foes = [];   // 時間條滿就換魔王登場，剩下的戰鬥員撤退（不會卡關）
 s.phase = 'intro'; s.pt = 0; const m = STAGES[s.stage].hp * hpK(s) * (s.tw.bossHp || 1); s.boss = { boss: 1, k: st(s).k, x: s.x0 + ARENA - 70, y: 0, vx: 0, vy: 0, f: -1, h: 74, hp: m, max: m, st: 'go', t: .9, fr: 0, fl: 0 }; ev(s, 'boss', { n: st(s).boss }) }
        break;
      }
      case 'intro': if (s.pt > 1.5) { s.phase = 'boss'; s.pt = 0; s.time = BOSS_T * (s.tw.tK || 1) } break;
      case 'boss':
        s.time -= DT; stepHero(s, inp, true); if (s.phase === 'boss') { for (const f of s.foes) stepFoe(s, f); stepBoss(s, s.boss) } if (s.phase === 'boss') stepShots(s); if (s.phase === 'boss') stepItems(s);
        s.foes = s.foes.filter(f => f.hp > 0); p.x = clamp(p.x, s.x0 + 14, s.x0 + ARENA - 14);
        if (s.phase === 'boss' && s.time <= 0 && !loseLife(s, 'time')) s.time = BOSS_T * (s.tw.tK || 1);
        if (s.phase === 'stun') { s.foes = []; s.items = []; s.lastSw = -9 }
        break;
      case 'stun':
        stepHero(s, Object.assign({}, inp, { sp: 0 }), true); p.x = clamp(p.x, s.x0 + 14, s.x0 + ARENA - 14);
        if (d2) { s.phase = 'fin'; s.pt = 0; s.finMax = s.en >= 100; if (s.finMax) s.en = 0; add(s, (s.finMax ? 4000 : 2000) + Math.max(0, Math.floor(s.time)) * 30); ev(s, 'fin', { max: s.finMax }) }
        else if (s.pt > STUN_T) { s.phase = 'boss'; s.boss.hp = s.boss.max * .25; s.boss.st = 'go'; s.boss.t = .8; s.time = Math.max(s.time, 20); ev(s, 'wake') }
        break;
      case 'fin': if (s.pt > 2) { s.phase = 'grow'; s.pt = 0; ev(s, 'grow') } break;
      case 'grow': if (s.pt > 2) startRobo(s); break;
      case 'robo': stepRobo(s, inp); break;
      case 'rstun':
        if (inp.sp || inp.atk) { if (s.pt > .35) { s.phase = 'rfin'; s.pt = 0; add(s, 3000 + Math.floor(Math.max(0, s.time)) * 40); ev(s, 'rfin') } }
        else if (s.pt > STUN_T) { s.phase = 'robo'; s.gb.hp = s.gb.max * .25; s.gb.st = 'go'; s.gb.t = .8; s.time = Math.max(s.time, 20); ev(s, 'wake') } break;
      case 'rfin': if (s.pt > 2.2) { s.phase = 'clear'; s.pt = 0; s.cleared++; s.perfect = s.hurt < 1; add(s, 1000 + (s.perfect ? 3000 : 0)); ev(s, 'clear') } break;
      case 'clear': if (s.pt > 2.6) {
        if (!s.free && s.stage === STAGES.length - 1) { s.phase = 'over'; s.win = true; ev(s, 'over'); break }   // 選關練習也接著打下一關，打到最後一關才結束
        s.stage++; if (s.stage >= STAGES.length) { s.stage = 0; s.loop++; deal(s) } s.hp = Math.min(100, s.hp + (s.tw.heal || 40)); enter(s) } break;
    }
    s.pl = inp.l; s.pr = inp.r; return s;
  }
  root.SQ = { MOB_T, MOB_MAX, DT, ARENA, LIVES, HEROES, SP, ITEMS, drop, FOES, STAGES, MV, GM, BOSS_T, ROBO_T, STUN_T, newGame, step, st, sk, hero, TW };
})(typeof window !== 'undefined' ? window : globalThis);
