/* 街頭小英雄：畫面、操作、聲音。規則在 core.js（BR），外殼在 ../pg-arcade.js。
 * 版面照原作：上方藍色面板（頭像、紅血條、藍氣條）、一條黑底字（剩幾人、血、STAGE x-y），下面是可上下走的橫向場地。
 * 手機：左下搖桿、右下 攻／跳／防 三鍵，上面一排招式鈕；鍵盤：方向鍵、Z 攻 X 跳 C 防（也可 J K L）、1 2 3 招式、連按兩下 ←→ 跑。 */
(function () {
  'use strict';
  const B = BR, J = window.PGJuice, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, F = 'Arial,"PingFang TC","Noto Sans TC",sans-serif', $ = q => document.querySelector(q);
  let g, K = 1, camX = 0, FT = 0, FB = 0, PH = 58, land = false, W0 = 0, H0 = 0, acc = 0, parts = [], rings = [], msg = null, shake = 0, hero = PGArcade.ls.get('brawl.hero', 'feng'), foesN = PGArcade.ls.get('brawl.vs', 1);
  const P = (c, f, w = 0, s = '#1a1410') => { g.beginPath(); f(); if (c) { g.fillStyle = c; g.fill() } if (w) { g.strokeStyle = s; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke() } };
  const el = (x, y, a, b, c, w, s) => P(c, () => g.ellipse(x, y, Math.max(.1, a), Math.max(.1, b), 0, 0, TAU), w, s), ci = (x, y, r, c, w, s) => el(x, y, r, r, c, w, s);
  const rad = (x, y, r, ...c) => { const q = g.createRadialGradient(x - r * .3, y - r * .35, r * .05, x, y, r * 1.1); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q }, lin = (y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q };
  const T = (s, x, y, z, c, al = 'center', o = 0, oc = '#000') => { g.font = `900 ${z}px ${F}`; g.textAlign = al; g.textBaseline = 'middle'; if (o) { g.lineWidth = o; g.strokeStyle = oc; g.lineJoin = 'round'; g.strokeText(s, x, y) } g.fillStyle = c; g.fillText(s, x, y) };
  const at = (x, y, r, f, sx = 1, sy = sx) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(sx, sy); f(); g.restore() };
  const dk = (c, k = .7) => { const n = parseInt(c.slice(1), 16); return `rgb(${(n >> 16) * k | 0},${(n >> 8 & 255) * k | 0},${(n & 255) * k | 0})` };
  // ---------- 人物：骨架＋姿勢 ----------
  // 角度從正下方量，往前（面向）為正。a＝[肩, 肘]、l＝[髖, 膝]，f 前、b 後
  function pose(f, t) {
    const st = f.st, k = f.t, w = sin(t * 9), p = { lean: 0, hy: 0, af: [.2, -.5], ab: [-.2, -.5], lf: [.06, 0], lb: [-.06, 0], rot: 0, head: 0, oy: 0 };
    const walk = (s, a) => { p.lf = [s * .5, Math.max(0, -s) * .7]; p.lb = [-s * .5, Math.max(0, s) * .7]; p.af = [-s * a, -.5]; p.ab = [s * a, -.5] };
    switch (st) {
      case 'stand': p.hy = sin(t * 3) * .8; p.af = [.3, -.9]; p.ab = [.1, -1]; p.lf = [.12, .1]; p.lb = [-.12, .1]; break;
      case 'walk': walk(sin(k * .5), .6); p.oy = -Math.abs(sin(k * .5)) * 2; break;
      case 'run': { const s = sin(k * .75); walk(s * 1.5, 1.1); p.lean = .32; p.oy = -Math.abs(s) * 4; p.af[1] = p.ab[1] = -1.4; break }
      case 'jump': case 'land': if (f.ja && f.jt < 14) { p.lf = [1.5, 0]; p.lb = [-.2, 1.4]; p.af = [-.6, -.4]; p.ab = [.9, -.6]; p.lean = -.2 } else { p.lf = [.7, 1.4]; p.lb = [-.3, 1.2]; p.af = [-1.8, -.3]; p.ab = [-2.2, -.3]; if (st === 'land') { p.hy = 8; p.lf = [.6, 1.3]; p.lb = [-.5, 1.2] } } break;
      case 'atk': { const h = f.atk, q = Math.min(1, k / (h.a + 1)), back = k > h.b ? 1 - (k - h.b) / (h.d - h.b) : 1, e = q * back;
        if (h === B.ATK.p2) { p.ab = [-.2 + 1.8 * e, -.1]; p.af = [.4, -1.2]; p.lean = .15 * e } else if (h === B.ATK.sp) { p.af = [.3 + 2.4 * e, -.4 * e]; p.lean = .2 - .35 * e; p.hy = 6 * (1 - e); p.lf = [.5, .4]; p.lb = [-.5, .2] } else if (h === B.ATK.run) { p.af = [1.6, 0]; p.ab = [-.8, -.4]; p.lean = .45; p.lf = [.9, .5]; p.lb = [-.9, .3] } else if (h === B.ATK.stick) { p.af = [-2.4 + 3.6 * e, -.3]; p.ab = [.2, -1]; p.lean = .2 * e } else { p.af = [-.1 + 1.75 * e, -1.2 + 1.2 * e]; p.ab = [.2, -1.3]; p.lean = .12 * e; p.lf = [.4, .2]; p.lb = [-.35, .1] } break }
      case 'defend': p.af = [1.3, -2.3]; p.ab = [1.1, -2.2]; p.lean = -.1; p.hy = 4; p.lf = [.4, .5]; p.lb = [-.4, .3]; break;
      case 'hurt': p.lean = -.35; p.head = -.3; p.af = [-.6, -.3]; p.ab = [-.9, -.2]; p.lf = [.2, .1]; p.lb = [-.3, .1]; break;
      case 'dizzy': p.lean = sin(t * 5) * .25; p.head = sin(t * 5 + 1) * .3; p.af = [.2, -.2]; p.ab = [-.2, -.2]; p.lf = [.2, .3]; p.lb = [-.2, .3]; p.hy = 4; break;
      case 'fall': case 'thrown': p.rot = st === 'thrown' ? -k * .45 : -Math.min(1.45, .3 + k * .12); p.af = [-2, -.2]; p.ab = [-2.6, -.3]; p.lf = [.5, .6]; p.lb = [.2, .3]; if (f.flip) p.rot = k * .5; break;
      case 'lie': p.rot = -1.57; p.af = [-2.8, 0]; p.ab = [-2.6, 0]; p.lf = [.1, .1]; p.lb = [-.05, 0]; p.oy = 0; break;
      case 'rise': p.hy = 16; p.lean = .4; p.lf = [1.4, 2]; p.lb = [-.2, 1.6]; p.af = [.6, -.3]; p.ab = [.3, -.3]; break;
      case 'roll': p.rot = k * .55; p.hy = 18; p.lf = [1.6, 2.4]; p.lb = [1.4, 2.4]; p.af = [1.2, -1.4]; p.ab = [1, -1.4]; break;
      case 'grab': p.af = [1.5, -.3]; p.ab = [1.4, -.4]; p.lean = .1; p.lf = [.4, .2]; p.lb = [-.4, .2]; if (f.gt > 0) { f.gt--; p.af = [1.7, 0] } break;
      case 'grabbed': p.lean = .4; p.head = .3; p.af = [-.4, -.2]; p.ab = [-.6, -.2]; p.hy = 4; break;
      case 'drink': p.ab = [.3, -1]; p.af = [2.6, -2.4]; p.head = -.3; break;
      case 'frozen': p.lean = -.1; p.af = [.4, -.6]; break;
      case 'sk': { const q = f.sk, e = Math.min(1, k / 6);
        if (q.type === 'ball') { p.af = [1.6 * e, -.1]; p.ab = [1.4 * e, -.3]; p.lean = .15 * e; p.lf = [.6, .3]; p.lb = [-.5, .2] }
        else if (q.type === 'wave' || q.type === 'aoe' && q.fx !== 'rock') { p.af = [-2.6 * e, -.2]; p.ab = [-2.4 * e, -.2]; p.hy = q.type === 'wave' ? 10 * e : 0; if (q.type === 'wave') { p.af = [.8, -.2]; p.ab = [.6, -.2]; p.lean = .5 * e } }
        else if (q.fx === 'rock') { p.af = [-2.8 + (k > q.at - 3 ? 3.4 : 0), -.3]; p.ab = [-2.6 + (k > q.at - 3 ? 3.2 : 0), -.3]; p.hy = k > q.at - 3 ? 12 : -4; p.lf = [.6, .8]; p.lb = [-.6, .8] }
        else if (q.type === 'dash') { if (q.fx === 'wind') { p.rot = 0; p.lf = [1.7, 0]; p.lb = [-.6, .6]; p.af = [-1.4, -.3]; p.ab = [1.6, -.3]; p.spin = k * .9 } else { p.lean = .5; p.af = [1.5, 0]; p.ab = [1.2, -.2]; p.lf = [.9, .4]; p.lb = [-1, .4] } }
        else if (q.type === 'rise') { p.af = [3, 0]; p.ab = [-.6, -.8]; p.lf = [.3, 1.2]; p.lb = [-.2, .4]; p.lean = -.1 } break }
    }
    return p
  }
  const HL = 12, LT = 17, LS = 17, AU = 12, AL = 11, TOR = 22, HR = 14;
  function limb(x, y, a1, a2, l1, l2, w, c1, c2, end) { const x1 = x + sin(a1) * l1, y1 = y + cos(a1) * l1, x2 = x1 + sin(a1 + a2) * l2, y2 = y1 + cos(a1 + a2) * l2;
    P(null, () => { g.moveTo(x, y); g.lineTo(x1, y1) }, w + 2.4); P(null, () => { g.moveTo(x, y); g.lineTo(x1, y1) }, w, c1); P(null, () => { g.moveTo(x1, y1); g.lineTo(x2, y2) }, w - 1 + 2.4); P(null, () => { g.moveTo(x1, y1); g.lineTo(x2, y2) }, w - 1, c2); end(x2, y2, a1 + a2) }
  function hairs(c, st, col) { const H = col[0];
    if (st === 'spike') { P(H, () => { g.moveTo(-15, -2); for (let i = 0; i < 6; i++) { const a = -2.6 + i * .5; g.lineTo(cos(a) * 21 - 2, sin(a) * 21 - 4); g.lineTo(cos(a + .25) * 13, sin(a + .25) * 13 - 3) } g.lineTo(14, -6); g.quadraticCurveTo(0, -20, -15, -2) }, 1.4); P(c[1], () => g.rect(-14, -6, 28, 4)) }
    else if (st === 'flame') P(H, () => { g.moveTo(-14, 0); g.quadraticCurveTo(-20, -18, -6, -26); g.quadraticCurveTo(-4, -16, 2, -30); g.quadraticCurveTo(6, -18, 14, -26); g.quadraticCurveTo(18, -10, 14, -2); g.quadraticCurveTo(0, -12, -14, 0) }, 1.4);
    else if (st === 'long') { P(H, () => { g.moveTo(-14, 0); g.quadraticCurveTo(-16, -18, 0, -16); g.quadraticCurveTo(16, -16, 14, -4); g.lineTo(-4, -8); g.quadraticCurveTo(-12, 10, -20, 22); g.quadraticCurveTo(-22, 8, -14, 0) }, 1.4) }
    else if (st === 'bald') { P('rgba(255,255,255,.25)', () => g.ellipse(-3, -9, 6, 3, -.3, 0, TAU)) }
    else if (st === 'band') { P(H, () => { g.arc(0, -2, 14.5, Math.PI * 1.05, -.05); g.closePath() }, 1.4); P('#c82020', () => g.rect(-14, -8, 28, 4), 1); P('#c82020', () => { g.moveTo(-13, -6); g.lineTo(-22, -2); g.lineTo(-20, 2) }, 1) }
    else if (st === 'cap') { P(c[1], () => { g.arc(0, -3, 14.5, Math.PI, 0); g.lineTo(22, -3); g.lineTo(14, 0); g.closePath() }, 1.4) }
    else if (st === 'boss') { P(H, () => { g.moveTo(-15, -1); g.lineTo(-12, -24); g.lineTo(-4, -16); g.lineTo(2, -30); g.lineTo(6, -16); g.lineTo(14, -24); g.lineTo(15, -2); g.quadraticCurveTo(0, -12, -15, -1) }, 1.4); P(null, () => { g.moveTo(4, 2); g.lineTo(10, 8) }, 1.4, '#a02020') } }
  function head(c, p, st, f, t) { const C = c.col; at(0, 0, p.head, () => { ci(0, 0, HR, rad(0, 0, HR, '#fff0dc', C[3], dk(C[3], .8)), 1.6); el(-5, 3, 2.6, 3.4, dk(C[3], .85));
    const hurt = ['hurt', 'fall', 'thrown', 'lie', 'dizzy', 'grabbed'].includes(st);
    if (st === 'dizzy') { for (const x of [5, 11]) { P(null, () => { g.moveTo(x - 2, -3); g.lineTo(x + 2, 1); g.moveTo(x + 2, -3); g.lineTo(x - 2, 1) }, 1.6) } }
    else if (hurt) { for (const x of [5, 11]) P(null, () => { g.moveTo(x - 2, -3); g.lineTo(x + 1, -1); g.lineTo(x - 2, 1) }, 1.6) }
    else { for (const x of [5, 11]) { el(x, -1, 1.8, 2.6, '#1a1410') } P(null, () => { g.moveTo(3, -6); g.lineTo(8, -5) }, 1.4) }
    P(null, () => { if (hurt || st === 'atk' || st === 'sk') g.ellipse(9, 7, 2.4, 2, 0, 0, TAU); else { g.moveTo(6, 7); g.lineTo(11, 6) } }, 1.4);
    hairs(C, c.hair, C) }) }
  function fighter(f, t, sx, sy, s) {
    const c = f.c, C = c.col, p = pose(f, t), big = c.big ? 1.18 : f.ch === 'xiong' ? 1.12 : 1;
    // 影子
    g.globalAlpha = .28; el(sx, sy + 2 * s, 20 * s * big, 5 * s, '#000'); g.globalAlpha = 1;
    if (f.inv > 0 && f.st === 'stand' && (f.inv >> 1) % 2) g.globalAlpha = .45; if (f.dead || f.hp <= 0 && f.st === 'lie' && f.t > 20 && (f.t >> 1) % 2) g.globalAlpha = .3;
    at(sx, sy + (f.y + p.oy) * s, 0, () => {
      const ly = -(LT + LS) + p.hy, lie = f.st === 'lie' ? 26 : 0;
      at(0, lie ? -10 : 0, 0, () => at(0, ly, p.rot, () => {
        const sp = p.spin ? cos(p.spin) : 1; g.scale(f.face * (p.spin ? (Math.abs(sp) < .2 ? .2 * Math.sign(sp || 1) : sp) : 1), 1);
        const top = () => { const nx = sin(p.lean) * TOR, ny = -cos(p.lean) * TOR; return [nx, ny] }, [nx, ny] = top();
        const hand = (col) => (x, y) => ci(x, y, 4.2, C[3], 1.3), foot = (x, y, a) => el(x + 3, y + 1, 7, 4, '#2a2018', 1.2);
        // 後手、後腳
        limb(nx * .9 - 1, ny * .9 + 2, p.ab[0], p.ab[1], AU, AL, 7, dk(C[1]), dk(C[3], .85), hand());
        limb(-2, 0, p.lb[0], p.lb[1], LT, LS, 9, dk(C[2]), dk(C[2]), foot);
        // 身體
        P(C[1], () => { g.moveTo(-8, 2); g.lineTo(nx - 9, ny + 2); g.quadraticCurveTo(nx, ny - 4, nx + 9, ny + 2); g.lineTo(8, 2); g.closePath() }, 1.6); P(C[2], () => g.rect(-8, -2, 16, 6), 1.2);
        if (c.bow) P(null, () => g.arc(nx - 10, ny + 10, 14, -1.2, 1.2), 2.2, '#8a5a2a');
        limb(2, 0, p.lf[0], p.lf[1], LT, LS, 9, C[2], C[2], foot);
        at(nx + sin(p.lean) * HR * .9, ny - cos(p.lean) * HR * .95, p.lean * .6, () => head(c, p, f.st, f, t));
        // 前手（拿木棍／瓶子）
        limb(nx * .9 + 1, ny * .9 + 2, p.af[0], p.af[1], AU, AL, 7, C[1], C[3], (x, y, a) => { if (f.hold === 'stick') at(x, y, -a + 1.57, () => { P('#a8743a', () => g.roundRect(-3, -40, 6, 46, 3), 1.4) }); if (f.st === 'drink') at(x, y, -a, () => P(f.drink === 'milk' ? '#fff' : '#8a5a20', () => g.roundRect(-4, -14, 8, 16, 3), 1.2)); ci(x, y, 4.4, C[3], 1.3) });
      }, big * s, big * s));
      if (f.st === 'frozen') { g.globalAlpha = .55; P('#bfe8ff', () => g.roundRect(-26 * s, -96 * s, 52 * s, 98 * s, 8 * s), 2, '#e8f8ff'); g.globalAlpha = 1 }
      if (f.st === 'dizzy') for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; T('★', cos(a) * 14 * s, (-92 + sin(a) * 4) * s, 11 * s, '#ffe040', 'center', 2) }
    });
    g.globalAlpha = 1;
  }
  // ---------- 場景 ----------
  const SCN = [ // 樹林、牢房、長城、冰火島、城堡（照原作 5 關的感覺，原創畫）
    { sky: ['#a8c8d8', '#e8f0f0'], far: '#5a7a68', mid: '#2e5a30', floor: ['#3e8a32', '#2c6a24'], kind: 'tree' },
    { sky: ['#4a5a7a', '#8a9ab8'], far: '#5a6a88', mid: '#3a4664', floor: ['#7a7a7a', '#5a5a5a'], kind: 'wall' },
    { sky: ['#f0c890', '#fff0d0'], far: '#b89a6a', mid: '#8a6a40', floor: ['#c8a870', '#a8885a'], kind: 'great' },
    { sky: ['#5a2a2a', '#e87a3a'], far: '#4a3a5a', mid: '#2a2a3a', floor: ['#5a6a7a', '#3a4a5a'], kind: 'ice' },
    { sky: ['#2a3a6a', '#7a8ab8'], far: '#3a4a7a', mid: '#2a3050', floor: ['#c02020', '#901818'], kind: 'hall' }];
  function scene(S, W, top, t) { const sc = SCN[(S.stage - 1) % SCN.length], bk = FT - top;
    g.fillStyle = lin(top, FT, ...sc.sky); g.fillRect(0, top, W, bk + 2);
    const par = (k, f) => { const off = -camX * K * k; f(off) };
    par(.2, o => { g.fillStyle = sc.far; g.beginPath(); g.moveTo(0, FT); for (let x = 0; x <= W + 40; x += 20) { const wx = (x - o) / K; g.lineTo(x, FT - bk * (.45 + .2 * sin(wx * .012) + .1 * sin(wx * .031))) } g.lineTo(W, FT); g.fill() });
    par(.6, o => { for (let i = -1; i < W / (70 * K) + 2; i++) { const wx = Math.floor(-o / (70 * K)) + i, x = wx * 70 * K + o, hh = (h => h - Math.floor(h))(sin(wx * 91.7) * 4375.5);
      if (sc.kind === 'tree') { g.fillStyle = '#4a3020'; g.fillRect(x + 30 * K, FT - 50 * K, 10 * K, 50 * K); ci(x + 35 * K, FT - (60 + hh * 20) * K, (34 + hh * 10) * K, sc.mid); ci(x + 14 * K, FT - 48 * K, 22 * K, dk(sc.mid, .85)) }
      else if (sc.kind === 'wall' || sc.kind === 'hall') { g.fillStyle = sc.mid; g.fillRect(x, FT - bk * .8, 70 * K, bk * .8); g.fillStyle = sc.kind === 'hall' ? '#c8b070' : '#2a3048'; g.fillRect(x + 28 * K, FT - bk * .8, 14 * K, bk * .8); if (sc.kind === 'wall') { g.fillStyle = '#1a2030'; for (let j = 0; j < 4; j++) g.fillRect(x + (8 + j * 15) * K, FT - bk * .62, 4 * K, bk * .3) } else { ci(x + 35 * K, FT - bk * .7, 6 * K, '#ffb040') } }
      else if (sc.kind === 'great') { g.fillStyle = sc.mid; g.fillRect(x, FT - 44 * K, 70 * K, 44 * K); for (let j = 0; j < 3; j++) g.fillRect(x + j * 24 * K, FT - 54 * K, 14 * K, 10 * K); g.fillStyle = 'rgba(0,0,0,.15)'; for (let j = 0; j < 3; j++) g.fillRect(x, FT - (36 - j * 12) * K, 70 * K, 1.5 * K) }
      else { P(hh < .5 ? '#d8f0ff' : '#ff8a3a', () => { g.moveTo(x, FT); g.lineTo(x + 30 * K, FT - (40 + hh * 50) * K); g.lineTo(x + 60 * K, FT) }) } } });
    g.fillStyle = lin(FT, FB, ...sc.floor); g.fillRect(0, FT, W, FB - FT); if (sc.kind === 'hall') { g.fillStyle = '#e8c040'; g.fillRect(0, FT + 4 * K, W, 3 * K); g.fillRect(0, FB - 7 * K, W, 3 * K) }
    g.globalAlpha = .12; for (let i = 0; i < 40; i++) { const wx = Math.floor(camX / 40) * 40 + i * 40, x = (wx - camX) * K, h = (q => q - Math.floor(q))(sin(wx * 12.9) * 43758.5); el(x, FT + h * (FB - FT), 10 * K, 2 * K, '#000') } g.globalAlpha = 1 }
  // ---------- 飛行物、物品、特效 ----------
  const FX = { qi: ['#e0f4ff', '#58b8ff', '#1a5ad8'], fire: ['#fff6b0', '#ff9a2a', '#d83010'], ice: ['#ffffff', '#b8e8ff', '#58a8e8'], dark: ['#d8b0ff', '#6a2aa8', '#2a0a4a'], wind: ['#fff', '#c8f0ff', '#88c8e8'], hit: ['#fff', '#ffe8a0', '#ffa030'], rock: ['#e8d8b0', '#a88a5a', '#5a4a2a'] };
  function proj(p, sx, sy, s, t) { const d = Math.sign(p.vx) || 1;
    if (p.fx === 'arrow') at(sx, sy, 0, () => { P(null, () => { g.moveTo(-14 * d, 0); g.lineTo(12 * d, 0) }, 2.4 * s, '#6a4a2a'); P('#ccc', () => { g.moveTo(16 * d, 0); g.lineTo(10 * d, -3); g.lineTo(10 * d, 3) }) }, s);
    else if (p.fx === 'stick') at(sx, sy, t * 14, () => P('#a8743a', () => g.roundRect(-3, -22, 6, 44, 3), 1.4), s);
    else if (p.fx === 'spike') { if (p.delay > 0) return; const C = FX[p.h.fx === 'ice' ? 'ice' : 'rock'], h = Math.min(1, (14 - p.life) / 3 + .4); at(sx, sy, 0, () => { for (const [ox, hh] of [[-8, 26], [0, 40], [8, 22]]) P(C[1], () => { g.moveTo(ox - 6, 0); g.lineTo(ox, -hh * h); g.lineTo(ox + 6, 0) }, 1.4, C[2]) }, s) }
    else { const C = FX[p.fx] || FX.qi, r = 13; at(sx, sy, 0, () => { g.globalAlpha = .5; for (let i = 1; i < 4; i++) ci(-d * i * 8, 0, r * (1 - i * .2), C[1]); g.globalAlpha = 1; if (p.fx === 'fire') P(rad(0, 0, r, ...C), () => { g.moveTo(r, 0); g.quadraticCurveTo(0, -r * 1.4, -d * r * 1.8, -r * .2); g.quadraticCurveTo(0, r * 1.4, r, 0) }); else if (p.fx === 'ice') P(rad(0, 0, r, ...C), () => { g.moveTo(r, 0); g.lineTo(0, -r); g.lineTo(-r, 0); g.lineTo(0, r); g.closePath() }, 1.4, C[2]); else ci(0, 0, r * (1 + sin(t * 30) * .08), rad(0, 0, r, ...C)) }, s) } }
  function item(q, sx, sy, s) { at(sx, sy, 0, () => { if (q.k === 'stick') at(0, -4, 1.45, () => P('#a8743a', () => g.roundRect(-3, -22, 6, 44, 3), 1.4)); else { P(q.k === 'milk' ? '#ffffff' : '#9a5a1a', () => { g.roundRect(-7, -22, 14, 22, 4); g.rect(-3, -30, 6, 8) }, 1.4); P(q.k === 'milk' ? '#58a8e8' : '#f0d070', () => g.rect(-7, -16, 14, 7)) } }, s) }
  const burst = (x, y, C, n = 8, v = 6) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = v * (.4 + Math.random()); parts.push({ x, y, vx: cos(a) * q, vy: sin(a) * q - 2, t: 12 + Math.random() * 8, c: C[i % C.length], r: 2 + Math.random() * 3 }) } };
  const tn = (...a) => J.tone(...a);
  function fx(S) { for (const e of S.ev) switch (e.k) {
    case 'hit': { const C = FX[e.fx] || FX.hit; burst(e.x, e.z + e.y - 50, C, e.big ? 12 : 6, e.big ? 8 : 5); rings.push({ x: e.x, y: e.z + e.y - 50, t: 6, c: C[0], r: e.big ? 26 : 16 }); tn(e.big ? 110 : 180, e.big ? .14 : .07, 'square', .1, 0, 60); if (e.big) { J.buzz(25); shake = Math.max(shake, 4) } else J.buzz(8); break }
    case 'block': tn(900, .04, 'square', .05); rings.push({ x: e.x, y: e.z - 50, t: 5, c: '#cfe8ff', r: 14 }); break;
    case 'cast': tn(e.fx === 'fire' ? 160 : e.fx === 'ice' ? 900 : 440, .2, 'sawtooth', .07, 0, e.fx === 'ice' ? 1400 : 880); break;
    case 'aoe': rings.push({ x: e.x, y: e.z, t: 14, c: (FX[e.fx] || FX.hit)[1], r: e.r, flat: 1 }); burst(e.x, e.z - 10, FX[e.fx] || FX.hit, 24, 9); shake = 6; tn(70, .3, 'sawtooth', .14, 0, 40); J.buzz([30, 20, 30]); break;
    case 'thud': tn(90, .08, 'triangle', .1); break; case 'throw': tn(300, .1, 'triangle', .08, 0, 120); break;
    case 'pick': J.sfx('put'); break; case 'drink': J.sfx('good'); break;
    case 'wave': msg = { s: e.boss ? `STAGE ${e.s}-${e.w}　魔王來了` : `STAGE ${e.s}-${e.w}`, t: 1.6 }; break;
    case 'clear': J.sfx(e.boss ? 'win' : 'good'); break; case 'stage': msg = { s: `第 ${e.n} 關`, t: 2 }; break;
    case 'over': if (e.win) J.sfx('win'); else J.sfx('bad'); break } }
  // ---------- 版面 ----------
  function layout(W, H, safe) { land = W > H * 1.15; PH = land ? 46 : 58; const top = safe + PH + 18, ctl = land ? 0 : Math.min(230, H * .34); const fh = H - top - ctl; K = Math.min(fh / 270, W / Math.max(420, Math.min(800, W / 1.25))); FB = H - ctl - (land ? 4 : 6); FT = FB - B.DEPTH * K - 14 * K; return top }
  const vw = () => W0 / K, sx = x => (x - camX) * K, sy = z => FT + 10 * K + z * K;
  function hud(S, W, safe) { // 上方藍色面板＋黑字條（照原作）
    const y0 = safe; g.fillStyle = lin(y0, y0 + PH, '#3a5ab8', '#2a46a0'); g.fillRect(0, y0, W, PH); const list = S.mode === 'vs' ? S.f : [S.me].concat(S.boss && !S.boss.dead ? [S.boss] : []), n = land ? 4 : 2, cw = W / n;
    for (let i = 0; i < n; i++) { const x = i * cw; g.strokeStyle = '#1a2a6a'; g.lineWidth = 2; g.strokeRect(x + 1, y0 + 1, cw - 2, PH - 2); g.strokeStyle = '#6a8ad8'; g.lineWidth = 1; g.strokeRect(x + 3, y0 + 3, cw - 6, PH - 6);
      const f = list[i], bx = x + PH * .9, bw = cw - PH * .9 - 10, bh = Math.max(7, PH * .2);
      if (!f) { for (const yy of [PH * .3, PH * .62]) { g.fillStyle = '#2a3e8a'; g.fillRect(bx, y0 + yy - bh / 2, bw, bh) } continue }
      at(x + PH * .45, y0 + PH * .52, 0, () => { g.save(); g.beginPath(); g.rect(-PH * .4, -PH * .45, PH * .8, PH * .9); g.clip(); at(0, PH * .1, 0, () => head(f.c, { head: 0 }, 'stand', f, 0), PH / 40, PH / 40); g.restore() });
      const hb = (yy, v, m, c, pot) => { g.fillStyle = '#101830'; g.fillRect(bx, y0 + yy - bh / 2, bw, bh); if (pot) { g.fillStyle = '#7a1818'; g.fillRect(bx, y0 + yy - bh / 2, bw * Math.max(0, pot / m), bh) } g.fillStyle = c; g.fillRect(bx, y0 + yy - bh / 2, bw * Math.max(0, v / m), bh); g.strokeStyle = '#8aa0e0'; g.lineWidth = 1; g.strokeRect(bx, y0 + yy - bh / 2, bw, bh) };
      hb(PH * .3, f.hp, f.hpMax, '#ff2a1a', f.pot); hb(PH * .62, f.mp, 500, '#1a5aff'); T(f.c.n, bx, y0 + PH * .85, Math.max(9, PH * .18), '#fff', 'left') }
    const sy0 = y0 + PH; g.fillStyle = '#000'; g.fillRect(0, sy0, W, 18); const left = S.f.filter(f => f.team !== 0 && !f.dead && f.hp > 0).length;
    T(`HP: ${Math.max(0, S.me.hp)}`, 8, sy0 + 9.5, 12, '#a8a8ff', 'left'); T(S.mode === 'vs' ? '對戰' : `STAGE ${S.stage}-${S.wave}`, W / 2, sy0 + 9.5, 12, '#fff'); T(S.mode === 'vs' ? `對手: ${left}` : `分數: ${S.score.toLocaleString()}`, W - 8, sy0 + 9.5, 12, '#ff70ff', 'right') }
  // ---------- 操控（手機） ----------
  const pad = { id: null, ox: 0, oy: 0, x: 0, y: 0, lastN: 0, lastDir: 0, run: false }, held = {}, BTN = [];
  function ctlLayout(W, H, S) { BTN.length = 0; const r = land ? Math.min(32, H * .085) : Math.min(36, W * .095), by = H - r * 1.25 - 8, bx = W - r * 1.3 - 6;
    BTN.push({ k: 'A', n: '攻', x: bx - r * 2.3, y: by, r }, { k: 'J', n: '跳', x: bx, y: by - r * 1.4, r }, { k: 'D', n: '防', x: bx, y: by + (land ? 0 : 0) + r * 1.0, r: r * .82 });
    BTN[2].y = by + r * .35; BTN[2].x = bx; BTN[1].y = by - r * 1.85; BTN[1].x = bx - r * .6;
    const sk = S ? S.me.c.sk : [], sr = r * .78; sk.forEach((q, i) => BTN.push({ k: 'S' + i, n: q.n, mp: q.mp, x: W - 10 - sr * 1.25 - (sk.length - 1 - i) * sr * 2.6, y: by - r * 3.4 - (land ? 0 : 4), r: sr, sk: i }));
    return { r, padX: land ? 90 : 92, padY: H - (land ? 84 : 100) } }
  let CL = null;
  function drawCtl(S, W, H) { CL = ctlLayout(W, H, S); if (!land) { g.fillStyle = 'rgba(10,8,20,.9)'; g.fillRect(0, FB + 6, W, H - FB - 6) }
    const a = land ? .55 : .95, px = pad.id != null ? pad.ox : CL.padX, py = pad.id != null ? pad.oy : CL.padY, R = 46; g.globalAlpha = a; ci(px, py, R, 'rgba(255,255,255,.12)', 2, 'rgba(255,255,255,.5)'); ci(px + pad.x * R, py + pad.y * R, 20, pad.run ? 'rgba(255,200,80,.8)' : 'rgba(255,255,255,.55)', 2, '#fff');
    for (const b of BTN) { const on = held[b.k], dim = b.mp != null && S.me.mp < b.mp; ci(b.x, b.y, b.r, on ? 'rgba(255,230,120,.9)' : dim ? 'rgba(60,60,70,.6)' : b.sk != null ? 'rgba(120,80,200,.75)' : b.k === 'A' ? 'rgba(220,60,60,.8)' : b.k === 'J' ? 'rgba(60,150,230,.8)' : 'rgba(90,180,90,.8)', 2.4, '#fff'); T(b.n, b.x, b.y - (b.mp != null ? 4 : 0), b.sk != null ? Math.min(13, b.r * 2 / b.n.length * 1.05) : b.r * .7, dim ? '#999' : '#fff', 'center', 3); if (b.mp != null) T(b.mp, b.x, b.y + b.r * .5, 10, dim ? '#888' : '#cfe0ff', 'center', 2) }
    g.globalAlpha = 1 }
  const ptr = {};
  function setPad(S, x, y) { const dx = x - pad.ox, dy = y - pad.oy, d = Math.hypot(dx, dy), R = 46, k = Math.min(1, d / R); pad.x = d ? dx / d * k : 0; pad.y = d ? dy / d * k : 0; const me = S.me, hx = pad.x > .4 ? 1 : pad.x < -.4 ? -1 : 0, vz = pad.y > .45 ? 1 : pad.y < -.45 ? -1 : 0;
    // 連推兩下同方向＝跑（原作連按兩下）
    if (hx && hx !== pad.dir) { if (hx === pad.lastDir && performance.now() - pad.lastN < 320) pad.run = true; pad.lastDir = hx } if (!hx && pad.dir) pad.lastN = performance.now(); if (!hx) pad.run = false; pad.dir = hx;
    B.press(me, 'l', hx < 0); B.press(me, 'r', hx > 0); B.press(me, 'u', vz < 0); B.press(me, 'd', vz > 0); me.input.run = me.input.runH = pad.run ? 1 : 0 }
  function bdown(S, b, on) { held[b.k] = on; if (b.sk != null) { if (on) S.me.input.sk = b.sk; return } B.press(S.me, b.k, on) }
  // ---------- 鍵盤 ----------
  const KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', KeyZ: 'A', KeyJ: 'A', KeyX: 'J', KeyK: 'J', Space: 'J', KeyC: 'D', KeyL: 'D' }; const kt = { l: 0, r: 0 };
  // ---------- 主迴圈 ----------
  const demo = { S: null }, A = PGArcade({ id: 'brawl',
    start(o) { parts = []; rings = []; shake = 0; acc = 0; for (const k in held) held[k] = 0; pad.id = null; pad.x = pad.y = 0; pad.run = false; const S = B.newGame({ hero, vs: o.vs ? foesN : 0 }); msg = { s: o.vs ? `1 打 ${foesN}　開打！` : 'STAGE 1-1', t: 1.6 }; camX = S.me.x - 200; return S },
    tick(dt, S) { acc += dt; while (acc >= 1 / 30) { acc -= 1 / 30; B.step(S); fx(S); for (const p of parts) { p.t--; p.x += p.vx; p.y += p.vy; p.vy += .5 } parts = parts.filter(p => p.t > 0); for (const r of rings) r.t--; rings = rings.filter(r => r.t > 0) }
      shake = Math.max(0, shake - dt * 20); if (msg && (msg.t -= dt) <= 0) msg = null; if (S.over) A.end(1.6) },
    draw(q, W, H, S, t, safe) { g = q; W0 = W; H0 = H; const top = layout(W, H, safe), d = S || demoS(); const tg = d.me.x - vw() * (S ? .42 : .5), lo = d.mode === 'vs' ? 0 : d.x0, hi = d.mode === 'vs' ? B.VIEW - vw() : d.x0 + B.VIEW * (d.go ? 2 : 1) - vw(); camX += ((Math.max(lo, Math.min(Math.max(lo, hi), tg))) - camX) * (S ? .15 : 1);
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.save(); if (shake) g.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); scene(d, W, top, t);
      const L = []; for (const f of d.f) L.push([f.z, () => { fighter(f, t, sx(f.x), sy(f.z), K); if (f === d.me && S) T('1P', sx(f.x), sy(f.z) + 12 * K, 11 * K, '#68a8ff', 'center', 3) }]); for (const q2 of d.items) L.push([q2.z, () => item(q2, sx(q2.x), sy(q2.z) + q2.y * K, K)]); for (const p of d.pj) L.push([p.z + .5, () => proj(p, sx(p.x), sy(p.z) + p.y * K, K, t)]);
      L.sort((a, b) => a[0] - b[0]); for (const [, f] of L) f();
      for (const r of rings) { g.globalAlpha = r.t / 10; if (r.flat) el(sx(r.x), sy(r.y), r.r * K * (1.4 - r.t / 14), r.r * K * .4 * (1.4 - r.t / 14), null, 5, r.c); else { at(sx(r.x), sy(r.y), 0, () => { for (let i = 0; i < 8; i++) at(0, 0, i * .785, () => P(r.c, () => { g.moveTo(0, -3); g.lineTo(r.r * K * (1 - r.t / 10) + 6 * K, 0); g.lineTo(0, 3) })) }) } } g.globalAlpha = 1;
      for (const p of parts) { g.globalAlpha = Math.min(1, p.t / 8); ci(sx(p.x), sy(p.y), p.r * K, p.c) } g.globalAlpha = 1;
      if (S && S.go && (t * 2 | 0) % 2) T('GO ▶', W - 20, FT + (FB - FT) * .35, 28 * Math.min(1.2, K), '#ffe040', 'right', 5);
      g.restore(); if (!S || !A.run) return; hud(S, W, safe);
      if (msg) { g.globalAlpha = Math.min(1, msg.t * 3); T(msg.s, W / 2, FT - 20 * K, Math.min(34, W / (msg.s.length + 2)), '#fff', 'center', 6); g.globalAlpha = 1 }
      drawCtl(S, W, H) },
    down(x, y, id) { const S = A.S; for (const b of BTN) if (Math.hypot(x - b.x, y - b.y) < b.r * 1.25) { ptr[id] = b; bdown(S, b, 1); return } if (x < W0 * .5) { pad.id = id; pad.ox = x; pad.oy = y; setPad(S, x, y); ptr[id] = 'pad' } },
    move(x, y, id) { const S = A.S; if (!S) return; if (ptr[id] === 'pad') setPad(S, x, y); else if (ptr[id] && ptr[id].k) { const b = ptr[id]; if (Math.hypot(x - b.x, y - b.y) > b.r * 1.8) { bdown(S, b, 0); delete ptr[id] } } },
    up(id) { const S = A.S, p = ptr[id]; delete ptr[id]; if (!S) return; if (p === 'pad') { pad.id = null; pad.ox = CL ? CL.padX : 0; pad.oy = CL ? CL.padY : 0; setPad(S, pad.ox, pad.oy); pad.lastN = performance.now() } else if (p) bdown(S, p, 0) },
    lift() { const S = A.S; for (const k in held) held[k] = 0; if (S) for (const k of ['l', 'r', 'u', 'd', 'A', 'J', 'D']) B.press(S.me, k, 0) },
    key(c, d) { const S = A.S; if (!S) return; if (/^Digit[123]$/.test(c)) { if (d) S.me.input.sk = +c[5] - 1; return } const k = KEY[c]; if (!k) return; if ((k === 'l' || k === 'r') && d) { const now = performance.now(); S.me.input.run = S.me.input.runH = now - kt[k] < 280 ? 1 : 0; kt[k] = now } if ((k === 'l' || k === 'r') && !d) S.me.input.runH = 0; B.press(S.me, k, d) },
    over(S) { if (S.mode === 'vs') return { t: S.win ? '你贏了！' : '被打倒了', d: S.win ? `1 打 ${foesN} 勝利` : `1 打 ${foesN} 落敗`, p: `出手 ${S.me.stats.dmg} 傷害・打倒 ${S.me.stats.ko} 人`, score: null };
      const sc = Math.max(1, S.score), [b, nw] = PGArcade.best('brawl', sc); return { t: `打到 STAGE ${S.stage}-${S.wave}`, d: sc.toLocaleString() + ' 分', p: `${S.me.c.n}・打倒 ${S.me.stats.ko} 人・` + (nw ? '個人新紀錄' : '個人最佳 ' + b.toLocaleString() + ' 分'), score: sc, submit: (v, e) => PGBoard.submit('brawl', v, e) } } });
  function demoS() { if (!demo.S) { const S = B.newGame({ seed: 3, hero }); S.f = [S.me]; S.me.x = 400; S.items = []; S.pj = []; B.HEROES.forEach((h, i) => { if (h === hero) return; const o = B.fighter(S, h, 1, 260 + i * 110, 40 + (i % 2) * 60); o.face = i % 2 ? 1 : -1 }); demo.S = S } return demo.S }
  // ---------- 選角（開始畫面） ----------
  function picker() { const box = document.createElement('div'); box.id = 'pick'; $('#modes').before(box);
    const draw = () => { box.innerHTML = '<div class="pl">選角色</div>'; const row = document.createElement('div'); row.className = 'hs'; B.HEROES.forEach(h => { const c = B.CH[h], b = document.createElement('button'), cv = document.createElement('canvas'); cv.width = 120; cv.height = 140; b.className = 'h' + (h === hero ? ' on' : ''); b.append(cv); const nm = document.createElement('b'); nm.textContent = c.n; b.append(nm); const ds = document.createElement('i'); ds.textContent = c.desc; b.append(ds);
        const q = g; g = cv.getContext('2d'); g.scale(2, 2); const f = { c, st: 'stand', t: 0, face: 1, y: 0, hp: 1, inv: 0 }; fighter(f, 0, 30, 64, .62); g = q;
        b.onclick = () => { hero = h; PGArcade.ls.set('brawl.hero', h); demo.S = null; J.sfx('tap'); draw() }; row.append(b) }); box.append(row);
      const vs = document.createElement('div'); vs.className = 'vs'; vs.innerHTML = '<span>對戰人數</span>'; for (let n = 1; n <= 3; n++) { const b = document.createElement('button'); b.textContent = '1 打 ' + n; b.className = n === foesN ? 'on' : ''; b.onclick = () => { foesN = n; PGArcade.ls.set('brawl.vs', n); draw() }; vs.append(b) } box.append(vs) }; draw() }
  picker();
  // 圖示：兩個小英雄對打
  window.__icon = (c, m) => { g = c; g.fillStyle = lin(0, 512, '#3a5ab8', '#a8c8e8'); g.fillRect(0, 0, 512, 512); g.fillStyle = '#3e8a32'; g.fillRect(0, 330, 512, 182); const k = m ? .8 : 1; at(256, 256, 0, () => { at(0, 0, 0, () => { const a = { c: B.CH.feng, st: 'atk', atk: B.ATK.p1, t: 3, face: 1, y: 0, hp: 1, inv: 0 }, b = { c: B.CH.zei, st: 'hurt', t: 2, face: -1, y: 0, hp: 1, inv: 0 }; fighter(b, 0, 70, 150, 2.3); fighter(a, 0, -60, 150, 2.6); ci(40, -60, 30, '#fff8c0'); for (let i = 0; i < 8; i++) at(40, -60, i * .785, () => P('#ffe060', () => { g.moveTo(0, -8); g.lineTo(58, 0); g.lineTo(0, 8) })) }) }, k, k) }
})();
