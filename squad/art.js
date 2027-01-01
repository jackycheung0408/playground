/* 上班戰隊：全部角色、魔王、機器人、背景的向量圖（裝置原生解析度，不用圖檔）。
 * 畫風：2000 年代 Flash 動作遊戲——真人比例、扁平色塊、不描黑框、只有大圓殼用漸層（使用者 2026-12-29 定）。
 * 座標：畫之前已把原點移到腳底，單位＝規則裡的單位，y 往下為正（所以身體都是負的）。人高約 62。 */
(function (root) {
  'use strict';
  const O = '#1f1f24', T = Math.PI * 2, sin = Math.sin, cos = Math.cos, FONT = 'Arial,"PingFang TC","Noto Sans TC",sans-serif';
  let g; const use = c => { g = c };
  // 有填色就不描邊：整套畫風的關鍵
  const path = (f, fill, w = 0, st = O) => { g.beginPath(); f(); if (fill) { g.fillStyle = fill; g.fill() } else if (w) { g.strokeStyle = st; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke() } };
  const rr = (x, y, w, h, r, c, o) => path(() => g.roundRect(x, y, w, h, r), c, o);
  const ci = (x, y, r, c, o) => path(() => g.arc(x, y, Math.max(0, r), 0, T), c, o);
  const el = (x, y, a, b, c, o) => path(() => g.ellipse(x, y, a, b, 0, 0, T), c, o);
  const pts = p => { for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]) };
  const poly = (p, c, o) => path(() => { pts(p); g.closePath() }, c, o);
  const ln = (p, c, w) => path(() => pts(p), null, w, c);
  const gr = (y0, y1, a, b) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q };
  const ball = (x, y, r, a, b) => { const q = g.createRadialGradient(x - r * .25, y - r * .3, r * .1, x, y, r); q.addColorStop(0, a); q.addColorStop(1, b); return q };
  const txt = (s, x, y, z, c, o = O, w = 0) => { g.save(); g.font = `bold ${z}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.translate(x, y); if (g.getTransform().a < 0) g.scale(-1, 1);   // 角色轉身時字不要左右相反
    if (w) { g.lineWidth = w; g.strokeStyle = o; g.lineJoin = 'round'; g.strokeText(s, 0, 0) } g.fillStyle = c; g.fillText(s, 0, 0); g.restore() };
  const at = (x, y, r, f, sx = 1, sy = sx) => { g.save(); g.translate(x, y); if (r) g.rotate(r); if (sx !== 1 || sy !== 1) g.scale(sx, sy); f(); g.restore() };

  // ---------- 骨架：給手腳目標點，自動算膝蓋手肘 ----------
  const seg = (a, b, w0, w1, c) => { const q = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, x = cos(q), y = sin(q); path(() => { g.moveTo(a[0] + x * w0, a[1] + y * w0); g.lineTo(b[0] + x * w1, b[1] + y * w1); g.arc(b[0], b[1], w1, q, q - Math.PI, true); g.lineTo(a[0] - x * w0, a[1] - y * w0); g.arc(a[0], a[1], w0, q - Math.PI, q - T, true) }, c) };
  const bend = (a, b, l1, l2, s) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(.1, Math.min(l1 + l2 - .05, Math.hypot(dx, dy))), q = Math.atan2(dy, dx), k = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))), m = [a[0] + cos(q + s * k) * l1, a[1] + sin(q + s * k) * l1]; return [m, [a[0] + cos(q) * d, a[1] + sin(q) * d]] };
  /* o：hip 骨盆高、x 骨盆前後、lean 前傾、feet [後腳, 前腳]、hands [後手, 前手]（相對肩膀）、w 粗細、
   *    c {s 衣服, d 暗面, b 靴子, h 手套}，head／back／chest／tool 是掛上去的零件 */
  function fig(o) {
    const w = o.w || 1, c = o.c, hy = -(o.hip || 29), hx = o.x || 0, L = o.lean || 0, tl = 20, sh = [hx + sin(L) * tl, hy - cos(L) * tl];
    const leg = (f, k, dx) => { const h = [hx + dx, hy], [kn, ft] = bend(h, [f[0], f[1] - 3], 14.5, 14.5, -1), m = [(kn[0] + ft[0]) / 2, (kn[1] + ft[1]) / 2]; seg(h, kn, 4.1 * w, 3.1 * w, k); seg(kn, ft, 3 * w, 2.3 * w, k); seg(m, ft, 3 * w, 2.7 * w, c.b); path(() => { g.moveTo(ft[0] - 3 * w, ft[1] - 1); g.lineTo(ft[0] + 3 * w, ft[1] - 1); g.quadraticCurveTo(ft[0] + 8.5 * w, ft[1] + 1, ft[0] + 8.5 * w, ft[1] + 3); g.lineTo(ft[0] - 3.4 * w, ft[1] + 3); g.closePath() }, c.b) };
    const arm = (h, k, dx, front) => { const s = [sh[0] + dx, sh[1] + 2], [e, q] = bend(s, [s[0] + h[0], s[1] + h[1]], 11, 11, 1), m = [(e[0] + q[0]) / 2, (e[1] + q[1]) / 2], r = Math.atan2(q[1] - e[1], q[0] - e[0]); if (front && o.tool && !o.over) at(q[0], q[1], r, o.tool); seg(s, e, 3.2 * w, 2.5 * w, k); seg(e, q, 2.4 * w, 2 * w, k); seg(m, q, 2.4 * w, 2.3 * w, c.h); ci(q[0], q[1], 3 * w, c.h); if (front && o.tool && o.over) at(q[0], q[1], r, o.tool) };
    if (o.back) at(hx, hy, L, o.back);
    arm(o.hands[0], c.d, -2 * w, 0); leg(o.feet[0], c.d, -1.6 * w); leg(o.feet[1], c.s, 1.6 * w);
    at(hx, hy, L, () => { path(() => { g.moveTo(-5 * w, 1.6); g.lineTo(-4.4 * w, -7); g.quadraticCurveTo(-7.6 * w, -15, -6 * w, -tl - .6); g.quadraticCurveTo(0, -tl - 3.4, 6 * w, -tl); g.quadraticCurveTo(8.4 * w, -14, 4.8 * w, -7); g.lineTo(5 * w, 1.6); g.quadraticCurveTo(0, 4.6, -5 * w, 1.6) }, c.s); path(() => { g.moveTo(-5 * w, 1.6); g.lineTo(-4.4 * w, -7); g.quadraticCurveTo(-7.6 * w, -15, -6 * w, -tl - .6); g.quadraticCurveTo(-4 * w, -12, -2 * w, 3); g.closePath() }, c.d); if (o.chest) o.chest(); rr(-2 * w, -tl - 5, 4.4 * w, 6, 1.5, c.d); at(.8, -tl - 8.6, (o.nod || 0) - L * .55, o.head) });
    arm(o.hands[1], o.ca || c.s, 1.6 * w, 1);
  }

  // ---------- 三個路人 ----------
  const COL = [{ s: '#c8322c', d: '#8f211f', b: '#e9e9e9', h: '#e9e9e9' }, { s: '#dcae22', d: '#a37c12', b: '#efefef', h: '#efefef' }, { s: '#2f62b8', d: '#1f4383', b: '#e9e9e9', h: '#e9e9e9' }], GRY = [{ s: '#7d7f84', d: '#595b60', b: '#eeeeee', h: '#eeeeee' }, { s: '#8f8d86', d: '#67655f', b: '#eeeeee', h: '#eeeeee' }, { s: '#6d757d', d: '#4c535a', b: '#eeeeee', h: '#eeeeee' }];
  const ez = u => 1 - (1 - u) * (1 - u);
  function hero(i, q, t, gray) {
    const c = (gray ? GRY : COL)[i], k = q.k, u = ez(q.u || 0), w = t * 11, br = sin(t * 3) * .5;
    let o = { hip: 28 + br * .4, lean: .1, feet: [[-9, 0], [8, 0]], hands: [[7, 9 + br], [13, 3 + br]] };
    if (k === 'run') { const a = sin(w), b = cos(w); o = { hip: 28.5 - Math.abs(b) * 1.4, lean: .3, feet: [[-a * 15, -Math.max(0, -b) * 11], [a * 15, -Math.max(0, b) * 11]], hands: [[a * 11 + 2, 13 - Math.abs(a) * 5], [-a * 11 + 3, 13 - Math.abs(a) * 5]] } }
    else if (k === 'dash') o = { hip: 24, x: 4, lean: .85, feet: [[-22, -5], [10, -8]], hands: [[-14, 4], [14, 5]] };
    else if (k === 'jump') o = { hip: 31, lean: .15, feet: [[-9, -7], [9, -15]], hands: [[-9, -6], [12, -7]] };
    else if (k === 'hurt') o = { hip: 26, x: -4, lean: -.45, feet: [[-9, 0], [12, -3]], hands: [[10, -6], [13, 3]], nod: -.3 };
    else if (k === 'up') o = { hip: 30, lean: -.06, feet: [[-7, 0], [7, 0]], hands: [[-8, 11], [4, -21]] };
    else if (k === 'cast') o = { hip: 25, x: 1, lean: .12, feet: [[-15, 0], [13, 0]], hands: [[15, 4], [21, 0]] };
    else if (k === 'spin') o = { hip: 26, lean: .2, feet: [[-11, 0], [11, 0]], hands: [[-19, 3], [21, 1]] };
    else if (k === 'atk') { if (q.i === 1) o = { hip: 28, x: -3, lean: -.35 * u, feet: [[-5, 0], [8 + 18 * u, -34 * u]], hands: [[-8, 9], [11, 5]] }; else if (q.i === 2) { const a = -2.2 + u * 2.9; o = { hip: 28 - u * 6, x: u * 4, lean: -.2 + u * .7, feet: [[-13, 0], [9 + u * 8, 0]], hands: [[-8 + u * 4, 8], [cos(a) * 21, sin(a) * 21]] } } else o = { hip: 27 - u * 3, x: u * 4, lean: .05 + u * .32, feet: [[-13 - u * 3, 0], [9 + u * 8, 0]], hands: [[-4 - u * 6, 7], [2 + u * 19, 4 - u * 4]] } }
    o.c = c; o.w = i === 1 ? 1.18 : i === 2 ? .92 : 1;
    // 面罩：一條黑帶，沒有表情
    o.head = () => { el(0, 0, 5.4, 6.6, c.s); path(() => { g.moveTo(-1, 6.2); g.quadraticCurveTo(5.4, 5.4, 5.2, .8); g.lineTo(.4, 1.4); g.closePath() }, '#d6d6d6'); path(() => { g.moveTo(-1.4, -2.6); g.lineTo(5.2, -2.2); g.quadraticCurveTo(6, 0, 5, 1.6); g.lineTo(-.6, 1.2); g.closePath() }, '#17171b'); poly([1, -1.8, 4, -1.6, 3, -.4, .8, -.6], '#4d525c'); if (i === 0) poly([-5, -3, 1, -6.8, 2, -5.4, -4, -1.6], c.d); if (i === 1) { path(() => { g.arc(-.2, -2.6, 5.9, Math.PI, 0); g.closePath() }, c.d); poly([4, -3.8, 10, -2.8, 10, -1.9, 4, -2.4], c.d) } if (i === 2) { el(-1, -2.6, 6.4, 5.4, c.s); poly([-6, -1, -1, -2.8, -1, -1.2, -5.6, 1.4], '#e9e9e9'); path(() => { g.moveTo(-1.4, -2.6); g.lineTo(5.4, -2.2); g.quadraticCurveTo(6, 0, 5, 1.6); g.lineTo(-.6, 1.2); g.closePath() }, '#17171b') } };
    o.chest = () => { if (i === 0) { poly([.6, -20.5, 5.4, -20, 3.6, -15.5], '#efefef'); poly([2.6, -18, 4.6, -18, 5.6, -8, 4, -5.6, 2.4, -8], '#26262c') } if (i === 1) { poly([-2, -15, 7.4, -15, 6, 3, -3, 4], '#efefef'); ln([-1.6, -15, -3, -21], '#efefef', 1.5) } if (i === 2) { ln([-5, -19, 5.4, -4], '#e9e9e9', 2.2) } rr(-5.4 * o.w, -2, 10.8 * o.w, 3.2, 0, '#2a2a30') };
    if (i === 2) o.back = () => { rr(-19, -22, 13, 16, 1.2, '#d9d9d9'); poly([-19, -22, -15, -22, -15, -6, -19, -6], '#b2b2b2'); rr(-16, -16, 9, 3, 0, c.s) };
    o.tool = () => { if (i === 0) { rr(-1, -1.4, 5, 2.8, .6, '#26262c'); rr(3, -8, 13, 16, 1, '#5a3626'); rr(3, -8, 3, 16, 1, '#40251a'); rr(9, -1.4, 3, 2.8, 0, '#d8b54a') } if (i === 1) { ln([-12, 0, 26, 0], '#8a6a44', 1.9); poly([25, -3, 36, -6.5, 37, 6.5, 25, 3], '#d8c48e'); rr(24, -3.2, 3, 6.4, 0, '#6e5232') } if (i === 2) { rr(1, -4.6, 9, 9.2, .8, '#efefef'); rr(1, -1.2, 9, 2.4, 0, '#c8322c') } };
    fig(o);
  }

  // ---------- 小怪：黑衣的加班族 ----------
  const walk = (t, k = 11, s = 8) => [[-sin(t * s) * k - 2, -Math.max(0, -cos(t * s)) * 6], [sin(t * s) * k + 2, -Math.max(0, cos(t * s)) * 6]];
  const glare = (x, y, c) => poly([x - 2.6, y - 1.4, x + 2.4, y, x - 1.6, y + 1.2], c);
  function foe(k, q, t) {
    const a = q.wind, feet = q.move ? walk(t) : a ? [[-12, 0], [10, 0]] : [[-9, 0], [8, 0]];
    if (k === 'fly') { const f = sin(t * 34) * .6; at(0, -15, 0, () => { for (const s of [-1, 1]) at(-2, -5, s * .5 - .5 + f * s, () => el(0, -11, 4, 12, 'rgba(225,235,245,.75)')); ln([-6, 6, -9, 13], '#33333a', 1.4); ln([2, 7, 0, 14], '#33333a', 1.4); poly([-13, -8, 11, -8, 11, 8, -13, 8], a ? '#e08a78' : '#d9d2bd'); poly([-13, -8, 11, -8, -1, 2], '#b9b199'); ci(-1, 1.6, 2.8, '#a02a2a'); poly([11, -2, 21, 1, 11, 2], '#33333a') }); return }
    const dk = { s: '#3c3c42', d: '#29292e', b: '#29292e', h: '#8a8a90' };
    if (k === 'tank') { fig({ hip: 28, lean: .08, w: 1.7, feet, c: { s: '#5d6a76', d: '#424d57', b: '#2f373e', h: '#8b98a4' }, hands: a ? [[6, -18], [8, -21]] : [[8, 14], [14, 11]], head: () => { rr(-6, -6, 12, 11, 1, '#4b5761'); glare(2.4, -1, a ? '#ff4a30' : '#e8d24a') }, chest: () => { rr(-12, -25, 25, 27, 1.4, '#7f8d99'); rr(-12, -25, 7, 27, 1.4, '#65727e'); for (const y of [-23, -14.4, -5.8]) { rr(-3.6, y, 15, 7, 0, '#93a1ad'); rr(1.4, y + 2.4, 5.4, 1.8, 0, '#39434b') } } }); return }
    fig({ hip: a ? 25 : 27.5, lean: a ? -.1 : .22, w: .95, feet, c: k === 'toss' ? { s: '#4a4260', d: '#332d44', b: '#332d44', h: '#9a94aa' } : dk, hands: a ? (k === 'toss' ? [[9, 6], [-6, -20]] : [[6, 6], [-10, -12]]) : [[8, 11 + sin(t * 5)], [14, 6 + sin(t * 5 + 1)]],
      head: () => { if (k === 'toss') { poly([-6, -2, -3, -7, 3, -7, 6.4, -2, 5, 4, 0, 6.6, -5, 4], '#d4d4cf'); poly([-6, -2, -3, -7, -1, 0, -5, 4], '#b0b0aa'); glare(2.8, -.6, a ? '#ff4a30' : '#5a3a9a') } else { el(-1, 0, 5, 6.2, '#29292e'); at(1.4, -.6, .06, () => { rr(-5.4, -6.4, 11, 12, 0, a ? '#e8896a' : '#e6cf55'); rr(-5.4, -6.4, 11, 2.4, 0, a ? '#c86e52' : '#c9b23c'); glare(2.2, 0, '#29292e'); ln([-1.6, 3.4, 4, 3], '#29292e', .9) }) } },
      chest: () => { poly([1, -20.4, 5, -20, 3.6, -16], '#d6d6d6'); poly([2.8, -18, 4.4, -18, 5, -9, 3.6, -7.4], '#8f211f') }, tool: k === 'toss' && a ? () => ci(4, 0, 4.6, '#e3e3de') : null });
  }

  // ---------- 魔王：布偶裝怪人，比路人高一個頭 ----------
  const bodyPose = (q, t) => { const a = q.a, m = q.act; if (q.down) return { hip: 22, lean: .75, feet: [[-13, 0], [8, 0]], hands: [[2, 18], [6, 19]], nod: .4 }; if (m === 'sweep') return { hip: 25, x: 3, lean: .4, feet: [[-15, 0], [14, 0]], hands: [[-10, 5], [21, 3]] }; if (m === 'charge') return { hip: 26, x: 4, lean: .8, feet: walk(t, 15, 16), hands: [[-14, 3], [16, 6]] }; if (m) return { hip: 28, lean: .1, feet: [[-11, 0], [10, 0]], hands: [[14, 0], [20, -3]] }; if (a) return { hip: 26, lean: -.18, feet: [[-13, 0], [11, 0]], hands: [[-9, -15], [8, -20]], nod: -.15 }; return { hip: 28.5, lean: .12, feet: q.mv ? walk(t, 10, 7) : [[-10, 0], [9, 0]], hands: [[9, 11 + sin(t * 3)], [15, 6 + sin(t * 3 + 1)]] } };
  const P = {
    clock: { w: 1.35, c: { s: '#8d2f35', d: '#5f1e24', b: '#d9b64a', h: '#d9b64a' }, head: q => { for (const s of [-1, 1]) at(s * 4, -6, s * .5 + (q.a ? sin(q.t * 50) * .25 : 0), () => path(() => { g.arc(0, 0, 4.6, Math.PI, 0); g.closePath() }, '#d9b64a')); el(0, 0, 5.6, 6.4, '#a8393f'); glare(3, -1, q.e); poly([0, 3, 5.4, 2.4, 3, 5.4], '#2b1014') }, chest: q => { ci(1, -11, 13, ball(1, -11, 13, '#c8555a', '#5f1e24')); ci(2, -11, 10, '#e8e4d6'); for (let i = 0; i < 12; i++) ci(2 + sin(i * T / 12) * 8.2, -11 - cos(i * T / 12) * 8.2, i % 3 ? .5 : 1, '#33272a'); at(2, -11, q.t * (q.a ? 14 : 1), () => ln([0, 0, 0, -7], '#33272a', 1.2)); at(2, -11, q.t * .3, () => ln([0, 0, 0, -4.6], '#a02a2a', 1.6)) } },
    car: { w: 1.45, c: { s: '#c06a24', d: '#844514', b: '#2f2f35', h: '#2f2f35' }, back: () => { for (const y of [-19, -3]) { ci(-12, y, 7, '#2f2f35'); ci(-12, y, 3, '#9a9aa0') } }, head: q => { poly([-6.4, 5, -5, -5.4, 4, -5.4, 7, 5], '#c06a24'); poly([-1.4, 1, -.4, -4, 3.6, -4, 5.6, 1], '#26313a'); glare(3, -1.4, q.e); rr(-6, -10, 11, 4.4, .6, '#e6cf55'); txt('塞車', -.5, -7.7, 4, O) }, chest: q => { poly([-9, -21, 10, -21, 13.4, -9, 12, -2, -9, -2], gr(-21, -2, '#dc8638', '#97501a')); poly([-4, -19, 8.6, -19, 10.6, -12, -4, -12], '#7f97a6'); rr(-6, -8.6, 18, 4, .6, '#3a2413'); for (const x of [-3, 1, 5, 9]) rr(x, -8, 1.2, 3, 0, '#c9c9c9'); ci(12, -10.6, 2.4, q.a ? '#fff' : '#f0e2a0') } },
    paper: { w: 1.2, c: { s: '#42557f', d: '#2c3a5a', b: '#22283a', h: '#cfd3da' }, back: q => { for (let i = 0; i < 9; i++) at(-9 + sin(i * 2.3 + q.t * 2) * .7, 1 - i * 3.6, -.12 + sin(i * 1.7) * .06, () => rr(-9, -3.4, 16, 3.6, 0, i % 2 ? '#e8e8e2' : '#c3c8cf')) }, head: q => { poly([-6, 6, -6, -7, -1, -7, .4, -5, 6.4, -5, 6.4, 6], '#c4a35c'); poly([-6, 6, -6, -7, -4, -7, -4, 6], '#977a3c'); glare(3.4, -.4, q.e); ln([0, 3.4, 5, 3], O, .9) }, chest: () => { poly([0, -20.5, 7, -20, 4, -13], '#e8e8e2'); poly([3, -18, 5.6, -18, 7, -6, 4.6, -3, 2.6, -6], '#a02a2a'); txt('會', -2.6, -9, 6, '#cfd3da') } },
    coin: { w: 1.35, c: { s: '#94711c', d: '#654b0e', b: '#4a380c', h: '#c9a136' }, back: () => { ci(-8, -9, 17, ball(-8, -9, 17, '#f0d060', '#7d5c10')); ci(-8, -9, 13, null, 1.2) }, head: q => { ci(0, 0, 6.6, ball(0, 0, 6.6, '#eccb55', '#94711c')); glare(3, -1, q.e); poly([0, 2.6, 6, 2, 3, 5], '#3a2a08'); at(-2, -9, -.3 + sin(q.t * 3) * .08, () => { poly([-9, -3.4, 5, -3.4, 8, 0, 5, 3.4, -9, 3.4], '#efefef'); txt('+20', -2, .3, 5.4, '#b02a2a') }) }, chest: () => { rr(-3, -16, 9, 9, 0, '#c9a136'); txt('$', 1.6, -11.2, 8, '#4a380c') } },
    ac: { w: 1.35, c: { s: '#7fa0b0', d: '#587582', b: '#3e545e', h: '#d6ecf4' }, head: q => { rr(-6.4, -6, 13, 11.6, 1.4, '#dfe7ea'); rr(-6.4, 1, 13, 1, 0, '#93a6ae'); rr(-6.4, 3, 13, 1, 0, '#93a6ae'); glare(3, -2, q.e) }, chest: q => { rr(-13, -23, 28, 19, 1.6, '#dfe7ea'); rr(-13, -23, 6, 19, 1.6, '#bccad0'); rr(-5, -10, 18, 4, 0, '#33444c'); txt('16°', 8, -17.6, 5, '#2b7fa6'); for (let i = 0; i < 4; i++) poly([-4 + i * 5, -4, -1 + i * 5, -4, -2.5 + i * 5, 3 + i % 2 * 3], '#c4e6f2'); if (q.a) for (let i = 0; i < 3; i++) ln([16 + i * 3, -9 + i * 2, 24 + i * 3, -7 + i * 3], '#e6f6fb', 1) }, tool: () => poly([1, -3, 19, 0, 1, 3], '#c4e6f2') },
    storm: { w: 1.25, c: { s: '#5b6780', d: '#3d465a', b: '#2c3342', h: '#a9b4c8' }, back: q => { for (let i = 0; i < 5; i++) el(sin(q.t * 7 + i) * 3 - 3, -26 + i * 6, 20 - i * 2.6, 4.2, i % 2 ? 'rgba(150,164,190,.75)' : 'rgba(205,213,228,.75)') }, head: q => { ci(0, 0, 7.6, ball(0, 0, 7.6, '#d5dcea', '#66728c')); path(() => { for (let i = 0; i < 22; i++) { const r = 1 + i * .34, a = i * .55 + q.t * 6; g[i ? 'lineTo' : 'moveTo'](-1 + cos(a) * r, -1 + sin(a) * r) } }, null, 1.1, '#5b6780'); glare(4, 0, q.e) }, chest: q => { path(() => g.ellipse(1, -10, 9, 3, 0, 0, T), null, 1.4, '#a9b4c8'); for (let i = 0; i < 3; i++) { const a = q.t * 4 + i * 2.1; at(cos(a) * 24, -14 - i * 8 + sin(a) * 4, a * 2, () => poly([-4, 0, 0, -2, 4, 0, 0, 2], ['#4f7a44', '#a98a3a', '#8a5a34'][i])) } } },
    boss: { w: 1.45, c: { s: '#2a2c38', d: '#17181f', b: '#0f1015', h: '#8a78a8' }, back: () => poly([-7, -21, 4, -21, -6, 14, -13, 19, -17, 12, -21, 16, -24, 8], '#5a1f2a'), head: q => { poly([-5, -4, -9, -13, -1, -6.4], '#d2c9b0'); poly([2, -6, 5, -14, 6, -4], '#d2c9b0'); el(0, 0, 6, 7, ball(0, 0, 7, '#a58fc6', '#5d4a7c')); poly([-6, -2, -2, -7, 5, -6, 5.6, -3.4], '#17181f'); glare(3, -1, q.e); poly([.4, 3, 5.6, 2.4, 3, 5.6], '#2a1030') }, chest: () => { poly([-1, -21, 8, -20.6, 5, -11], '#e8e8e8'); poly([3.4, -18.6, 6.2, -18.6, 7.4, -7, 5, -4, 3, -7], '#a02a2a') }, tool: () => { rr(2, -8, 15, 16, 1, '#d2c9b0'); at(9.5, 0, Math.PI / 2, () => txt('加班', 0, 0, 6, '#a02a2a')) } }
  };
  function boss(k, q, t) { const p = P[k], z = { ...q, t, e: q.a ? '#ff4a30' : '#f2e27a' }, o = bodyPose(q, t); o.w = p.w; o.c = p.c; o.head = () => p.head(z); o.chest = p.chest && (() => p.chest(z)); o.back = p.back && (() => p.back(z)); o.tool = p.tool; o.over = 1; at(0, 0, 0, () => fig(o), 1.24) }

  // ---------- 路人機器人：公車當身體、鐵捲門當手、機車當腳 ----------
  function robo(q, t, gray) {
    const [R, RD] = gray ? ['#86888d', '#5e6065'] : ['#c8322c', '#8f211f'], [Y, YD] = gray ? ['#9a978e', '#6d6b64'] : ['#dcae22', '#a37c12'], [B, BD] = gray ? ['#747c84', '#50575e'] : ['#2f62b8', '#1f4383'], w = q.move ? sin(t * 7) * 6 : 0, p = q.atk || 0;
    const arm = (x, y, c, d, h) => { const a = [x, -86], [e, f] = bend(a, h, 21, 21, 1); seg(a, e, 6.6, 5.6, d); seg(e, f, 6.6, 7, c); at(f[0], f[1], Math.atan2(f[1] - e[1], f[0] - e[0]), () => { rr(-17, -7.6, 16, 15.2, 1, c); for (let i = 0; i < 4; i++) rr(-15 + i * 3.6, -7.6, 1, 15.2, 0, d); rr(-1, -6.6, 12, 13.2, 1.6, '#d9d9d9'); rr(6, -6.6, 1, 13.2, 0, '#a5a5a5') }) };
    arm(-14, 0, YD, '#7d5f0c', q.guard ? [16, -84] : [-26 + p * 6, -50]);
    for (const s of [-1, 1]) { const c = s < 0 ? BD : B, x = s * 11 + s * w; poly([s * 9 - 8, -46, s * 9 + 8, -46, x + 9, -22, x - 9, -22], c); poly([x - 9, -23, x + 9, -23, x + 12, -4, x - 11, -4], c); rr(x - 13, -8, 31, 8, 1.4, '#d9d9d9'); ci(x + 2, -22, 6.4, '#2f2f35'); ci(x + 2, -22, 2.8, '#a5a5a5') }
    poly([-17, -47, 17, -47, 14, -56, -14, -56], '#2f2f35');
    poly([-23, -95, 23, -95, 19, -54, -19, -54], R); poly([-23, -95, -14, -95, -11, -54, -19, -54], RD); poly([-10, -91, 20, -91, 18, -75, -9, -75], '#8fb2c6'); poly([-10, -91, 0, -91, -6, -75, -9, -75], '#b4cedb'); rr(4.4, -91, 1.4, 16, 0, RD); rr(-9, -72, 26, 6, 0, '#1b1b20'); txt('404 上班', 4, -68.8, 5, '#f0a030'); ci(-6, -61, 2.8, '#f4eac0'); ci(15, -61, 2.8, '#f4eac0'); rr(-2, -63, 13, 4, 0, '#d9d9d9'); poly([-27, -98, -13, -98, -15, -85, -27, -85], YD); poly([13, -98, 29, -98, 29, -84, 16, -84], Y);
    rr(-4, -100, 9, 7, 0, '#2f2f35'); poly([-8, -101, -9, -112, -4, -117, 7, -117, 11, -111, 10, -101], R); poly([-8, -101, -9, -112, -4, -117, -3, -101], RD); poly([-1, -111, 11, -111, 10.4, -106.6, 0, -106.6], '#17171b'); poly([3, -110, 9.6, -110, 9, -108, 4, -108], '#f0e070'); rr(1, -105, 9, 4, 0, '#d9d9d9'); poly([-5, -117, 2, -117, -1, -128], Y);
    if (q.guard) { arm(18, 0, Y, YD, [38, -78]); at(48, -70, 0, () => { rr(-5, -36, 11, 72, 1, '#c9ced4'); for (let i = 0; i < 11; i++) rr(-5, -34 + i * 6.4, 11, 1.6, 0, '#8f979f') }) } else arm(18, 0, Y, YD, [32 + p * 27, -62 - p * 22]);
  }

  // ---------- 背景：正面看的街邊大樓，扁平色塊 ----------
  const TH = [
    { sky: '#c9dcec', wall: '#d3c7b4', wd: '#b3a690', win: '#8fa6b4', fr: '#efece4', g: '#8b8a88', gd: '#757472', z: 'home' }, { sky: '#a9c4ea', wall: '#c9cdd0', wd: '#a4a9ad', win: '#93a9e4', fr: '#f0f0f0', g: '#7e7e80', gd: '#68686a', z: 'shop' },
    { sky: '#bcd0ee', wall: '#e4e4e4', wd: '#8a8a8c', win: '#97a8ec', fr: '#e9e9e9', g: '#808082', gd: '#6b6b6d', z: 'glass' }, { sky: '#ecc79a', wall: '#c8a184', wd: '#a07c62', win: '#8d7468', fr: '#e8d8c0', g: '#8a7d74', gd: '#71665e', z: 'shop' },
    { sky: '#cfe6f0', wall: '#dfe8ec', wd: '#93a4ac', win: '#a5cfe0', fr: '#f4f8fa', g: '#86949a', gd: '#6f7c82', z: 'glass' }, { sky: '#59647a', wall: '#6f7888', wd: '#525a68', win: '#454f63', fr: '#8a93a2', g: '#4c525c', gd: '#3c414a', z: 'home' }, { sky: '#1f2140', wall: '#3a3b52', wd: '#29293c', win: '#23243a', fr: '#50526c', g: '#3b3b48', gd: '#2d2d38', z: 'glass' }
  ];
  const h = (a, b) => { const q = sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q) }, R = (x, y, w, H, c) => { g.fillStyle = c; g.fillRect(x, y, w, H) };
  const lit = (i, a, b, c) => i === 6 && h(a * 3 + b, c) > .66 ? '#d8c270' : null;
  // 一棟樓（寬 210）：x 左緣、gy 地面、k 第幾棟
  function block(i, q, x, gy, k) {
    const W = 210, v = Math.abs(k) % 2;
    if (q.z === 'glass') { R(x, 0, W, gy, q.wall); for (let y = gy - 62, n = 0; y > -70; y -= 68, n++) for (let c = 0; c < 4; c++) R(x + 4 + c * 41, y, 38, 58, lit(i, k, n, c) || q.win); R(x + 168, 0, 42, gy, q.wd); poly([x + 168, gy, x + 210, gy, x + 210, gy - 40], q.wall); return }
    if (q.z === 'home') { R(x, 0, W, gy, v ? q.wall : q.wd); for (let y = gy - 84, n = 0; y > -60; y -= 58, n++) for (let c = 0; c < 3; c++) { const a = x + 12 + c * 66; R(a, y, 50, 36, q.fr); R(a + 3, y + 3, 21, 30, q.win); R(a + 26, y + 3, 21, 30, q.win); if (h(k + n, c) > .5) { for (let j = 0; j < 6; j++) R(a + j * 9.6, y + 14, 1.6, 26, q.gd); R(a - 2, y + 14, 54, 2, q.gd); R(a - 2, y + 38, 54, 3, q.gd) } else { R(a + 14, y + 38, 24, 13, '#d8d8d4'); ci(a + 23, y + 44.5, 4.6, '#a5a5a2') } } R(x + 80, gy - 44, 44, 44, '#7a4a3a'); R(x + 101, gy - 44, 2, 44, '#5c3529'); return }
    // 騎樓店面
    R(x, 0, W, gy, q.wall); for (let y = gy - 146, n = 0; y > -60; y -= 56, n++) for (let c = 0; c < 4; c++) { R(x + 10 + c * 50, y, 38, 34, q.fr); R(x + 13 + c * 50, y + 3, 32, 28, q.win) }
    R(x, gy - 88, W, 88, q.wd); for (let c = 0; c < 2; c++) { const a = x + 14 + c * 100; if (h(k, c + 4) > .5) { R(a, gy - 66, 84, 66, '#a9adb0'); for (let j = 0; j < 11; j++) R(a, gy - 62 + j * 6, 84, 1.4, '#8c9194') } else { R(a, gy - 66, 84, 66, '#3f4348'); R(a + 4, gy - 62, 36, 58, q.win); R(a + 44, gy - 62, 36, 58, q.win); R(a, gy - 16, 84, 16, '#6b6f73') } R(a - 2, gy - 88, 88, 18, ['#a83c34', '#3c6a52', '#3b5a8c', '#a07a2a'][Math.floor(h(k, c) * 4)]); txt(['便當', '五金', '早餐', '影印', '洗衣', '麵店'][Math.floor(h(k, c + 9) * 6)], a + 42, gy - 78.6, 12, '#f0f0ec') } R(x - 5, 0, 10, gy, q.wall)
  }
  function tree(x, gy, s, dark) { R(x - 3 * s, gy - 132 * s, 6 * s, 132 * s, dark ? '#4a3a34' : '#7d5a4a'); for (const [a, b, r, w] of [[-17, -70, 15, 5], [17, -84, 14, 5], [-15, -101, 13, 5], [14, -114, 12, 4.6], [-3, -131, 13, 6], [-26, -86, 9, 4]]) { ln([x, gy + (b + 9) * s, x + a * s, gy + b * s], dark ? '#4a3a34' : '#7d5a4a', 1.5 * s); el(x + a * s, gy + b * s, r * s, w * s, dark ? '#33493a' : '#54785a'); el(x + (a + 4) * s, gy + (b - 4) * s, r * .6 * s, w * .8 * s, dark ? '#3a5242' : '#5f8564') } }
  function bg(i, cam, W, H, gy, t, tall) {
    const q = TH[i]; R(0, 0, W, gy, q.sky);
    if (tall) { // 巨大戰：樓都縮到膝蓋高
      if (i !== 6 && i !== 5) for (let k = 0; k < 4; k++) { const x = ((h(k, 3) * 600 - t * 3) % (W + 140) + W + 140) % (W + 140) - 70, y = 20 + h(k, 9) * gy * .3; el(x, y, 26, 5, '#f4f4f4'); el(x + 9, y - 4, 14, 5, '#f4f4f4') }
      for (const [L, c, bw, mn, mx] of [[1, q.wd, 40, .22, .5], [2, q.wall, 52, .12, .3]]) for (let k = -1; k * bw < W + bw; k++) { const x = k * bw - (L * 13), bh = gy * (mn + h(k, L + i) * (mx - mn)); R(x, gy - bh, bw - 3, bh, c); for (let a = 0; a < Math.floor((bw - 8) / 8); a++) for (let b = 0; b < bh / 9 - 1; b++) R(x + 4 + a * 8, gy - bh + 4 + b * 9, 5, 5.6, lit(i, k + L, a, b) || q.win) }
    } else {
      const s = .72, c0 = cam * s; for (let k = Math.floor(c0 / 210) - 1; k * 210 - c0 < W; k++) block(i, q, k * 210 - c0, gy - 14, k);
      R(0, gy - 14, W, 14, q.gd);
      for (let k = Math.floor(cam / 170) - 1; k * 170 - cam < W + 60; k++) { const x = k * 170 - cam + 60, m = ((k % 3) + 3) % 3, dk = i > 4;
        if (m === 0) { tree(x, gy - 4, 1.12, dk); R(x - 20, gy - 7, 40, 5, dk ? '#4a4038' : '#9a6a3c') }
        else if (m === 1) { for (const a of [-44, 44]) R(x + a, gy - 27, 3, 24, dk ? '#3a3e46' : '#5c5c60'); for (const y of [-26, -16]) R(x - 44, gy + y, 90, 2.2, dk ? '#3a3e46' : '#5c5c60') }
        else { const c = ['#a83c34', '#3c6a8c', '#5a7a4a'][Math.abs(k) % 3]; ci(x - 14, gy - 8, 7, '#2f2f35'); ci(x + 17, gy - 8, 7, '#2f2f35'); ci(x - 14, gy - 8, 3, '#9a9a9e'); ci(x + 17, gy - 8, 3, '#9a9a9e'); poly([x - 22, gy - 23, x - 2, gy - 23, x + 1, gy - 11, x + 9, gy - 11, x + 13, gy - 32, x + 18, gy - 32, x + 22, gy - 13, x + 11, gy - 7, x - 8, gy - 7], c); rr(x - 22, gy - 27, 20, 4.4, 2, '#2f2f35'); ln([x + 14, gy - 32, x + 9, gy - 37], '#2f2f35', 2); el(x + 11, gy - 42, 3.4, 2.6, '#9a9a9e') } }
    }
    R(0, gy, W, H - gy, q.g); R(0, gy + 14, W, 1.2, q.gd); R(0, gy + 30, W, H - gy - 30, q.gd);
    if (i === 5) { g.globalAlpha = .4; for (let k = 0; k < 46; k++) { const y = (h(k, 1) * H + t * 520) % H, x = ((h(k, 2) * W * 1.4 - y * .35 - cam * .4) % W + W) % W; ln([x, y, x - 5, y + 14], '#dbe8ff', .8) } g.globalAlpha = 1 }
  }
  function shot(b, t) {
    if (b.k === 'card') at(0, 0, t * 9, () => { rr(-7, -4.4, 14, 8.8, 0, '#f2f2f2'); rr(-5, -2, 6, 1.2, 0, '#8a8a8a'); rr(-5, .8, 9, 1.2, 0, '#b0b0b0') });
    else if (b.k === 'lunch') at(0, 0, sin(t * 7) * .3, () => { rr(-12, -8, 24, 16, 1.4, '#9a6a3c'); rr(-10, -6, 12, 12, 0, '#efefef'); ci(-4, 0, 2, '#a02a2a'); rr(3.4, -6, 6.6, 12, 0, '#54785a') });
    else if (b.k === 'junk') at(0, 0, t * 9, () => { poly([-6, -2, -2, -6, 4, -5, 6, 1, 2, 6, -4, 4], '#dcdcd6'); poly([-6, -2, -2, -6, 0, 0, -4, 4], '#b6b6b0') });
    else if (b.k === 'boss') { el(-6, 0, 15, 5, 'rgba(240,90,40,.5)'); ci(0, 0, 7.4 + sin(t * 20) * .7, '#f0682c'); ci(0, 0, 4, '#fbe9a0') }
    else at(0, 0, 0, () => { poly([0, 13, -8, -5, 0, -13, 8, -5], '#f0682c'); poly([0, 8, -4, -4, 0, -9, 4, -4], '#fbe9a0') });
  }
  // 打中的火花：黃色長刺往外射
  function spark(r, u, seed, c) { for (let i = 0; i < 8; i++) { const a = i * T / 8 + h(seed, i) * .7, l = r * (.6 + h(seed, i + 9) * .8), d = l * u * .8; at(0, 0, a, () => poly([d, 0, d + l * .3, -r * .07, d + l, 0, d + l * .3, r * .07], c || '#f4e04a')) } if (u < .4) ci(0, 0, r * .34 * (1 - u), '#fffbe0') }
  root.SQArt = { use, hero, foe, boss, robo, bg, shot, spark, at, rr, ci, el, ln, poly, txt, path, gr, h, FONT };
})(window);
