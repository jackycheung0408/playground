/* 撞飛阿飛：規則（不碰畫面、可重現）。x 往右、h 是離地高度，單位 px；16px＝1 公尺。對照原作見 _dev/parity.md */
(function (root) {
  'use strict';
  const M = 16, G = 760, MAXV = 3400, UPS = 3, SPT = .7;
  // 路人：w＝出現比重；girl＝會被黃狗擋（加速型＋大力士）
  const KIND = {
    rider: { n: '外送員', w: 14, girl: 1 }, ama: { n: '掃地阿嬤', w: 18, girl: 1 }, tramp: { n: '彈床小妹', w: 16, girl: 1 },
    bat: { n: '棒球隊員', w: 13 }, nap: { n: '午睡大叔', w: 13 }, dog: { n: '黃狗', w: 12 }, sumo: { n: '大力士', w: 9, girl: 1 }
  };
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
  const tri = (t, p) => { const u = (t / p) % 2; return u < 1 ? u : 2 - u };
  function newGame(o = {}) { return { R: rng(o.seed || 1), ph: 'angle', t: 0, gauge: 0, ang: 0, pow: 0, x: 0, h: 34, vx: 0, vy: 0, ppl: [], next: 760, ups: UPS, meter: 0, down: false, prev: '', block: false, lit: false, sp: null, hold: 0, best: 0, hits: 0, top: 0, slide: false, ev: [], over: false, why: '', spin: 0, last: '' } }
  const dist = s => Math.max(0, Math.round(s.x / M)), exact = s => Math.max(0, s.x / M);
  function spawn(s) {
    while (s.next < s.x + 4200) { const list = Object.keys(KIND).map(k => [k, k === 'sumo' && s.next < 1600 ? 0 : KIND[k].w]); let u = s.R() * list.reduce((a, b) => a + b[1], 0), k = 'ama'; for (const [q, w] of list) { if ((u -= w) < 0) { k = q; break } } if (k === 'sumo' && s.lastK === 'sumo') k = 'tramp'; s.lastK = k; s.ppl.push({ x: s.next, k, hit: 0 }); s.next += 160 + s.R() * 300 }
    while (s.ppl.length && s.ppl[0].x < s.x - 1400) s.ppl.shift();
  }
  const aim = (s, deg, v) => { v = Math.min(MAXV, v); const a = deg * Math.PI / 180; s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v };
  const SPEC = { ama: [45, 1.7, 900], tramp: [72, 1.7, 950], rider: [12, 1.8, 1000], sumo: [40, 2.3, 1900] };
  function special(s) { const [d, k, mn] = SPEC[s.sp.k], v = Math.hypot(s.vx, s.vy); aim(s, d, Math.max(mn, v * k)); s.ev.push({ k: 'special', w: s.sp.k }); s.sp = null; s.hold = 0; s.slide = false; s.down = false }
  function launch(s) { s.ph = 'run'; s.t = 0; s.ev.push({ k: 'run' }) }
  // 按下：定角度／特別技／空中撞擊
  function press(s) {
    if (s.ph === 'angle') { s.ang = s.gauge; s.ph = 'power'; s.t = 0; s.ev.push({ k: 'set' }); return }
    if (s.ph === 'power') { s.pow = s.gauge; launch(s); return }
    if (s.ph !== 'fly') return;
    if (s.sp) { special(s); return }
    if (s.slide) return;
    if (s.vy < 0) { if (s.ups > 0) { s.ups--; s.vy = Math.max(640, -s.vy * .5 + 420); s.vx = Math.min(MAXV, s.vx + 140); s.down = false; s.ev.push({ k: 'up' }) } else s.ev.push({ k: 'no' }) }
    else if (s.meter >= 100) { s.meter = 0; s.vy = -980; s.vx = Math.min(MAXV, s.vx + 220); s.down = true; s.ev.push({ k: 'down' }) } else s.ev.push({ k: 'no' })
  }
  // 放開：力道階段直接出發（原作是按住集力、放開）
  function release(s) { if (s.ph === 'power' && s.t > .12) { s.pow = s.gauge; launch(s) } }
  function meet(s, p) {
    p.hit = 1; s.hits++; const k = p.k, v = Math.hypot(s.vx, s.vy); s.last = k; s.sp = null; s.hold = 0;
    if (KIND[k].girl && s.block) { s.block = false; s.ev.push({ k: 'blocked', w: k, x: p.x }); s.prev = k; return }
    let lit = false;
    if (k === 'ama') { aim(s, 45, Math.max(700, v * .9 + 200)); lit = s.prev === 'tramp' }
    else if (k === 'tramp') { aim(s, 68, Math.max(760, v * .9 + 230)); lit = s.prev === 'ama' }
    else if (k === 'rider') { aim(s, 18, Math.max(760, v * .9 + 230)); lit = true }
    else if (k === 'bat') { aim(s, 20 + s.R() * 50, Math.max(300, v)) }
    else if (k === 'nap') { s.vx *= .6; s.vy = 260 }
    else if (k === 'dog') { s.block = true; s.vy = Math.max(200, -s.vy * .4) }
    else { if (s.lit) { s.hold = SPT; s.sp = { k, t: SPT }; s.vx = 0; s.vy = 0; s.h = 60; s.ev.push({ k: 'hit', w: k, x: p.x, lit: true }); s.prev = k; s.lit = false; return } s.vx = 0; s.vy = 0; s.h = 60; s.over = true; s.ph = 'stop'; s.why = '被大力士接住了'; s.ev.push({ k: 'caught' }); return }
    if (k === 'ama' || k === 'tramp' || k === 'rider') s.lit = true;
    if (lit) s.sp = { k, t: SPT };
    s.slide = false; s.down = false; s.prev = k; s.ev.push({ k: 'hit', w: k, x: p.x, lit });
  }
  function step(s, dt) {
    if (s.over) return; s.t += dt; if (s.ph === 'angle') s.gauge = 90 * tri(s.t, .9); else if (s.ph === 'power') s.gauge = 100 * tri(s.t, .7);
    else if (s.ph === 'run') { if (s.t >= .85) { aim(s, s.ang, 520 + s.pow * 9); s.ph = 'fly'; spawn(s); s.ev.push({ k: 'launch' }) } }
    else {
      if (s.hold > 0) { s.hold -= dt; if (s.sp) s.sp.t = s.hold; if (s.hold <= 0) { s.sp = null; s.over = true; s.ph = 'stop'; s.why = '被大力士接住了'; s.ev.push({ k: 'caught' }) } return }
      if (s.sp && (s.sp.t -= dt) <= 0) s.sp = null;
      s.meter = Math.min(100, s.meter + dt * 26); const x0 = s.x, h0 = s.h; s.x += s.vx * dt; s.spin += s.vx * dt * .006;
      if (s.slide) { s.vx -= 620 * dt; s.h = 20 } else { s.vy -= G * dt; s.h += s.vy * dt; s.top = Math.max(s.top, s.h) }
      spawn(s); if (Math.min(s.h, h0) < 74 && s.vy <= 0) for (const p of s.ppl) { if (p.hit || p.x < x0 - 26 || p.x > s.x + 26) continue; meet(s, p); break }
      if (s.over || s.hold > 0) return; if (!s.slide && s.h <= 20 && s.vy < 0) { s.h = 20; const k = s.down ? .9 : .55; s.vy *= -k; s.vx *= s.down ? .95 : .78; s.down = false; s.lit = false; s.ev.push({ k: 'bounce' }); if (s.vy < 110) { s.vy = 0; s.slide = true } }
      if (s.vx < 14) { s.vx = 0; s.over = true; s.ph = 'stop'; s.why = '停下來了'; s.ev.push({ k: 'stop' }) }
    }
  }
  root.FY = { M, G, UPS, SPT, KIND, newGame, step, press, release, dist, exact };
})(typeof window === 'undefined' ? globalThis : window);
