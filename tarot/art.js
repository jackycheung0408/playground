// 牌面與牌背：全部程式畫的原創線條圖。座標 300×500，畫到任意寬度。
(function (root) {
  'use strict';
  const GOLD = '#d9bd7c', DIM = '#8d7a52', INK = '#f3ecdc', NAVY = '#161a30', NAVY2 = '#232a4a', TAU = Math.PI * 2;
  const FONT = 'Cubic11,"PingFang TC","Noto Sans TC",sans-serif';
  const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];

  function pen(x) {
    const P = {
      line(...p) { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke() },
      shape(p, fill) { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.closePath(); if (fill) { x.fillStyle = fill; x.fill() } x.stroke() },
      circle(cx, cy, r, fill) { x.beginPath(); x.arc(cx, cy, r, 0, TAU); if (fill) { x.fillStyle = fill; x.fill() } x.stroke() },
      dot(cx, cy, r, c) { x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fillStyle = c || GOLD; x.fill() },
      arc(cx, cy, r, a, b, ccw) { x.beginPath(); x.arc(cx, cy, r, a, b, !!ccw); x.stroke() },
      curve(a, b, c, d, e, f, g, h) { x.beginPath(); x.moveTo(a, b); x.bezierCurveTo(c, d, e, f, g, h); x.stroke() },
      star(cx, cy, R, r, n, fill, rot) { const p = []; for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (rot || 0) + i * Math.PI / n, q = i % 2 ? r : R; p.push(cx + Math.cos(a) * q, cy + Math.sin(a) * q) } P.shape(p, fill) },
      rays(cx, cy, a, b, n, from, to) { const f = from || 0, span = (to == null ? TAU : to) - f, full = to == null; for (let i = 0; i < (full ? n : n + 1); i++) { const t = f + span * i / n, k = i % 2 ? b * .85 : b; P.line(cx + Math.cos(t) * a, cy + Math.sin(t) * a, cx + Math.cos(t) * k, cy + Math.sin(t) * k) } },
      moon(cx, cy, r, fill) { x.beginPath(); x.arc(cx, cy, r, -Math.PI * .42, Math.PI * .42, true); x.quadraticCurveTo(cx - r * .25, cy, cx + r * Math.cos(Math.PI * .42), cy - r * Math.sin(Math.PI * .42)); x.closePath(); x.fillStyle = fill || GOLD; x.fill() },
      suit(id, cx, cy, s, col) {   // s：高度
        x.save(); x.translate(cx, cy); x.scale(s / 100, s / 100); x.strokeStyle = col; x.fillStyle = col; x.lineWidth = Math.max(3.4, 170 / s);
        if (id === 'w') { P.line(0, 50, 0, -38); P.dot(0, -44, 6, col); for (const [y, d] of [[-20, 1], [2, -1], [22, 1]]) P.curve(0, y, 8 * d, y - 4, 20 * d, y - 8, 22 * d, y - 20), P.curve(22 * d, y - 20, 8 * d, y - 18, 2 * d, y - 12, 0, y) }
        if (id === 'c') { x.beginPath(); x.moveTo(-30, -40); x.lineTo(30, -40); x.bezierCurveTo(30, 0, 14, 12, 0, 12); x.bezierCurveTo(-14, 12, -30, 0, -30, -40); x.closePath(); x.stroke(); P.line(0, 12, 0, 38); P.line(-22, 46, -8, 38, 8, 38, 22, 46); P.line(-22, 46, 22, 46); P.arc(0, -40, 18, .15, Math.PI - .15) }
        if (id === 's') { P.shape([0, -50, 8, -36, 6, 20, -6, 20, -8, -36]); P.line(0, -38, 0, 12); P.line(-24, 16, -14, 24, 14, 24, 24, 16); P.line(0, 24, 0, 42); P.circle(0, 47, 5) }
        if (id === 'p') { P.circle(0, 0, 46); P.circle(0, 0, 36); P.shape([0, -26, 26, 0, 0, 26, -26, 0]); P.dot(0, 0, 6, col) }
        x.restore();
      }
    };
    return P;
  }

  // 22 張大牌，畫在 (150,228) 周圍
  const MAJOR = [
    (P) => { P.circle(214, 130, 26); P.rays(214, 130, 34, 48, 12); P.line(40, 340, 170, 340, 188, 366, 200, 410); P.line(170, 340, 196, 344); for (let i = 0; i < 6; i++) P.dot(66 + i * 20, 328 - i * i * 1.2, 3); P.curve(92, 250, 110, 200, 140, 170, 170, 168); P.curve(92, 250, 130, 236, 160, 205, 170, 168); P.line(84, 266, 140, 200) },
    (P) => { P.curve(150, 140, 190, 96, 232, 184, 150, 140); P.curve(150, 140, 110, 96, 68, 184, 150, 140); P.line(60, 280, 240, 280); P.line(80, 280, 72, 400); P.line(220, 280, 228, 400); ['w', 'c', 's', 'p'].forEach((s, i) => P.suit(s, 84 + i * 44, 248, 52, GOLD)); P.line(150, 172, 150, 206); P.dot(150, 168, 4) },
    (P, x) => { for (const px of [62, 208]) { P.shape([px, 140, px + 30, 140, px + 30, 370, px, 370]); P.line(px - 6, 130, px + 36, 130); P.line(px - 6, 380, px + 36, 380); P.line(px + 10, 150, px + 10, 360); P.line(px + 20, 150, px + 20, 360) } P.moon(146, 232, 42); for (let i = 0; i < 4; i++) P.arc(150, 98 + i * 14, 58, .35, Math.PI - .35); P.moon(150, 356, 16, DIM) },
    (P) => { for (const [a, d] of [[150, 0], [104, -1], [196, 1]]) { P.line(150 + (a - 150) * .2, 390, a, 170); for (let k = 0; k < 5; k++) { const y = 176 + k * 20, px = a - d * k * 7; P.curve(px, y + 14, px - 20, y + 8, px - 20, y - 8, px, y); P.curve(px, y + 14, px + 20, y + 8, px + 20, y - 8, px, y) } } P.star(150, 120, 22, 9, 6); P.arc(150, 330, 40, 0, Math.PI) },
    (P) => { P.shape([96, 230, 204, 230, 204, 330, 96, 330]); P.shape([110, 244, 190, 244, 190, 316, 110, 316]); P.line(96, 330, 82, 380); P.line(204, 330, 218, 380); P.line(96, 230, 96, 190); P.line(204, 230, 204, 190); P.dot(96, 184, 7); P.dot(204, 184, 7); P.shape([112, 200, 104, 130, 130, 164, 150, 112, 170, 164, 196, 130, 188, 200]); P.line(40, 400, 92, 350, 118, 380); P.line(260, 400, 208, 350, 182, 380) },
    (P) => { P.arc(150, 220, 92, Math.PI, 0); P.line(58, 220, 58, 392); P.line(242, 220, 242, 392); P.line(46, 392, 254, 392); for (const d of [-1, 1]) { x2(P, d) } function x2(P, d) { const a = 150 - 52 * d, b = 150 + 40 * d; P.line(a, 350, b, 210); P.circle(b + 12 * d, 190, 24); P.circle(b + 12 * d, 190, 11); P.line(a + 13 * d, 328, a + 36 * d, 341); P.line(a + 24 * d, 309, a + 40 * d, 318) } P.star(150, 120, 14, 5, 4) },
    (P) => { P.circle(122, 290, 58); P.circle(178, 290, 58); P.circle(150, 146, 30); P.rays(150, 146, 40, 62, 16); P.dot(150, 290, 6); P.line(70, 390, 230, 390) },
    (P) => { P.shape([88, 220, 212, 220, 196, 320, 104, 320]); P.circle(84, 340, 42); P.circle(216, 340, 42); for (const c of [84, 216]) { P.dot(c, 340, 5); P.rays(c, 340, 8, 40, 8) } P.line(88, 220, 100, 150); P.line(212, 220, 200, 150); P.arc(150, 150, 50, Math.PI, 0); P.star(150, 126, 10, 4, 5); P.star(120, 142, 6, 2.5, 5); P.star(180, 142, 6, 2.5, 5); P.line(150, 300, 150, 244); P.line(132, 262, 150, 242, 168, 262) },
    (P) => { P.circle(150, 270, 56); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, c = Math.cos(a), s = Math.sin(a); P.curve(150 + c * 64, 270 + s * 64, 150 + c * 92 - s * 8, 270 + s * 92 + c * 8, 150 + c * 104 - s * 2, 270 + s * 104 + c * 2, 150 + c * 112 + s * 12, 270 + s * 112 - c * 12) } P.arc(128, 262, 12, .2, Math.PI - .2); P.arc(172, 262, 12, .2, Math.PI - .2); P.shape([141, 282, 159, 282, 150, 293]); P.line(150, 293, 150, 303); P.curve(150, 126, 176, 98, 204, 154, 150, 126); P.curve(150, 126, 124, 98, 96, 154, 150, 126) },
    (P) => { P.line(96, 400, 112, 90); P.arc(130, 92, 18, Math.PI, 0); P.line(148, 92, 162, 160); P.shape([130, 190, 194, 190, 210, 300, 114, 300]); P.shape([140, 160, 184, 160, 194, 190, 130, 190]); P.line(108, 300, 216, 300, 204, 320, 120, 320, 108, 300); P.star(162, 244, 32, 12, 6, GOLD); P.rays(162, 244, 72, 96, 18) },
    (P) => { P.circle(150, 250, 100); P.circle(150, 250, 76); P.circle(150, 250, 20); P.rays(150, 250, 20, 76, 8); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + TAU / 16; P.dot(150 + Math.cos(a) * 88, 250 + Math.sin(a) * 88, 5) } P.shape([150, 120, 164, 146, 136, 146], GOLD); P.shape([150, 380, 164, 356, 136, 356]); for (const c of [[58, 120], [242, 120], [58, 390], [242, 390]]) P.star(c[0], c[1], 12, 4, 4) },
    (P) => { P.line(150, 100, 150, 400); P.shape([143, 122, 150, 92, 157, 122], GOLD); P.line(124, 360, 176, 360); P.line(62, 180, 238, 180); P.dot(150, 180, 9); for (const c of [62, 238]) { P.line(c - 34, 278, c, 180, c + 34, 278); P.arc(c, 278, 34, 0, Math.PI); P.line(c - 34, 278, c + 34, 278) } },
    (P) => { P.line(54, 120, 246, 120); P.line(66, 120, 66, 400); P.line(234, 120, 234, 400); P.line(150, 120, 150, 196); P.shape([98, 204, 202, 204, 150, 312]); P.line(150, 196, 150, 204); P.circle(150, 338, 26); P.rays(150, 338, 34, 50, 14) },
    (P) => { P.line(92, 130, 208, 130); P.line(92, 340, 208, 340); P.curve(102, 130, 102, 200, 140, 214, 146, 235); P.curve(146, 235, 140, 256, 102, 270, 102, 340); P.curve(198, 130, 198, 200, 160, 214, 154, 235); P.curve(154, 235, 160, 256, 198, 270, 198, 340); P.shape([116, 166, 184, 166, 150, 210], GOLD); P.shape([112, 338, 150, 300, 188, 338], GOLD); P.line(150, 214, 150, 296); P.line(40, 390, 260, 390); P.arc(150, 390, 26, Math.PI, 0); P.rays(150, 390, 34, 46, 7, Math.PI, TAU) },
    (P) => { const cup = (cx, cy, a) => P.suitAt('c', cx, cy, 86, a); cup(92, 170, .7); cup(208, 326, -.25); P.curve(122, 170, 170, 170, 190, 220, 196, 284); P.curve(114, 186, 154, 190, 176, 230, 184, 288); P.line(48, 400, 252, 400); P.arc(100, 400, 20, Math.PI, 0); P.arc(200, 400, 20, Math.PI, 0); P.star(218, 130, 18, 6, 4) },
    (P) => { P.curve(150, 190, 100, 190, 72, 140, 88, 96); P.curve(88, 96, 100, 148, 124, 160, 150, 160); P.curve(150, 190, 200, 190, 228, 140, 212, 96); P.curve(212, 96, 200, 148, 176, 160, 150, 160); const link = (cx, cy, rx, ry, P2) => P2.oval(cx, cy, rx, ry); [[108, 250], [108, 300], [192, 250], [192, 300]].forEach(([a, b], i) => link(a, b, i % 2 ? 24 : 14, i % 2 ? 14 : 30, P)); link(108, 352, 14, 30, P); link(192, 352, 14, 30, P); P.line(122, 224, 150, 196, 178, 224); P.shape([134, 226, 166, 226, 150, 262]); P.line(70, 396, 230, 396) },
    (P) => { P.shape([112, 176, 188, 176, 200, 390, 100, 390]); P.line(104, 176, 104, 152, 124, 152, 124, 164, 140, 164, 140, 152, 160, 152, 160, 164, 176, 164, 176, 152, 196, 152, 196, 176); P.shape([140, 240, 160, 240, 160, 272, 140, 272]); P.arc(150, 390, 18, Math.PI, 0); P.shape([232, 70, 178, 136, 198, 140, 160, 196, 224, 122, 202, 118], GOLD); P.shape([66, 210, 80, 204, 84, 220]); P.shape([232, 250, 246, 262, 228, 268]); P.shape([60, 300, 72, 310, 58, 316]); P.line(100, 120, 118, 144); P.line(72, 154, 96, 168) },
    (P) => { P.star(150, 196, 74, 22, 8, GOLD); P.circle(150, 196, 90); [[62, 100], [110, 80], [190, 80], [238, 100], [62, 284], [238, 284], [150, 310]].forEach(([a, b]) => P.star(a, b, 11, 4, 8)); for (let i = 0; i < 3; i++) { const y = 346 + i * 22; P.curve(52 + i * 12, y, 90, y - 16, 112, y + 16, 150, y); P.curve(150, y, 188, y - 16, 210, y + 16, 248 - i * 12, y) } },
    (P) => { P.circle(150, 160, 62); P.moon(148, 160, 54); for (let i = 0; i < 9; i++) P.dot(78 + i * 18, 250 + (i % 3) * 9, 3); for (const c of [50, 220]) { P.shape([c, 270, c + 30, 270, c + 30, 370, c, 370]); P.line(c - 4, 270, c + 15, 244, c + 34, 270) } P.curve(120, 410, 190, 370, 110, 340, 150, 290); P.curve(162, 410, 224, 368, 130, 338, 156, 290); P.line(36, 370, 112, 370); P.line(188, 370, 264, 370) },
    (P) => { P.circle(150, 200, 56); P.circle(150, 200, 40); P.dot(150, 200, 14); P.rays(150, 200, 68, 116, 24); P.line(40, 344, 260, 344); for (const c of [80, 150, 220]) { P.line(c, 410, c, 372); P.star(c, 368, 14, 7, 8); P.arc(c - 9, 396, 9, 0, Math.PI * .6); } },
    (P) => { P.line(74, 110, 190, 198); P.line(86, 96, 202, 182); P.shape([190, 198, 202, 182, 248, 196, 214, 244]); P.line(74, 110, 86, 96); P.line(104, 132, 116, 118); P.rays(228, 222, 30, 74, 6, Math.PI * .28, Math.PI * .8); for (const c of [82, 150, 218]) { P.shape([c - 30, 360, c + 30, 360, c + 22, 384, c - 22, 384]); P.line(c, 360, c, 320); P.circle(c, 310, 10); P.line(c - 18, 302, c, 334, c + 18, 302) } },
    (P) => { for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, cx = 150 + Math.cos(a) * 90, cy = 250 + Math.sin(a) * 128, t = Math.atan2(Math.cos(a) * 128, -Math.sin(a) * 90); P.leaf(cx, cy, 17, t) } P.star(150, 250, 56, 14, 4); P.star(150, 250, 28, 9, 4, GOLD, Math.PI / 4); P.circle(150, 250, 68); for (const c of [[50, 100], [250, 100], [50, 400], [250, 400]]) { P.circle(c[0], c[1], 14); P.dot(c[0], c[1], 4) } }
  ];

  const PIPS = {
    2: [[150, 160], [150, 312]], 3: [[150, 148], [100, 302], [200, 302]], 4: [[100, 160], [200, 160], [100, 312], [200, 312]],
    5: [[92, 146], [208, 146], [150, 236], [92, 326], [208, 326]], 6: [[104, 138], [196, 138], [104, 236], [196, 236], [104, 334], [196, 334]],
    7: [[92, 138], [208, 138], [150, 186], [92, 236], [208, 236], [92, 334], [208, 334]],
    8: [[104, 120], [196, 120], [104, 198], [196, 198], [104, 276], [196, 276], [104, 354], [196, 354]],
    9: [[80, 140], [150, 140], [220, 140], [80, 236], [150, 236], [220, 236], [80, 332], [150, 332], [220, 332]],
    10: [[80, 138], [150, 138], [220, 138], [66, 236], [122, 236], [178, 236], [234, 236], [80, 334], [150, 334], [220, 334]]
  };
  const SIZE = { 2: 128, 3: 112, 4: 112, 5: 92, 6: 86, 7: 80, 8: 68, 9: 74, 10: 66 };

  function extend(x, P) {
    P.suitAt = (id, cx, cy, s, a) => { x.save(); x.translate(cx, cy); x.rotate(a); P.suit(id, 0, 0, s, GOLD); x.restore() };
    P.oval = (cx, cy, rx, ry) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, TAU); x.stroke() };
    P.leaf = (cx, cy, l, a) => { x.save(); x.translate(cx, cy); x.rotate(a); P.curve(-l, 0, -l / 3, -l * .6, l / 3, -l * .6, l, 0); P.curve(-l, 0, -l / 3, l * .6, l / 3, l * .6, l, 0); x.restore() };
    return P;
  }
  function frame(x, P, top, bot) {
    const g = x.createLinearGradient(0, 0, 0, 500); g.addColorStop(0, top); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, 0, 300, 500);
    x.strokeStyle = GOLD; x.lineWidth = 2; x.strokeRect(9, 9, 282, 482); x.strokeStyle = DIM; x.lineWidth = 1; x.strokeRect(16, 16, 268, 468);
  }
  function face(x, card) {
    const P = extend(x, pen(x)), suit = card.suit && root.TAROT.SUITS.find(s => s.id === card.suit);
    frame(x, P, NAVY2, NAVY);
    x.lineCap = x.lineJoin = 'round'; x.strokeStyle = GOLD; x.lineWidth = 2.4;
    if (!suit) MAJOR[card.rank](P, x);
    else if (card.rank === 1) { x.strokeStyle = DIM; P.circle(150, 236, 106); P.rays(150, 236, 114, 128, 36); P.suit(suit.id, 150, 236, 168, suit.col) }
    else if (card.rank <= 10) PIPS[card.rank].forEach(([a, b]) => P.suit(suit.id, a, b, SIZE[card.rank], suit.col));
    else {
      x.strokeStyle = DIM; P.arc(150, 260, 108, Math.PI, 0); P.line(42, 260, 42, 380, 258, 380, 258, 260); P.suit(suit.id, 150, 278, 160, suit.col); x.strokeStyle = GOLD; x.fillStyle = GOLD;
      if (card.rank === 11) { P.line(150, 90, 150, 146); P.shape([150, 92, 188, 104, 150, 116], GOLD) }
      if (card.rank === 12) { P.line(118, 122, 150, 96, 182, 122); P.line(118, 146, 150, 120, 182, 146) }
      if (card.rank === 13) { P.arc(150, 118, 30, .15, Math.PI - .15); P.dot(150, 112, 10); P.dot(112, 118, 4); P.dot(188, 118, 4); P.dot(150, 82, 4) }
      if (card.rank === 14) { P.shape([112, 144, 104, 92, 130, 118, 150, 80, 170, 118, 196, 92, 188, 144]); P.line(112, 132, 188, 132) }
    }
    x.fillStyle = GOLD; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '400 24px ' + FONT; x.fillText(!suit ? ROMAN[card.rank] : card.rank <= 10 ? ROMAN[card.rank] : card.name.slice(2), 150, 42);
    x.strokeStyle = DIM; x.lineWidth = 1; P.line(60, 428, 240, 428);
    x.fillStyle = INK; x.font = '400 32px ' + FONT; x.fillText(card.name, 150, 458);
  }
  function back(x) {
    const P = extend(x, pen(x));
    frame(x, P, '#2b2147', '#181430'); x.strokeStyle = DIM; x.lineWidth = 1.4;
    x.save(); x.beginPath(); x.rect(16, 16, 268, 468); x.clip(); for (let i = -7; i <= 7; i++) P.line(150 + i * 40 - 234, 16, 150 + i * 40 + 234, 484); x.restore();
    x.fillStyle = '#1d1838'; x.strokeStyle = GOLD; x.lineWidth = 2.4; P.shape([150, 130, 236, 250, 150, 370, 64, 250], '#1d1838');
    P.circle(150, 250, 56); P.moon(146, 250, 40); P.star(176, 232, 11, 4, 4, GOLD); P.star(150, 108, 12, 4, 4, GOLD); P.star(150, 392, 12, 4, 4, GOLD);
  }
  // 回傳畫好的 canvas；w 是實際像素寬
  function canvas(w, draw, rev) {
    const c = document.createElement('canvas'), k = w / 300; c.width = Math.round(w); c.height = Math.round(w * 5 / 3);
    const x = c.getContext('2d'); x.scale(k, k); if (rev) { x.translate(300, 500); x.rotate(Math.PI) } draw(x); return c;
  }
  root.TAROTART = { face: (card, w, rev) => canvas(w, x => face(x, card), rev), back: w => canvas(w, back), drawFace: face, drawBack: back, FONT };
})(typeof window !== 'undefined' ? window : globalThis);
