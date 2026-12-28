// 療癒小舖的像素圖：六種工作檯（160×160）、髒污、工具、拆到的小物（客人用 ../stall/art.js 的 person）
(function (root) {
  'use strict';
  const { spr, pick, hash } = PXA, H = Math.hypot, C = {}, O = '#2a1410', memo = (k, f) => C[k] || (C[k] = f());
  const COL = { k: '#2a2320', w: '#fffaf0', r: '#e2453c', R: '#9b2a24', o: '#ff9f1c', y: '#ffd34a', g: '#4cc36b', G: '#2f8a4a', b: '#4aa3d8', B: '#2f6fa8', c: '#9fe8f0', p: '#b07be0', n: '#8b5a2b', t: '#e9c48a', s: '#9aa3ad', m: '#ff8fb0' };
  // 拼磚圖案（12×12，. 是底色）
  const MOS = [
    ['錦鯉', '#2f6fa8', ['............', '....rrr.....', '..rrrwrr..r.', '.rkrrwwrrrr.', '.rrrwwwrrr..', '..rrrwrr.rr.', '....rrr...r.', '............', '.c..c...c...', 'c.cc.c.c.cc.', '....c.......', '............']],
    ['貓咪', '#e9c48a', ['............', '.o.......o..', '.oo.....oo..', '.ooooooooo..', '.ookoookoo..', '.ooooooooo..', '.owwmmmwwo..', '.owwwkwwwo..', '..owwwwwo...', '...ooooo..o.', '..ooooooo.o.', '..ooooooooo.']],
    ['梅花', '#fffaf0', ['............', '....mmm.....', '....mrm.....', '.mmm.m.mmm..', '.mrmyyymrm..', '.mmmyyymmm..', '...myyym....', '..mmm.mmm...', '..mrm.mrm...', '..mmm.mmm...', '.....G......', '....GG......']],
    ['愛心', '#ffd34a', ['............', '..rr...rr...', '.rrrr.rrrr..', '.rwrrrrrrr..', '.rwrrrrrrr..', '.rrrrrrrrr..', '..rrrrrrr...', '...rrrrr....', '....rrr.....', '.....r......', '............', '............']],
    ['日出', '#4aa3d8', ['............', '.....y......', '..y..y..y...', '...y...y....', '....yyy.....', 'yy.yyyyy.yy.', '...yyyyy....', '...yyyyy....', 'BBBBBBBBBBBB', 'BcBBcBBcBBcB', 'BBBBBBBBBBBB', 'BBcBBBcBBBBB']],
    ['西瓜', '#9fe8f0', ['............', '............', '.G........G.', '.GrrrrrrrrG.', '.GrkrrkrrkG.', '.GrrrrrrrrG.', '..GrrkrrkG..', '..wGrrrrGw..', '...wGGGGw...', '....wwww....', '............', '............']],
    ['小鳥', '#4cc36b', ['............', '....bbb.....', '...bbbbb....', '..bbkbbbb...', '.yybbbbbbb..', '...bwwbbbbb.', '...wwwwbbbbb', '...wwwwbbb..', '....wwbb....', '.....n.n....', '.nnnnnnnnnn.', '............']],
    ['小屋', '#b07be0', ['............', '.....rr.....', '....rrrr....', '...rrrrrr...', '..rrrrrrrr..', '.rrrrrrrrrr.', '..tttttttt..', '..tyytttnt..', '..tyyttnnt..', '..ttttannt..'.replace('a', 't'), '..tttttnnt..', 'GGGGGGGGGGGG']]];
  const ITEM = [
    ['黃色小鴨', ['...yyyy.....', '..yyyyyy....', '..ykyyyy....', 'oooyyyyy....', '.ooyyyyy...y', '....yyyyyyyy', '..yyyyyyyyyy', '..yyyyyyyyyy', '...yyyyyyyy.', '....yyyyyy..']],
    ['仙人掌', ['.....gg.....', '..g..gGg....', '..g..ggg..g.', '..gggGgg..g.', '...ggggGggg.', '.....ggg....', '....nnnnn...', '....rrrrr...', '....rrrrr...', '.....rrr....']],
    ['馬克杯', ['............', '..bbbbbbb...', '..bwwbbbbbb.', '..bwbbbbb.b.', '..bbbmbbb.b.', '..bbmmmbb.b.', '..bbbmbbbbb.', '..bbbbbbb...', '...bbbbb....', '............']],
    ['貓罐頭', ['..sssssss...', '.sssssssss..', '.ooooooooo..', '.okooooko...', '.ooookoooo..', '.owwwwwwwo..', '.ooooooooo..', '.sssssssss..', '..sssssss...', '............']],
    ['耳機', ['...ppppp....', '..p.....p...', '.p.......p..', '.p.......p..', '.p.......p..', 'ppp.....ppp.', 'pkp.....pkp.', 'pkp.....pkp.', 'ppp.....ppp.', '............']],
    ['藍白拖', ['..www..www..', '.wwwwwwwwww.', '.bwwbbwwb...', '.bbbbbbbb...', '.wbbwwbbw...', '.wwwwwwww...', '.wwwwwwww...', '.wwwwwwww...', '..www..www..', '............']],
    ['相機', ['...kkk......', '.kkkkkkkkkk.', '.krkssskkyk.', '.kkscccskkk.', '.kkscwcskkk.', '.kkscccskkk.', '.kkksssKkkk.'.replace('K', 'k'), '.kkkkkkkkkk.', '............', '............']],
    ['小熊玩偶', ['.nn.....nn..', '.nnnnnnnnn..', '..nknnnkn...', '..nntttnn...', '..nntktnn...', '...nnnnn....', '.nnnttnnnn..', '...ntttn....', '...ntttn....', '..nnn.nnn...']],
    ['小燈籠', ['.....y......', '...yyyyy....', '..rrrrrrr...', '.rrorrrorr..', '.rrorrrorr..', '.rrorrrorr..', '..rrrrrrr...', '...yyyyy....', '.....y......', '.....y......']],
    ['盆栽', ['....g..g....', '..ggg.ggg...', '.ggGgggGgg..', '..gggGggg...', '...ggGgg....', '.....G......', '...ttttt....', '...ttttt....', '....ttt.....', '............']],
    ['遊戲機', ['.mmmmmmmm...', '.mkkkkkkm...', '.mkcgcckm...', '.mkccgckm...', '.mkkkkkkm...', '.mmmmmmmm...', '.mwmmmrmm...', '.wwwmrmmm...', '.mwmmmmmm...', '.mmmmmmmm...']],
    ['溜溜球', ['.....w......', '.....w......', '...rrrrr....', '..rrrrrrr...', '.rrrrywrrr..', '.rrryyyrrr..', '.rrrryrrrr..', '..rrrrrrr...', '...rrrrr....', '............']]];
  const icon = (rows, z) => { const n = Math.max(...rows.map(r => r.length)), at = (x, y) => { const c = rows[y] && rows[y][x]; return c && c !== '.' ? COL[c] : null }; return spr((n + 2) * z, (rows.length + 2) * z, (x, y) => { const i = (x / z | 0) - 1, j = (y / z | 0) - 1, c = at(i, j); if (c) return (x % z === 0 || y % z === 0) && z > 4 && hash(x, y) > .4 ? '#ffffff' && c : c; return at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1) ? O : null }) };
  const item = i => memo('it' + i, () => icon(ITEM[i][1], 6));

  /* ---------- 工作檯底圖 ---------- */
  const SKIN = ['#c07850', '#e0a078', '#f4c49c', '#ffe0c0'];
  const scenes = {
    pore: () => spr(160, 160, (x, y) => { const dx = Math.abs(x - 80), e = H((dx - 52) / 17, (y - 40) / 9);   // 閉著眼的大臉
      if (Math.abs(e - 1) < .14 && y > 40) return '#5a2c18'; if (y > 47 && y < 53 && dx > 44 && dx < 62 && (dx - 44) % 6 < 2 && e < 1.5) return '#5a2c18'; if (Math.abs(y - 22 - Math.abs(dx - 52) * .12) < 2.4 && dx > 36 && dx < 68) return '#6a3a20';
      const ck = H((dx - 58) / 20, (y - 96) / 14); if (ck < 1 && hash(x, y) > ck * .9) return '#f49a88';
      const m = H(dx / 24, (y - 130) / 14); if (Math.abs(m - 1) < .1 && y > 134) return '#a84030';
      const nose = H((x - 80) / 34, (y - 82) / 44), nb = H((dx - 26) / 13, (y - 108) / 14), no = H((dx - 14) / 6, (y - 118) / 4); if (no < 1 && nose < 1.06) return '#7a3c28';
      if (nose < 1 || nb < 1) { const v = .78 - (x - 70) / 130 - (y - 60) / 260 - Math.max(0, nose - .75) * 1.1; return H((x - 68) / 7, (y - 64) / 16) < 1 ? '#fff0dc' : pick(SKIN, v, x, y) } if (nose < 1.05 || nb < 1.08) return '#b87050';
      return pick(SKIN, .62 - H(x - 80, y - 80) / 420 + (hash(x, y) - .5) * .06, x, y) }),
    ear: () => spr(160, 160, (x, y) => { const e = H((x - 80) / (60 - (y - 80) * .12), (y - 80) / 74), c = H((x - 80) / 32, (y - 82) / 44);
      if (c < 1) return pick(['#4a1c18', '#7a3428', '#a8543c', '#c87858'], .2 + c * .6 - (x - 80) / 220, x, y); if (c < 1.05) return '#5a2418';
      if (e < 1) { const r1 = Math.abs(e - .82), fold = r1 < .05 || (Math.abs(H((x - 88) / 42, (y - 76) / 56) - 1) < .06 && x > 70); return fold ? pick(SKIN, .22, x, y) : pick(SKIN, .8 - e * .15 - (x - 60) / 300, x, y) } if (e < 1.03) return '#8a4830';
      if (y < 40 + 14 * Math.sin(x * .05) || x > 134) return pick(['#1c100c', '#38201a', '#5a3426'], .5 + .4 * Math.sin((x * .6 + y * .3)), x, y); return pick(SKIN, .5 - (x - 40) / 400, x, y) }),
    film: () => spr(160, 160, (x, y) => { const ix = Math.min(x - 34, 126 - x), iy = Math.min(y - 3, 157 - y), cr = ix < 8 && iy < 8 ? H(8 - ix, 8 - iy) > 8 : false;
      if (ix < 0 || iy < 0 || cr) { const g = y % 40; return g === 0 ? '#4a2814' : x === 38 || x === 122 ? pick(['#5a3018', '#8a5028'], .4, x, y) : pick(['#6a3c1c', '#9a6030', '#bc8044'], .5 + .3 * Math.sin(x * .12 + Math.sin(y * .5 + (y / 40 | 0) * 9) * .8), x, y) }
      if (ix < 6 || iy < 7) return ix < 1 || iy < 1 ? '#0c0c14' : pick(['#1a1c28', '#3c4258', '#8a94b0'], .55 - ix * .1, x, y); if (H(x - 80, y - 16) < 2.6) return '#0c0c14';
      if (y > 28 && y < 46) { const D = ['111101101101111', '010110010010111', '000010000010000', '111001111001111', '111001111100111'], q = [1, 0, 2, 3, 4], i = Math.floor((x - 57) / 10), a = Math.floor((x - 57) / 3) - i * 3; if (x >= 57 && i < 5 && i >= 0) { const u = Math.floor(((x - 57) % 10) / 3), v = Math.floor((y - 29) / 3); if (u < 3 && v < 5 && v >= 0 && D[q[i]][v * 3 + u] === '1') return '#fff6e4' } }
      const hill = 104 + 12 * Math.sin(x * .07), h2 = 122 + 9 * Math.sin(x * .1 + 2); if (y > h2) return pick(['#1c3a4a', '#2c5a5a'], .8 - (y - h2) / 50, x, y); if (y > hill) return pick(['#2c4a6a', '#4a7a84'], .8 - (y - hill) / 40, x, y); if (H(x - 92, y - 88) < 15) return '#fff0b0'; return pick(['#3a3078', '#8a4a90', '#e8788a', '#ffc078'], (y - 10) / 96, x, y) }),
    scrape: () => spr(160, 160, (x, y) => { const a = x / 40 | 0, b = y / 40 | 0, u = x % 40, v = y % 40; if (u < 2 || v < 2) return '#6a6058'; const w = (a + b) % 2; if (u === 2 || v === 2) return w ? '#ffffff' : '#a8d0c0'; if (hash(x, y) > .965) return w ? '#c8b8a0' : '#4a8478'; const gl = Math.abs(u - v - 6) < 3 && u > 8 && u < 26; return gl ? '#ffffff' : pick(w ? ['#d8ccb8', '#f0e8d8', '#fffaf0'] : ['#5a9488', '#78b4a4', '#94ccbc'], .75 - (u + v) / 160, x, y) }),
    unbox: () => spr(160, 160, (x, y) => { if (x < 5 || x > 155 || y < 14 || y > 150) return pick(['#4a3a5a', '#6a547a'], .5 + .3 * Math.sin(x * .2), x, y); if (x < 7 || x > 153 || y < 16 || y > 148) return '#4a2810'; if (y > 70 && y < 90) return y < 72 || y > 87 ? '#c89838' : (x + y) % 9 === 0 ? '#fff0b0' : '#f0cc68';
      if (x > 100 && x < 144 && y > 100 && y < 136) { if (x < 102 || x > 142 || y < 102 || y > 134) return '#c8bca8'; return y > 122 ? ((hash(x >> 1, 7) > .5) ? '#2a2320' : '#fffaf0') : (y - 104) % 5 === 1 && x < 134 && x > 105 ? '#8a7e70' : '#fffaf0' } if (H(x - 32, y - 118) < 11 && H(x - 32, y - 118) > 8) return '#c8503c';
      return pick(['#a87038', '#c89054', '#dcac70'], .55 + (hash(x >> 2, y) - .5) * .3 - (y - 80) / 420, x, y) }),
    inside: () => spr(160, 160, (x, y) => { if (x < 5 || x > 155 || y < 14 || y > 150) return x > 1 && x < 159 && (y < 14 ? y > 2 : y < 158) ? pick(['#a87038', '#dcac70'], .6 - y / 400, x, y) : '#54426a'; if (x < 8 || x > 152 || y < 17 || y > 147) return '#4a2810'; return pick(['#5a3618', '#7a4c24', '#94602e'], .7 - (H(x - 80, y - 82) / 130), x, y) }),
  };
  const wash = m => memo('wash' + m, () => { const [, bg, rows] = MOS[m]; return spr(160, 160, (x, y) => { const X = x - 2, Y = y - 2, T = 13, i = X / T | 0, j = Y / T | 0; if (X < 0 || Y < 0 || X >= 156 || Y >= 156) return '#584c44'; const u = X % T, v = Y % T; if (u === 0 || v === 0) return '#b8aca0'; const ch = (rows[j] || '')[i], c = ch && ch !== '.' ? COL[ch] : bg, h = hash(i, j); if (u === 1 || v === 1) return '#ffffff' === c ? c : PXA.pick([c, '#ffffff'], .42, x, y); return h > .75 ? PXA.pick([c, '#2a2320'], .14, x, y) : h < .2 ? PXA.pick([c, '#ffffff'], .2, x, y) : c }) });
  const scene = (J, i) => J.kind === 'wash' ? wash(J.mosaic) : J.kind === 'unbox' ? memo('ub' + (i > 0), i > 0 ? scenes.inside : scenes.unbox) : memo('s' + J.kind, scenes[J.kind]);

  /* ---------- 髒污層：整張畫好，擦到哪裡就清到哪裡 ---------- */
  const LAY = {
    oil: (x, y) => { const h = hash(x >> 1, y >> 1); return h > .72 ? '#fff4b0' : h > .3 ? pick(['#e8a868', '#f4c880'], h, x, y) : (x + y) % 2 ? '#d89860' : null },
    foam: (x, y) => { const i = Math.round(x / 9), j = Math.round(y / 9), d = H(x - i * 9 - (hash(i, j) - .5) * 5, y - j * 9 - (hash(j, i) - .5) * 5); return d > 4.5 && d < 5.6 ? '#a8d4e8' : d < 2 ? '#ffffff' : pick(['#c8e8f4', '#eef8fc', '#ffffff'], .8 - d * .06, x, y) },
    crumb: (x, y) => { const h = hash(x / 3 | 0, y / 3 | 0); return h > .62 ? pick(['#b87c28', '#e0ac48', '#f8d880'], .3 + (h - .62) * 2 - (x % 3) * .1, x, y) : (h < .25 && (x + y) % 2) ? '#a86a30' : null },
    dust: (x, y) => { const h = hash(x >> 1, y >> 1), n = Math.sin(x * .09) + Math.sin(y * .11 + x * .04); return h > .84 ? '#e8e0d4' : h > .5 - n * .12 ? pick(['#6a6058', '#94887c', '#b8ac9c'], h, x, y) : (x + y) % 2 ? '#7a7068' : null },
    mud: (x, y) => { const n = Math.sin(x * .07 + 1) + Math.sin(y * .09) + Math.sin((x + y) * .05), h = hash(x, y); if (H((x % 53) - 26, (y % 47) - 22) < 3 && hash(x / 53 | 0, y / 47 | 0) > .4) return '#6a7a34'; return pick(['#2c2018', '#4a3626', '#6a5038', '#84684a'], .5 + n * .13 + (h - .5) * .35, x, y) } };
  const GUM = [['#a84878', '#e078a8', '#ffb0d0'], ['#3c8468', '#68bc94', '#a8ecc8'], ['#6858a8', '#9c8cd8', '#d0c4ff']];
  const layer = J => { const s = J.s, f = s.d.layer && LAY[s.d.layer]; if (!s.g) return null; return spr(160, 160, (x, y) => { const v = s.g[(y / 2 | 0) * 80 + (x / 2 | 0)]; if (!v) return null; if (f) return f(x, y); const b = s.items[v - 1], d = H(b.x - x, b.y - y) / b.r, e = d + .07 * Math.sin(Math.atan2(y - b.y, x - b.x) * 5 + v); if (e > 1) return null; if (e > .9) return '#3a1c30'; return H(x - b.x + b.r * .35, y - b.y + b.r * .35) < 3 ? '#ffffff' : pick(GUM[v % 3], .85 - (x - b.x + y - b.y) / b.r * .35 - d * .2, x, y) }) };

  /* ---------- 工具：(x,y)＝碰到的地方 ---------- */
  const line = (D, x0, y0, x1, y1, r, c) => { const n = Math.ceil(H(x1 - x0, y1 - y0)) || 1; for (let i = 0; i <= n; i++) D.disc(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r, c) };
  function tool(D, J, x, y, on, T) { const { box, disc, obox } = D, t = J.s.t, k = J.kind, ly = J.s.d.layer;
    if (k === 'wash') { const N = 7; if (on) for (let i = 0; i < 26; i++) { const q = Math.random(); disc(x + (Math.random() - .5) * 26 * q + 26 * (1 - q), y + (Math.random() - .5) * 18 * q + 34 * (1 - q), 1 + q * 1.4, Math.random() > .5 ? '#ffffff' : '#9fdcf8') } line(D, x + 26, y + 34, x + 48, y + 62, N / 2 + 1, O); line(D, x + 26, y + 34, x + 48, y + 62, N / 2, '#ffc83a'); line(D, x + 25, y + 33, x + 29, y + 38, 2.4, '#586070'); return }
    if (t === 'wipe' && ly === 'crumb') { line(D, x + 4, y + 4, x + 40, y + 48, 2.6, O); line(D, x + 6, y + 6, x + 40, y + 48, 1.5, '#e8b468'); disc(x, y, 8, O); disc(x, y, 7, '#f4f0e8'); disc(x - 2, y - 2, 4, '#ffffff'); return }
    if (t === 'wipe') { const c = k === 'pore' ? ['#d8ecf8', '#ffffff', '#8ab8d8'] : k === 'scrape' ? ['#e8dcc0', '#fff6e0', '#b8a478'] : ['#58a8d8', '#a0d8f4', '#2f6fa8'], w = J.s.r; box(x - w - 1, y - w * .7 - 1, w * 2 + 2, w * 1.4 + 2, O); box(x - w, y - w * .7, w * 2, w * 1.4, c[0]); box(x - w, y - w * .7, w * 2, 2, c[1]); for (let i = 3; i < w * 2; i += 6) box(x - w + i, y - w * .7 + 4, 1, w * 1.4 - 6, c[2]); if (k === 'scrape') { line(D, x, y - 8, x + 14, y - 44, 2.6, O); line(D, x, y - 8, x + 14, y - 44, 1.6, '#c88040') } return }
    if (t === 'scrape') { line(D, x + 6, y + 10, x + 26, y + 40, 4.4, O); line(D, x + 6, y + 10, x + 26, y + 40, 3.2, '#d8392c'); line(D, x - 7, y + 3, x + 7, y - 4, 2.4, O); for (let i = 0; i < 9; i++) line(D, x - 6 + i * .7, y + 3 + i, x + 7 + i * .3, y - 3 + i, 1, i < 2 ? '#ffffff' : '#a8b4c4'); return }
    if (t === 'pull') { if (k === 'ear') { line(D, x, y, x + 34, y + 44, 2.4, O); line(D, x, y, x + 34, y + 44, 1.3, '#e8b468'); disc(x, y, 3.4, O); disc(x, y, 2.4, '#ffe0a0'); disc(x + 34, y + 44, 6, '#ffffff') } else { const o = J.grab ? 1 : 4; for (const s of [-1, 1]) { line(D, x + s * o, y, x + 22 + s * 5, y + 40, 2.2, O); line(D, x + s * o, y, x + 22 + s * 5, y + 40, 1.2, '#c8d4e4') } } return }
    if (t === 'push') { box(x - 18, y - 4, 36, 9, O); box(x - 17, y - 3, 34, 7, '#ffd34a'); box(x - 17, y - 3, 34, 2, '#fff2b0'); box(x - 17, y + 2, 34, 2, '#586070'); return }
    if (t === 'slit') { line(D, x + 3, y + 6, x + 20, y + 34, 4.6, O); line(D, x + 4, y + 8, x + 20, y + 34, 3.4, '#4aa3d8'); line(D, x, y, x + 5, y + 8, 2, '#e8f0f8') } }
  // 氣泡、粉刺、耳屎
  const things = { pore: (D, b, T) => { const s = b.x - b.hx || b.y - b.hy; if (s) line(D, b.hx, b.hy, b.x, b.y, 1.6, '#f0dca0'); D.disc(b.hx, b.hy, 3.4, '#b87050'); D.disc(b.x, b.y, 2.6, '#3a2418'); D.box(b.x - 1, b.y - 1, 1, 1, '#a88868') },
    ear: (D, b, T) => { const w = b.rub >= 1 ? Math.sin(T * 18) * 1.2 : 0; D.disc(b.x + w, b.y, 8, O); D.disc(b.x + w - 3, b.y + 3, 5.5, O); D.disc(b.x + w, b.y, 7, '#d89838'); D.disc(b.x + w - 3, b.y + 3, 4.5, '#b87824'); D.disc(b.x + w - 2, b.y - 2, 3, '#ffd880'); if (b.rub > 0 && b.rub < 1) { D.box(b.x - 9, b.y - 14, 18, 3, O); D.box(b.x - 8, b.y - 13, 16 * b.rub, 1, '#a8f090') } },
    film: (D, b, T) => { const r = b.r; D.g.globalAlpha = .35; D.disc(b.x + 1, b.y + 2, r + 1, '#1a1430'); D.g.globalAlpha = .55; D.disc(b.x, b.y, r, '#ffffff'); D.g.globalAlpha = .7; D.disc(b.x + r * .15, b.y + r * .15, r * .72, '#c8e4f4'); D.g.globalAlpha = 1; D.disc(b.x - r * .4, b.y - r * .4, Math.max(1, r * .22), '#ffffff') },
    unbox: (D, b, T) => { if (b.out) { D.disc(b.x, b.y, 9, '#8ab0c0'); D.disc(b.x, b.y, 8, '#b4d4e0'); line(D, b.x - 4, b.y - 2, b.x + 3, b.y + 3, .8, '#7898a8') } else { D.disc(b.x + 1, b.y + 2, 10, '#5a8498'); D.disc(b.x, b.y, 10, '#9cc8dc'); D.disc(b.x, b.y, 8.6, '#d0ecf8'); D.disc(b.x - 3, b.y - 3, 2.6, '#ffffff') } } };
  root.RA = { scene, layer, tool, things, item, ITEM, MOS, line, memo };
})(window);
