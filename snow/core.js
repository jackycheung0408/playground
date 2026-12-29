/* 雪地大亂戰：規則（不碰畫面、可重現）。世界是 S×S 的正方雪地，左上是敵方（綠）、右下是我方（紅）。對照原作見 _dev/parity.md */
(function (root) {
  'use strict';
  const S = 760, HP = 3, WALK = 150, CH = 1.1, KR = 20, BV = 560, STUN = .45;
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
  // 兩座 C 形雪堡（擋低飛的雪球）：中心、半徑
  const FORTS = [{ x: S * .36, y: S * .3, r: 66 }, { x: S * .68, y: S * .66, r: 66 }];
  const mine = k => k.x + k.y > S * 1.08, theirs = k => k.x + k.y < S * .9;
  const kid = (team, x, y) => ({ team, x, y, tx: x, ty: y, hp: HP, down: false, stun: 0, ch: 0, ax: 0, ay: 0, cd: 0, face: team ? 1 : -1, hit: 0 });
  function level(s) {
    s.lv++; s.balls = []; const n = Math.min(14, 2 + s.lv), R = s.R; s.kids = s.kids.filter(k => k.team === 1);
    [[S * .8, S * .9], [S * .62, S * .93], [S * .9, S * .7]].forEach((p, i) => { const k = s.kids[i] || (s.kids[i] = kid(1, 0, 0)); Object.assign(k, kid(1, p[0], p[1])) });
    for (let i = 0; i < n; i++) { let x, y; do { x = 40 + R() * S * .62; y = 40 + R() * S * .5 } while (x + y > S * .82); const k = kid(0, x, y); k.cd = 1.4 + R() * 2; s.kids.push(k) }
    s.sel = s.kids.find(k => k.team === 1); s.pause = 1.2; s.ev.push({ k: 'level', lv: s.lv });
  }
  function newGame(o = {}) { const s = { R: rng(o.seed || 1), lv: o.lv ? o.lv - 1 : 0, kids: [], balls: [], sel: null, score: 0, t: 0, pause: 0, over: false, ev: [] }; level(s); return s }
  const alive = (s, t) => s.kids.filter(k => k.team === t && !k.down);
  const clampZone = k => { const lim = k.team ? S * 1.08 : S * .9; k.x = Math.max(20, Math.min(S - 20, k.x)); k.y = Math.max(30, Math.min(S - 12, k.y)); const d = (k.x + k.y - lim) / 2; if (k.team ? d < 0 : d > 0) { k.x -= d; k.y -= d } };
  // 丟：力道 0~1 → 落地距離 110~720
  function throwBall(s, k, ax, ay, p) {
    const dx = ax - k.x, dy = ay - k.y, L = Math.hypot(dx, dy) || 1, d = 110 + p * 610;
    s.balls.push({ x: k.x, y: k.y - 2, z: 30, ux: dx / L, uy: dy / L, d, go: 0, team: k.team, from: k }); k.cd = k.team ? .25 : 0; k.face = dx < 0 ? -1 : 1; s.ev.push({ k: 'throw', team: k.team });
  }
  // 玩家操作
  const at = (s, x, y) => alive(s, 1).find(k => Math.hypot(k.x - x, k.y - 30 - y) < 50);
  function grab(s, k) { if (k && !k.down) { s.sel = k; k.ch = 0 } }
  function walkTo(s, x, y) { const k = s.sel; if (!k || k.down) return; k.tx = x; k.ty = y }
  function charge(s, x, y) { const k = s.sel; if (!k || k.down || k.stun > 0) return false; if (k.ch <= 0) k.ch = .001; k.ax = x; k.ay = y; k.tx = k.x; k.ty = k.y; return true }
  function release(s) { const k = s.sel; if (!k || k.ch <= 0) return; const p = Math.min(1, k.ch / CH); k.ch = 0; if (!k.down && k.stun <= 0) throwBall(s, k, k.ax, k.ay, p) }
  const pow = k => k.ch > 0 ? Math.min(1, k.ch / CH) : 0;
  // 敵人：難度隨關數上升（丟得快、準、會閃）
  function ai(s, k, dt) {
    const lv = s.lv, R = s.R, me = alive(s, 1); if (!me.length) return;
    if (Math.hypot(k.tx - k.x, k.ty - k.y) < 4 && R() < dt * .7) { k.tx = k.x + (R() - .5) * 160; k.ty = k.y + (R() - .5) * 120 }
    if (lv >= 3) for (const b of s.balls) { if (b.team !== 1 || b.go > b.d) continue; const ex = b.x + b.ux * 120, ey = b.y + b.uy * 120; if (Math.hypot(ex - k.x, ey - k.y) < 40 && R() < dt * Math.min(5, (lv - 2) * .9)) { k.tx = k.x - b.uy * 60; k.ty = k.y + b.ux * 60 } }
    if (k.ch > 0) { k.ch += dt; if (k.ch >= k.want) { const t = k.tgt.down ? me[0] : k.tgt, err = Math.max(16, 140 - lv * 15), d = Math.hypot(t.x - k.x, t.y - k.y) + (R() - .5) * err * 1.4, side = (R() - .5) * err; const ux = t.x - k.x, uy = t.y - k.y, L = Math.hypot(ux, uy) || 1; throwBall(s, k, t.x - uy / L * side, t.y + ux / L * side, Math.max(0, Math.min(1, (d - 110) / 610))); k.ch = 0; k.cd = Math.max(1, 4.6 - lv * .35) + R() * 2 } return }
    if ((k.cd -= dt) <= 0) { k.tgt = me[R() * me.length | 0]; k.ch = .001; k.want = .5 + R() * .5; k.tx = k.x; k.ty = k.y }
  }
  function step(s, dt) {
    if (s.over) return; s.t += dt; if (s.pause > 0) { s.pause -= dt; return }
    for (const k of s.kids) {
      if (k.hit > 0) k.hit -= dt; if (k.down) continue; if (k.stun > 0) { k.stun -= dt; if (k.ch > 0 && k.team) k.ch = 0; continue }
      if (k.team === 0) ai(s, k, dt); else if (k.ch > 0) k.ch += dt;
      const dx = k.tx - k.x, dy = k.ty - k.y, L = Math.hypot(dx, dy), v = WALK * (k.team ? 1 : .55 + Math.min(.6, s.lv * .05)) * dt;
      if (L > 1 && k.ch <= 0) { const m = Math.min(L, v); k.x += dx / L * m; k.y += dy / L * m; if (Math.abs(dx) > 2) k.face = dx < 0 ? -1 : 1 } clampZone(k); if (k.ch <= 0 && L > 1 && Math.hypot(k.tx - k.x, k.ty - k.y) >= L - .01) { k.tx = k.x; k.ty = k.y }
    }
    for (const b of s.balls) {
      const n = Math.ceil(BV * dt / 8); for (let i = 0; i < n && !b.dead; i++) {
        const st = BV * dt / n; b.go += st; b.x += b.ux * st; b.y += b.uy * st; const u = b.go / b.d; b.z = 30 * (1 - u) + b.d * u * (1 - u);
        if (u >= 1) { b.dead = 1; s.ev.push({ k: 'splat', x: b.x, y: b.y }); break }
        for (const f of FORTS) if (b.z < 26 && Math.hypot(b.x - f.x, (b.y - f.y) * 1.6) < f.r) { b.dead = 1; s.ev.push({ k: 'fort', x: b.x, y: b.y }); break } if (b.dead) break;
        if (b.z < 42) for (const k of s.kids) { if (k.down || k.team === b.team || Math.hypot(k.x - b.x, k.y - b.y) > KR) continue; b.dead = 1; k.hp--; k.hit = .35; k.stun = STUN; k.ch = 0; s.ev.push({ k: 'hit', x: k.x, y: k.y, team: k.team }); if (k.hp <= 0) { k.down = true; s.ev.push({ k: 'down', team: k.team }); if (k.team === 0) s.score++ } break }
      }
    }
    s.balls = s.balls.filter(b => !b.dead);
    if (s.sel && s.sel.down) s.sel = alive(s, 1)[0] || null;
    if (!alive(s, 1).length) { s.over = true; s.ev.push({ k: 'over' }) } else if (!alive(s, 0).length && !s.balls.some(b => b.team === 0)) { s.ev.push({ k: 'clear', lv: s.lv }); level(s) }
  }
  root.SC = { S, HP, CH, FORTS, newGame, step, grab, walkTo, charge, release, pow, at, alive, mine, theirs };
})(typeof window === 'undefined' ? globalThis : window);
