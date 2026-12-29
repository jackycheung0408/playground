/* 路人戰隊：全部角色、魔王、機器人、背景的向量圖（裝置原生解析度，不用圖檔）。
 * 座標：畫之前已把原點移到腳底，單位＝規則裡的單位，y 往下為正（所以身體都是負的）。 */
(function (root) {
  'use strict';
  const O = '#1c1826', T = Math.PI * 2, sin = Math.sin, cos = Math.cos;
  let g; const use = c => { g = c };
  const path = (f, fill, w = 1.6, st = O) => { g.beginPath(); f(); if (fill) { g.fillStyle = fill; g.fill() } if (w) { g.strokeStyle = st; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke() } };
  const rr = (x, y, w, h, r, c, o) => path(() => g.roundRect(x, y, w, h, r), c, o);
  const ci = (x, y, r, c, o) => path(() => g.arc(x, y, Math.max(0, r), 0, T), c, o);
  const el = (x, y, a, b, c, o) => path(() => g.ellipse(x, y, a, b, 0, 0, T), c, o);
  const poly = (p, c, o) => path(() => { for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); g.closePath() }, c, o);
  const ln = (p, c, w) => path(() => { for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]) }, null, w, c);
  const limb = (p, c, w) => { ln(p, O, w + 3); ln(p, c, w) };
  const gr = (y0, y1, a, b) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q };
  const txt = (s, x, y, z, c, o = O, w = 0) => { g.font = `900 ${z}px Cubic11,system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(x, y); if (g.getTransform().a < 0) g.scale(-1, 1);   // 角色轉身時字不要左右相反
    if (w) { g.lineWidth = w; g.strokeStyle = o; g.lineJoin = 'round'; g.strokeText(s, 0, 0) } g.fillStyle = c; g.fillText(s, 0, 0); g.restore() };
  const at = (x, y, r, f, sx = 1, sy = sx) => { g.save(); g.translate(x, y); if (r) g.rotate(r); if (sx !== 1 || sy !== 1) g.scale(sx, sy); f(); g.restore() };

  // 三個路人：平常是灰色系；「有個性版」才有顏色
  const COL = [['#9aa0ad', '#6b7180', '#e9ebf0'], ['#aaa79f', '#7b776d', '#f1efe8'], ['#8d99a3', '#5d6973', '#e4ebf0']], VIV = [['#ff5a5a', '#b81f35', '#fff0f0'], ['#ffd23e', '#c98a10', '#fffbe6'], ['#4aa8ff', '#1f5fc0', '#eaf5ff']];
  function hero(i, q, t, viv) {
    const [c, d, lt] = (viv ? VIV : COL)[i], k = q.k, run = k === 'run' || k === 'dash', w = t * (k === 'dash' ? 26 : 13);
    const l1 = run ? sin(w) * 9 : k === 'jump' ? 6 : k === 'atk' ? 9 : 4, l2 = run ? -sin(w) * 9 : k === 'jump' ? -5 : k === 'atk' ? -8 : -4, lift = k === 'jump' ? 5 : 0, bob = run ? Math.abs(cos(w)) * 1.6 : sin(t * 3) * .6;
    const lean = k === 'dash' ? .35 : k === 'atk' ? .12 : k === 'hurt' ? -.3 : run ? .1 : 0, u = q.u || 0;
    // 腿
    limb([-2, -16, l2 * .6 - 1, -8, l2, -2 - lift], d, 5); limb([2, -16, l1 * .6 + 2, -8, l1, -2 - lift * 1.6], c, 5); el(l2 + 2, -1.5 - lift, 4.6, 2.6, '#33303f', 1.2); el(l1 + 2, -1.5 - lift * 1.6, 4.6, 2.6, '#33303f', 1.2);
    at(0, -15 - bob, lean, () => {
      if (i === 2) { rr(-17, -20, 12, 15, 2, viv ? '#ff8a2a' : '#c9ccd2'); ln([-17, -13, -5, -13], O, 1) }
      // 後手
      if (k !== 'spin') limb([-4, -13, -9, -8, -6 + (run ? -sin(w) * 5 : 0), -3], d, 4.4);
      rr(-7, -17, 14, 18, 4.5, gr(-17, 1, c, d));
      if (i === 0) { poly([-2.5, -17, 2.5, -17, 0, -13.5], lt, 1); poly([-1.4, -14, 1.4, -14, 2, -5, 0, -2.6, -2, -5], viv ? '#ffe060' : '#4a4e5c', 1) }
      if (i === 1) { rr(-5, -11, 10, 12, 2, lt, 1.1); ln([-4.5, -11, -5, -16, 5, -16, 4.5, -11].slice(0, 4), lt, 1.6); ln([4.5, -11, 5, -16], lt, 1.6) }
      if (i === 2) { ln([-6, -14, 5, -2], lt, 2.4) }
      // 頭：沒有特徵的面罩，兩點一線
      at(0, -25, k === 'hurt' ? -.2 : 0, () => {
        ci(0, 0, 10, gr(-10, 10, lt, c)); path(() => { g.moveTo(-3, -4.5); g.quadraticCurveTo(9, -6.5, 9.6, -1); g.quadraticCurveTo(9, 5, -2, 4.6); g.quadraticCurveTo(-5, 0, -3, -4.5) }, '#2b2838', 1.2);
        if (k === 'hurt') { ln([0, -2.4, 2.6, 0, 0, 2], '#fff', 1.2); ln([8, -2.4, 5.6, 0, 8, 2], '#fff', 1.2) } else if (viv) { ln([0, -2.6, 3, -1], '#fff', 1.6); ln([8.4, -2.6, 5.6, -1], '#fff', 1.6) } else { ci(1.4, -.6, 1.15, '#fff', 0); ci(6.6, -.6, 1.15, '#fff', 0); ln([2.6, 2.4, 5.6, 2.4], '#fff', .9) }
        if (i === 0) path(() => { g.moveTo(-9, -4); g.quadraticCurveTo(-3, -13, 8, -7) }, null, 2.6, d);
        if (i === 1) { path(() => { g.arc(0, -3, 10.4, Math.PI, 0); g.closePath() }, d, 1.4); ln([4, -3, 14, -2.4], O, 4.4); ln([4, -3, 14, -2.4], d, 2.4) }
        if (i === 2) { path(() => { g.moveTo(-10.6, 2); g.arc(0, -.5, 11.2, Math.PI * .95, Math.PI * 1.85); g.lineTo(2, -6.5); g.quadraticCurveTo(-5, -4, -6, 3); g.closePath() }, c, 1.4); ln([-8, -5, -1, -8.6], lt, 1.6) }
      });
      // 前手＋道具
      const sw = k === 'atk' ? -2.3 + u * 3 : k === 'spin' ? t * 22 : k === 'up' ? -2.6 : run ? .4 + sin(w) * .5 : k === 'cast' ? -.2 : .5, hx = 4 + cos(sw) * 11, hy = -12 + sin(sw) * 11;
      limb([4, -13, 4 + cos(sw) * 6, -12 + sin(sw) * 6, hx, hy], c, 4.6); ci(hx, hy, 3, lt, 1.2);
      at(hx, hy, sw, () => {
        if (i === 0) { rr(1, -7, 15, 12, 2, viv ? '#a8461f' : '#7a746c', 1.4); rr(5, -9.4, 6, 3, 1, null, 1.4); ln([1, -2, 16, -2], O, .9); ci(8.5, -1.4, 1.2, '#e8d9a0', .6) }
        if (i === 1) { ln([-8, 0, 30, 0], O, 4); ln([-8, 0, 30, 0], viv ? '#d08a4a' : '#b9a98c', 2.2); for (let j = -3; j <= 3; j++) ln([30, 0, 41, j * 2.8 + sin(t * 20 + j) * .8], j % 2 ? '#fff' : '#d5dbe2', 2.6) }
        if (i === 2) { rr(1, -5, 10, 10, 2, '#fff', 1.3); rr(1, -1.5, 10, 3, 0, viv ? '#ff5a5a' : '#9aa0ad', 0) }
      });
    });
  }

  const eyes = (x, y, r, a, c = '#ffe45a') => { for (const s of [-1, 1]) { path(() => { g.moveTo(x + s * r * .4, y + r * .1); g.lineTo(x + s * r * 2.3, y - r * .9); g.quadraticCurveTo(x + s * r * 2.3, y + r * .9, x + s * r * 1.2, y + r * .8); g.closePath() }, a ? '#ff4a3a' : c, 1.2); ci(x + s * r * 1.35, y + r * .1, r * .3, O, 0) } };
  const maw = (x, y, w, h) => { path(() => { g.moveTo(x - w, y); g.quadraticCurveTo(x, y + h * .5, x + w, y); g.quadraticCurveTo(x, y + h * 2.1, x - w, y) }, '#5a1024', 1.3); for (let i = -1; i <= 1; i++) poly([x + i * w * .5 - 2.4, y + h * .24, x + i * w * .5 + 2.4, y + h * .24, x + i * w * .5, y + h * .24 + 4], '#fff', 0) };
  // 小怪：便利貼、紙飛機手、蚊子信、檔案櫃
  function foe(k, q, t) {
    const a = q.wind, w = q.move ? sin(t * 12) * 5 : 0;
    if (k === 'fly') { const f = sin(t * 34) * .7; at(0, -15, 0, () => { for (const s of [-1, 1]) at(-3, -6, s * .5 - .4 + f * s, () => el(0, -10, 5, 11, 'rgba(210,235,255,.8)', 1)); rr(-12, -8, 24, 16, 2.5, a ? '#ffb0a0' : '#fff6dc'); ln([-12, -7, 0, 2, 12, -7], O, 1.4); ci(0, 1, 3.4, '#e23b4a', 1); eyes(4, -3, 2.6, a) }); return }
    if (k === 'tank') { limb([-9, -10, -10 + w * .5, -2], '#45505f', 7); limb([9, -10, 10 - w * .5, -2], '#45505f', 7); rr(-18, -50, 36, 42, 4, gr(-50, -8, a ? '#d88a80' : '#8a9aac', '#566476')); for (const y of [-34, -20]) { ln([-18, y, 18, y], O, 1.4); rr(-5, y + 4, 10, 3.4, 1.4, '#d7dee6', 1) } eyes(4, -42, 4, a); limb([16, -32, 24, -26, a ? 26 : 22, a ? -44 : -18], '#6c7b8c', 6); return }
    limb([-4, -12, -4 + w, -2], '#4b4660', 4.4); limb([4, -12, 4 - w, -2], '#4b4660', 4.4);
    if (k === 'toss') { limb([5, -22, 13, a ? -36 : -20], '#8a6ac0', 4.6); if (a) at(15, -41, t * 6, () => ci(0, 0, 5.4, '#f2f2ea', 1.3)); path(() => { g.moveTo(-11, -12); g.lineTo(-9, -38); g.lineTo(9, -38); g.lineTo(11, -12); g.closePath() }, gr(-38, -12, '#b79bea', '#7650b8')); el(0, -38, 9.4, 3, '#dcccff', 1.4); eyes(2, -28, 3.4, a); ln([-2, -20, 7, -20], O, 1.6) }
    else { at(0, -26, sin(t * 6) * .05, () => { limb([10, 2, 17, a ? -12 : 5], '#e8b830', 4.6); poly([-13, -14, 13, -14, 13, 10, 6, 15, -13, 15], a ? '#ffa890' : gr(-14, 15, '#fff08a', '#f2c83e')); poly([13, 10, 6, 15, 6, 10], '#d8a028', 1.2); eyes(1, -4, 3.6, a); maw(1, 4, 6, 3); ln([-8, 11, 2, 11], '#b88a1c', 1.2) }) }
  }

  // 魔王（寬約 64、高約 76），a＝正在蓄力，big＝巨大版（多畫角）
  const legs = (t, c, d = 12, mv) => { const w = mv ? sin(t * 10) * 5 : 0; for (const s of [-1, 1]) { limb([s * d, -14, s * (d + 2) + s * w, -3], c, 7); el(s * (d + 2) + s * w + 2, -2.4, 8, 3.8, c, 1.6) } };
  const arm = (s, x, y, a, c, t) => { const u = a ? -26 : 14 + sin(t * 4 + s) * 3; limb([x * s, y, (x + 12) * s, y + (a ? -8 : 12), (x + 12) * s, y + u], c, 6.4); ci((x + 12) * s, y + u, 6, c, 1.6) };
  const BOSS = {
    clock(a, t, mv) { legs(t, '#8a2c3c', 13, mv); for (const s of [-1, 1]) at(s * 17, -66, s * .5 + (a ? sin(t * 50) * .2 : 0), () => { path(() => { g.arc(0, 0, 11, Math.PI, 0); g.closePath() }, gr(-10, 0, '#ffe58a', '#d89a20')); ln([0, 0, 0, 5], O, 3) }); arm(-1, 24, -40, a, '#c23a4e', t); arm(1, 24, -40, a, '#c23a4e', t); ci(0, -40, 29, gr(-69, -11, '#ff7a7a', '#b0243c'), 2.2); ci(0, -40, 22, '#fff8ea', 1.6); for (let i = 0; i < 12; i++) ci(sin(i * T / 12) * 18.6, -40 - cos(i * T / 12) * 18.6, i % 3 ? .9 : 1.7, O, 0); eyes(2, -46, 5, a); maw(2, -33, 10, 5) },
    car(a, t, mv) { const b = mv ? sin(t * 40) : 0; for (const x of [-21, 19]) { ci(x, -9, 9.4, '#2c2a36', 2); ci(x, -9, 4, '#b8bcc8', 1.2) } at(0, b, 0, () => { path(() => { g.moveTo(-34, -12); g.lineTo(-34, -32); g.quadraticCurveTo(-24, -36, -18, -56); g.quadraticCurveTo(0, -64, 18, -56); g.quadraticCurveTo(22, -40, 36, -34); g.lineTo(37, -12); g.closePath() }, gr(-62, -10, '#ffb046', '#d8542a'), 2.2); path(() => { g.moveTo(-22, -36); g.quadraticCurveTo(-18, -52, -14, -53); g.quadraticCurveTo(2, -58, 14, -53); g.lineTo(20, -36); g.closePath() }, '#cdeeff', 1.6); eyes(3, -43, 5.4, a); rr(-8, -31, 42, 6, 2, '#6c2a20', 1.2); maw(14, -23, 14, 5); ci(33, -30, 4.6, a ? '#fff' : '#ffe88a', 1.4); if (a) for (let i = 0; i < 3; i++) ci(-40 - i * 9, -14 - i * 4 - (t * 30 % 6), 5 - i, '#cfd2da', 1); rr(-14, -70, 26, 10, 2, '#ffe14a', 1.4); txt('塞車', -1, -64.6, 8, O) }) },
    paper(a, t, mv) { legs(t, '#3c4a78', 11, mv); arm(-1, 24, -38, a, '#5a6cb0', t); arm(1, 24, -38, a, '#5a6cb0', t); for (let i = 0; i < 6; i++) at(sin(i * 2.3 + t * 2) * 1.6, -14 - i * 7, sin(i * 1.7) * .05, () => rr(-26, -7, 52, 8, 1.4, i % 2 ? '#fdfdf6' : '#dfe6f2', 1.4)); at(0, -54, a ? sin(t * 40) * .03 : 0, () => { rr(-27, -20, 54, 25, 3, gr(-20, 5, '#7f92dc', '#3f4f98'), 2); eyes(2, -9, 5.4, a); maw(2, -2.4, 10, 3.2) }); poly([-4, -44, 4, -44, 6, -22, 0, -16, -6, -22], '#d8384a', 1.5); txt('會', -16, -24, 9, '#3f4f98') },
    coin(a, t, mv) { legs(t, '#8a5410', 13, mv); arm(-1, 26, -38, a, '#e0a020', t); arm(1, 26, -38, a, '#e0a020', t); ci(0, -42, 31, gr(-73, -11, '#ffe884', '#d98e14'), 2.2); ci(0, -42, 25, gr(-67, -17, '#ffd650', '#f0ac28'), 1.6); eyes(2, -48, 5.6, a); maw(2, -35, 11, 5.4); at(18, -72, .25 + sin(t * 3) * .06, () => { poly([-15, -8, 9, -8, 17, 0, 9, 8, -15, 8], '#fff', 1.6); txt('+20', -2, .6, 10, '#d8283c') }) },
    ac(a, t, mv) { legs(t, '#5a7f96', 14, mv); arm(-1, 34, -46, a, '#b5d3e2', t); arm(1, 34, -46, a, '#b5d3e2', t); rr(-37, -68, 74, 48, 7, gr(-68, -20, '#ffffff', '#b4cfe0'), 2.2); eyes(2, -54, 6, a, '#7fe8ff'); rr(-29, -40, 58, 13, 3, '#2a4860', 1.5); for (let i = 0; i < 3; i++) ln([-26, -37 + i * 4, 26, -37 + i * 4], '#7fb4d0', 1.4); txt('16°', 25, -61, 8, '#2f9ad0'); for (let i = 0; i < 5; i++) poly([-24 + i * 11, -20, -17 + i * 11, -20, -20.5 + i * 11, -10 - i % 2 * 4], '#d8f6ff', 1.2) },
    storm(a, t, mv) { for (let i = 0; i < 6; i++) { const w = 12 + i * 5.4, x = sin(t * 7 + i * .8) * 4; el(x, -6 - i * 10, w, 7.5, gr(-14 - i * 10, 2 - i * 10, i % 2 ? '#a6b8dc' : '#dfe8fa', '#6579ad'), 1.8) } at(sin(t * 7 + 3.4) * 4, -52, 0, () => { eyes(2, 0, 6.6, a, '#c6ffb0'); maw(2, 10, 13, 5) }); for (let i = 0; i < 3; i++) { const q = t * 4 + i * 2.1; at(cos(q) * 40, -34 - i * 12 + sin(q) * 6, q * 2, () => rr(-4, -3, 8, 6, 1, ['#78b85a', '#e8c050', '#e07a50'][i], 1.2)) } },
    boss(a, t, mv) { legs(t, '#1e2038', 13, mv); arm(-1, 25, -46, a, '#34385e', t); arm(1, 25, -46, a, '#34385e', t); path(() => { g.moveTo(-28, -52); g.quadraticCurveTo(0, -62, 28, -52); g.lineTo(23, -12); g.lineTo(-23, -12); g.closePath() }, gr(-56, -12, '#4c5288', '#1f2140'), 2.2); poly([-9, -54, 9, -54, 0, -34], '#fff', 1.4); poly([-3, -50, 3, -50, 5, -26, 0, -20, -5, -26], '#e0384c', 1.4); ci(0, -66, 18, gr(-84, -48, '#cbb8ea', '#7c62b4'), 2.2); path(() => { g.moveTo(-17, -70); g.quadraticCurveTo(-12, -88, 2, -83); g.quadraticCurveTo(16, -86, 17, -69); g.quadraticCurveTo(0, -78, -17, -70) }, '#24203a', 1.6); eyes(1, -65, 5, a); maw(1, -57, 8, 4); at(33, -20, .1, () => { rr(-9, -4, 18, 16, 2, '#e8e2d0', 1.4); txt('加班', 0, 4.4, 7, '#c02840') }) }
  };
  const boss = (k, a, t, mv) => BOSS[k](a, t, mv);

  // 路人機器人：公車＋鐵捲門＋機車變成的，也是灰的
  function robo(q, t, viv) {
    const c = viv ? '#ff6a5a' : '#a9afbb', d = viv ? '#b02c3c' : '#6d7482', lt = '#eef1f5', w = q.move ? sin(t * 8) * 5 : 0, p = q.atk || 0;
    for (const s of [-1, 1]) { limb([s * 13, -30, s * 15 + s * w * .5, -12], d, 13); rr(s * 15 - 12 + s * w * .5, -12, 27, 12, 3, c, 2) }
    limb([-22, -72, -36, -58, -30, -42], d, 11);
    rr(-27, -86, 54, 58, 7, gr(-86, -28, c, d), 2.4); rr(-21, -80, 42, 21, 4, '#bfe6fa', 1.8); ln([0, -80, 0, -59], O, 1.6); rr(-20, -55, 40, 9, 2, '#23232f', 1.4); txt('404 路人', 0, -50, 7, '#ffcf4a'); for (const s of [-1, 1]) ci(s * 19, -38, 4.4, '#fff3a8', 1.6); for (let i = 0; i < 3; i++) ln([-11, -41 + i * 4, 11, -41 + i * 4], O, 1.3);
    rr(-12, -108, 24, 21, 5, gr(-108, -87, lt, c), 2.2); rr(-7, -101, 19, 8, 2, '#2b2838', 1.4); ci(0, -97, 1.6, '#fff', 0); ci(7, -97, 1.6, '#fff', 0); rr(-16, -114, 32, 7, 3, d, 1.8); ln([-9, -114, -9, -121], O, 2.4); ci(-9, -122, 2.6, '#ff5a4a', 1.2);
    if (q.guard) { limb([20, -72, 34, -64, 34, -76], c, 12); at(42, -66, 0, () => { rr(-6, -34, 15, 68, 4, gr(-34, 34, '#dfe5ee', '#8f98a8'), 2.2); for (let i = 0; i < 7; i++) ln([-4, -26 + i * 8.6, 7, -26 + i * 8.6], O, 1.1) }) }
    else { const x = 30 + p * 44, y = -56 - p * 8; limb([20, -72, 26 + p * 20, -60, x, y], c, 12); rr(x - 7, y - 9, 20, 18, 5, lt, 2); ln([x + 3, y - 4, x + 11, y - 4], O, 1.2); ln([x + 3, y + 2, x + 11, y + 2], O, 1.2) }
  }

  // 背景
  const TH = [
    { s: ['#ffd9a8', '#ffeed2'], f: '#f0c49a', n: '#d99f78', g: ['#b98a68', '#8a6048'], w: '#fff6d0', z: 'home' }, { s: ['#8fd0f5', '#e4f5ff'], f: '#a9cfe2', n: '#7ba6c0', g: ['#6e7482', '#4c5160'], w: '#e8f8ff', z: 'road' },
    { s: ['#d5dcee', '#f3f5fb'], f: '#bcc7e0', n: '#94a2c6', g: ['#8c86a0', '#645e7a'], w: '#ffffff', z: 'office' }, { s: ['#ffbd80', '#ffe7a8'], f: '#e89a6a', n: '#c2704c', g: ['#a06a50', '#704434'], w: '#fff0a0', z: 'road' },
    { s: ['#b2e0ee', '#e9fbff'], f: '#95c5d8', n: '#6b9fb8', g: ['#7a98ac', '#546e82'], w: '#ffffff', z: 'office' }, { s: ['#46536e', '#8492ab'], f: '#5a6985', n: '#3e4a63', g: ['#4e586a', '#343c4c'], w: '#ffe08a', z: 'rain' }, { s: ['#251c4c', '#6e4684'], f: '#3c2e66', n: '#2a2050', g: ['#4a4066', '#2c2442'], w: '#ffd86a', z: 'office' }
  ];
  const h = (a, b) => { const q = sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q) };
  // cam：鏡頭左緣；W、H：畫面單位；gy：地面 y
  function bg(i, cam, W, H, gy, t, tall) {
    const q = TH[i]; g.fillStyle = gr(0, gy, q.s[0], q.s[1]); g.fillRect(0, 0, W, gy);
    if (i === 6) { ci(W * .78, gy * .3, 17, '#fff4c8', 0); ci(W * .78 - 7, gy * .3 - 4, 15, '#352a5c', 0) } else if (i !== 5) { ci(W * .8, gy * .28, 16, '#ffffff', 0) }
    if (i !== 6) for (let k = 0; k < 4; k++) { const x = ((h(k, 3) * 600 - cam * .06 - t * 3) % (W + 140) + W + 140) % (W + 140) - 70, y = 26 + h(k, 9) * gy * .35; g.globalAlpha = i === 5 ? .35 : .8; for (const [a, b, r] of [[-15, 3, 9], [0, 0, 13], [15, 4, 9]]) ci(x + a, y + b, r, i === 5 ? '#2c3548' : '#fff', 0); g.globalAlpha = 1 }
    for (const [L, sp, col, bw, mn, mx] of [[1, .2, q.f, 54, .32, .66], [2, .48, q.n, 74, .2, .44]]) for (let k = Math.floor(cam * sp / bw) - 1; k * bw - cam * sp < W + bw; k++) {
      const x = k * bw - cam * sp, bh = gy * (mn + h(k, L) * (mx - mn)) * (tall ? .62 : 1), y = gy - bh; g.fillStyle = col; g.fillRect(x, y, bw - 5, bh); if (h(k, L + 5) > .55) g.fillRect(x + bw * .3, y - 9, 13, 9);
      g.fillStyle = q.w; for (let a = 0; a < Math.floor((bw - 14) / 13); a++) for (let b = 0; b < bh / 15 - 1; b++) if (h(k * 9 + a, b + L * 7) > .45) { g.globalAlpha = L === 1 ? .35 : .6; g.fillRect(x + 7 + a * 13, y + 8 + b * 15, 6, 7) } g.globalAlpha = 1 }
    if (!tall) for (let k = Math.floor(cam / 130) - 1; k * 130 - cam < W + 60; k++) { const x = k * 130 - cam + 30; at(x, gy, 0, () => {
      if (q.z === 'office') { rr(-20, -22, 42, 4, 1, '#c9b090', 1.4); ln([-16, -18, -16, 0], O, 2.4); ln([18, -18, 18, 0], O, 2.4); rr(-6, -38, 18, 13, 2, '#39405a', 1.4); rr(-4, -36, 14, 9, 1, '#9fd6f2', 0); ln([3, -25, 3, -22], O, 2) }
      else if (k % 2) { ln([0, 0, 0, -84], O, 4.4); ln([0, 0, 0, -84], '#6b7686', 2.4); ln([0, -84, 17, -88], O, 4); el(21, -87, 7, 3.4, '#fff2b0', 1.4) }
      else if (q.z === 'home') { rr(-22, -20, 44, 12, 4, '#8fb4e0', 1.5); rr(-22, -24, 13, 8, 3, '#fff', 1.4); ln([-20, -8, -20, 0], O, 3); ln([20, -8, 20, 0], O, 3) }
      else { rr(-15, -30, 34, 30, 3, ['#e8604c', '#4c9ce0', '#5cb86a'][Math.abs(k / 2) % 3], 1.6); rr(-11, -26, 26, 13, 1, '#eafaff', 1.2); rr(-8, -9, 13, 5, 1, '#33303f', 1) } }) }
    g.fillStyle = gr(gy, H, q.g[0], q.g[1]); g.fillRect(0, gy, W, H - gy); g.fillStyle = O; g.globalAlpha = .55; g.fillRect(0, gy - .8, W, 1.8); g.globalAlpha = .16; g.fillStyle = '#fff';
    for (let k = Math.floor(cam / 58) - 1; k * 58 - cam < W; k++) g.fillRect(k * 58 - cam, gy + 18, 30, 3.4); g.globalAlpha = 1;
    if (q.z === 'rain') { g.globalAlpha = .4; for (let k = 0; k < 46; k++) { const y = (h(k, 1) * H + t * 520) % H, x = ((h(k, 2) * W * 1.4 - y * .35 - cam * .4) % W + W) % W; ln([x, y, x - 5, y + 14], '#dbe8ff', 1) } g.globalAlpha = 1 }
  }
  function shot(b, t) {
    if (b.k === 'card') at(0, 0, t * 9, () => { rr(-8, -5, 16, 10, 1, '#fff', 1.4); ln([-5, -1.4, 2, -1.4], '#888', 1.2); ln([-5, 1.6, 4, 1.6], '#aaa', 1) });
    else if (b.k === 'lunch') at(0, 0, sin(t * 7) * .3, () => { rr(-12, -8, 24, 16, 2.4, '#d08a4a', 1.6); rr(-9, -5.4, 11, 11, 1, '#fff', 1); ci(-3.5, 0, 2.2, '#d8283c', 0); rr(4, -5.4, 6, 11, 1, '#68b04c', 1) });
    else if (b.k === 'junk') at(0, 0, t * 9, () => { poly([-7, -2, -2, -7, 5, -5, 7, 2, 2, 7, -5, 5], '#f2f2ea', 1.5); ln([-3, -2, 2, 1, 0, 4], '#999', 1) });
    else if (b.k === 'boss') { ci(0, 0, 10 + sin(t * 20), '#ff5a4a', 1.8); ci(0, 0, 5, '#fff0a0', 0) }
    else at(0, 0, t * 5, () => { ci(0, 0, 13, '#ff7a3a', 1.8); ci(0, 0, 8, '#ffd84a', 1.2); txt('!', 0, .6, 12, O) });
  }
  root.SQArt = { use, hero, foe, boss, robo, bg, shot, at, rr, ci, el, ln, poly, txt, path, gr, h };
})(window);
