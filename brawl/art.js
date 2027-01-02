/* 8+9 小英雄：人物與場景的畫法（BRArt）。規則在 core.js、版面與操作在 app.js。
 * 人物＝骨架＋姿勢：角度從正下方量、往前為正；手肘只能往前彎（a2 ≥ 0）、膝蓋只能往後彎（a2 ≤ 0）。站在地上時髖部高度由腳自動算。
 * 場景＝三層圖磚（天空、中景、地面）先畫到離屏畫布，再依遠近捲動。 */
(function (G) {
  'use strict';
  const B = G.BR, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, OUT = '#1c1420'; let g, FL = 0;
  const memo = {}, sh = (c, k) => { if (FL) return '#ffffff'; const id = c + k; if (memo[id]) return memo[id]; const n = parseInt(c.slice(1), 16), f = v => Math.max(0, Math.min(255, k > 1 ? v + (255 - v) * (k - 1) : v * k)) | 0; return memo[id] = `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})` };
  const P = (c, f, w = 0, s = OUT) => { g.beginPath(); f(); if (c) { g.fillStyle = FL ? '#fff' : c; g.fill() } if (w) { g.strokeStyle = FL ? '#ffe9b0' : s; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke() } };
  const el = (x, y, a, b, c, w, s, r = 0) => P(c, () => g.ellipse(x, y, Math.max(.1, a), Math.max(.1, b), r, 0, TAU), w, s);
  const at = (x, y, r, f, sx = 1, sy = sx) => { g.save(); g.translate(x, y); if (r) g.rotate(r); g.scale(sx, sy); f(); g.restore() };
  const pl = (...a) => { g.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]) };
  // ---------- 造型 ----------
  const LOOK = {
    feng: { skin: '#f6c9a0', hair: '#5a3a22', top: '#2f6fe0', in: '#f4f6fa', pants: '#2c3150', shoe: '#e8463a', wrap: '#f4f6fa', band: '#e8463a', w: 1 },
    huo: { skin: '#f2bd90', hair: '#e8481c', top: '#f08a20', in: '#3a2430', pants: '#3a2c38', shoe: '#c83018', wrap: '#f0d8b0', w: 1, bare: 1 },
    bing: { skin: '#fbdcc8', hair: '#8fd0f4', top: '#4a9fd8', in: '#ffffff', pants: '#2e4a80', shoe: '#eef6ff', wrap: '#eef6ff', w: .88, scarf: '#ffffff' },
    xiong: { skin: '#dba274', hair: '#4a2c18', top: '#6d8f3a', in: '#4e6a28', pants: '#4a3c30', shoe: '#2e2620', wrap: '#8a5a34', w: 1.36, bare: 1 },
    zei: { skin: '#dba67c', hair: '#3a2a20', top: '#a0673c', in: '#e0d4b8', pants: '#4a4a62', shoe: '#3a2c22', wrap: '#6a4a30', band: '#c8302c', w: 1.04, mask: 1 },
    gong: { skin: '#e6b68c', hair: '#6a4424', top: '#4f8a48', in: '#d8c890', pants: '#6a5636', shoe: '#4a3420', wrap: '#7a5430', w: .94, bare: 0 },
    wang: { skin: '#d8a888', hair: '#22202c', top: '#8e1f34', in: '#2c2430', pants: '#2a2632', shoe: '#1e1a22', wrap: '#d8b050', w: 1.3, coat: 1 }
  };
  // ---------- 姿勢 ----------
  const lerp = (a, b, e) => a + (b - a) * e, mix = (a, b, e) => [lerp(a[0], b[0], e), lerp(a[1], b[1], e)];
  const GF = [.3, 2], GB = [.75, 1.75];
  function pose(f, t) {
    const st = f.st, k = f.t, br = sin(t * 3.4 + (f.id || 0)) * .05, p = { lean: .1, head: 0, af: [GF[0] + br, GF[1]], ab: [GB[0] + br, GB[1]], lf: [.38, -.42], lb: [-.3, -.34], rot: 0, air: 0 };
    const gait = (ph, amp, kn) => { const l = q => [sin(q) * amp + .06, -.14 - Math.max(0, cos(q)) * kn]; p.lf = l(ph); p.lb = l(ph + Math.PI) };
    switch (st) {
      case 'walk': { const q = k * Math.PI * 2 / 15; gait(q, .55, .95); p.af = [.3 - sin(q) * .35, 1.5]; p.ab = [.45 + sin(q) * .35, 1.5]; p.lean = .12; break }
      case 'run': { const q = k * Math.PI / 5; gait(q, 1, 1.6); p.af = [-sin(q) * 1.1, 1.6]; p.ab = [sin(q) * 1.1, 1.6]; p.lean = .42; break }
      case 'jump': p.air = 1; if (f.jh) { p.lf = [.15, -.05]; p.lb = [1.2, -2.1]; p.af = [2.6, .3]; p.ab = [-2.2, .3]; p.lean = .1 } else if (f.ja && f.jt < 14) { p.lf = [1.5, -.04]; p.lb = [.7, -2]; p.af = [-.5, 1.1]; p.ab = [.9, 1.5]; p.lean = -.3 } else { p.lf = [1.15, -1.6]; p.lb = [.15, -1.2]; p.af = [2.1, .5]; p.ab = [-.7, .9]; p.lean = .15 } break;
      case 'land': p.lf = [1, -1.6]; p.lb = [.1, -1.3]; p.lean = .35; break;
      case 'atk': { const h = f.atk, e = k <= h.a ? k / h.a : k <= h.b ? 1 : Math.max(0, 1 - (k - h.b) / (h.d - h.b));
        if (h === B.ATK.p2) { if (f.ch === 'feng' || f.ch === 'bing') { p.lf = mix([1.2, -1.7], [1.55, -.05], e); p.lb = [-.12, -.12]; p.lean = -.28 * e; p.af = [-.2, 1.4] } else { p.ab = mix(GB, [1.6, .02], e); p.af = [.1, 2.1]; p.lean = .34 * e; p.lf = [.7, -.7]; p.lb = [-.6, -.12] } }
        else if (h === B.ATK.sp) { if (k < h.a - 1) { p.af = [-.5, 1.5]; p.lean = .5; p.lf = [.9, -1.4]; p.lb = [-.1, -1.2] } else { p.af = [2.3, .12]; p.ab = [-.3, 1.3]; p.lean = -.14; p.lf = [.35, -.15]; p.lb = [-.35, -.5] } }
        else if (h === B.ATK.hv) { p.lf = mix([1.5, -2.2], [1.72, -.04], e); p.lb = [-.18, -.1]; p.lean = lerp(.12, -.5, e); p.af = [-.5, 1]; p.ab = [1, 1.5] }
        else if (h === B.ATK.slide) { p.lf = [1.5, 0]; p.lb = [1.75, -2.4]; p.lean = -.85; p.head = .5; p.af = [-.9, .2]; p.ab = [1.2, .6] }
        else if (h === B.ATK.stomp) { p.lf = k < h.a ? [1.5, -1.9] : [.55, -.1]; p.lb = [-.2, -.2]; p.lean = k < h.a ? -.1 : .35; p.af = [-.6, .8]; p.ab = [1, .9] }
        else if (h === B.ATK.run) { p.af = [1.55, .02]; p.ab = [-.9, 1]; p.lean = .55; p.lf = [1, -.9]; p.lb = [-.95, -.15] }
        else if (h === B.ATK.stick || h === B.ATK.stool) { p.af = mix([3.3, .5], [1.05, .05], e); p.ab = [.6, 1.6]; p.lean = lerp(-.15, .35, e); p.lf = [.7, -.7]; p.lb = [-.5, -.15] }
        else { p.af = mix(GF, [1.57, .02], e); p.ab = [.55, 2]; p.lean = .1 + .14 * e; p.lf = [.62, -.55]; p.lb = [-.52, -.14] } break }
      case 'defend': p.af = [1.05, 1.75]; p.ab = [.8, 2]; p.lean = .02; p.head = .12; p.lf = [.5, -.8]; p.lb = [-.25, -.75]; break;
      case 'hurt': p.lean = -.34; p.head = -.32; p.af = [1.1, .5]; p.ab = [.6, .7]; p.lf = [.45, -.1]; p.lb = [-.15, -.55]; break;
      case 'dizzy': p.lean = .1 + sin(t * 5) * .2; p.head = sin(t * 5 + 1) * .3; p.af = [.05, .3]; p.ab = [-.1, .35]; p.lf = [.3, -.6]; p.lb = [-.1, -.6]; break;
      case 'fall': case 'thrown': p.air = 1; p.rot = st === 'thrown' || f.flip ? -k * .5 : -Math.min(1.4, .35 + k * .13); p.raw = st === 'thrown' || f.flip; p.lean = -.2; p.af = [1.9, .4]; p.ab = [2.5, .3]; p.lf = [.9, -.6]; p.lb = [.45, -.7]; break;
      case 'lie': p.lie = 1; p.rot = -1.5; p.lean = -.06; p.af = [.6, .5]; p.ab = [2.4, .5]; p.lf = [.25, -.4]; p.lb = [.02, -.06]; break;
      case 'rise': p.lean = .55; p.lf = [1.6, -2.1]; p.lb = [.2, -1.9]; p.af = [.5, .4]; p.ab = [.9, .5]; break;
      case 'roll': p.curl = 1; p.raw = 1; p.rot = k * .52; p.lean = 1.2; p.head = .5; p.lf = [2.1, -2.3]; p.lb = [1.9, -2.3]; p.af = [1.5, 1]; p.ab = [1.4, 1]; break;
      case 'grab': p.af = [1.35, .3]; p.ab = [1.25, .4]; p.lean = .2; p.lf = [.6, -.6]; p.lb = [-.5, -.2]; if (f.gt > 0) { p.lf = [1.3, -1.5]; p.lean = .3 } break;
      case 'grabbed': p.lean = .35; p.head = .35; p.af = [.1, .2]; p.ab = [-.1, .3]; p.lf = [.3, -.7]; p.lb = [0, -.7]; break;
      case 'drink': p.af = [.95, 2.15]; p.ab = [.1, .5]; p.head = -.35; p.lean = -.1; p.lf = [.15, -.1]; p.lb = [-.15, -.1]; break;
      case 'frozen': p.lean = -.1; p.af = [.9, .9]; p.ab = [.5, 1.2]; break;
      case 'sk': { const q = f.sk, e = Math.min(1, k / 5); p.lf = [.7, -.7]; p.lb = [-.6, -.14];
        if (q.ride) { p.lf = [1.42, -1.25]; p.lb = [1.3, -1.2]; p.lean = .32; p.af = [1.25, .25]; p.ab = [1.3, .25] }
        else if (q.slide) { p.lf = [1.5, 0]; p.lb = [1.75, -2.4]; p.lean = -.85; p.head = .5; p.af = [-.9, .2]; p.ab = [1.2, .6] }
        else if (q.type === 'buff') { p.af = [1.5 * e, 1.5]; p.ab = [-1.5 * e, -1.5]; p.lean = -.14 * e; p.head = -.12 * e; p.lf = [.5, -.35]; p.lb = [-.5, -.3] }
        else if (q.type === 'call') { p.af = [1.05, 2.1]; p.ab = [2.4, .3]; p.lean = -.05; p.lf = [.3, -.15]; p.lb = [-.3, -.2] }
        else if (q.type === 'field') { p.af = k < 5 ? [2.7, .8] : [1, .1]; p.ab = k < 5 ? [2.3, .8] : [1.3, .1]; p.lean = k < 5 ? -.2 : .4 }
        else if (q.type === 'ball') { if (k < 5) { p.af = [-.3, 1.6]; p.ab = [-.1, 1.7]; p.lean = -.05 } else { p.af = [1.5, .06]; p.ab = [1.62, .1]; p.lean = .3 } }
        else if (q.type === 'wave') { p.af = [.75, .1]; p.ab = [.95, .1]; p.lean = .7 * e; p.lf = [1.1, -1.7]; p.lb = [0, -1.5] }
        else if (q.fx === 'rock') { if (k < q.at - 2) { p.af = [-2.75, .1]; p.ab = [2.4, .2]; p.lean = -.2 } else { p.af = [.6, .1]; p.ab = [.8, .1]; p.lean = .65; p.lf = [1.1, -1.7]; p.lb = [-.1, -1.4] } }
        else if (q.type === 'aoe') { p.af = [-2.5, .1]; p.ab = [2.35, .2]; p.lean = -.12; p.lf = [.4, -.3]; p.lb = [-.4, -.3] }
        else if (q.type === 'dash') { if (q.fx === 'wind') { p.lf = [1.57, 0]; p.lb = [-.05, -.3]; p.af = [-1.1, .5]; p.ab = [1.4, .6]; p.lean = -.2; p.spin = k * .9 } else { p.lean = .6; p.af = [1.2, 1.2]; p.ab = [-.9, .9]; p.lf = [1.05, -1]; p.lb = [-1, -.15] } }
        else if (q.vx) { p.air = 1; p.lean = .3; p.rot = .9 * e; p.af = [2.7, .1]; p.ab = [2.5, .2]; p.lf = [.1, -.4]; p.lb = [-.2, -.3] }
        else { p.air = k > 3; p.af = [2.45, .1]; p.ab = [.2, 1.6]; p.lf = [1.3, -1.8]; p.lb = [-.1, -.3]; p.lean = -.1 } break }
    }
    return p
  }
  // 兩格之間補間，換動作不會跳
  function ease(f, p) { const o = f._p; if (!o) { f._p = p; return p } const k = f.st === 'atk' || f.st === 'sk' || f.st === 'hurt' ? .6 : .34, r = Object.assign({}, p); for (const n of ['af', 'ab', 'lf', 'lb']) r[n] = mix(o[n], p[n], k); r.lean = lerp(o.lean, p.lean, k); r.head = lerp(o.head, p.head, k); r.rot = p.raw || o.raw ? p.rot : lerp(o.rot, p.rot, .5); f._p = r; return r }
  // ---------- 身體零件 ----------
  const L1 = 21, L2 = 20, A1 = 14.5, A2 = 13.5, TOR = 27;
  const cap = (x0, y0, x1, y1, a, b) => { const r = Math.atan2(y1 - y0, x1 - x0), q = Math.PI / 2; g.moveTo(x0 + cos(r + q) * a, y0 + sin(r + q) * a); g.arc(x0, y0, a, r + q, r - q); g.arc(x1, y1, b, r - q, r + q); g.closePath() };
  function limb(x, y, a, l1, l2, r, c1, c2) { const x1 = x + sin(a[0]) * l1, y1 = y + cos(a[0]) * l1, b = a[0] + a[1], x2 = x1 + sin(b) * l2, y2 = y1 + cos(b) * l2;
    P(null, () => { cap(x, y, x1, y1, r[0], r[1]); cap(x1, y1, x2, y2, r[1], r[2]) }, 2.8);
    P(sh(c2, .72), () => cap(x1, y1, x2, y2, r[1], r[2])); P(sh(c2, 1), () => cap(x1 + .9, y1 - .7, x2 + .9, y2 - .7, r[1] * .74, r[2] * .74));
    P(sh(c1, .72), () => cap(x, y, x1, y1, r[0], r[1])); P(sh(c1, 1), () => cap(x + .9, y - .7, x1 + .9, y1 - .7, r[0] * .76, r[1] * .76)); return [x2, y2, b, x1, y1] }
  function leg(x, y, a, K, k, flat) { const w = K.w > 1.2 ? 1.2 : 1, c = k ? sh2(K.pants) : K.pants, q = limb(x, y, a, L1, L2, [7 * w, 5.4 * w, 4 * w], c, c), r = flat ? Math.max(-.5, Math.min(.6, -(q[2]) * .35)) : -q[2];
    at(q[0], q[1], r, () => { P(sh(K.shoe, k ? .7 : 1), () => { g.moveTo(-5, -5); g.lineTo(4, -5); g.quadraticCurveTo(12, -3, 12.5, 2); g.lineTo(-5.5, 2); g.closePath() }, 1.5); P('#f4f0e8', () => g.rect(-5.5, 1, 18, 2.4), 1); P(sh(K.shoe, 1.35), () => pl(-1, -4, 4, -3.4), .1); P(null, () => pl(2, -4, 5, -1.5), 1.1, '#fff') }) }
  const shc = {}, sh2 = c => { if (shc[c]) return shc[c]; const n = parseInt(c.slice(1), 16), h = v => ((v * .72) | 0).toString(16).padStart(2, '0'); return shc[c] = '#' + h(n >> 16) + h(n >> 8 & 255) + h(n & 255) };
  function arm(x, y, a, K, back, held) { const w = K.w > 1.2 ? 1.34 : K.w < .9 ? .86 : 1, d = c => back ? sh2(c) : c, sl = K.bare ? K.skin : K.top, q = limb(x, y, a, A1 * (w > 1.2 ? 1.08 : 1), A2, [5.2 * w, 4.4 * w, 3.5 * w], d(sl), d(K.bare || K.coat ? (K.coat ? K.top : K.skin) : K.skin));
    // 袖口、護腕、拳頭
    if (K.bare) P(d(K.top), () => g.arc(x, y, 6 * w, 0, TAU), 1.4);
    at(q[0], q[1], -q[2], () => { P(d(K.wrap), () => g.roundRect(-4.2 * w, -6, 8.4 * w, 4.6, 1.6), 1.2); if (held) held(); P(d(K.skin), () => g.roundRect(-4.6 * w, -2, 9.4 * w, 8.6 * w, 3.4), 1.4); P(null, () => { for (let i = -1; i < 2; i++) pl(-1 * w + i * 2.5, 3.4 * w, -1 * w + i * 2.5, 6 * w) }, .9, 'rgba(60,20,20,.55)') }) }
  function torso(K, f, t, p) { const w = K.w, S = 9.4 * w, body = () => { g.moveTo(-6.6 * w, 3); g.quadraticCurveTo(-7 * w, -9, -S, -19); g.quadraticCurveTo(-S, -27, -4 * w, -28.5); g.lineTo(5 * w, -28.5); g.quadraticCurveTo(S + 1, -26, S + .6, -18); g.quadraticCurveTo(7.6 * w, -9, 6.6 * w, 3); g.closePath() };
    if (K.coat) P(sh(K.top, .62), () => { const s = sin(t * 5) * 2; g.moveTo(-7, -6); g.quadraticCurveTo(-15, 12, -17 - s, 27); g.lineTo(-3 - s, 29); g.lineTo(3, 24); g.lineTo(7, 0); g.closePath() }, 1.6);
    P(sh(K.bare && f.ch !== 'xiong' ? K.top : K.top, .74), body, 2); g.save(); g.beginPath(); body(); g.clip();
    P(sh(K.top, 1), () => g.ellipse(3 * w, -17, 9 * w, 17, .1, 0, TAU)); P(sh(K.top, 1.25), () => g.ellipse(5.4 * w, -22, 4 * w, 5, .4, 0, TAU));
    if (f.ch === 'feng') { P(K.in, () => pl(1.5, -30, 8, -30, 10, -14, 7.6, 4, 2.6, 4, 3.6, -14)); P(null, () => pl(1.5, -30, 3.6, -14, 2.6, 4), 1.4, sh(K.top, .5)); P(null, () => pl(-9, -13, 3, -11), 1.3, '#ffffff') }
    else if (f.ch === 'huo') { P(K.in, () => { g.moveTo(-10, 4); for (let i = 0; i < 6; i++) { g.lineTo(-9 + i * 4, i % 2 ? -3 : -11); } g.lineTo(12, 4) }); P(null, () => pl(4, -30, 5, 2), 1.4, '#fff0c0') }
    else if (f.ch === 'bing') { P(K.in, () => pl(-10, -4, 10, -4, 10, 4, -10, 4)); P(null, () => pl(5, -30, 6, 2), 1.6, '#fff'); el(-2, -15, 2.6, 2.6, '#fff') }
    else if (f.ch === 'xiong') { P(null, () => { g.moveTo(2, -19); g.quadraticCurveTo(9, -14, 14, -19); g.moveTo(6, -14); g.lineTo(6, -3) }, 1.5, sh(K.in, .7)); P(K.skin, () => pl(-2, -30, 10, -30, 6, -23)) }
    else if (f.ch === 'zei') { for (let i = 0; i < 4; i++) P(sh(i % 2 ? '#7a3a34' : K.in, 1), () => g.rect(2, -26 + i * 6.4, 12, 6.4)); P(null, () => pl(2, -30, 2, 4), 1.4) }
    else if (f.ch === 'gong') { P(null, () => pl(-10, -4, 10, -26), 3, '#6a4424'); P(sh(K.in, 1), () => pl(3, -30, 10, -30, 8, -22)) }
    else if (f.ch === 'wang') { P(K.in, () => pl(1, -30, 9, -30, 14, 4, 4, 4)); for (let i = 0; i < 3; i++) el(3.4, -20 + i * 8, 1.5, 1.5, '#e8c050') }
    g.restore();
    P(sh(f.ch === 'feng' ? '#e8463a' : f.ch === 'wang' ? '#d8b050' : '#3a2a22', 1), () => g.roundRect(-7.4 * w, -.6, 14.8 * w, 4.8, 1.6), 1.4); if (f.ch !== 'feng') P('#e8c868', () => g.rect(3.4, .2, 4, 3.2), 1);
    if (f.ch === 'feng') { const s = sin(t * 7) * 2; P(sh('#e8463a', .9), () => pl(-6, 2, -12 - s, 13, -8 - s, 14, -3, 4), 1.3) }
    if (K.coat) for (const x of [-S + 1, S - 1]) P(sh('#d8b050', x > 0 ? 1 : .75), () => { g.ellipse(x, -26, 7, 4.6, x > 0 ? .3 : -.3, 0, TAU) }, 1.5);
    if (f.ch === 'gong') { P('#6a4424', () => g.roundRect(-17, -27, 7, 20, 3), 1.5); for (let i = 0; i < 3; i++) P(null, () => pl(-15.5 + i * 2.2, -27, -17 + i * 2.4, -34), 1.5, i % 2 ? '#e8e0d0' : '#d84a3a') } }
  // ---------- 頭 ----------
  function hairBack(K, f, t) { const H = K.hair;
    if (f.ch === 'bing') { const s = sin(t * 3) * 2; P(sh(H, .75), () => { g.moveTo(-6, -11); g.bezierCurveTo(-24, -10, -20 + s, 12, -26 + s, 26); g.bezierCurveTo(-14 + s, 22, -10, 14, -5, 6); g.closePath() }, 1.6); P(sh(H, 1.3), () => { g.moveTo(-13, -4); g.quadraticCurveTo(-18, 6, -21 + s, 18); g.quadraticCurveTo(-14, 10, -11, 0) }) }
    if (f.ch === 'feng') { const s = sin(t * 8) * 2.5; P(sh(K.band, .85), () => pl(-10, -5, -23, -9 + s, -21, -4 + s, -26, 0 + s, -10, -1), 1.4) }
    if (f.ch === 'zei') P(sh(K.band, .85), () => pl(-10, -6, -18, -4, -15, -1, -17, 4, -9, 0), 1.4);
    if (f.ch === 'wang') P(sh(H, .8), () => pl(-8, -10, -20, -6, -14, -2, -20, 6, -12, 5, -14, 13, -4, 9), 1.6) }
  function hairFront(K, f) { const H = K.hair, hi = sh(H, 1.35), ch = f.ch;
    if (ch === 'feng') { P(sh(H, 1), () => pl(-11, 3, -16, -4, -13, -7, -19, -14, -11, -14, -12, -23, -4, -18, 1, -26, 4, -18, 12, -21, 10, -13, 15, -9, 9, -7, 8, -3, 4, -8, 0, -4, -3, -8, -7, -3, -8, 3), 1.6); P(hi, () => pl(-9, -13, -8, -18, -3, -15, 1, -21, 3, -14, 8, -16, 5, -11, -4, -12)); P(sh(K.band, 1), () => { g.moveTo(-12, -7); g.quadraticCurveTo(0, -11, 12, -6); g.lineTo(12, -2.4); g.quadraticCurveTo(0, -7, -12, -3); g.closePath() }, 1.3) }
    else if (ch === 'huo') { P(sh(H, 1), () => { g.moveTo(-11, 4); g.bezierCurveTo(-20, -6, -16, -16, -18, -24); g.quadraticCurveTo(-11, -20, -9, -15); g.quadraticCurveTo(-9, -26, -2, -33); g.quadraticCurveTo(-1, -24, 3, -19); g.quadraticCurveTo(6, -25, 12, -27); g.quadraticCurveTo(10, -18, 13, -8); g.lineTo(8, -4); g.lineTo(4, -9); g.lineTo(0, -4); g.lineTo(-4, -9); g.lineTo(-8, -2); g.closePath() }, 1.6); P(FL ? '#fff' : '#ffb838', () => { g.moveTo(-8, -9); g.quadraticCurveTo(-7, -20, -2, -25); g.quadraticCurveTo(0, -17, 5, -13); g.quadraticCurveTo(8, -16, 10, -20); g.lineTo(10, -10); g.quadraticCurveTo(0, -14, -8, -9) }) }
    else if (ch === 'bing') { P(sh(H, 1), () => { g.moveTo(-11, 7); g.bezierCurveTo(-18, -8, -11, -18, 1, -17); g.bezierCurveTo(12, -17, 15, -8, 11, 1); g.quadraticCurveTo(9, -6, 6, -9); g.quadraticCurveTo(2, -3, -3, -2); g.quadraticCurveTo(-7, -1, -8, 7); g.closePath() }, 1.6); P(hi, () => { g.moveTo(-9, -8); g.quadraticCurveTo(-4, -15, 5, -14); g.quadraticCurveTo(-1, -10, -9, -8) }); P('#fff', () => { for (let i = 0; i < 6; i++) { g.moveTo(-10, -12); g.lineTo(-10 + cos(i * 1.047) * 4, -12 + sin(i * 1.047) * 4) } }, 1.6, '#3a6ab0') }
    else if (ch === 'xiong') { P(sh(H, 1), () => { g.moveTo(-10, -8); g.quadraticCurveTo(-9, -21, 2, -22); g.quadraticCurveTo(9, -20, 9, -12); g.quadraticCurveTo(0, -15, -10, -8) }, 1.6); P(sh(H, .95), () => { g.moveTo(-9, 2); g.quadraticCurveTo(-8, 15, 4, 16); g.quadraticCurveTo(12, 14, 11, 6); g.quadraticCurveTo(6, 4, 2, 6); g.quadraticCurveTo(-4, 6, -5, -1); g.closePath() }, 1.6); P(null, () => { g.moveTo(5, 9); g.lineTo(10, 8.6) }, 1.6, '#f4e0d0') }
    else if (ch === 'zei') { P(sh(K.band, 1), () => { g.moveTo(-12, -2); g.bezierCurveTo(-14, -18, 12, -20, 12.5, -5); g.quadraticCurveTo(0, -9, -12, -2) }, 1.6); for (const [x, y] of [[-6, -10], [1, -13], [7, -10]]) el(x, y, 1.4, 1.4, '#fff'); P(sh('#4a4450', 1), () => { g.moveTo(-9, 4); g.quadraticCurveTo(2, 2, 11.5, 3); g.lineTo(9, 10); g.lineTo(3, 13); g.lineTo(-6, 9); g.closePath() }, 1.4) }
    else if (ch === 'gong') { P(sh(H, 1), () => pl(-11, 5, -12, -6, 6, -9, 3, -4, -6, -3, -7, 5), 1.4); P(sh(K.top, 1), () => { g.moveTo(-13, -5); g.quadraticCurveTo(-10, -20, 2, -18); g.quadraticCurveTo(12, -16, 11, -8); g.lineTo(20, -6); g.quadraticCurveTo(8, -3, -13, -5) }, 1.6); P('#e8463a', () => { g.moveTo(-6, -10); g.quadraticCurveTo(-16, -20, -20, -28); g.quadraticCurveTo(-8, -22, -3, -11) }, 1.3) }
    else if (ch === 'wang') { P(sh(H, 1), () => pl(-11, 4, -14, -8, -12, -20, -6, -15, -3, -27, 2, -16, 8, -24, 9, -13, 14, -14, 11, -5, 5, -9, 0, -5, -5, -8, -8, 3), 1.6); P(null, () => pl(8.5, -5, 6, 7), 1.5, '#b03030'); P(sh(H, 1), () => { g.moveTo(3, 11); g.lineTo(9, 10); g.lineTo(5, 18); g.closePath() }, 1.2) } }
  function head(ch, f, t, p) { const K = LOOK[ch], F = f.ch ? f : { ch, st: 'stand' }, st = F.st, girl = ch === 'bing';
    at(0, 0, p ? p.head : 0, () => { hairBack(K, F, t);
      P(sh(K.skin, 1), () => { g.moveTo(-11, -3); g.bezierCurveTo(-11, -17, 11, -17, 11.4, -4); g.quadraticCurveTo(12.4, 1, 11, 5); g.quadraticCurveTo(9.4, 11, 4, 12.6); g.quadraticCurveTo(-4, 11, -8, 5); g.closePath() }, 1.8);
      P(sh(K.skin, .84), () => { g.moveTo(-10, -2); g.quadraticCurveTo(-7, 6, 4, 12); g.quadraticCurveTo(-5, 11, -9, 4); g.closePath() }); el(-6.5, 1.4, 2.6, 3.4, sh(K.skin, .92), 1.3); P(sh(K.skin, 1.45), () => g.ellipse(4, 5.6, 2.4, 1.2, 0, 0, TAU));
      const bad = ['hurt', 'fall', 'thrown', 'grabbed'].includes(st) || F.hp <= 0, ex = [3, 8.6];
      if (st === 'dizzy' || st === 'lie') for (const x of ex) P(null, () => { pl(x - 1.8, -1.6, x + 1.8, 1.8); pl(x + 1.8, -1.6, x - 1.8, 1.8) }, 1.5);
      else if (bad) for (const x of ex) P(null, () => pl(x - 1.8, -1.8, x + 1.4, 0, x - 1.8, 1.8), 1.5);
      else ex.forEach((x, i) => { const r = i ? 1.7 : 2.2; el(x, .2, r, 3, '#ffffff', .8); el(x + .5, .5, r * .66, 2.2, FL ? '#fff' : { feng: '#2a5ac0', huo: '#a03a10', bing: '#2a70b0', wang: '#b01c28' }[ch] || '#3a2418'); el(x + .7, .7, r * .34, 1.2, '#140c10'); el(x + 1, -.7, .6, .7, '#fff'); if (girl) P(null, () => pl(x - 2.2, -1.8, x + 1.8, -2.6), 1.3) });
      if (!girl) P(null, () => { pl(.6, bad ? -5 : -4.8, 4.8, bad ? -5.6 : -3.4); pl(7.4, bad ? -5.4 : -3.2, 10.6, bad ? -4.6 : -4.6) }, ch === 'xiong' || ch === 'wang' ? 2.2 : 1.7, sh(K.hair, .6));
      if (ch !== 'zei' && ch !== 'xiong') { if (bad || st === 'dizzy') el(7, 7.8, 2, 1.7, '#7a2028', 1); else if (st === 'atk' || st === 'sk') P('#7a2028', () => pl(4, 6.4, 10, 6, 8.4, 9.4, 5.4, 9), 1.1); else P(null, () => { g.moveTo(5, 7.6); g.quadraticCurveTo(7.4, 8.4, 9.4, 7) }, 1.3) }
      hairFront(K, F) }) }
  // ---------- 整個人 ----------
  const ART = 1.1;
  function fighter(ctx, f, t, x, y, s) { g = ctx; const ch = f.ch, K = LOOK[ch], c = f.c, p = ease(f, pose(f, t)), yy = f.dy == null ? f.y : f.dy, u = s;
    g.save(); const h = Math.max(.45, 1 + yy / 160); g.globalAlpha = .34 * h; el(x, y + 1.5 * s, (f.st === 'lie' ? 40 : 23) * u * h, 6 * u * h, '#0a0610'); g.globalAlpha = 1;
    if (f.inv > 0 && f.st === 'stand' && (f.inv >> 1) % 2) g.globalAlpha = .5; if (f.dead || f.hp <= 0 && f.st === 'lie' && f.t > 20 && (f.t >> 1) % 2) g.globalAlpha = .3;
    FL = f.fl > 0 ? 1 : 0; const ext = a => cos(a[0]) * L1 + cos(a[0] + a[1]) * L2, hip = p.lie ? -8 : p.curl ? -27 : p.air ? -36 : -Math.max(ext(p.lf), ext(p.lb)) - 3;
    at(x, y + yy * s, 0, () => { const sp = p.spin ? cos(p.spin) : 1; g.scale(f.face * (Math.abs(sp) < .25 ? .25 : sp), 1); at(0, hip, p.rot, () => { if (p.curl) g.translate(-14, 4);
      const nx = sin(p.lean) * TOR, ny = -cos(p.lean) * TOR, flat = !p.air && !p.lie && !p.curl, w = K.w, sx = 7 * w;
      arm(nx + cos(p.lean) * sx * .55, ny + 3 + sin(p.lean) * sx * .5, p.ab, K, 1);
      leg(2.4, 0, p.lb, K, 1, flat); leg(-1.6, 0, p.lf, K, 0, flat);
      at(0, 0, p.lean, () => { P(sh(K.skin, .8), () => g.rect(-3.6, -33, 7.4, 7), 1.4); torso(K, f, t, p) });
      if (K.scarf) at(nx, ny, p.lean, () => { P(K.scarf, () => g.roundRect(-8, -4, 16, 6.4, 3), 1.4); P(sh('#dfeefa', 1), () => pl(-6, 0, -18, 6 + sin(t * 6) * 3, -14, 11 + sin(t * 6) * 3, -3, 3), 1.3) });
      at(nx + sin(p.lean) * 15 + 1, ny - cos(p.lean) * 15, p.lean * .55, () => head(ch, f, t, p), ch === 'xiong' || c.big ? 1.02 : 1.08);
      const hold = f.hold === 'stick' ? () => P(sh('#b07a40', 1), () => g.roundRect(-13, -1, 52, 6.4, 3), 1.6) : f.st === 'drink' ? () => { P(f.drink === 'milk' ? '#ffffff' : '#9a5a1a', () => g.roundRect(-4, 0, 8, 15, 2.6), 1.4); P(f.drink === 'milk' ? '#4a9fe0' : '#f0d070', () => g.rect(-4, 5, 8, 4)) } : c.bow ? () => { P(null, () => pl(-17, -5, 17, -5), .9, '#f4ecd8'); P(null, () => { g.moveTo(-17, -5); g.quadraticCurveTo(-12, 5, 0, 5); g.quadraticCurveTo(12, 5, 17, -5) }, 3, '#8a5428') } : null;
      arm(nx - cos(p.lean) * sx * .6, ny + 3 - sin(p.lean) * sx * .5, p.af, K, 0, hold) }) }, s, s);
    FL = 0; g.restore() }
  // 外框：依體型放大（big）後呼叫，避免各處重算
  const draw = (ctx, f, t, x, y, s) => { const real = G.BRReal && G.BRReal.fighter(ctx, f, t, x, y, s, { pose, ease }); const b = (f.c.big ? 1.2 : f.ch === 'xiong' ? 1.1 : f.ch === 'bing' ? .95 : 1) * ART; const yy = f.dy == null ? f.y : f.dy, o = f.dy; f.dy = yy / b; if (!real) fighter(ctx, f, t, x, y, s * b); f.dy = o;
    g = ctx; if (f.st === 'frozen') { g.save(); g.globalAlpha = .5; P('#a8e0ff', () => pl(x - 30 * s, y + 3 * s, x - 34 * s, y - 60 * s, x - 14 * s, y - 112 * s, x + 16 * s, y - 108 * s, x + 34 * s, y - 56 * s, x + 28 * s, y + 3 * s), 2.4, '#ffffff'); g.globalAlpha = .8; P(null, () => { pl(x - 20 * s, y - 60 * s, x - 6 * s, y - 92 * s); pl(x + 12 * s, y - 30 * s, x + 22 * s, y - 58 * s) }, 2.4, '#fff'); g.restore() }
    if (f.st === 'dizzy') for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1, px = x + cos(a) * 19 * s, py = y + (-116 * b / ART + sin(a) * 5) * s; P('#ffe040', () => { for (let j = 0; j < 10; j++) { const r = (j % 2 ? 2.6 : 6) * s, q = j * .628 - 1.57; g[j ? 'lineTo' : 'moveTo'](px + cos(q) * r, py + sin(q) * r) } g.closePath() }, 1.3) } };
  // ---------- 場景 ----------
  const TW = 960, KIND = ['tree', 'wall', 'great', 'ice', 'hall'], cache = { key: '' };
  const rnd = seed => { let a = seed; return () => { a = a * 16807 % 2147483647; return a / 2147483647 } };
  const wrap = (x, r, f) => { f(x); if (x - r < 0) f(x + TW); if (x + r > TW) f(x - TW) };
  const gr = (y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q };
  const ridge = (c, base, amp, n, ph) => P(c, () => { g.moveTo(-2, 2); for (let x = -2; x <= TW + 4; x += 8) { const a = x / TW * TAU; g.lineTo(x, -base - amp * (sin(a * n + ph) * .5 + sin(a * (n * 2 + 1) + ph * 2) * .3 + sin(a * (n * 4 + 3)) * .12)) } g.lineTo(TW + 4, 2) });
  function foliage(x, y, r, C, R) { for (let k = 0; k < 3; k++) for (let i = 0; i < 9 - k * 2; i++) { const a = R() * TAU, d = r * (.75 - k * .12) * Math.sqrt(R()); el(x + cos(a) * d - k * r * .12, y + sin(a) * d * .75 - k * r * .2, r * (.42 - k * .08), r * (.36 - k * .07), C[k]) } }
  function cloud(x, y, r, a) { g.globalAlpha = a; for (const [dx, dy, q] of [[0, 0, 1], [-1.1, .3, .7], [1.1, .25, .75], [.4, -.4, .7]]) el(x + dx * r, y + dy * r, r * q, r * q * .62, '#fff'); g.globalAlpha = 1 }
  const glow = (x, y, r, c) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2) };
  function bricks(x, y, w, h, bw, bh, base, R) { g.fillStyle = base; g.fillRect(x, y, w, h); for (let j = 0; j * bh < h; j++) for (let i = -1; i * bw < w; i++) { const q = R(); g.fillStyle = q < .5 ? `rgba(0,0,0,${.05 + q * .2})` : `rgba(255,255,255,${(q - .5) * .16})`; const bx = x + i * bw + (j % 2 ? bw / 2 : 0); g.fillRect(bx + 1, y + j * bh + 1, bw - 2, bh - 2) } }
  const SKY = {
    tree(H, R) { g.fillStyle = gr(-H, 0, '#6fb8e8', '#bfe4f4', '#f4f4d8'); g.fillRect(0, -H, TW, H); for (let i = 0; i < 6; i++) wrap(R() * TW, 70, x => cloud(x, -H * (.62 + (i % 3) * .11), 20 + (i % 3) * 8, .8)); ridge('#9cc4cc', H * .42, H * .16, 2, 1); ridge('#7bb09c', H * .3, H * .12, 3, 2.2); for (let i = 0; i < 46; i++) { const h = 26 + R() * 24; wrap(R() * TW, 30, x => P(i % 2 ? '#5c9a78' : '#6aa884', () => pl(x - 12, 0, x, -h - 14, x + 12, 0))) } },
    wall(H, R) { g.fillStyle = gr(-H, 0, '#1c2138', '#38405e'); g.fillRect(0, -H, TW, H); bricks(0, -H, TW, H, 48, 20, '#4c5472', R) },
    great(H, R) { g.fillStyle = gr(-H, 0, '#e8784a', '#f8b868', '#ffe8b8'); g.fillRect(0, -H, TW, H); glow(300, -H * .5, 120, 'rgba(255,250,200,.95)'); el(300, -H * .5, 24, 24, '#fff6d0'); for (let i = 0; i < 5; i++) wrap(R() * TW, 90, x => cloud(x, -H * (.6 + R() * .3), 24, .45)); ridge('#d89a74', H * .4, H * .2, 2, .6); ridge('#b87a5c', H * .28, H * .16, 3, 2); P(null, () => { for (let x = 0; x <= TW; x += 8) { const y = -H * .34 - H * .1 * sin(x / TW * TAU * 2 + 1); g[x ? 'lineTo' : 'moveTo'](x, y) } }, 7, '#8e5c48'); for (let i = 0; i < 6; i++) { const x = i * 160 + 40, y = -H * .34 - H * .1 * sin(x / TW * TAU * 2 + 1); P('#7e4e40', () => g.rect(x - 9, y - 18, 18, 22)); P('#6a3e34', () => pl(x - 14, y - 17, x, y - 28, x + 14, y - 17)) } },
    ice(H, R) { g.fillStyle = gr(-H, 0, '#1a1f4a', '#5a3a78', '#f0805a'); g.fillRect(0, -H, TW, H); for (let i = 0; i < 40; i++) el(R() * TW, -H * (.5 + R() * .5), .9, .9, '#fff'); glow(620, -H * .52, 130, 'rgba(255,120,40,.8)'); P('#3a2440', () => { g.moveTo(440, 0); g.quadraticCurveTo(560, -H * .3, 590, -H * .56); g.lineTo(650, -H * .56); g.quadraticCurveTo(690, -H * .3, 820, 0) }); P('#ff8a30', () => { g.moveTo(596, -H * .56); g.quadraticCurveTo(612, -H * .4, 600, -H * .2); g.lineTo(616, -H * .2); g.quadraticCurveTo(630, -H * .42, 646, -H * .56) }); for (let i = 0; i < 9; i++) { const h = H * (.22 + R() * .24), w = 60 + R() * 40; wrap(i * 107 + R() * 40, 100, x => { P('#5f78b8', () => pl(x - w, 0, x, -h, x + w, 0)); P('#e4f2ff', () => pl(x - w * .32, -h * .68, x, -h, x + w * .32, -h * .68, x + w * .1, -h * .58, x, -h * .7, x - w * .14, -h * .56)) }) } },
    hall(H, R) { g.fillStyle = gr(-H, 0, '#241a34', '#4c3a5c'); g.fillRect(0, -H, TW, H); bricks(0, -H, TW, H, 60, 26, '#584a6c', R) }
  };
  const MID = {
    tree(H, R) { for (let i = 0; i < 8; i++) { const x0 = i * 120 + 20 + R() * 50, h = 70 + R() * 34, r = 42 + R() * 12, s1 = (R() * 1e6 | 0) + 5; wrap(x0, 90, x => { const Q = rnd(s1); P(gr(-h, 0, '#5a3c28', '#7a5436'), () => { g.moveTo(x - 9, 2); g.quadraticCurveTo(x - 5, -h * .5, x - 7, -h); g.lineTo(x + 6, -h); g.quadraticCurveTo(x + 4, -h * .5, x + 12, 2) }); P(null, () => { pl(x - 2, -h * .6, x - 22, -h * .95); pl(x + 2, -h * .7, x + 20, -h) }, 5, '#63432c'); foliage(x, -h - r * .35, r, ['#2f6e3c', '#48924a', '#7cc058'], Q) }) } for (let i = 0; i < 14; i++) { const r = 15 + R() * 10, s1 = (R() * 1e6 | 0) + 9; wrap(R() * TW, 40, x => foliage(x, -r * .35, r, ['#2c6638', '#3f8644', '#66a850'], rnd(s1))) } },
    wall(H) { for (let i = 0; i < 4; i++) { const x = i * 240 + 60; P('#20253a', () => { g.moveTo(x, -34); g.lineTo(x, -H * .5); g.arc(x + 45, -H * .5, 45, Math.PI, 0); g.lineTo(x + 90, -34) }, 7, '#6a7494'); for (let j = 1; j < 6; j++) P(null, () => pl(x + j * 15, -34, x + j * 15, -H * .5 - Math.sqrt(Math.max(0, 45 * 45 - (j * 15 - 45) ** 2))), 4, '#8a94ac'); P(null, () => pl(x, -H * .38, x + 90, -H * .38), 4, '#7a849e'); const tx = x + 160, ty = -H * .52; glow(tx, ty - 8, 80, 'rgba(255,160,60,.6)'); P('#4a3424', () => pl(tx - 5, ty, tx + 5, ty, tx + 3, ty + 26, tx - 3, ty + 26), 1.4); P('#ff8a20', () => { g.moveTo(tx - 8, ty); g.quadraticCurveTo(tx - 6, ty - 16, tx, ty - 26); g.quadraticCurveTo(tx + 8, ty - 14, tx + 8, ty) }); P('#ffe070', () => { g.moveTo(tx - 4, ty); g.quadraticCurveTo(tx, ty - 16, tx + 4, ty) }) } P('#3c4460', () => g.rect(0, -10, TW, 12)) },
    great(H, R) { bricks(0, -46, TW, 48, 40, 15, '#a87c58', R); for (let i = 0; i < 16; i++) { P('#b88a64', () => g.rect(i * 60 + 4, -66, 36, 21), 1.2, '#7a5238'); P('#d8ac80', () => g.rect(i * 60 + 4, -66, 36, 4)) } P('#c89a70', () => g.rect(0, -48, TW, 5)); for (let i = 0; i < 3; i++) { const x = i * 320 + 200; P(null, () => pl(x, -46, x, -H * .82), 4, '#5a3424'); P('#c83028', () => { g.moveTo(x, -H * .82); g.quadraticCurveTo(x + 24, -H * .9, x + 48, -H * .8); g.lineTo(x + 40, -H * .7); g.lineTo(x + 48, -H * .6); g.quadraticCurveTo(x + 22, -H * .7, x, -H * .62) }, 1.6); el(x + 20, -H * .745, 6, 6, '#ffd860') } },
    ice(H, R) { for (let i = 0; i < 13; i++) { const h = 36 + R() * 60, w = 13 + R() * 12, d = (R() - .5) * 26; wrap(i * 74 + R() * 34, 40, x => { P('#7ec0ec', () => pl(x - w, 2, x - w * .7 + d, -h * .8, x + d, -h, x + w * .8 + d, -h * .7, x + w, 2), 1.6, '#3a6aa8'); P('#d4f0ff', () => pl(x - w * .7, 2, x - w * .5 + d, -h * .78, x + d, -h, x - 2 + d * .4, 2)) }) } P('#cfe8fa', () => { g.moveTo(0, 2); for (let x = 0; x <= TW; x += 40) g.quadraticCurveTo(x + 20, -16, x + 40, -5); g.lineTo(TW, 2) }) },
    hall(H) { for (let i = 0; i < 4; i++) { const x = i * 240 + 30, wx = x + 135; g.fillStyle = 'rgba(255,220,150,.13)'; g.beginPath(); pl(wx - 26, -H * .82, wx + 26, -H * .82, wx + 70, 0, wx - 50, 0); g.fill(); P('#ffd890', () => { g.moveTo(wx - 25, -H * .36); g.lineTo(wx - 25, -H * .72); g.quadraticCurveTo(wx - 22, -H * .88, wx, -H * .94); g.quadraticCurveTo(wx + 22, -H * .88, wx + 25, -H * .72); g.lineTo(wx + 25, -H * .36) }, 5, '#c09a50'); const cs = ['#d84848', '#4a8ad8', '#48b078', '#e8a83c']; for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) { g.fillStyle = cs[(a + b + i) % 4]; g.globalAlpha = .75; g.fillRect(wx - 20 + a * 21, -H * .7 + b * H * .11, 19, H * .1 - 2) } g.globalAlpha = 1; g.fillStyle = (() => { const q = g.createLinearGradient(x, 0, x + 40, 0); q.addColorStop(0, '#6a5c80'); q.addColorStop(.4, '#c8bcd8'); q.addColorStop(1, '#564a6c'); return q })(); g.fillRect(x, -H, 40, H); P('#e0c070', () => g.rect(x - 7, -14, 54, 16), 1.4); P('#e0c070', () => g.rect(x - 7, -H, 54, 12), 1.4); P('#b02030', () => pl(x + 9, -H * .8, x + 31, -H * .8, x + 31, -H * .4, x + 20, -H * .34, x + 9, -H * .4), 1.6, '#e0c070'); el(x + 20, -H * .6, 6, 6, '#e8c860') } }
  };
  const slabs = (D, cs, line) => { g.fillStyle = gr(0, D, ...cs); g.fillRect(0, 0, TW, D); for (let j = 0, y = 0; y < D; j++) { const h = 14 + j * 8; P(null, () => pl(0, y, TW, y), 1.4, line); for (let i = 0; i < 12; i++) { const x = i * 80 + (j % 2 ? 40 : 0); P(null, () => pl(x, y, x - 6, y + h), 1.4, line) } y += h } };
  const FLOOR = {
    tree(D, R) { g.fillStyle = gr(0, D, '#6cb04a', '#4f9440', '#3a7a36'); g.fillRect(0, 0, TW, D); P('#c8a068', () => { g.moveTo(0, D * .34); for (let x = 0; x <= TW; x += 60) g.lineTo(x, D * .34 + sin(x / TW * TAU * 3) * 6); for (let x = TW; x >= 0; x -= 60) g.lineTo(x, D * .78 + sin(x / TW * TAU * 2 + 1) * 7) }); g.globalAlpha = .5; P('#dcb880', () => { g.moveTo(0, D * .42); for (let x = 0; x <= TW; x += 60) g.lineTo(x, D * .42 + sin(x / TW * TAU * 3) * 6); for (let x = TW; x >= 0; x -= 60) g.lineTo(x, D * .62 + sin(x / TW * TAU * 2 + 1) * 6) }); g.globalAlpha = 1; for (let i = 0; i < 60; i++) wrap(R() * TW, 10, x => el(x, D * (.4 + ((i * .618) % 1) * .34), 2 + i % 4, 1 + i % 2, i % 3 ? '#a88250' : '#e8cc98')); for (let i = 0; i < 130; i++) { const v = (i * .618) % 1, y = v < .5 ? v * D * .62 : D * (.8 + (v - .5) * .4), h = 4 + y / D * 6; P(null, () => { const x = 6 + R() * (TW - 12); pl(x - 3, y - h, x, y, x, y - h * 1.3); pl(x, y, x + 3, y - h) }, 1.4, i % 3 ? '#2f6e30' : '#9ad468') } for (let i = 0; i < 16; i++) { const x = 10 + R() * (TW - 20), y = i % 2 ? D * .2 : D * .9; for (let j = 0; j < 4; j++) el(x + cos(j * 1.57) * 2.4, y + sin(j * 1.57) * 1.8, 1.8, 1.5, i % 3 ? '#fff' : '#ffd84a'); el(x, y, 1.3, 1.1, '#f08030') } },
    wall(D, R) { slabs(D, ['#5c6480', '#7c849c', '#666e88'], 'rgba(20,24,44,.5)'); for (let i = 0; i < 4; i++) glow(i * 240 + 220, D * .2, 110, 'rgba(255,170,80,.28)'); for (let i = 0; i < 14; i++) P(null, () => { const x = 20 + R() * (TW - 60), y = 10 + R() * (D - 20); pl(x, y, x + 8, y + 5, x + 14, y + 3, x + 22, y + 9) }, 1.2, 'rgba(20,24,44,.45)') },
    great(D) { slabs(D, ['#c89a6c', '#e0b888', '#c49868'], 'rgba(90,50,30,.45)'); g.fillStyle = 'rgba(80,40,20,.25)'; g.fillRect(0, 0, TW, 9) },
    ice(D, R) { g.fillStyle = gr(0, D, '#a4d4f0', '#7ab4e0', '#5a8cc4'); g.fillRect(0, 0, TW, D); for (let i = 0; i < 26; i++) { g.globalAlpha = .4; wrap(R() * TW, 70, x => el(x, D * ((i * .618) % 1), 26 + R() * 30, 3.5, '#eef9ff')) } g.globalAlpha = 1; for (let i = 0; i < 18; i++) P(null, () => { const x = 20 + R() * (TW - 70), y = 8 + R() * (D - 16); pl(x, y, x + 14, y + 6, x + 24, y + 2, x + 40, y + 9); pl(x + 14, y + 6, x + 18, y + 13) }, 1.3, 'rgba(255,255,255,.75)') },
    hall(D) { slabs(D, ['#8a7ca0', '#b4a8c4', '#8c80a4'], 'rgba(40,28,60,.4)'); g.fillStyle = gr(D * .2, D * .86, '#a01c30', '#cc2c40', '#98182c'); g.fillRect(0, D * .2, TW, D * .66); for (const y of [.2, .82]) { g.fillStyle = '#e8c460'; g.fillRect(0, D * y, TW, D * .04) } for (let i = 0; i < 12; i++) P(null, () => pl(i * 80 + 40, D * .4, i * 80 + 66, D * .53, i * 80 + 40, D * .66, i * 80 + 14, D * .53, i * 80 + 40, D * .4), 2, 'rgba(240,200,100,.5)') }
  };
  function tile(h, k, f) { const c = document.createElement('canvas'), q = g; c.width = Math.ceil(TW * k); c.height = Math.ceil(h * k); g = c.getContext('2d'); g.scale(c.width / TW, k); f(); g = q; return c }
  function scene(ctx, stage, cam, W, top, FT, FB, K, dpr) { if (G.BRReal && G.BRReal.scene(ctx, stage, cam, W, top, FT, FB, K, dpr)) return; g = ctx; FL = 0; const kind = KIND[(stage - 1) % 5], H = (FT - top) / K, D = (FB - FT) / K, k = K * Math.min(2, dpr), key = [kind, K.toFixed(3), H | 0, D | 0, dpr].join();
    if (cache.key !== key) { cache.key = key; const up = f => () => { g.translate(0, H); f(H, rnd(77 + stage)) }; cache.s = tile(H, k, up(SKY[kind])); cache.m = tile(H, k, up(MID[kind])); cache.f = tile(D, k, () => FLOOR[kind](D, rnd(31 + stage))) }
    const lay = (c, p, y, h) => { const w = TW * K; let x = -(((cam * p) % TW) + TW) % TW * K; for (; x < W; x += w) g.drawImage(c, x, y, w + .5, h) };
    lay(cache.s, kind === 'wall' || kind === 'hall' ? .6 : .18, top, FT - top + .5); lay(cache.m, kind === 'tree' || kind === 'ice' ? .75 : .9, top, FT - top + .5); lay(cache.f, 1, FT, FB - FT + 1);
    g.fillStyle = gr(FT, FT + 12 * K, 'rgba(0,0,0,.28)', 'rgba(0,0,0,0)'); g.fillRect(0, FT, W, 12 * K) }
  G.BRArt = { api: { pose, ease }, fighter: draw, head: (ctx, ch, x, y, s) => { if (G.BRReal && G.BRReal.head(ctx, ch, x, y, s)) return; g = ctx; FL = 0; at(x, y, 0, () => head(ch, { ch, st: 'stand', hp: 1 }, 0, null), s) }, scene, LOOK };
})(window);
