/* 8+9 小英雄：規則（不碰畫面）。每秒 30 格（照原作），單位：x 左右、z 深淺（0 最裡、DEPTH 最外）、y 高度（0 地面、往上為負）。
 * 玩家和電腦都吃同一種輸入 {l r u d 按著, A J D 這格按下, aH jH dH 按著, sk 招式鈕}，電腦的輸入由 ai() 產生。對照表在 _dev/parity.md。 */
(function (G) {
  'use strict';
  const FPS = 30, DEPTH = 150, VIEW = 800, GRAV = 1.7;
  // ---------- 角色 ----------
  // 招式 k：'D>A' 防＋前＋攻、'D^J' 防＋上＋跳…；type：ball 飛行彈、dash 往前衝、rise 往上打、aoe 原地範圍、wave 地上一路竄
  const CH = {
    feng: { n: '阿弟', hp: 500, spd: 4.4, pw: 1, col: ['#3a2a1a', '#2c6ad8', '#2a2a40', '#ffdcb8'], hair: 'spike', desc: '速度快，氣功彈連發',
      sk: [{ k: 'D>A', n: '氣功彈', mp: 60, type: 'ball', dmg: 36, fall: 70, spd: 13, fx: 'qi' }, { k: 'D>J', n: '七星步', mp: 90, type: 'dash', dmg: 22, fall: 28, spd: 8, dur: 16, every: 5, fx: 'wind' }, { k: 'D^J', n: '升天拳', mp: 140, type: 'rise', dmg: 60, fall: 90, vy: -19, fx: 'wind' }] },
    huo: { n: '紅毛', hp: 500, spd: 4, pw: 1, col: ['#c83018', '#e86a1c', '#4a2a1a', '#ffe0a0'], hair: 'flame', desc: '火球打中會燒倒',
      sk: [{ k: 'D>A', n: '火球', mp: 60, type: 'ball', dmg: 40, fall: 90, spd: 11, fx: 'fire' }, { k: 'D>J', n: '火焰衝', mp: 100, type: 'dash', dmg: 40, fall: 90, spd: 10, dur: 14, every: 99, fx: 'fire' }, { k: 'D^J', n: '火柱', mp: 200, type: 'aoe', dmg: 60, fall: 90, r: 80, at: 8, fx: 'fire' }] },
    bing: { n: '冰妹', hp: 500, spd: 4.2, pw: .9, col: ['#c8e8ff', '#58b8e8', '#2a4a7a', '#ffe4d0'], hair: 'long', desc: '冰彈把人凍住',
      sk: [{ k: 'D>A', n: '冰彈', mp: 70, type: 'ball', dmg: 30, fall: 0, spd: 10, freeze: 50, fx: 'ice' }, { k: 'D^A', n: '冰刺陣', mp: 150, type: 'wave', dmg: 40, fall: 90, spd: 9, freeze: 40, fx: 'ice' }, { k: 'D>J', n: '冰滑步', mp: 80, type: 'dash', dmg: 25, fall: 0, spd: 9, dur: 12, every: 99, freeze: 40, fx: 'ice' }] },
    xiong: { n: '熊哥', hp: 500, spd: 3.5, pw: 1.4, col: ['#4a2a10', '#6a8a2a', '#3a3020', '#f0d0a0'], hair: 'bald', desc: '力氣大，一拳很痛',
      sk: [{ k: 'D>A', n: '扛轎撞', mp: 90, type: 'dash', dmg: 70, fall: 95, spd: 9, dur: 10, every: 99, fx: 'hit' }, { k: 'D>J', n: '飛撲', mp: 70, type: 'rise', dmg: 50, fall: 90, vy: -12, vx: 9, fx: 'hit' }, { k: 'D^J', n: '震地', mp: 170, type: 'aoe', dmg: 50, fall: 90, r: 110, at: 12, fx: 'rock' }] },
    // 電腦專用
    zei: { n: '小弟', hp: 110, spd: 3.2, pw: .45, col: ['#2a1a10', '#8a5a3a', '#3a3a5a', '#e8c8a0'], hair: 'band', sk: [], foe: 1 },
    gong: { n: '放炮仔', hp: 90, spd: 3.4, pw: .45, col: ['#5a3a1a', '#4a7a3a', '#5a4a2a', '#f0d0a0'], hair: 'cap', sk: [{ k: 'D>A', n: '沖天炮', mp: 0, type: 'ball', dmg: 20, fall: 15, spd: 12, fx: 'arrow' }], foe: 1, bow: 1 },
    wang: { n: '老大', hp: 420, spd: 3.4, pw: .9, col: ['#1a1a1a', '#7a1a2a', '#2a2a2a', '#e8c8a0'], hair: 'boss', sk: [{ k: 'D>A', n: '黑氣彈', mp: 120, type: 'ball', dmg: 35, fall: 90, spd: 11, fx: 'dark' }, { k: 'D>J', n: '猛虎衝', mp: 150, type: 'dash', dmg: 35, fall: 90, spd: 10, dur: 14, every: 99, fx: 'hit' }], foe: 1, big: 1 }
  };
  const HEROES = ['feng', 'huo', 'bing', 'xiong'];
  // 一般攻擊：f＝第幾格有判定、reach 打多遠、fall 倒地值（累積 ≥40 暈、≥60 倒；照原作）
  const ATK = { p1: { d: 9, a: 3, b: 5, reach: 46, dmg: 20, fall: 25, kx: 1.5 }, p2: { d: 9, a: 3, b: 5, reach: 46, dmg: 20, fall: 25, kx: 1.5 }, sp: { d: 14, a: 5, b: 7, reach: 54, dmg: 40, fall: 90, kx: 7 }, run: { d: 16, a: 3, b: 9, reach: 52, dmg: 35, fall: 90, kx: 7 }, jmp: { d: 99, a: 2, b: 12, reach: 48, dmg: 30, fall: 70, kx: 5 }, gp: { d: 8, a: 3, b: 4, reach: 40, dmg: 10, fall: 0, kx: 0 }, stick: { d: 13, a: 4, b: 7, reach: 70, dmg: 35, fall: 60, kx: 4 } };
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
  let uid = 1;
  function fighter(S, ch, team, x, z, ai) { const c = CH[ch], hpm = c.foe ? Math.round(c.hp * (1 + (c.big ? .08 : .15) * (S.stage - 1))) : c.hp; const f = { id: uid++, ch, c, team, x, z, y: 0, vx: 0, vz: 0, vy: 0, face: 1, hp: hpm, hpMax: hpm, pot: hpm, mp: c.foe ? 300 : 500, st: 'stand', t: 0, fall: 0, bdef: 0, inv: 0, hs: 0, frz: 0, hits: new Set(), hold: null, grab: null, hist: [], ai: ai || null, combo: 0, dead: 0, stats: { dmg: 0, ko: 0 } }; S.f.push(f); return f }
  const IN0 = () => ({ l: 0, r: 0, u: 0, d: 0, A: 0, J: 0, D: 0, aH: 0, jH: 0, dH: 0, sk: -1 });
  // ---------- 開局 ----------
  function newGame(o = {}) {
    const S = { R: rng(o.seed == null ? (Math.random() * 1e9) | 0 : o.seed), mode: o.vs ? 'vs' : 'stage', stage: 1, wave: 0, f: [], pj: [], items: [], ev: [], fr: 0, score: 0, x0: 0, go: false, over: 0, win: 0, waves: 5 };
    S.me = fighter(S, o.hero || 'feng', 0, 160, 80); S.me.input = IN0();
    if (S.mode === 'vs') { const n = Math.max(1, Math.min(3, o.vs)), pool = HEROES.filter(h => h !== S.me.ch); for (let i = 0; i < n; i++) { const e = fighter(S, pool[i % pool.length], i + 1, 640 - i * 30, 30 + i * 45, { lvl: o.lvl || 1 }); e.face = -1 } S.me.x = 160; }
    else nextWave(S);
    return S
  }
  function nextWave(S) {
    S.wave++; if (S.wave > S.waves) { S.stage++; S.wave = 1; S.score += 500 * (S.stage - 1); S.ev.push({ k: 'stage', n: S.stage }) }
    if (S.wave > 1 || S.stage > 1) { const m = S.me; if (S.wave === 1) { m.hp = m.pot = m.hpMax; m.mp = 500 } else { m.pot = Math.min(m.hpMax, Math.max(m.pot, m.hp + 80)); m.hp = Math.min(m.pot, m.hp + 80) } }
    S.go = false; const boss = S.wave === S.waves, n = Math.min(6, 1 + Math.ceil(S.wave / 1.5) + Math.floor((S.stage - 1) * 1.5) - (boss ? 3 : 0)), lvl = Math.min(4, .6 + S.stage * .4 + S.wave * .1);
    const side = i => S.stage === 1 || i % 2 === 0 ? 1 : -1;
    for (let i = 0; i < Math.max(1, n); i++) { const sd = side(i), ch = (S.wave >= 3 || S.stage > 1) && i % 3 === 2 || S.stage > 3 && i % 2 ? 'gong' : 'zei', e = fighter(S, ch, 1, S.x0 + (sd > 0 ? VIEW + 40 + i * 50 : -40 - i * 50), 20 + S.R() * (DEPTH - 40), { lvl, wait: 20 + i * 15 }); e.face = -sd }
    if (boss) { const b = fighter(S, 'wang', 1, S.x0 + VIEW + 60, DEPTH / 2, { lvl: lvl + .2, wait: 40 }); b.face = -1; S.boss = b }
    // 每波可能有飲料或木棍
    if (boss) S.items.push({ k: 'milk', x: S.x0 + 200, z: 70, y: -200, vy: 0 });
    if (S.R() < .7) S.items.push({ k: S.R() < .65 ? 'milk' : 'beer', x: S.x0 + 120 + S.R() * 400, z: 20 + S.R() * 110, y: -200, vy: 0 });
    if (S.R() < .45) S.items.push({ k: 'stick', x: S.x0 + 200 + S.R() * 400, z: 20 + S.R() * 110, y: 0, vy: 0 });
    S.ev.push({ k: 'wave', s: S.stage, w: S.wave, boss })
  }
  // ---------- 工具 ----------
  const foes = (S, f) => S.f.filter(o => o.team !== f.team && !o.dead && o.hp > 0);
  const busy = f => !['stand', 'walk'].includes(f.st);
  const setSt = (f, st) => { f.st = st; f.t = 0; f.hits.clear() };
  const human = (S, f) => f === S.me && !f.ai;
  const down = f => ['fall', 'lie', 'rise', 'thrown'].includes(f.st);
  const near = (a, b, dx, dz) => Math.abs(a.x - b.x) < dx && Math.abs(a.z - b.z) < dz;
  function keyHist(f, k, fr) { f.hist.push({ k, t: fr }); if (f.hist.length > 3) f.hist.shift() }
  function combo(f, fr) { const h = f.hist; if (h.length < 3 || h[0].k !== 'D' || fr - h[0].t > 24) return null; const s = 'D' + h[1].k + h[2].k; return f.c.sk.findIndex(q => q.k === s) }
  // 玩家的出手輔助：找附近的敵人，轉向他，並用 n 格滑到打得到的位置（搖桿往反方向推時不搶）
  function aim(S, f, rx, rz, dx) { let b = null, bd = 1e9; for (const o of foes(S, f)) { const ax = o.x - f.x, az = Math.abs(o.z - f.z); if (down(o) || dx && ax * dx < -12 || Math.abs(ax) > rx || az > rz) continue; const d = Math.abs(ax) + az * 1.2 - (ax * f.face > 0 ? 30 : 0); if (d < bd) { bd = d; b = o } } return b }
  function glide(f, o, gap, n) { const ax = o.x - f.x; f.face = Math.sign(ax) || f.face; f.lx = f.face * Math.max(0, Math.min(70, Math.abs(ax) - gap)) / n; f.lz = (o.z - f.z) / n; f.lt = n }
  // ---------- 受傷 ----------
  function hit(S, att, tg, h, dir) {
    if (tg.inv > 0 || tg.dead || down(tg) && tg.st !== 'fall' || tg.st === 'fall' && !h.juggle) return false;
    let dmg = Math.round(h.dmg * (att ? att.c.pw : 1));
    if (tg.st === 'defend' && tg.face === -dir && !h.unblock) { tg.bdef += h.bdef || 20; dmg = Math.ceil(dmg * .1); tg.hp -= dmg; tg.vx = dir * 2; S.ev.push({ k: 'block', x: tg.x, z: tg.z }); if (tg.bdef >= 60) { tg.bdef = 0; setSt(tg, 'hurt') } else return true }
    else { tg.hp -= dmg; tg.pot = Math.max(tg.hp, tg.pot - Math.floor(dmg / 3)); tg.fall += h.fall; tg.fl = 2; tg.lt = 0; tg.hs = att ? 3 : 0; if (att) att.hs = 3;
      if (h.freeze && tg.st !== 'frozen' && tg.hp > 0) { setSt(tg, 'frozen'); tg.frz = h.freeze; tg.vx = 0 }
      else if (tg.hp <= 0 || tg.fall >= 60 || tg.y < -2 || tg.st === 'frozen') { setSt(tg, 'fall'); tg.vy = -9 - (h.kx || 3) * .5; tg.vx = dir * (h.kx || 3) + dir * 2; tg.face = -dir; tg.y = Math.min(tg.y, -1); tg.fall = 0; if (tg.grab) { tg.grab.st = 'stand'; tg.grab = null } }
      else if (tg.fall >= 40) { setSt(tg, 'dizzy'); tg.vx = dir }
      else { setSt(tg, 'hurt'); tg.vx = dir * (h.kx || 1.5); tg.face = -dir } }
    if (tg.hold && tg.st !== 'defend') drop(S, tg);
    if (att) { att.stats.dmg += dmg; if (att === S.me || att.team === 0 && S.mode === 'stage') S.score += dmg } S.ev.push({ k: 'hit', x: tg.x, z: tg.z, y: tg.y, dmg, fx: h.fx || 'hit', big: h.fall >= 60 });
    if (tg.hp <= 0 && !tg.ko) { tg.ko = 1; if (att) { att.stats.ko++; if (att.team === 0 && S.mode === 'stage') S.score += tg.c.big ? 1000 : 50 } }
    return true
  }
  function drop(S, f) { if (!f.hold) return; S.items.push({ k: f.hold, x: f.x + f.face * 10, z: f.z, y: -30, vy: -4 }); f.hold = null }
  // 近身攻擊判定
  function melee(S, f, h) { for (const o of foes(S, f)) { if (f.hits.has(o.id)) continue; const dx = (o.x - f.x) * f.face; if (dx > -10 && dx < h.reach && Math.abs(o.z - f.z) < 16 && Math.abs(o.y - f.y) < 50) { f.hits.add(o.id); hit(S, f, o, h, f.face) } } }
  // ---------- 招式 ----------
  function cast(S, f, i) { const q = f.c.sk[i]; if (!q || f.mp < q.mp || busy(f) && f.st !== 'run' && f.st !== 'defend' && !(human(S, f) && f.st === 'atk' && f.t >= f.atk.a)) return false; f.mp -= q.mp; setSt(f, 'sk'); f.sk = q; f.vx = 0; f.az = null; if (human(S, f)) { const I = f.input, far = q.type === 'ball' || q.type === 'wave', o = aim(S, f, far ? 420 : q.type === 'dash' ? 220 : 120, 90, (I.r ? 1 : 0) - (I.l ? 1 : 0)); if (o && q.type !== 'aoe') { if (q.type === 'ball') { f.face = Math.sign(o.x - f.x) || f.face; f.az = o } else glide(f, o, 1e3, 4) } } S.ev.push({ k: 'cast', x: f.x, z: f.z, fx: q.fx, n: q.n, who: f }); return true }
  function skTick(S, f) { const q = f.sk, t = f.t;
    if (q.type === 'ball') { if (t === 6) S.pj.push({ x: f.x + f.face * 30, z: f.z, y: -40, vx: f.face * q.spd, vz: f.az ? Math.max(-5, Math.min(5, (f.az.z - f.z) / Math.max(4, Math.abs(f.az.x - f.x - f.face * 30) / q.spd))) : 0, team: f.team, own: f, h: q, life: 60, fx: q.fx }); if (t >= 14) setSt(f, 'stand') }
    else if (q.type === 'wave') { if (t === 6) for (let k = 0; k < 6; k++) S.pj.push({ x: f.x + f.face * (40 + k * 34), z: f.z, y: 0, vx: 0, team: f.team, own: f, h: q, life: 8 + k * 3, delay: k * 3, fx: 'spike', low: 1 }); if (t >= 16) setSt(f, 'stand') }
    else if (q.type === 'dash') { if (t < q.dur) { f.vx = f.face * q.spd; if (t % q.every === 2) f.hits.clear(); melee(S, f, { reach: 50, dmg: q.dmg, fall: q.fall, kx: 6, freeze: q.freeze, fx: q.fx, unblock: 0 }) } else { f.vx *= .6; if (t > q.dur + 6) setSt(f, 'stand') } }
    else if (q.type === 'rise') { if (t === 3) { f.vy = q.vy; f.vx = f.face * (q.vx || 2); f.y = -1 } if (t > 3) { melee(S, f, { reach: 50, dmg: q.dmg, fall: q.fall, kx: 4, fx: q.fx }); if (f.y >= 0) { f.y = 0; setSt(f, 'stand') } } }
    else if (q.type === 'aoe') { if (t === q.at) { S.ev.push({ k: 'aoe', x: f.x, z: f.z, r: q.r, fx: q.fx }); for (const o of foes(S, f)) if (Math.hypot(o.x - f.x, (o.z - f.z) * 1.6) < q.r) hit(S, f, o, { dmg: q.dmg, fall: q.fall, kx: 6, unblock: 1, fx: q.fx }, o.x >= f.x ? 1 : -1) } if (t >= q.at + 12) setSt(f, 'stand') } }
  // ---------- 每個人每格 ----------
  function act(S, f) {
    const I = f.input || IN0(), dx = (I.r ? 1 : 0) - (I.l ? 1 : 0), dz = (I.d ? 1 : 0) - (I.u ? 1 : 0), me = human(S, f);
    // 記按鍵（放招用）：防、方向、攻、跳
    if (I.D) keyHist(f, 'D', S.fr); if (I.pl) keyHist(f, '>', S.fr), f.face = -1; if (I.pr) keyHist(f, '>', S.fr), f.face = 1; if (I.pu) keyHist(f, '^', S.fr); if (I.pd) keyHist(f, 'v', S.fr); if (I.A) keyHist(f, 'A', S.fr); if (I.J) keyHist(f, 'J', S.fr);
    if (f.hs > 0) { f.hs--; return }
    f.t++; if (f.inv > 0) f.inv--;
    if ((I.A || I.J) && !down(f) && f.st !== 'hurt' && f.st !== 'dizzy' && f.st !== 'frozen' && f.st !== 'grabbed' && f.st !== 'sk') { const k = combo(f, S.fr); if (k != null && k >= 0 && cast(S, f, k)) { f.hist.length = 0; return } }
    if (I.sk >= 0 && !down(f) && cast(S, f, I.sk)) return;
    const ground = () => { f.vy += GRAV; f.y += f.vy; if (f.y >= 0) { f.y = 0; return true } return false };
    if (I.A && f.st === 'atk') f.bufA = 8; else if (f.bufA > 0) f.bufA--; if (me) { if (I.J && ['atk', 'land', 'hurt', 'roll'].includes(f.st)) f.bufJ = 8; else if (f.bufJ > 0) f.bufJ--; if (I.A && ['land', 'hurt', 'roll', 'rise'].includes(f.st)) f.bufA = 8; f.away = dx ? f.away + 1 || 1 : 0 }
    switch (f.st) {
      case 'stand': case 'walk': {
        if (f.hp <= 0) { setSt(f, 'fall'); f.vy = -6; f.y = -1; f.vx = -f.face * 2; break } // 血歸零一定要倒（凍住、暈眩時被打死也算）
        if ((f.bufA > 0 || me && I.aH) && !I.A) { I.A = 1; f.bufA = 0 } if (me && f.bufJ > 0) { I.J = 1; f.bufJ = 0 }
        f.vx = dx * f.c.spd * (me ? 1.25 : 1); f.vz = dz * f.c.spd * (me ? .85 : .55); f.st = dx || dz ? 'walk' : 'stand'; if (dx) f.face = dx;
        if (dx && (I.run || me && I.full && f.away > 9 && !aim(S, f, 130, 60, dx))) { setSt(f, 'run'); break }
        if (I.J) { setSt(f, 'jump'); f.vy = -15; f.y = -1; f.vx = dx * f.c.spd * 1.1; break }
        if (I.D) { if (me && dx) { setSt(f, 'roll'); break } setSt(f, 'defend'); f.vx = 0; break }
        if (I.A) { const tg = me ? aim(S, f, 110, 50, dx) : null, it = tg && Math.abs(tg.x - f.x) < 55 ? null : S.items.find(q => q.y === 0 && near(q, f, me ? 36 : 26, me ? 24 : 14));
          if (it && !f.hold && (it.k === 'stick' || it.k === 'milk' || it.k === 'beer')) { S.items.splice(S.items.indexOf(it), 1); if (it.k === 'stick') { f.hold = 'stick'; S.ev.push({ k: 'pick' }) } else { setSt(f, 'drink'); f.drink = it.k; S.ev.push({ k: 'drink', it: it.k }) } break }
          if (tg) glide(f, tg, f.hold ? 52 : 42, 3); if (f.hold) { setSt(f, 'atk'); f.atk = ATK.stick; break }
          const dz2 = tg && tg.st === 'dizzy' ? tg : foes(S, f).find(o => o.st === 'dizzy' && (o.x - f.x) * f.face > 0 && near(o, f, 60, 16)); setSt(f, 'atk'); f.atk = dz2 ? ATK.sp : f.combo++ % 2 ? ATK.p2 : ATK.p1; f.vx = 0; break }
        // 走進暈眩的人＝抓
        if (dx && !(me && S.fr - (f.lastA || -99) < 5)) { const o = foes(S, f).find(o => o.st === 'dizzy' && (o.x - f.x) * f.face > 0 && near(o, f, 30, 12)); if (o) { setSt(f, 'grab'); f.grab = o; setSt(o, 'grabbed'); o.face = -f.face; f.gn = 0; break } }
        break }
      case 'run': f.vx = f.face * 9; f.vz = dz * (me ? 4 : 2); if (dx === -f.face || !(me ? dx : I.runH) || me && !I.run && aim(S, f, 56, 30, dx)) { f.vx = f.face * 3; setSt(f, 'stand'); break } if (I.J) { setSt(f, 'jump'); f.dash = 1; f.vy = -12; f.y = -1; f.vx = f.face * 11; break } if (I.A) { if (f.hold) { S.pj.push({ x: f.x + f.face * 20, z: f.z, y: -40, vx: f.face * 15, team: f.team, own: f, h: { dmg: 40, fall: 70, kx: 4 }, life: 50, fx: 'stick', item: 'stick' }); f.hold = null; setSt(f, 'stand') } else { setSt(f, 'atk'); f.atk = ATK.run } break } if (I.D) { setSt(f, 'roll'); break } break;
      case 'jump': if (me && !f.dash) { f.vx += dx * .7; f.vx = Math.max(-6.5, Math.min(6.5, f.vx)); f.z += dz * 2 } if (I.A && !f.ja) { const o = me && aim(S, f, 100, 50, dx); if (o) glide(f, o, 1e3, 4); f.ja = 1; f.jt = 0; f.hits.clear() } if (f.ja) { f.jt++; if (f.jt > ATK.jmp.a && f.jt < ATK.jmp.b) melee(S, f, ATK.jmp) } if (dx && !f.dash) f.face = dx; if (ground()) { f.ja = 0; f.dash = 0; f.vx *= .3; setSt(f, 'land') } break;
      case 'land': f.vx *= .7; if (f.t > 3) setSt(f, 'stand'); break;
      case 'roll': f.vx = f.face * 7; f.vz = dz * 3; f.inv = 2; if (f.t > 12) setSt(f, 'stand'); break;
      case 'atk': { const h = f.atk; if (h === ATK.run) f.vx *= .9; else f.vx = 0; if (f.t >= h.a && f.t <= h.b) melee(S, f, h); if (f.t >= h.d) { setSt(f, 'stand'); if (S.fr - (f.lastA || 0) > 18) f.combo = 0; f.lastA = S.fr } break }
      case 'defend': f.vx = 0; f.vz = 0; if (f.t > (me ? 4 : 10) && !I.dH) setSt(f, 'stand'); break;
      case 'hurt': f.vx *= .8; if (f.t > (me ? 9 : 13)) setSt(f, 'stand'); break;
      case 'dizzy': f.vx *= .8; if (f.t > 40) { setSt(f, 'stand'); f.fall = 0 } break;
      case 'frozen': f.vx = 0; if (f.t > f.frz) { setSt(f, 'stand'); f.fall = 0 } break;
      case 'fall': case 'thrown': if (f.st === 'thrown') { for (const o of S.f) if (o !== f && o.team !== f.thrower.team && !o.dead && !down(o) && near(o, f, 30, 14) && !f.hits.has(o.id)) { f.hits.add(o.id); hit(S, f.thrower, o, { dmg: 35, fall: 90, kx: 5 }, Math.sign(f.vx) || 1) } } if (I.J && f.st === 'fall' && f.vy > 0 && f.hp > 0 && !f.flip) { f.flip = 1; f.vx *= .3 } if (ground()) { f.flip = 0; if (f.st === 'thrown') { f.hp -= 30; if (f.hp <= 0 && !f.ko) { f.ko = 1; if (f.thrower.team === 0) S.score += 50 } } setSt(f, f.flipLand ? 'stand' : 'lie'); f.vx *= .3; S.ev.push({ k: 'thud', x: f.x, z: f.z }) } break;
      case 'lie': f.vx *= .7; if (f.hp <= 0) { if (f.t > 40) f.dead = 1 } else if (f.t > 26) { setSt(f, 'rise'); f.fall = 0 } break;
      case 'rise': if (f.t > 8) { setSt(f, 'stand'); f.inv = 18 } break;
      case 'grab': { const o = f.grab; if (!o || o.st !== 'grabbed') { setSt(f, 'stand'); f.grab = null; break } o.x = f.x + f.face * 26; o.z = f.z; f.vx = 0;
        if (I.A && (dx || dz)) { if (dx) f.face = dx; setSt(o, 'thrown'); o.thrower = f; o.vx = f.face * 10; o.vy = -10; o.y = -10; o.face = -f.face; o.hp -= 20; f.grab = null; setSt(f, 'atk'); f.atk = ATK.gp; S.ev.push({ k: 'throw' }); break }
        if (I.A) { f.gn++; f.hits.clear(); melee(S, f, ATK.gp); f.gt = 6; if (f.gn >= 5) { setSt(o, 'fall'); o.vy = -8; o.vx = f.face * 5; f.grab = null; setSt(f, 'stand') } }
        if (f.t > 60) { setSt(o, 'stand'); f.grab = null; setSt(f, 'stand') } break }
      case 'grabbed': f.vx = 0; if (f.hp <= 0) setSt(f, 'fall'); break;
      case 'drink': f.vx = 0; if (f.t % 5 === 0) { if (f.drink === 'milk') { f.pot = Math.min(f.hpMax, f.pot + (me ? 10 : 4)); f.hp = Math.min(f.pot, f.hp + (me ? 20 : 8)); f.mp = Math.min(500, f.mp + (me ? 20 : 8)) } else f.mp = Math.min(500, f.mp + (me ? 75 : 30)) } if (f.t > (me ? 40 : 100) || I.D) setSt(f, 'stand'); break;
      case 'sk': skTick(S, f); if (f.y < 0) ground(); break;
    }
    // 移動、邊界
    if (f.lt > 0) { f.lt--; f.x += f.lx; f.z += f.lz }
    f.x += f.vx; f.z = Math.max(0, Math.min(DEPTH, f.z + (['walk', 'run', 'roll'].includes(f.st) ? f.vz : 0)));
    if (S.mode === 'vs' || f.team === 0 || f.ai && !(f.ai.wait > 0)) f.x = Math.max(S.x0 + 16, Math.min(S.x0 + VIEW * (S.go ? 2 : 1) - 16, f.x));
    // 回血、回氣（照原作：氣每 3 格回 1+⌊(500−血)/100⌋；暗紅的可回血每 12 格回 1）
    if (f.hp > 0) { if (S.fr % 12 === 0 && f.hp < f.pot) f.hp++; if (S.fr % 3 === 0 && f.mp < 500) f.mp = Math.min(500, f.mp + 1 + Math.floor((500 - Math.min(f.hp, 500)) / 100)) }
    if (f.st !== 'dizzy' && f.st !== 'frozen' && f.st !== 'hurt' && S.fr % 4 === 0) f.fall = Math.max(0, f.fall - 1); if (f.st !== 'defend' && S.fr % 2 === 0) f.bdef = Math.max(0, f.bdef - 1);
  }
  // ---------- 電腦 ----------
  function ai(S, f) {
    const A = f.ai, I = IN0(); f.input = I; if (A.wait > 0) { A.wait--; if (f.c.foe && S.mode === 'stage') { const tx = f.x < S.x0 ? S.x0 + 40 : f.x > S.x0 + VIEW ? S.x0 + VIEW - 40 : null; if (tx != null) { I.l = tx < f.x; I.r = tx > f.x } } return }
    if (busy(f) && f.st !== 'run') { if (f.st === 'fall' && S.R() < .1 * A.lvl) I.J = 1; return }
    const fs = foes(S, f).filter(o => !down(o) || o.st === 'rise'); if (!fs.length) { if (S.go && f.team === 0) I.r = 1; return } let tg = fs[0], bd = 1e9; for (const o of fs) { const d = Math.abs(o.x - f.x) + Math.abs(o.z - f.z) * 2; if (d < bd) { bd = d; tg = o } }
    const dx = tg.x - f.x, dz = tg.z - f.z, ad = Math.abs(dx), think = A.cd > 0 ? (A.cd--, true) : false;
    // 看到對方出招就擋（看等級）
    if (!think && ['atk', 'sk'].includes(tg.st) && ad < 90 && Math.abs(dz) < 20 && S.R() < (f.c.foe ? .05 : .15) * A.lvl) { f.face = Math.sign(dx) || 1; I.D = 1; A.cd = 8; return }
    if (f.hold === undefined) f.hold = null;
    // 招式
    const sk = f.c.sk; if (!think && sk.length && S.R() < (f.c.bow ? .08 : f.c.foe ? .012 * A.lvl : .03 * A.lvl) && Math.abs(dz) < 14) { const i = (S.R() * sk.length) | 0, q = sk[i]; if (f.mp >= q.mp && (q.type !== 'dash' || ad < 160) && (q.type !== 'aoe' || ad < q.r)) { f.face = Math.sign(dx) || 1; I.sk = i; A.cd = 25 - A.lvl * 3; return } }
    // 飲料、木棍
    const it = S.items.find(q => q.y === 0 && Math.abs(q.x - f.x) < 140 && (q.k === 'stick' && !f.hold || q.k !== 'stick' && (f.hp < f.hpMax * (f.c.foe ? .6 : .8) || q.k === 'beer' && f.mp < 200)));
    const crowd = f.c.foe && !f.c.bow && !f.c.big ? S.f.filter(o => o !== f && o.team === f.team && !o.c.bow && Math.abs(o.x - tg.x) < 70 && Math.abs(o.z - tg.z) < 30 && !down(o)).length : 0, wait2 = crowd >= Math.min(3, 1 + Math.floor(S.stage / 2));
    const side = f.c.foe && f.id % 2 ? -1 : 1, sd = f.c.bow ? -Math.sign(dx || 1) : f.c.foe ? side : -Math.sign(dx || 1); let gx = tg.x + sd * (f.c.bow ? (ad > 110 && ad < 320 ? ad : 200) : wait2 && Math.abs(dx) > 60 ? 130 : 36 + (f.id % 3) * 8), gz = Math.max(0, Math.min(DEPTH, tg.z + (f.c.foe ? ((f.id * 7) % 5 - 2) * 3 : 0))); if (it && !f.c.foe) { gx = it.x; gz = it.z; if (near(it, f, 20, 10)) { I.A = 1; return } }
    if (!think && !f.c.bow && !(wait2 && ad > 60) && ad < 56 && Math.abs(dz) < 12 && ((dx > 0) === (f.face > 0) || (f.face = Math.sign(dx) || 1)) && !it) { if (S.R() < (f.c.foe ? .04 + .04 * A.lvl : .3 + .1 * A.lvl)) { I.A = 1; A.cd = f.c.foe ? Math.max(6, 26 - A.lvl * 5) : Math.max(2, 12 - A.lvl * 2) } return }
    if (f.c.bow && Math.abs(dz) < 12 && ad > 100 && !think) { f.face = Math.sign(dx); I.sk = 0; A.cd = 75 - A.lvl * 8; return }
    const mx = gx - f.x, mz = gz - f.z; if (Math.abs(mx) > 8) { I.l = mx < 0; I.r = mx > 0 } if (Math.abs(mz) > 4) { I.u = mz < 0; I.d = mz > 0 } if (Math.abs(mx) < 30 && !it) f.face = Math.sign(dx) || f.face;
    if (Math.abs(mx) > 140 && !f.c.foe) { I.run = I.runH = 1 }
  }
  // ---------- 一格 ----------
  function step(S) {
    S.ev.length = 0; if (S.over) return; S.fr++; for (const f of S.f) { f.ox = f.x; f.oy = f.y; f.oz = f.z; if (f.fl > 0) f.fl-- }
    for (const f of S.f) { if (f.ai) ai(S, f); act(S, f); if (f.input) { const I = f.input; I.A = I.J = I.D = 0; I.pl = I.pr = I.pu = I.pd = 0;
      if (!f.ai && I.sk >= 0 && f.st !== 'sk' && (I.skT = (I.skT || 0) + 1) < 12) continue; // 玩家出拳途中按招式：留 0.4 秒，收拳就放
      I.sk = -1; I.skT = 0 } }
    // 玩家和敵人站太近會互相推開，人不會疊在一起
    const M = S.me; if (!M.ai && !busy(M) || M.st === 'atk' && !M.ai) for (const o of S.f) { const d = o.x - M.x; if (o === M || o.dead || !['stand', 'walk', 'hurt'].includes(o.st) || Math.abs(d) > 36 || Math.abs(o.z - M.z) > 14) continue; o.x = Math.max(S.x0 + 16, Math.min(S.x0 + VIEW * (S.go ? 2 : 1) - 16, o.x + (d >= 0 ? 2 : -2))) }
    // 飛行物
    for (let i = S.pj.length - 1; i >= 0; i--) { const p = S.pj[i]; if (p.delay > 0) { p.delay--; continue } p.x += p.vx; if (p.vz) p.z = Math.max(0, Math.min(DEPTH, p.z + p.vz)); let done = --p.life <= 0;
      if (!done) for (const o of S.f) { if (o.team === p.team || o.dead || o.hp <= 0 && down(o) || p.hit && p.hit.has(o.id)) continue; if (Math.abs(o.x - p.x) < 24 && Math.abs(o.z - p.z) < 14 && (p.low ? o.y > -30 : o.y > p.y - 40)) { if (hit(S, p.own, o, Object.assign({ juggle: 0 }, p.h, { fx: p.fx }), Math.sign(p.vx) || (o.x > p.own.x ? 1 : -1))) { if (p.low) { (p.hit = p.hit || new Set()).add(o.id) } else { done = true; break } } } }
      if (done || Math.abs(p.x - S.x0 - VIEW / 2) > VIEW * 1.5) { if (p.item) S.items.push({ k: p.item, x: p.x, z: p.z, y: -30, vy: 0 }); S.pj.splice(i, 1) } }
    for (const q of S.items) if (q.y < 0) { q.vy += GRAV; q.y = Math.min(0, q.y + q.vy) }
    S.f = S.f.filter(f => !f.dead || f === S.me);
    // 勝負
    const me = S.me; if (me.dead || me.hp <= 0 && me.st === 'lie' && me.t > 40) { S.over = 1; S.win = 0; S.ev.push({ k: 'over' }); return }
    const left = S.f.filter(f => f.team !== 0 && !f.dead && f.hp > 0);
    if (S.mode === 'vs') { if (!left.length) { S.over = 1; S.win = 1; S.ev.push({ k: 'over', win: 1 }) } return }
    if (!left.length && !S.go) { S.go = true; S.score += 100 * S.stage; S.ev.push({ k: 'clear', boss: S.wave === S.waves }); S.boss = null }
    if (S.go && me.x > S.x0 + VIEW + 120) { S.x0 += VIEW; nextWave(S) }
  }
  const press = (f, k, on) => { const I = f.input; if (k === 'l' || k === 'r' || k === 'u' || k === 'd') { if (on && !I[k]) I['p' + k] = 1; I[k] = on ? 1 : 0 } else if (k === 'A' || k === 'J' || k === 'D') { const h = k === 'A' ? 'aH' : k === 'J' ? 'jH' : 'dH'; if (on && !I[h]) I[k] = 1; I[h] = on ? 1 : 0 } };
  G.BR = { FPS, DEPTH, VIEW, CH, HEROES, ATK, newGame, step, press, cast, hit, fighter, IN0, combo, foes, down };
})(typeof window !== 'undefined' ? window : globalThis);
