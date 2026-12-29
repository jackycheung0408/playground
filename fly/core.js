/* 撞飛阿飛：規則（不碰畫面、可重現）。x 往右、h 是離地高度，單位 px；40px＝1 公尺。 */
(function (root) {
  'use strict';
  const M = 40, G = 760, MAXV = 2600, UPS = 3;
  // 路人：w＝出現比重、bad＝會變慢
  const KIND = {
    ama: { n: '掃地阿嬤', w: 20 }, bat: { n: '棒球隊員', w: 17 }, tramp: { n: '彈床小妹', w: 18 }, rider: { n: '外送員', w: 11 },
    dog: { n: '黃狗', w: 13, bad: 1 }, nap: { n: '午睡大叔', w: 13, bad: 1 }, sumo: { n: '大力士', w: 0, bad: 2 }
  };
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
  const tri = (t, p) => { const u = (t / p) % 2; return u < 1 ? u : 2 - u };
  function newGame(o = {}) { const s = { R: rng(o.seed || 1), ph: 'angle', t: 0, ang: 0, pow: 0, x: 0, h: 34, vx: 0, vy: 0, ppl: [], next: 760, ups: UPS, meter: 0, down: false, combo: 0, best: 0, hits: 0, top: 0, slide: false, ev: [], over: false, why: '', spin: 0, last: '' }; return s }
  const dist = s => Math.max(0, Math.round(s.x / M));
  function spawn(s) {
    while (s.next < s.x + 3600) { const m = s.next / M, sumo = m < 200 ? 0 : Math.min(15, 2 + m / 260), list = Object.keys(KIND).map(k => [k, k === 'sumo' ? sumo : KIND[k].w]); let u = s.R() * list.reduce((a, b) => a + b[1], 0), k = 'ama'; for (const [q, w] of list) { if ((u -= w) < 0) { k = q; break } } if (k === 'sumo' && s.lastK === 'sumo') k = 'tramp'; s.lastK = k; s.ppl.push({ x: s.next, k, hit: 0 }); s.next += 170 + s.R() * 330 }
    while (s.ppl.length && s.ppl[0].x < s.x - 1400) s.ppl.shift();
  }
  function press(s) {
    if (s.ph === 'angle') { s.ang = s.gauge; s.ph = 'power'; s.t = 0; s.ev.push({ k: 'set' }) } else if (s.ph === 'power') { s.pow = s.gauge; s.ph = 'run'; s.t = 0; s.ev.push({ k: 'run' }) }
    else if (s.ph === 'fly' && !s.slide) { if (s.vy < 0) { if (s.ups > 0) { s.ups--; s.vy = 640; s.vx = Math.min(MAXV, s.vx + 140); s.down = false; s.ev.push({ k: 'up' }) } else s.ev.push({ k: 'no' }) } else if (s.meter >= 100) { s.meter = 0; s.vy = -980; s.vx = Math.min(MAXV, s.vx + 190); s.down = true; s.ev.push({ k: 'down' }) } else s.ev.push({ k: 'no' }) }
  }
  function meet(s, p) {
    p.hit = 1; s.hits++; const k = p.k, v = Math.abs(s.vy); let good = !KIND[k].bad; s.last = k;
    if (k === 'ama') { s.vy = Math.max(660, v * 1.02 + 170); s.vx += 50 } else if (k === 'bat') { s.vx += 480; s.vy = 430 } else if (k === 'tramp') { s.vy = Math.min(1150, v * 1.05 + 360) } else if (k === 'rider') { s.vx += 320; s.vy = 540; s.ups = Math.min(UPS, s.ups + 1) }
    else if (k === 'dog') { s.vx *= .66; s.vy = 300 } else if (k === 'nap') { s.vx *= .78; s.vy = 360 }
    else if (s.down) { good = true; s.vy = 700; s.vx += 260; s.ev.push({ k: 'break' }) } else { s.vx = 0; s.vy = 0; s.h = 60; s.over = true; s.ph = 'stop'; s.why = '被大力士接住了'; s.ev.push({ k: 'caught' }); return }
    s.slide = false; s.down = false; if (good) { s.combo++; s.best = Math.max(s.best, s.combo); if (s.combo >= 3) s.vx += 45 * Math.min(6, s.combo) } else s.combo = 0; s.vx = Math.min(MAXV, s.vx); s.ev.push({ k: 'hit', w: k, good, x: p.x, combo: s.combo });
  }
  function step(s, dt) {
    if (s.over) return; s.t += dt; if (s.ph === 'angle') s.gauge = 8 + 74 * tri(s.t, .85); else if (s.ph === 'power') s.gauge = 100 * tri(s.t, .62);
    else if (s.ph === 'run') { if (s.t >= .85) { const v = 640 + s.pow * 8, a = s.ang * Math.PI / 180; s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; s.ph = 'fly'; spawn(s); s.ev.push({ k: 'launch' }) } }
    else {
      s.meter = Math.min(100, s.meter + dt * 26); const x0 = s.x, h0 = s.h; s.x += s.vx * dt; s.spin += s.vx * dt * .006;
      if (s.slide) { s.vx -= 620 * dt; s.h = 20 } else { s.vy -= G * dt; s.h += s.vy * dt; s.top = Math.max(s.top, s.h) }
      spawn(s); if (Math.min(s.h, h0) < 74 && s.vy <= 0) for (const p of s.ppl) { if (p.hit || p.x < x0 - 26 || p.x > s.x + 26) continue; meet(s, p); break }
      if (s.over) return; if (!s.slide && s.h <= 20 && s.vy < 0) { s.h = 20; const k = s.down ? .92 : .58; s.vy *= -k; s.vx *= s.down ? .96 : .8; s.down = false; s.combo = 0; s.ev.push({ k: 'bounce' }); if (s.vy < 110) { s.vy = 0; s.slide = true } }
      if (s.vx < 14) { s.vx = 0; s.over = true; s.ph = 'stop'; s.why = '停下來了'; s.ev.push({ k: 'stop' }) }
    }
  }
  root.FY = { M, G, UPS, KIND, newGame, step, press, dist };
})(typeof window === 'undefined' ? globalThis : window);
