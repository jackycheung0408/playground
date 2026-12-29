/* 海底大胃王：規則（不碰畫面、可重現）。世界大小跟畫面一樣（px），魚左右游。對照原作見 _dev/parity.md */
(function (root) {
  'use strict';
  const PR = [18, 28, 42], FR = [11, 21, 34, 58], PTS = [10, 20, 40], GW = [1, 2, 3], SPD = 280, DASH = .38, DCD = 1.6, CHAIN = 2.2, LIVES = 3;
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
  const goal = lv => 14 + lv * 8;           // 成長條滿＝過關（吃魚累積的成長點）
  const mark = lv => [Math.round(goal(lv) * .3), Math.round(goal(lv) * .65)]; // 兩個紅三角：長大
  function level(s) {
    s.lv++; s.g = 0; s.tier = 0; s.fish = []; s.haz = []; s.clear = 0; s.spawnT = 0; s.hazT = 4;
    Object.assign(s.p, { x: s.w / 2, y: s.h * .45, vx: 0, vy: 0, tx: s.w / 2, ty: s.h * .45, inv: 2, stun: 0, dash: 0, dcd: 0 });
    for (let i = 0; i < 6; i++) spawn(s, true); s.ev.push({ k: 'level', lv: s.lv });
  }
  function newGame(o = {}) { const s = { R: rng(o.seed || 1), w: o.w || 1000, h: o.h || 600, top: o.top || 0, lv: (o.lv || 1) - 1, p: { face: 1 }, lives: LIVES, score: 0, mult: 1, chain: 0, chainT: 0, eaten: 0, best: 0, t: 0, over: false, ev: [] }; level(s); return s }
  function resize(s, w, h, top) { s.w = w; s.h = h; s.top = top || 0 }
  // 出魚：等級越高大魚越多；第 2 關起有一定吃不下的大鯊
  function spawn(s, inside) {
    const R = s.R, lv = s.lv, wt = [8, 1 + Math.min(4, lv * .5), lv < 2 ? 0 : Math.min(3, lv * .35 - .3), lv >= 3 ? .2 + Math.min(.5, lv * .05) : 0];
    let u = R() * wt.reduce((a, b) => a + b), k = 0; while (k < 3 && (u -= wt[k]) > 0) k++;
    const dir = R() < .5 ? 1 : -1, r = FR[k], y = s.top + r + 10 + R() * (s.h - s.top - r * 2 - 20);
    s.fish.push({ k, r, x: inside ? R() * s.w : (dir > 0 ? -r * 2 : s.w + r * 2), y, vx: dir * (k === 3 ? 70 : 45 + R() * 50 + k * 8), ph: R() * 6, chase: 0, dead: 0 });
  }
  function hazard(s) {
    const R = s.R, jelly = s.lv < 5 || R() < .6;
    s.haz.push({ k: jelly ? 'jelly' : 'mine', x: 40 + R() * (s.w - 80), y: jelly ? s.h + 30 : s.top - 30, vy: jelly ? -(28 + R() * 20) : 34 + R() * 16, r: jelly ? 16 : 14, ph: R() * 6 });
  }
  function point(s, x, y) { s.p.tx = x; s.p.ty = Math.max(s.top + 10, y) }
  function dash(s) { const p = s.p; if (p.dcd > 0 || p.stun > 0 || s.clear) return false; p.dash = DASH; p.dcd = DCD; s.ev.push({ k: 'dash' }); return true }
  const edible = (s, f) => f.k <= s.tier && f.k < 3;
  function eat(s, f) {
    f.dead = 1; s.eaten++; const was = s.mult; s.chain = Math.min(12, s.chain + 1); s.chainT = CHAIN; s.mult = s.chain >= 12 ? 3 : s.chain >= 6 ? 2 : 1;
    const pts = PTS[f.k] * s.mult; s.score += pts; s.g = Math.min(goal(s.lv), s.g + GW[f.k]); s.ev.push({ k: 'eat', x: f.x, y: f.y, pts, fk: f.k });
    if (s.mult > was) s.ev.push({ k: 'frenzy', m: s.mult });
    const m = mark(s.lv); const nt = s.g >= m[1] ? 2 : s.g >= m[0] ? 1 : 0; if (nt > s.tier) { s.tier = nt; s.ev.push({ k: 'grow', t: nt }) }
    if (s.g >= goal(s.lv)) { s.clear = 2.2; s.score += 200 * s.lv; s.lives = Math.min(5, s.lives + 1); s.ev.push({ k: 'clear', lv: s.lv }) }
  }
  function die(s, why) { const p = s.p; s.lives--; s.chain = 0; s.mult = 1; s.ev.push({ k: 'die', why, x: p.x, y: p.y }); if (s.lives <= 0) { s.over = true; s.ev.push({ k: 'over' }); return } Object.assign(p, { x: s.w / 2, y: s.top + 30, vx: 0, vy: 0, tx: s.w / 2, ty: s.h * .4, inv: 3, stun: 0, dash: 0 }); for (const f of s.fish) if (f.k > s.tier) f.chase = -2 }
  function step(s, dt) {
    if (s.over) return; s.t += dt; const p = s.p, R = s.R, pr = PR[s.tier];
    if (s.clear) { if ((s.clear -= dt) <= 0) level(s); return }
    // 自己的魚：往手指游，衝刺時加倍，被水母電到會慢
    p.inv = Math.max(0, p.inv - dt); p.stun = Math.max(0, p.stun - dt); p.dash = Math.max(0, p.dash - dt); p.dcd = Math.max(0, p.dcd - dt);
    const dx = p.tx - p.x, dy = p.ty - p.y, L = Math.hypot(dx, dy), top = SPD * (p.dash > 0 ? 2.2 : 1) * (p.stun > 0 ? .3 : 1), want = Math.min(top, L * 5);
    const k = Math.min(1, dt * 7); p.vx += ((L ? dx / L * want : 0) - p.vx) * k; p.vy += ((L ? dy / L * want : 0) - p.vy) * k;
    p.x = Math.max(pr, Math.min(s.w - pr, p.x + p.vx * dt)); p.y = Math.max(s.top + pr * .6, Math.min(s.h - pr * .6, p.y + p.vy * dt)); if (Math.abs(p.vx) > 8) p.face = p.vx > 0 ? 1 : -1;
    if (s.chainT > 0 && (s.chainT -= dt) <= 0) { s.chain = Math.max(0, s.chain - 3); s.mult = s.chain >= 12 ? 3 : s.chain >= 6 ? 2 : 1; s.chainT = s.chain ? CHAIN * .6 : 0 }
    // 出魚、出障礙
    const cap = 9 + Math.min(7, s.lv); if ((s.spawnT -= dt) <= 0 && s.fish.length < cap) { spawn(s); s.spawnT = .5 + R() * .7 }
    if (s.lv >= 3 && (s.hazT -= dt) <= 0) { hazard(s); s.hazT = Math.max(3, 9 - s.lv * .6) + R() * 4 }
    for (const f of s.fish) {
      f.ph += dt * 3; const big = !edible(s, f) && (f.k > s.tier); const d = Math.hypot(p.x - f.x, p.y - f.y);
      if (big && d < 90 + f.k * 18 + Math.min(70, s.lv * 9) && p.inv <= 0 && f.chase >= 0) { f.chase = Math.min(1, f.chase + dt) } else f.chase = f.chase < 0 ? f.chase + dt : Math.max(0, f.chase - dt * .5);
      if (!big && d < 90 && p.dash <= 0) f.y += Math.sign(f.y - p.y || 1) * 40 * dt; // 小魚會閃
      if (f.chase > 0) { const sp = (45 + f.k * 10 + Math.min(60, s.lv * 7)) * f.chase; f.x += (p.x - f.x) / (d || 1) * sp * dt; f.y += (p.y - f.y) / (d || 1) * sp * dt; f.vx = Math.sign(p.x - f.x || f.vx) * Math.abs(f.vx) }
      else { f.x += f.vx * dt; f.y += Math.sin(f.ph) * 8 * dt }
      f.y = Math.max(s.top + f.r * .6, Math.min(s.h - f.r * .5, f.y));
      if (f.x < -f.r * 4 || f.x > s.w + f.r * 4) f.dead = 1;
      if (f.dead || d > (edible(s, f) ? pr * .85 + f.r * .75 : pr * .55 + f.r * .6)) continue;
      if (edible(s, f)) eat(s, f); else if (p.inv <= 0) { f.vx = Math.sign(p.x - f.x || 1) * Math.abs(f.vx); s.ev.push({ k: 'chomp', x: p.x, y: p.y }); die(s, '被大魚吃掉了'); if (s.over) return; break }
      if (s.clear) break;
    }
    s.fish = s.fish.filter(f => !f.dead);
    for (const h of s.haz) {
      h.ph += dt * 3; h.y += h.vy * dt; h.x += Math.sin(h.ph * .7) * 10 * dt; if (h.y < s.top - 60 || h.y > s.h + 60) h.dead = 1;
      if (!h.dead && Math.hypot(h.x - p.x, h.y - p.y) < h.r + pr * .7 && p.inv <= 0) {
        if (h.k === 'jelly') { if (p.stun <= 0) { p.stun = 1.4; p.dash = 0; s.chain = 0; s.mult = 1; s.ev.push({ k: 'zap', x: p.x, y: p.y }) } }
        else { h.dead = 1; s.ev.push({ k: 'boom', x: h.x, y: h.y }); die(s, '碰到水雷了'); if (s.over) return }
      }
    }
    s.haz = s.haz.filter(h => !h.dead);
  }
  root.BF = { PR, FR, PTS, LIVES, DCD, goal, mark, newGame, resize, step, point, dash, edible };
})(typeof window === 'undefined' ? globalThis : window);
