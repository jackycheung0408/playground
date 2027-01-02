/* 寶島地產王：自己畫的小圖示（畫面不用 emoji，各家手機長得才一樣）。ESIcon.draw(g, 名稱, 中心x, 中心y, 大小)，座標以 24×24 設計。 */
(function (root) {
  'use strict';
  const K = '#3a1a08', TAU = Math.PI * 2;
  let g;
  const path = (f, fill, w = 1.4, stroke = K) => { g.beginPath(); f(); if (fill) { g.fillStyle = fill; g.fill() } if (w) { g.strokeStyle = stroke; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke() } };
  const box = (x, y, w, h, fill, r = 1.5, sw = 1.4, sc) => path(() => g.roundRect(x, y, w, h, r), fill, sw, sc);
  const dot = (x, y, r, fill, sw = 1.4) => path(() => g.arc(x, y, r, 0, TAU), fill, sw);
  const poly = (p, fill, sw = 1.4, sc) => path(() => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath() }, fill, sw, sc);
  const line = (p, c = K, w = 2) => path(() => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]) }, null, w, c);
  const star = (x, y, r, fill, n = 8, k = .5) => poly(Array.from({ length: n * 2 }, (_, i) => { const a = i / n * Math.PI - Math.PI / 2, d = i % 2 ? r * k : r; return [x + Math.cos(a) * d, y + Math.sin(a) * d] }).flat(), fill);
  const heart = (x, y, r, fill) => path(() => { g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.9, y - r * .3, x - r * .5, y - r * 1.4, x, y - r * .4); g.bezierCurveTo(x + r * .5, y - r * 1.4, x + r * 1.9, y - r * .3, x, y + r) }, fill);
  const SK = '#ffd8b4';
  const finger = (a, len, x = 0, y = 2) => { g.save(); g.translate(x, y); g.rotate(a); box(-2, -len, 4, len, SK, 2); g.restore() };
  const palm = () => box(-6.5, -1, 13, 12, SK, 5);

  const ART = {
    die() { box(-9, -9, 18, 18, '#fff', 4); for (const [x, y] of [[-4, -4], [0, 0], [4, 4], [4, -4], [-4, 4]]) dot(x, y, 1.7, '#c8302a', 0) },
    block() { for (const x of [-7, 7]) line([x, -2, x, 10], '#6a5a4a', 2.6); box(-11, -6, 22, 9, '#fff', 2); for (const x of [-8, -1, 6]) poly([x, -6, x + 4, -6, x, 3, x - 3, 3], '#e8801c', 0); box(-11, -6, 22, 9, null, 2); dot(-7, -9, 2.4, '#ffd23a'); dot(7, -9, 2.4, '#ffd23a') },
    ticket() { box(-11, -7, 22, 14, '#ff8a9a', 3); line([4, -6, 4, 6], '#fff', 1.4); star(-3, 0, 5, '#fff', 5, .45) },
    turn() { for (const s of [1, -1]) { g.save(); g.scale(s, s); path(() => g.arc(0, 0, 8, Math.PI * .95, Math.PI * 1.75), null, 3.4, '#2a6ad8'); poly([3.5, -10, 11, -5, 4, -1], '#2a6ad8', 1); g.restore() } },
    house() { box(-8, -1, 16, 11, '#fff2d0'); poly([-11, 0, 0, -10, 11, 0], '#d8503a'); box(-2.5, 3, 5, 7, '#8a5a30', 1) },
    scales() { line([0, -9, 0, 9]); line([-9, -6, 9, -6]); line([-6, 10, 6, 10]); for (const x of [-8, 8]) { line([x, -6, x - 3, 2], K, 1); line([x, -6, x + 3, 2], K, 1); path(() => g.arc(x, 2, 3.6, 0, Math.PI), '#ffd23a') } dot(0, -9, 2, '#ffd23a') },
    boom() { star(0, 0, 11, '#ff8a2a', 9, .55); star(0, 0, 6, '#ffe23a', 7, .55) },
    bill() { poly([-7, -10, 7, -10, 7, 10, 4.5, 8, 2, 10, -.5, 8, -3, 10, -5, 8, -7, 10], '#fff'); for (const y of [-5, -1, 3]) line([-4, y, 4, y], '#8a7a60', 1.5) },
    incense() { box(-7, 3, 14, 7, '#c8302a', 2); for (const x of [-4, 0, 4]) { line([x, 3, x, -6], '#b07a30', 1.4); dot(x, -6.5, 1.5, '#ff6a2a', 0) } line([-1, -9, 1, -11], '#a0a0a8', 1.2) },
    police() { box(-10, -1, 20, 8, '#34508a', 3); poly([-6, -1, -3.5, -7, 4, -7, 7, -1], '#dfe8f8'); box(-3, -10, 3, 3, '#e0402c', 1, 1); box(0, -10, 3, 3, '#2f8fe8', 1, 1); dot(-5.5, 7, 2.8, '#2a2a30'); dot(5.5, 7, 2.8, '#2a2a30') },
    wave() { box(-5, -3, 12, 12, SK, 4); for (let i = 0; i < 4; i++) finger(-.45 + i * .3, 10, -2 + i * 2, 0); for (const r of [12, 15]) path(() => g.arc(0, 0, r, -2.9, -2.3), null, 1.4, '#5a7a2a') },
    card() { box(-7, -10, 14, 20, '#7a4ac8', 3); star(0, 0, 5, '#fff', 5, .45) },
    mall() { box(-9, -6, 18, 16, '#ff9ab8'); box(-11, -10, 22, 5, '#c8307a'); for (const x of [-6, 2]) for (const y of [-2, 3]) box(x, y, 4, 3.4, '#fff', .5, 1) },
    hotel() { box(-7, -10, 14, 20, '#8ac0f0'); for (const x of [-4, 1]) for (const y of [-7, -2, 3]) box(x, y, 3, 3, '#fff', .5, 0); box(-2, 6, 4, 4, '#2a5a8a', .5, 0) },
    crown() { poly([-10, 7, -10, -6, -4.5, 0, 0, -9, 4.5, 0, 10, -6, 10, 7], '#ffd23a'); for (const [x, y] of [[-10, -6], [0, -9], [10, -6]]) dot(x, y, 1.6, '#e0402c', 1) },
    hospital() { box(-10, -10, 20, 20, '#fff', 4); box(-2.6, -7, 5.2, 14, '#e0302c', 1, 0); box(-7, -2.6, 14, 5.2, '#e0302c', 1, 0) },
    sleep() { for (const [x, y, s] of [[-6, 4, 6], [2, -4, 4.5]]) line([x - s / 2, y - s / 2, x + s / 2, y - s / 2, x - s / 2, y + s / 2, x + s / 2, y + s / 2], '#fff', 2.2) },
    cash() { box(-11, -6, 22, 12, '#7ac87a', 2); dot(0, 0, 3.6, '#e8f8e0', 1); for (const x of [-7.5, 7.5]) dot(x, 0, 1.2, '#2a6a3a', 0) },
    rock() { box(-8, -6, 16, 15, SK, 6); for (const x of [-4, 0, 4]) line([x, -5.5, x, 0], '#b07a58', 1.2); box(-9, 0, 9, 5, SK, 2.5) },
    scissors() { finger(-.28, 12, -1.5, 2); finger(.28, 12, 1.5, 2); palm() },
    paper() { for (let i = 0; i < 4; i++) finger(-.3 + i * .2, 12, -4.5 + i * 3, 2); finger(-1.25, 10, -4, 5); palm() },
    tea() { poly([-7, -5, 7, -5, 5, 10, -5, 10], '#d8a878'); box(-8.5, -8, 17, 3.4, '#fff', 1.5); line([2, -8, 6, -13], '#c8307a', 3); for (const [x, y] of [[-2.5, 6], [1.5, 7], [0, 3], [3.5, 4], [-3.5, 2]]) dot(x, y, 1.6, '#3a2014', 0) },
    heart() { heart(0, 0, 8, '#ff5a7a') },
    banana() { path(() => { g.moveTo(-9, -6); g.quadraticCurveTo(-6, 9, 10, 5); g.quadraticCurveTo(11, 7, 9, 8); g.quadraticCurveTo(-11, 14, -11, -5); g.closePath() }, '#ffd23a'); line([-9, -6, -10, -9], '#6a4a10', 2.4) },
    siren() { path(() => { g.arc(0, 2, 7, Math.PI, 0); g.closePath() }, '#e0302c'); box(-10, 2, 20, 6, '#6a6a78', 2); for (const [a, b, c, d] of [[-9, -4, -12, -7], [0, -8, 0, -12], [9, -4, 12, -7]]) line([a, b, c, d], '#ffd23a', 2.2) },
    // 地名小圖
    food() { line([0, -11, 0, 11], '#a8713c', 1.8); dot(0, -6, 4, '#e8a050'); dot(0, 1, 4, '#fff2d0'); dot(0, 8, 3.4, '#c8702a') },
    temple() { poly([-12, -2, -8, -4, 0, -10, 8, -4, 12, -2, 8, -2, -8, -2], '#d8502a'); box(-7, -2, 14, 11, '#ffd88a'); box(-2.5, 2, 5, 7, '#c8302a', .5) },
    anchor() { dot(0, -8, 2.6, null, 2); line([0, -5, 0, 9], '#2a5a9a', 2.6); line([-5, -2, 5, -2], '#2a5a9a', 2.4); path(() => g.arc(0, 1, 8.5, .25, Math.PI - .25), null, 2.6, '#2a5a9a') },
    plane() { poly([0, -11, 2, -6, 2, -2, 11, 3, 11, 5, 2, 2, 2, 7, 5, 10, -5, 10, -2, 7, -2, 2, -11, 5, -11, 3, -2, -2, -2, -6], '#dfe8f8') },
    train() { box(-8, -10, 16, 17, '#f08a2a', 4); box(-5.5, -7, 11, 6, '#dfefff', 1); for (const x of [-4, 4]) dot(x, 3, 1.5, '#fff', 0); line([-6, 10, -3, 7]); line([6, 10, 3, 7]) },
    mountain() { poly([-12, 9, -3, -8, 2, 1, 5, -3, 12, 9], '#4a9a5a'); poly([-6, -2.5, -3, -8, 0, -2.5, -3, -1], '#fff', 0) },
    water() { path(() => { g.moveTo(0, -11); g.bezierCurveTo(10, 0, 9, 10, 0, 10); g.bezierCurveTo(-9, 10, -10, 0, 0, -11) }, '#4aa8e8') },
    lantern() { line([0, -11, 0, -8]); path(() => g.ellipse(0, 0, 8, 7.5, 0, 0, TAU), '#e0402c'); box(-4, -9.5, 8, 3, '#ffd23a', 1, 1); box(-4, 6, 8, 3, '#ffd23a', 1, 1); line([0, 9, 0, 12], '#e0a020', 2) },
    tree() { box(-1.5, 3, 3, 8, '#8a5a30', 1, 1); dot(0, -2, 8, '#4aaa4a') },
    museum() { poly([-11, -3, 0, -10, 11, -3], '#f4ead4'); for (const x of [-7, 0, 7]) box(x - 1.5, -2, 3, 9, '#f4ead4', .5, 1); box(-11, 7, 22, 3, '#f4ead4', .5, 1) },
    lab() { poly([-3, -9, 3, -9, 3, -2, 9, 9, -9, 9, -3, -2], '#e8f8ff'); poly([-5.5, 3, 5.5, 3, 8, 8, -8, 8], '#6ac86a', 0); line([-4, -9, 4, -9]) },
    tower() { poly([-6, 10, -3, -5, 3, -5, 6, 10], '#fff'); box(-4, -9, 8, 5, '#ffd23a', 1); poly([-4, -9, 0, -12, 4, -9], '#e0402c', 1) },
    city() { box(-10, -3, 7, 13, '#a8c8e8', .5); box(-3, -10, 7, 20, '#7aa8d8', .5); box(4, -1, 6, 11, '#c8d8f0', .5) },
    home() { ART.house() }
  };
  ART.arrow = () => { poly([0, -11, 9, 0, 3.5, 0, 3.5, 10, -3.5, 10, -3.5, 0, -9, 0], '#ffb83a') };
  const DIR = { up: 0, right: 1, down: 2, left: 3 };
  function draw(ctx, name, x, y, size) {
    g = ctx; g.save(); g.translate(x, y); g.scale(size / 24, size / 24);
    if (DIR[name] != null) { g.rotate(DIR[name] * Math.PI / 2); ART.arrow() } else (ART[name] || ART.card)();
    g.restore();
  }
  root.ESIcon = { draw, names: Object.keys(ART).concat(Object.keys(DIR)) };
})(window);
