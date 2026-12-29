/* 黃金礦坑：畫面、操作、聲音、雜貨店。規則在 core.js（MN），外殼在 ../pg-arcade.js。 */
(function () {
  'use strict';
  const M = MN, J = window.PGJuice, $ = q => document.querySelector(q), O = '#3a1f08', sin = Math.sin, cos = Math.cos, TAU = 6.2832, F = 'Arial,"PingFang TC","Noto Sans TC",sans-serif';
  let pop = null, g, K = 1, OX = 0, OY = 0, fly = [], parts = [], msg = null, crank = 0, bomb = null, tick10 = 0; const h = (a, b) => { const q = sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q) };
  const P = (c, f, w = 1.4, s = O) => { g.beginPath(); f(); if (c) { g.fillStyle = c; g.fill() } if (w) { g.strokeStyle = s; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke() } };
  const el = (x, y, a, b, c, w, r = 0) => P(c, () => g.ellipse(x, y, a, b, r, 0, TAU), w), ln = (c, w, ...p) => P(null, () => { for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]) }, w, c), po = (c, p, w) => P(c, () => { for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); g.closePath() }, w), rr = (c, x, y, w, H, r, o) => P(c, () => g.roundRect(x, y, w, H, r), o);
  const rad = (x, y, r, ...c) => { const q = g.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r * 1.1); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q }, lin = (a, b, ...c) => { const q = g.createLinearGradient(0, a, 0, b); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q };
  const T = (s, x, y, z, c, al = 'left', o = 0, oc = O) => { g.font = `bold ${z}px ${F}`; g.textAlign = al; g.textBaseline = 'middle'; if (o) { g.lineWidth = o; g.strokeStyle = oc; g.lineJoin = 'round'; g.strokeText(s, x, y) } g.fillStyle = c; g.fillText(s, x, y) };
  const at = (x, y, r, f, s = 1) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); f(); g.restore() };
  // 不規則塊：金塊、石頭共用
  const lump = (r, sd, c, w) => P(c, () => { const n = 10, q = []; for (let i = 0; i < n; i++) { const a = (i + h(sd, i + 20) * .45) / n * TAU, d = r * (.9 + h(sd, i) * .34); q.push([cos(a) * d, sin(a) * d * .92]) } g.moveTo((q[0][0] + q[n - 1][0]) / 2, (q[0][1] + q[n - 1][1]) / 2); for (let i = 0; i < n; i++) { const b = q[(i + 1) % n]; g.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + b[0]) / 2, (q[i][1] + b[1]) / 2) } }, w);
  function gold(r, sd) { lump(r, sd, rad(0, 0, r, '#fffbc0', '#ffe01e', '#e8a800', '#9a6200'), 1); g.globalAlpha = .55; el(-r * .34, -r * .4, r * .26, r * .15, '#fffef0', 0, -.5); g.globalAlpha = .5; ln('#a86c00', r * .06, r * .1, r * .5, r * .45, r * .22, r * .62, -r * .1); g.globalAlpha = 1 }
  function rock(r, sd) { lump(r, sd, rad(0, 0, r, '#e8e6e2', '#a5a29c', '#65625c', '#3c3a36'), 1); g.globalAlpha = .5; ln('#4a4843', r * .06, -r * .4, r * .1, -r * .05, r * .3, r * .1, r * .62); ln('#f4f2ee', r * .06, -r * .1, -r * .5, r * .3, -r * .35); g.globalAlpha = 1 }
  function gem(r, t) { const s = r * 1.25; po('#d4f8ff', [-s, -s * .2, -s * .5, -s * .8, s * .5, -s * .8, s, -s * .2, 0, s], 1.1); po('#8adcf4', [-s, -s * .2, -s * .35, -s * .2, 0, s], 0); po('#5abfe4', [s, -s * .2, s * .35, -s * .2, 0, s], 0); po('#fff', [-s * .5, -s * .8, 0, -s * .8, -s * .35, -s * .2], 0); const q = (t * 1.3) % 2; if (q < .5) at(s * .5, -s * .6, q * 2, () => { const l = r * sin(q * TAU) * .9; po('#fff', [0, -l, l * .2, 0, 0, l, -l * .2, 0], 0); po('#fff', [-l, 0, 0, l * .2, l, 0, 0, -l * .2], 0) }) }
  function rat(d, t, dia) { g.save(); g.scale(d, 1); const w = sin(t * 16) * 2.4; ln('#6a4028', 2, -9, 1, -16, -3 + w, -20, 1); for (const x of [-5, 4]) ln('#4a2a18', 2.6, x, 5, x + w, 9); el(0, 0, 11, 7.4, rad(0, 0, 11, '#c08a62', '#7a4a2c'), 1); el(9, -2, 6, 5.4, rad(9, -2, 6, '#c08a62', '#7a4a2c'), 1); el(6, -7, 2.6, 2.8, '#d8a080', .9); el(11, -3.4, 1.2, 1.5, '#1a0a04', 0); el(15, -1.4, 1.5, 1.2, '#e87a7a', 0); if (dia) at(14, 4, 0, () => gem(5, t)); g.restore() }
  function thing(k, r, sd, t, dir) {
    if (k[0] === 'g') gold(r, sd); else if (k === 'r1' || k === 'r2') rock(r, sd); else if (k === 'd') gem(r, t + sd); else if (k === 'rat' || k === 'ratd') rat(dir || 1, t, k === 'ratd');
    else if (k === 'bag') { P(rad(0, 2, 13, '#fff4d8', '#dcb878', '#8a6232'), () => { g.moveTo(-4, -8); g.bezierCurveTo(-18, 2, -13, 12, 0, 12); g.bezierCurveTo(13, 12, 18, 2, 4, -8); g.closePath() }, 1.1); po('#dcb878', [-4, -8, -7, -14, 0, -12, 7, -14, 4, -8], 1.1); ln('#a02818', 2.2, -4.5, -8, 4.5, -8); T('?', 0, 3.4, 13, '#a02818', 'center') }
    else if (k === 'bone') at(0, 0, sd, () => { for (const x of [-8, 8]) for (const y of [-2.6, 2.6]) el(x, y, 3.2, 3.2, '#fbf6e4', 1); rr('#fbf6e4', -8, -2.2, 16, 4.4, 1, 0); ln(O, .9, -6, -2.4, 6, -2.4); ln(O, .9, -6, 2.4, 6, 2.4) });
    else if (k === 'skull') { P('#fbf6e4', () => { g.arc(0, -2, 9, Math.PI * .85, Math.PI * .15); g.lineTo(5, 9); g.lineTo(-5, 9); g.closePath() }, 1.1); el(-3.4, -1, 2.6, 3, '#3a2a1a', 0); el(3.4, -1, 2.6, 3, '#3a2a1a', 0); po('#3a2a1a', [0, 2.6, -1.4, 5, 1.4, 5], 0); for (const x of [-3, 0, 3]) ln(O, .8, x, 6.4, x, 9) }
    else if (k === 'tnt') { P(lin(-14, 14, '#e0784a', '#a03c1c'), () => { g.moveTo(-9, -14); g.lineTo(9, -14); g.quadraticCurveTo(14, 0, 9, 14); g.lineTo(-9, 14); g.quadraticCurveTo(-14, 0, -9, -14) }, 1.2); for (const y of [-9, 9]) ln('#e8c878', 2, -10.4, y, 10.4, y); rr('#fff0c0', -10, -4.4, 20, 9, 0, .8); T('TNT', 0, .4, 8.4, '#a02010', 'center') }
  }
  function claw(open) { ln('#5a5a60', 2.4, 0, -6, 0, 2); for (const s of [-1, 1]) { const a = open ? 1 : .62; P(null, () => { g.moveTo(0, 1); g.quadraticCurveTo(s * 13 * a, 1, s * 11 * a, 13); g.lineTo(s * 6 * a, 17) }, 4.6, O); P(null, () => { g.moveTo(0, 1); g.quadraticCurveTo(s * 13 * a, 1, s * 11 * a, 13); g.lineTo(s * 6 * a, 17) }, 2.4, '#b8bcc4') } el(0, 1, 3, 3, '#d4d8de', 1) }
  // 挖礦阿公：黃安全帽、白吊嘎、圍毛巾；拉重的會後仰流汗
  function grandpa(t, pull, heavy) {
    const b = pull ? sin(t * (heavy ? 7 : 13)) * 1.5 : sin(t * 2) * .6, A = crank, S = ['#ffd8ae', '#dc9a68'];
    at(170, 58, 0, () => {
      ln(O, 9.6, -6, 22, -9, 33); ln('#3c5a8c', 7, -6, 22, -9, 33); ln(O, 9.6, 5, 22, 7, 33); ln('#4a6ca4', 7, 5, 22, 7, 33); el(-9, 35, 7, 3.4, '#2a2a30', 1); el(9, 35, 7, 3.4, '#2a2a30', 1);
      at(0, 20, heavy && pull ? -.16 : 0, () => { P(lin(-24, 4, '#ffffff', '#d4d8e0'), () => { g.moveTo(-10, 3); g.quadraticCurveTo(-14, -12, -8, -23); g.lineTo(8, -23); g.quadraticCurveTo(14, -10, 11, 3); g.closePath() }); P(S[0], () => { g.moveTo(-3, -23); g.quadraticCurveTo(1, -14, 5, -23) }, 1); P('#58a8d8', () => { g.moveTo(-9, -25); g.quadraticCurveTo(0, -17, 9, -25); g.lineTo(10, -20); g.quadraticCurveTo(0, -13, -10, -20); g.closePath() }, 1);
        at(1, -34 + b * .5, 0, () => { el(-12, 1, 3.4, 4.4, S[1], 1.1); el(0, 0, 13, 12, rad(0, 0, 14, '#ffe6c8', S[0], S[1]), 1.3); P(null, () => { g.arc(3, 3.4, 6, .3, 2.4) }, 1.2); if (heavy && pull) { ln(O, 1.5, 0, -3, 4, -1.4); ln(O, 1.5, 8, -3, 12, -1.8); po('#8ad0f4', [-10, -8, -13, -2, -8, -3], .8) } else { el(4, -2, 1.3, 2, O, 0); el(10, -2, 1.2, 1.9, O, 0) } ln('#e8e8e8', 2.6, 0, -6.6, 5, -7.2); ln('#e8e8e8', 2.6, 8, -7.2, 12, -6.2); el(8, 2, 3.4, 2.8, '#f0a078', .9); P(rad(-2, -9, 15, '#fff6a0', '#ffd21e', '#d89800'), () => { g.moveTo(-14, -5); g.bezierCurveTo(-15, -23, 14, -23, 14, -6); g.lineTo(18, -4.6); g.lineTo(-14, -4.4); g.closePath() }, 1.3); el(10, -11, 3.4, 3.4, '#fffbe0', 1) });
        const x = 26 + cos(A) * 6, y = 2 + sin(A) * 6; ln(O, 7.4, 5, -17, 16, -6, x, y); ln(S[0], 5, 5, -17, 16, -6, x, y); el(x, y, 3.4, 3.4, S[0], 1) })
    });
    // 絞盤
    for (const x of [188, 212]) ln(O, 5.4, x - 5, 94, x, 78, x + 5, 94); for (const x of [188, 212]) ln('#a86430', 3, x - 5, 94, x, 78, x + 5, 94); rr(lin(70, 86, '#d89a58', '#8a4e20'), 186, 71, 28, 14, 3, 1.3); for (let i = 0; i < 5; i++) ln('#5a3010', 1, 190 + i * 5, 71.6, 190 + i * 5, 84.4); el(200 - 4, 78, 5, 5, '#8a8a90', 1.1); ln('#5a5a60', 2.6, 196, 78, 196 + cos(A) * 6, 78 + sin(A) * 6)
  }
  function ground(W, H, n) {
    g.fillStyle = lin(0, 100, '#ffe866', '#ffcc2a'); g.fillRect(-900, -600, 2200, 696); P('#2848a8', () => { g.arc(200, 96, 64, Math.PI, 0) }, 3, '#c07a10'); g.save(); g.beginPath(); g.arc(200, 96, 62, Math.PI, 0); g.clip(); for (let i = 0; i < 16; i++) el(130 + h(i, 1) * 140, 24 + h(i, 2) * 60, .9, .9, '#cfe0ff', 0); el(238, 46, 8, 8, '#fff4c0', 0); el(234, 43.6, 7, 7, '#1c3f9c', 0); g.restore();
    rr(lin(94, 104, '#d8924a', '#8a5018'), -900, 94, 2200, 9, 0, 0); g.fillStyle = O; g.fillRect(-900, 103, 2200, 1.4);
    // 原作三層波浪：上淺、中深、下淺（往下都漸層變暗）
    const C = [['#f6e2b0', '#d9b46a', '#ecd29a', '#b88c40'], ['#ffe08a', '#e8b230', '#ffd870', '#c88a10'], ['#c08452', '#8e5a30', '#a8703e', '#6a4022']][M.pal(n)];
    g.fillStyle = lin(104, 230, C[0], C[1]); g.fillRect(-900, 104.4, 2200, 1400);
    P(lin(200, 440, C[1], C[3]), () => { g.moveTo(-900, 1600); for (let x = -900; x <= 1300; x += 12) g.lineTo(x, 214 + sin(x * .011 + n) * 16 + sin(x * .004) * 10); g.lineTo(1300, 1600) }, 1, 'rgba(90,50,10,.35)');
    P(lin(420, 600, C[2], C[1]), () => { g.moveTo(-900, 1600); for (let x = -900; x <= 1300; x += 12) g.lineTo(x, 450 - (x - 200) * .12 + sin(x * .013 + n * 2) * 14); g.lineTo(1300, 1600) }, 1, 'rgba(90,50,10,.35)');
    g.globalAlpha = .12; for (let i = 0; i < 150; i++) el(-500 + h(i, 4) * 1400, 116 + h(i, 7) * 620, 1 + h(i, 9) * 1.6, 1, i % 2 ? '#fff6d0' : '#5a3410', 0); g.globalAlpha = 1
  }
  const tn = (...a) => J.tone(...a), dust = (x, y, n, c, v = 90) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = v * (.3 + Math.random()); parts.push({ x, y, vx: cos(a) * q, vy: sin(a) * q - 30, t: .4 + Math.random() * .4, c: c[i % c.length], r: 1.5 + Math.random() * 4 }) } };
  function fx(s) { for (const e of s.ev) switch (e.k) {
    case 'drop': tn(520, .12, 'triangle', .08, 0, 260); break; case 'miss': tn(140, .1, 'square', .05); break;
    case 'grab': if (e.o[0] === 'g' || e.o === 'd' || e.o === 'ratd') { tn(880, .07, 'square', .07); tn(1320, .12, 'square', .07, .06) } else tn(170, .14, 'square', .08, 0, 110); J.buzz(14); dust(M.hx(s), M.hy(s), 5, ['#c8923c', '#8a5a20'], 50); break;
    case 'sell': pop = { s: e.x || '$' + e.v, t: 1.4, big: !e.x }; if (e.v >= 250) J.sfx('win'); else if (e.v > 30 || e.x) J.sfx('coin'); else tn(150, .2, 'sawtooth', .06, 0, 90); break;
    case 'blast': case 'tnt': tn(90, .4, 'sawtooth', .16, 0, 35); J.buzz([30, 30, 60]); dust(e.x, e.y, 34, ['#fff2a0', '#ff9a2a', '#e8401c', '#5a4a40'], 200); bomb = { x: e.x, y: e.y, t: .3, r: e.k === 'tnt' ? 80 : 34 }; break;
    case 'win': J.sfx('win'); msg = { s: '達標！', c: '#7dff6a', t: 1.5 }; break; case 'lose': J.sfx('bad'); msg = { s: '沒達標……', c: '#ff8a6a', t: 1.8 }; break } }
  // ---------- 雜貨店 ----------
  function icon(k, c) { g = c.getContext('2d'); c.width = c.height = 132; g.scale(3, 3); g.translate(22, 22);
    if (k === 'bomb') stick(0, 3, 1.25); else if (k === 'tea') { rr('#3c9a4c', -8, -8, 16, 25, 3, 1.4); rr('#c8ccd4', -5, -14, 10, 6, 1, 1.2); rr('#ffe45a', -8, 0, 16, 9, 0, 0); T('力', 0, 5, 9, '#a02010', 'center') }
    else if (k === 'leaf') { ln('#2a7a34', 3, 0, 2, 4, 17); for (let i = 0; i < 4; i++) at(0, 0, i * 1.5708 + .78, () => P('#4cb85a', () => { g.moveTo(0, 0); g.bezierCurveTo(-13, -8, -6, -19, 0, -12); g.bezierCurveTo(6, -19, 13, -8, 0, 0) }, 1.2)) }
    else if (k === 'book') { rr('#a03c2c', -13, -15, 26, 31, 2, 1.4); rr('#fff4d8', -9, 12, 22, 3, 0, 0); at(0, -2, 0, () => rock(7, 2)) } else { rr('#5a7ad0', -10, -4, 20, 20, 3, 1.4); rr('#d8dce8', -10, -9, 20, 6, 1, 1.2); at(0, 6, 0, () => gem(6, 1)) } }
  function stick(x, y, s) { at(x, y, .3, () => { rr(lin(-10, 10, '#ff6a4a', '#b81c14'), -4.5, -10, 9, 21, 1.5, 1.2); rr('#ffe0a0', -4.5, -2, 9, 4, 0, 0); P(null, () => { g.moveTo(0, -10); g.quadraticCurveTo(1, -17, 7, -16) }, 1.6); el(8, -16, 2.6, 2.6, '#ffd21e', .8) }, s) }
  // 原作版面：木板牆、老闆對話框、東西擺櫃台、價錢綠字、下方說明欄。手機沒有滑過，點一下看說明、再點一下買
  let pick = -1, bought = 0;
  const SAY = { hi: '點東西看說明，再點一次就買。買好了按「下一關」。', ok: ['謝啦！下一關加油。', '好眼光！', '這個好用喔。'], poor: '錢不夠啦，先挖多一點再來。' };
  function boss(mood) { const c = $('#boss'); g = c.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 110, 140); const S = ['#ffd4a8', '#d89462'];
    P('#3a6a9c', () => { g.moveTo(14, 140); g.quadraticCurveTo(18, 84, 55, 82); g.quadraticCurveTo(92, 84, 96, 140); g.closePath() }); P('#f4f0e4', () => { g.moveTo(34, 140); g.lineTo(38, 92); g.lineTo(72, 92); g.lineTo(76, 140); g.closePath() }); T('$', 55, 118, 16, '#3a6a9c', 'center');
    el(55, 52, 27, 29, rad(55, 52, 30, '#ffe6c8', S[0], S[1]), 1.6); el(28, 54, 5, 7, S[1], 1.2); el(82, 54, 5, 7, S[1], 1.2); P('#2a1a10', () => { g.moveTo(28, 44); g.bezierCurveTo(26, 16, 84, 16, 82, 44); g.quadraticCurveTo(70, 30, 55, 32); g.quadraticCurveTo(40, 30, 28, 44) }, 1);
    for (const x of [44, 66]) { el(x, 52, 8, 7, 'rgba(255,255,255,.5)', 1.6); el(x, 52, 2, 2.4, O, 0) } ln(O, 1.6, 52, 52, 58, 52); el(55, 61, 4, 3.4, '#f0a078', 1);
    if (mood === 'sad') P(null, () => g.arc(55, 76, 7, 3.6, 5.8), 1.8); else P(mood === 'ok' ? '#a02818' : null, () => g.arc(55, 68, 8, .3, 2.84), 1.8) }
  function openShop() { const s = A.S; M.shop(s); pick = -1; bought = 0; $('#shop').hidden = false; $('#pause').hidden = true; $('#say').textContent = `第 ${s.n} 關過關！` + SAY.hi; boss(); paint() }
  function paint() { const s = A.S; $('#sm').textContent = `你有 $${s.money.toLocaleString()}　下一關目標 $${M.goal(s.n + 1).toLocaleString()}`; const q0 = s.shop[pick]; $('#sd').textContent = q0 ? `${M.ITEM[q0.k].n}：${M.ITEM[q0.k].t}${q0.got ? '（買了）' : '　再點一次買 $' + q0.p}` : '點櫃台上的東西看說明';
    const b = $('#sg'); b.innerHTML = ''; s.shop.forEach((q, i) => { const e = document.createElement('button'), c = document.createElement('canvas'); e.className = 'it' + (q.got ? ' got' : '') + (i === pick ? ' on' : '') + (s.money < q.p ? ' poor' : ''); e.setAttribute('aria-label', M.ITEM[q.k].n + ' $' + q.p); e.append(c); e.append(q.got ? '買了' : '$' + q.p); icon(q.k, c);
      e.onclick = () => { if (q.got) return; if (pick !== i) { pick = i; J.tone(660, .05, 'square', .04) } else if (M.buy(s, i)) { bought++; J.sfx('coin'); $('#say').textContent = SAY.ok[bought % 3]; boss('ok') } else { $('#say').textContent = SAY.poor; boss('sad'); J.tone(160, .15, 'square', .05) } paint() }; b.append(e) }) }
  const shut = () => { $('#shop').hidden = true };
  $('#next').onclick = () => { shut(); $('#pause').hidden = false; M.next(A.S); fly = []; pop = bought ? null : { s: '老闆：都不買喔……', t: 1.8 }; msg = { s: `第 ${A.S.n} 關　目標 $${M.goal(A.S.n).toLocaleString()}`, c: '#fff', t: 1.6 }; J.sfx('good') };

  const toss = s => { if (M.blast(s)) fx(s) }; let bx = null; let hold = 0;
  function draw(q, W, H, s, t, safe) {
    g = q; const land = W > H; K = Math.min(W / M.W, (H - safe - (land ? 0 : 44)) / M.H); OX = (W - M.W * K) / 2; OY = land ? safe : safe + 44; const d = s || demo; let sx = 0, sy = 0; if (bomb) { sx = (Math.random() - .5) * 8; sy = (Math.random() - .5) * 8 }
    g.save(); g.translate(OX + sx, OY + sy); g.scale(K, K); ground(W, H, d.n);
    const up = d.mode === 'up', dn = d.mode === 'down', hv = up && d.got && M.KIND[d.got.k].w > 3; crank = dn ? -d.len * .12 : up ? d.len * .12 : crank;
    d.obs.forEach(o => at(o.x, o.y, 0, () => thing(o.k, o.r, Math.round((o.x0 || o.x) * 7) % 97, t, o.dir)));
    const x = M.hx(d), y = M.hy(d), ex = M.PX + sin(d.a) * (d.len + 2), ey = M.PY + cos(d.a) * (d.len + 2); grandpa(t, up, hv); ln('#2a2118', 1.7, M.PX, M.PY, ex, ey); at(ex, ey, -d.a, () => { if (d.got && !d.got.scrap) at(0, 14 + d.got.r * .8, 0, () => thing(d.got.k, d.got.r, Math.round((d.got.x0 || 0) * 7) % 97, t, 1)); claw(!d.got) });
    if (bomb) { g.globalAlpha = Math.min(1, bomb.t * 5); const r = bomb.r * (1.2 - bomb.t); el(bomb.x, bomb.y, r, r, '#ffb02a', 0); el(bomb.x, bomb.y, r * .6, r * .6, '#fff6c0', 0); g.globalAlpha = 1 }
    for (const p of parts) { g.globalAlpha = Math.min(1, p.t * 3); el(p.x, p.y, p.r, p.r, p.c, 0) } g.globalAlpha = 1; for (const f of fly) { g.globalAlpha = Math.min(1, f.t * 2); T(f.s, f.x, f.y - (1.3 - f.t) * 18, f.z, f.c, 'right', 4) } g.globalAlpha = 1; g.restore(); if (!s) return;
    // 上方黃色列（原作位置）：左 錢／目標、中 礦工、右 離開鈕＋時間／關卡；炸藥一根根擺在礦工右邊
    g.save(); g.translate(OX, OY); g.scale(K, K); const lo = s.t < 10;
    T('錢', 6, 20, 15, '#7a4a08'); T('$' + s.money.toLocaleString(), 26, 20, 18, '#128a1e', 'left', 3, '#ffe866');
    T('目標', 6, 46, 14, '#7a4a08'); T('$' + s.goal.toLocaleString(), 38, 46, 16, '#d86a00', 'left', 3, '#ffe866');
    if (pop) { g.globalAlpha = Math.min(1, pop.t * 3); T(pop.s, 70, 76, pop.big ? 24 : 16, pop.big ? '#128a1e' : '#a02010', 'center', 4, '#ffe866'); g.globalAlpha = 1 }
    T('時間', 356, 20, 14, '#7a4a08', 'right'); T(Math.ceil(s.t), 396, 20, lo && sin(t * 12) > 0 ? 21 : 18, lo ? '#d81c10' : '#d86a00', 'right');
    T('關卡', 370, 46, 14, '#7a4a08', 'right'); T(s.n, 396, 46, 18, '#d86a00', 'right');
    rr(lin(8, 50, '#fff6a0', '#f2c21e', '#d89a00'), 268, 10, 54, 40, 7, 2); T('離開', 295, 23, 14, '#7a4a08', 'center'); T('本關', 295, 39, 14, '#7a4a08', 'center');
    for (let i = 0; i < Math.min(s.bombs, 6); i++) stick(274 + i * 9, 76, .72);
    g.restore(); const sc = (x, y, w, H) => [OX + x * K, OY + y * K, w * K, H * K];
    ex2 = sc(262, 4, 66, 52); bx = s.bombs ? sc(262, 58, 72, 40) : null;
    if (msg) { const z = Math.min(34, (W - 30) / (msg.s.length * .8)); g.globalAlpha = Math.min(1, msg.t * 3); T(msg.s, W / 2, H * .44, z, msg.c, 'center', 7); g.globalAlpha = 1 }
  }
  let ex2 = null; const demo = M.newGame({ seed: 5 });
  const act = s => { M.drop(s); fx(s); s.ev = [] };
  const A = PGArcade({ id: 'miner',
    start() { shut(); fly = []; pop = null; parts = []; bomb = null; hold = 0; msg = { s: '目標 $' + M.goal(1), c: '#fff', t: 1.6 }; return M.newGame({ seed: Math.random() * 1e9 | 0 }) }, menu: shut, modal: s => s.phase === 'shop',
    tick(dt, s) { M.step(s, dt); fx(s); for (const p of parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt } parts = parts.filter(p => p.t > 0); for (const f of fly) f.t -= dt; fly = fly.filter(f => f.t > 0); if (msg && (msg.t -= dt) <= 0) msg = null; if (bomb && (bomb.t -= dt) <= 0) bomb = null; if (pop && (pop.t -= dt) <= 0) pop = null; if (s.phase === 'play' && s.t < 10 && Math.ceil(s.t) !== tick10) { tick10 = Math.ceil(s.t); tn(700, .05, 'square', .05) }
      if (s.phase === 'win' && (hold += dt) > 1.5) { hold = 0; openShop() } if (s.phase === 'lose') A.end(1.7) },
    draw, down(x, y) { const s = A.S; if (s.phase !== 'play') return; const In = b => b && x > b[0] && x < b[0] + b[2] && y > b[1] && y < b[1] + b[3]; if (In(ex2)) { M.exit(s); return } if (In(bx) && s.mode === 'up' && s.got) { toss(s); return } act(s) },
    key(c, d) { if (!d) return; if (c === 'Space' || c === 'ArrowDown' || c === 'KeyS') act(A.S); if (c === 'ArrowUp' || c === 'KeyW') toss(A.S) },
    over(s) { const [b, nw] = PGArcade.best('mn2', s.money); return { t: `第 ${s.n} 關沒達標`, d: '$' + s.money.toLocaleString(), p: `最後手上的錢・目標 $${s.goal.toLocaleString()}・` + (nw ? '個人新紀錄' : '個人最佳 $' + b.toLocaleString()), score: s.money || null, submit: (v, e) => PGBoard.submit('miner', v, e) } } });
  window.__icon = (c, m) => { g = c; g.fillStyle = rad(256, 256, 380, '#ffe45a', '#f0b020', '#c07010'); g.fillRect(0, 0, 512, 512); const k = m ? .78 : 1; at(256, 256, 0, () => { for (let i = 0; i < 12; i++) at(0, 0, i * TAU / 12, () => po('rgba(255,255,255,.22)', [0, 0, 400, -50, 400, 50], 0)); at(0, 80, 0, () => gold(118, 4)); at(0, -96, 0, () => { ln(O, 5, 0, -40, 0, 0); claw(1) }, 9.5) }, k) };
})();
