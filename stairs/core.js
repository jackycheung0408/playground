/* 下樓梯：規則（不碰畫面、可重現）。世界 360×330（原作場地約 1.1:1），畫面往上捲；y 是畫面座標。 */
(function (root) {
  'use strict';
  const W = 360, H = 330, TOP = 11, PW = 90, PH = 11, HP = 12, RUN = 160, G = 620, VMAX = 230, GAP = 45, KH = 22, PER = 5;
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
  const speed = f => Math.min(130, 72 + f * .32);   // 捲動速度：原作量得地下19階約 80、110階約 105（場地高 330 換算）
  // 種類：n 一般、s 尖刺、b 彈簧、l／r 輸送帶、f 翻板
  function kind(s) { const f = s.made / 5, u = s.R(), k = Math.min(1, f / 100), S = .08 + .2 * k; if (s.made < 4 || s.bad >= 2) return 'n'; if (u < S) return 's'; if (u < S + .1) return 'b'; if (u < S + .22) return s.R() < .5 ? 'l' : 'r'; if (u < S + .22 + .08 + .08 * k) return 'f'; return 'n' }
  function add(s, y, x, k) { if (x == null) { const c = s.lastX + PW / 2; do x = s.R() * (W - PW); while (Math.abs(x + PW / 2 - c) > 150 || Math.abs(x + PW / 2 - c) < 26) } k = k || kind(s); s.bad = k === 's' || k === 'f' ? s.bad + 1 : 0; s.lastX = x; s.made++; s.ps.push({ x, y, k, id: s.made, t: 0 }) }
  function newGame(o = {}) { const s = { R: rng(o.seed || 1), ps: [], made: 0, bad: 0, lastX: W / 2, x: W / 2, y: 0, vx: 0, vy: 0, dir: 1, hp: HP, scroll: 0, floor: 0, on: null, hurt: 0, over: false, why: '', ev: [], t: 0 }; for (let y = 140; y < H + GAP; y += GAP) add(s, y, y === 140 ? W / 2 - PW / 2 : null, y === 140 ? 'n' : null); s.y = 140 - 40; return s }
  // i：-1／0／1。s.y 是腳底
  function step(s, i, dt) {
    s.ev = []; if (s.over) return; s.t += dt; s.hurt = Math.max(0, s.hurt - dt); const v = speed(s.floor), d = v * dt; s.scroll += d;
    const f = Math.floor(s.scroll / (GAP * PER)); if (f > s.floor) { s.floor = f; s.ev.push({ k: 'floor' }) }
    for (const p of s.ps) { p.y -= d; if (p.t > 0) p.t -= dt } s.ps = s.ps.filter(p => p.y > -PH); while (s.ps[s.ps.length - 1].y < H + 8) add(s, s.ps[s.ps.length - 1].y + GAP);
    s.vx = i * RUN; if (i) s.dir = i; if (s.on) { const k = s.on.k; if (k === 'l') s.vx -= 50; if (k === 'r') s.vx += 50 } s.x = Math.max(11, Math.min(W - 11, s.x + s.vx * dt));
    if (s.on) { s.y = s.on.y; if (s.on.gone || s.x < s.on.x - 7 || s.x > s.on.x + PW + 7) { s.on = null; s.vy = 25 } }
    if (!s.on) {
      const y0 = s.y; s.vy = Math.min(VMAX, s.vy + G * dt); s.y += s.vy * dt;
      if (s.vy > 0) for (const p of s.ps) { if (p.gone || y0 > p.y + d + 3 || s.y < p.y || s.x < p.x - 7 || s.x > p.x + PW + 7) continue; s.y = p.y; s.vy = 0; const nw = !p.hit; p.hit = 1;
        if (p.k === 'b') { s.vy = -210; p.t = .25; heal(s, nw); s.ev.push({ k: 'spring' }) } else { s.on = p; if (p.k === 's') { if (nw) hurt(s, 5, '踩到尖刺') } else { heal(s, nw); s.ev.push({ k: p.k === 'f' ? 'flip' : 'land' }) } if (p.k === 'f') p.t = .32 } break }
    }
    if (s.on && s.on.k === 'f' && s.on.t <= 0) { s.on.gone = 1; s.on.t = .4; s.on = null; s.vy = 40 }
    if (s.y - KH < TOP) { if (!s.hurt) { hurt(s, 5, '撞到天花板的尖刺'); s.hurt = .7 } if (s.on) s.on.gone = 1; s.on = null; s.y = TOP + KH + 1; s.vy = 90 }
    if (s.y > H + KH + 4) { s.hp = 0; die(s, '掉下去了') }
  }
  const heal = (s, nw) => { if (nw) s.hp = Math.min(HP, s.hp + 1) }, hurt = (s, n, w) => { s.hp -= n; s.hurt = .45; s.ev.push({ k: 'hurt' }); if (s.hp <= 0) { s.hp = 0; die(s, w) } }, die = (s, w) => { s.over = true; s.why = w; s.ev.push({ k: 'die' }) };
  root.ST = { W, H, TOP, PW, PH, HP, GAP, RUN, KH, PER, speed, newGame, step };
})(typeof window === 'undefined' ? globalThis : window);
