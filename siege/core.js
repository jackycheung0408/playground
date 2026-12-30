/* 夜市攤位攻城戰（siege）：物理、城堡、砲彈、電腦。瀏覽器 window.SG／node require 共用。
 * 世界座標：寬 1200、高 700，y 往下；地面 GY=620；中間有一座帆布小丘。side 0＝玩家（左），1＝電腦（右）。 */
(function (root) {
  'use strict';
  const W = 1200, H = 700, GY = 620, CELL = 28, G = 520, VMAX = 860, DT = 1 / 120;
  // 材質：耐久、對各砲彈的抗性倍率
  const MAT = {
    c: { n: '紙箱', hp: 35, mul: { egg: 1.2, bomb: 1.35, pearl: 1.2, pot: 1 } },
    w: { n: '木箱', hp: 80, mul: { egg: 1, bomb: 1, pearl: 1, pot: 1 } },
    i: { n: '鐵皮', hp: 160, mul: { egg: .55, bomb: .6, pearl: .45, pot: 1.15 } },
    b: { n: '木樑', hp: 70, mul: { egg: 1, bomb: 1.1, pearl: 1, pot: 1.1 } },
    K: { n: '攤販老闆', hp: 100, mul: { egg: 1, bomb: 1, pearl: 1, pot: 1 } },
  };
  const AMMO = {
    egg: { n: '雞蛋糕', d: '基本彈，用不完', dmg: 55, r: 7 },
    bomb: { n: '臭豆腐彈', d: '碰到就爆，炸一圈', dmg: 105, R: 82, r: 8 },
    pearl: { n: '珍珠散彈', d: '飛到最高點分成三顆', dmg: 34, r: 5 },
    pot: { n: '鑄鐵鍋', d: '超重，打穿兩層', dmg: 120, r: 9, pierce: 2 },
  };
  const ORDER = ['egg', 'bomb', 'pearl', 'pot'];
  // 城堡藍圖（下到上；玩家方向：右邊是前排）。K＝老闆、b 連著的是一根樑
  const TPL = [
    ['wccKccw', 'wbbbbbw', 'c.c.c.c', 'bbbbbbb', '.c...c.'],
    ['wwcKcww', 'w.bbb.w', 'w.c.c.w', 'bbbbbbb', '..c.c..'],
    ['cwwKwwc', 'cbbbbbc', 'c.w.w.c', 'c.bbb.c', '..c.c..'],
    ['ccwKwcc', 'bbbbbbb', 'w.c.c.w', 'w.c.c.w', 'bbbbbbb', '.c.c.c.'],
  ];
  const EXTRA = ['c.c.c.c', 'bbbbbbb'];

  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 } }
  function hashStr(t) { let h = 2166136261; for (const ch of t) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 }
  function ty(x) { const d = Math.abs(x - W / 2); return d < 170 ? GY - 120 * (0.5 + 0.5 * Math.cos(Math.PI * d / 170)) : GY }
  const LAUNCH = [{ x: 345, y: GY - 46 }, { x: W - 345, y: GY - 46 }];

  // 蓋城堡：lvl 越高紙箱換木箱、木箱換鐵皮、多加層；opts.armor 前排換鐵皮、opts.helmet 老闆加血
  function buildCastle(side, tplIdx, lvl, r, opts = {}) {
    let rows = TPL[tplIdx % TPL.length].slice();
    const extra = lvl >= 8 ? 2 : lvl >= 4 ? 1 : 0;
    for (let k = 0; k < extra; k++) rows.splice(rows.length - 1, 0, EXTRA[k % 2]);
    const up = side === 1 ? Math.min(0.55, lvl * 0.045) : 0;
    const out = [], x0 = side === 0 ? 90 : W - 90 - 7 * CELL, top = new Array(7).fill(GY);
    // 一欄一欄往上疊：每塊放在它底下各欄最高的那層上面
    const place = (c0, n, h) => { let y = GY; for (let c = c0; c < c0 + n; c++) y = Math.min(y, top[c]); y -= h; for (let c = c0; c < c0 + n; c++) top[c] = y; return y };
    rows.forEach(row => {
      if (side === 1) row = row.split('').reverse().join('');
      for (let ci = 0; ci < row.length; ci++) {
        let m = row[ci]; if (m === '.') continue;
        if (m === 'b') {
          let n = 1; while (row[ci + n] === 'b') n++;
          const hp = Math.round(MAT.b.hp * (1 + (side === 1 ? lvl * 0.06 : 0)));
          out.push(mk(side, 'b', x0 + ci * CELL, place(ci, n, CELL / 2), n * CELL, CELL / 2, hp)); ci += n - 1; continue;
        }
        if (m === 'K') {
          const hp = MAT.K.hp + (side === 1 ? lvl * 8 : (opts.helmet || 0) * 30);
          out.push(mk(side, 'K', x0 + ci * CELL + 3, place(ci, 1, CELL - 2), CELL - 6, CELL - 2, hp)); continue;
        }
        if (side === 1 && r() < up) m = m === 'c' ? 'w' : 'i';
        const front = side === 0 ? ci >= 7 - (opts.armor || 0) : ci < (opts.armor || 0);
        if (front && m !== 'i') m = 'i';
        out.push(mk(side, m, x0 + ci * CELL, place(ci, 1, CELL), CELL, CELL, MAT[m].hp));
      }
    });
    return out;
  }
  let UID = 1;
  function mk(side, m, x, y, w, h, hp) { return { id: UID++, side, m, x, y, w, h, hp, max: hp, vy: 0, dead: false } }

  /* 一場對戰。opts: { lvl, seed, tpl, player:{helmet,armor}, windMax } */
  function newMatch(opts = {}) {
    const r = rng(opts.seed || 1), lvl = opts.lvl || 0;
    const S = {
      lvl, r, blocks: [], proj: [], ev: [], turn: 0, round: 1, wind: 0, windA: 0,
      windMax: opts.windMax != null ? opts.windMax : Math.min(1, 0.3 + lvl * 0.07), winner: -1, wake: true, t: 0,
    };
    S.blocks = buildCastle(0, 0, 0, r, opts.player || {}).concat(buildCastle(1, opts.tpl != null ? opts.tpl : Math.floor(r() * TPL.length), lvl, r));
    newWind(S);
    return S;
  }
  function newWind(S) { S.wind = Math.round((S.r() * 2 - 1) * S.windMax * 10) / 10; S.windA = S.wind * 90 }
  const king = (S, side) => S.blocks.find(b => b.m === 'K' && b.side === side);
  function clone(S) { return Object.assign({}, S, { blocks: S.blocks.map(b => Object.assign({}, b)), proj: S.proj.map(p => Object.assign({}, p)), ev: [] }) }

  function fire(S, side, ammo, ang, pow) {
    const L = LAUNCH[side], v = Math.max(0.1, Math.min(1, pow)) * VMAX, a = ang * Math.PI / 180, dir = side === 0 ? 1 : -1;
    const A = AMMO[ammo];
    S.proj.push({ x: L.x, y: L.y, vx: dir * Math.cos(a) * v, vy: -Math.sin(a) * v, t: ammo, side, r: A.r, pierce: A.pierce || 0, split: ammo !== 'pearl', age: 0, hit: [] });
    S.ev.push({ k: 'fire', side, t: ammo });
  }

  function circRect(x, y, r, b) { const cx = Math.max(b.x, Math.min(x, b.x + b.w)), cy = Math.max(b.y, Math.min(y, b.y + b.h)); return (x - cx) ** 2 + (y - cy) ** 2 <= r * r }
  function distRect(x, y, b) { const cx = Math.max(b.x, Math.min(x, b.x + b.w)), cy = Math.max(b.y, Math.min(y, b.y + b.h)); return Math.hypot(x - cx, y - cy) }

  function damage(S, b, d, src) {
    if (b.dead || d <= 0) return;
    b.hp -= d; S.ev.push({ k: 'hit', x: b.x + b.w / 2, y: b.y + b.h / 2, d: Math.round(d), m: b.m, side: b.side, src });
    if (b.hp <= 0) { b.hp = 0; b.dead = true; S.wake = true; S.ev.push({ k: 'break', x: b.x, y: b.y, w: b.w, h: b.h, m: b.m, side: b.side }) }
  }
  function explode(S, x, y) {
    const A = AMMO.bomb; S.ev.push({ k: 'boom', x, y, R: A.R });
    for (const b of S.blocks) { if (b.dead) continue; const d = distRect(x, y, b); if (d < A.R) damage(S, b, A.dmg * (1 - 0.7 * d / A.R) * MAT[b.m].mul.bomb, 'bomb') }
  }

  function stepProj(S, p, dt) {
    p.age += dt; p.vy += G * dt; p.vx += S.windA * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (!p.split && p.vy > 0) { // 珍珠到最高點分三顆
      p.split = true; p.dead = true;
      for (const k of [-1, 0, 1]) S.proj.push(Object.assign({}, p, { vx: p.vx * (1 + k * 0.16), vy: k * 70, dead: false, hit: [] }));
      S.ev.push({ k: 'split', x: p.x, y: p.y }); return;
    }
    if (p.x < -150 || p.x > W + 150 || p.y > H + 50) { p.dead = true; return }
    if (p.y + p.r >= ty(p.x)) { p.dead = true; if (p.t === 'bomb') explode(S, p.x, Math.min(p.y, ty(p.x))); else S.ev.push({ k: 'thud', x: p.x, y: ty(p.x), t: p.t }); return }
    for (const b of S.blocks) {
      if (b.dead || p.hit.includes(b.id) || !circRect(p.x, p.y, p.r, b)) continue;
      if (p.t === 'bomb') { p.dead = true; explode(S, p.x, p.y); return }
      const A = AMMO[p.t], sp = Math.hypot(p.vx, p.vy) / VMAX;
      damage(S, b, A.dmg * (0.55 + 0.45 * Math.min(1, sp * 1.3)) * MAT[b.m].mul[p.t], p.t);
      p.hit.push(b.id);
      if (p.t === 'pot' && b.dead && p.pierce > 0) { p.pierce--; p.vx *= 0.62; p.vy *= 0.62; continue }
      p.dead = true; return;
    }
  }

  function supported(S, b) {
    if (b.y + b.h >= GY - 0.5) return true;
    for (const o of S.blocks) {
      if (o === b || o.dead || o.vy !== 0) continue;
      if (Math.abs(o.y - (b.y + b.h)) < 0.6 && Math.min(o.x + o.w, b.x + b.w) - Math.max(o.x, b.x) > 4) return true;
    }
    return false;
  }
  function stepBlocks(S, dt) {
    let moving = false;
    if (!S.wake) return false;
    const list = S.blocks.filter(b => !b.dead).sort((a, b) => (b.y + b.h) - (a.y + a.h));
    for (const b of list) {
      if (b.dead) continue;
      if (b.vy === 0 && supported(S, b)) continue;
      moving = true;
      b.vy += G * dt; const ny = b.y + b.vy * dt;
      let surf = GY, on = null;
      for (const o of S.blocks) {
        if (o === b || o.dead) continue;
        if (Math.min(o.x + o.w, b.x + b.w) - Math.max(o.x, b.x) <= 4) continue;
        if (o.y >= b.y + b.h - 0.6 && o.y < surf) { surf = o.y; on = o }
      }
      if (ny + b.h >= surf) {
        const v = b.vy; b.y = surf - b.h; b.vy = 0;
        if (v > 180) {
          S.ev.push({ k: 'land', x: b.x + b.w / 2, y: surf, v });
          const hard = (v - 180) * 0.22;
          if (b.m === 'K') damage(S, b, (v - 180) * 0.3, 'fall');
          else damage(S, b, hard * (b.m === 'i' ? 0.4 : 1), 'fall');
          if (on) damage(S, on, on.m === 'K' ? 8 + v * 0.045 : hard * 0.7 * (on.m === 'i' ? 0.4 : 1), 'fall');
        }
      } else b.y = ny;
    }
    if (!moving) S.wake = false;
    return moving;
  }

  function step(S, dt = DT) {
    S.t += dt;
    for (const p of S.proj) if (!p.dead) stepProj(S, p, dt);
    S.proj = S.proj.filter(p => !p.dead);
    stepBlocks(S, dt);
    for (const s of [0, 1]) { const k = king(S, s); if ((!k || k.dead) && S.winner < 0) S.winner = 1 - s }
  }
  const busy = S => S.proj.length > 0 || S.wake;

  // 結束一回合：換人、換風；20 回合沒分出來比老闆剩血比例，要比對方多才算贏，一樣多＝平手（winner 2）
  function endTurn(S) {
    if (S.winner >= 0) return;
    S.turn = 1 - S.turn; if (S.turn === 0) S.round++;
    if (S.round > 20) { const a = king(S, 0), b = king(S, 1); const d = a.hp / a.max - b.hp / b.max; S.winner = Math.abs(d) < 1e-6 ? 2 : d > 0 ? 0 : 1; S.round = 20; S.timeout = true; return }
    newWind(S);
  }
  // 跑到停（測試、電腦試射用）
  function settle(S, maxT = 10) { let t = 0; while (busy(S) && t < maxT) { step(S); t += DT } return S }

  // 軌跡（不撞方塊，畫虛線用）
  function path(side, ang, pow, windA, tMax = 4, dt = 1 / 60) {
    const L = LAUNCH[side], v = pow * VMAX, a = ang * Math.PI / 180, dir = side === 0 ? 1 : -1;
    let x = L.x, y = L.y, vx = dir * Math.cos(a) * v, vy = -Math.sin(a) * v; const pts = [[x, y]];
    for (let t = 0; t < tMax; t += dt) { vy += G * dt; vx += windA * dt; x += vx * dt; y += vy * dt; pts.push([x, y]); if (y >= ty(x) || x < -150 || x > W + 150) break }
    return pts;
  }
  // 快速試射：撞到的第一個點（方塊不動）
  function probe(S, side, ang, pow, windA) {
    const L = LAUNCH[side], v = pow * VMAX, a = ang * Math.PI / 180, dir = side === 0 ? 1 : -1, dt = 1 / 60;
    let x = L.x, y = L.y, vx = dir * Math.cos(a) * v, vy = -Math.sin(a) * v;
    const live = S.blocks.filter(b => !b.dead);
    for (let t = 0; t < 6; t += dt) {
      vy += G * dt; vx += windA * dt; x += vx * dt; y += vy * dt;
      if (x < -150 || x > W + 150) return null;
      if (y >= ty(x)) return { x, y: ty(x), b: null };
      if (y > GY - 300) for (const b of live) if (circRect(x, y, 6, b)) return { x, y, b };
    }
    return null;
  }

  /* 電腦等級 lvl（0 起）。inv＝電腦剩的特殊彈。回傳 { ammo, ang, pow } */
  const AI = lvl => ({
    noiseA: Math.max(1.1, 3.6 - lvl * 0.25), noiseP: Math.max(0.014, 0.035 - lvl * 0.002),
    aware: Math.min(1, 0.45 + lvl * 0.07), smart: lvl >= 2, cands: lvl >= 6 ? 6 : 4,
  });
  function gauss(r) { return (r() + r() + r() - 1.5) / 0.5 }
  function aiChoose(S, side, lvl, inv, r = Math.random) {
    const P = AI(lvl), tgt = 1 - side, K = king(S, tgt);
    const kx = K.x + K.w / 2, ky = K.y + K.h / 2, wa = S.windA * P.aware;
    const cand = [];
    for (let ang = 12; ang <= 80; ang += 2) for (let pow = 0.34; pow <= 1.001; pow += 0.022) {
      const h = probe(S, side, ang, pow, wa); if (!h) continue;
      let d = Math.hypot(h.x - kx, h.y - ky);
      if (h.b && h.b.side === side) d += 800; if (h.b && h.b.m === 'K' && h.b.side === tgt) d -= 60;
      cand.push({ ang, pow, d });
    }
    cand.sort((a, b) => a.d - b.d);
    const top = [];
    for (const c of cand) { if (top.every(o => Math.abs(o.ang - c.ang) > 5)) top.push(c); if (top.length >= P.cands) break }
    if (!top.length) top.push({ ang: 45, pow: 0.8 });
    const types = ['egg'].concat(P.smart ? ORDER.slice(1).filter(t => (inv[t] || 0) > 0) : []);
    const cost = { egg: 0, bomb: 22, pearl: 12, pot: 26 };
    let best = null;
    for (const c of top) for (const t of types) {
      const T = clone(S); T.windA = wa; const k0 = king(T, tgt).hp;
      let blk0 = 0; for (const b of T.blocks) if (b.side === tgt && !b.dead) blk0 += b.hp;
      fire(T, side, t, c.ang, c.pow); settle(T, 6);
      const k1 = king(T, tgt); let blk1 = 0; for (const b of T.blocks) if (b.side === tgt && !b.dead) blk1 += b.hp;
      let own = 0; for (const b of T.blocks) if (b.side === side && b.hp < b.max) own += 1;
      const v = (k1.dead ? 1000 : 0) + (k0 - k1.hp) * 3 + (blk0 - blk1) * 0.25 - own * 30 - cost[t] - c.d * 0.05;
      if (!best || v > best.v) best = { v, ammo: t, ang: c.ang, pow: c.pow };
    }
    // 低等級偶爾亂用特殊彈
    if (!P.smart && (inv.bomb || 0) > 0 && r() < 0.25) best.ammo = 'bomb';
    return { ammo: best.ammo, ang: Math.max(5, Math.min(85, best.ang + gauss(r) * P.noiseA)), pow: Math.max(0.2, Math.min(1, best.pow * (1 + gauss(r) * P.noiseP))) };
  }
  // 電腦每場帶的特殊彈
  const aiInv = lvl => ({ bomb: Math.min(4, 1 + Math.floor(lvl / 3)), pearl: Math.min(3, Math.floor(lvl / 2)), pot: Math.min(3, Math.floor(lvl / 4)) });

  // 無盡：過關獎勵（三選一）
  const UPS = [
    { id: 'bomb', n: '+2 臭豆腐彈', f: u => { u.ammo.bomb += 2 } },
    { id: 'pearl', n: '+2 珍珠散彈', f: u => { u.ammo.pearl += 2 } },
    { id: 'pot', n: '+1 鑄鐵鍋', f: u => { u.ammo.pot += 1 } },
    { id: 'armor', n: '前排換鐵皮', max: 2, f: u => { u.armor = (u.armor || 0) + 1 } },
    { id: 'helmet', n: '老闆戴安全帽 +30 血', max: 3, f: u => { u.helmet = (u.helmet || 0) + 1 } },
    { id: 'scope', n: '瞄準虛線變長', max: 2, f: u => { u.scope = (u.scope || 0) + 1 } },
  ];
  const newRun = () => ({ lvl: 0, streak: 0, ammo: { bomb: 2, pearl: 2, pot: 1 }, armor: 0, helmet: 0, scope: 0 });
  function upOptions(run, r) {
    const ok = UPS.filter(u => !u.max || (run[u.id] || 0) < u.max), out = [];
    while (out.length < 3 && ok.length) out.push(ok.splice(Math.floor(r() * ok.length), 1)[0]);
    return out;
  }
  const dailySeed = d => hashStr('siege' + d);

  const SG = { W, H, GY, CELL, G, VMAX, DT, MAT, AMMO, ORDER, TPL, LAUNCH, rng, ty, buildCastle, newMatch, newWind, king, clone, fire, step, busy, endTurn, settle, path, probe, aiChoose, AI, aiInv, UPS, newRun, upOptions, dailySeed, hashStr };
  if (typeof module === 'object' && module.exports) module.exports = SG; else root.SG = SG;
})(typeof window !== 'undefined' ? window : globalThis);
