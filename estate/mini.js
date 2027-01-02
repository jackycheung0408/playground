/* 寶島地產王：夜市格的其他小遊戲（套圈圈在 ring.js）。點一點就能玩，最多 40 點。
 * ESMini.play(代號, 種子, done(點數))；代號 1～5，0 是套圈圈。圖都用畫的，不用 emoji。 */
(function (root) {
  'use strict';
  const NAMES = ['套圈圈', '射氣球', '打地鼠', '撈金魚', '刮刮樂', '大力槌'];
  const HOW = ['', '氣球往上飄，點破它（5 鏢）', '地鼠冒出來就打', '點游過的魚，空撈三次網就破', '九格刮三格', '指針到正中央時敲下去（3 下）'];
  const TAU = Math.PI * 2, COL = ['#e8402c', '#2c74e8', '#28a848', '#e8a818', '#8a4ac8'];
  function play(kind, seed, done) {
    const doc = root.document, J = root.PGJuice;
    let a = seed | 0; const R = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
    const box = doc.createElement('div'); box.id = 'esmini';
    box.style.cssText = 'position:fixed;inset:0;z-index:60;background:#241634;touch-action:none;user-select:none;-webkit-user-select:none';
    const cv = doc.createElement('canvas'); cv.style.cssText = 'display:block;width:100%;height:100%'; box.appendChild(cv); doc.body.appendChild(box);
    const g = cv.getContext('2d');
    let W, H, k, ox, oy, score = 0, t = 0, last = 0, over = 0, ended = false, shots = kind === 1 ? 5 : 3, miss = 0;
    // 場地座標 100×130
    const size = () => { const d = root.devicePixelRatio || 1; W = box.clientWidth; H = box.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); k = Math.min(W / 100, H / 150); ox = (W - 100 * k) / 2; oy = (H - 130 * k) / 2 };
    const X = x => ox + x * k, Y = y => oy + y * k;
    const text = (s, x, y, z, c = '#fff') => { g.fillStyle = c; g.font = `900 ${z * k}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, X(x), Y(y)) };
    const oval = (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(X(x), Y(y), rx * k, ry * k, 0, 0, TAU); g.fill() };
    const rect = (x, y, w, h, c, r = 3) => { g.fillStyle = c; g.beginPath(); g.roundRect(X(x), Y(y), w * k, h * k, r * k); g.fill() };
    const add = n => { if (n) pops.push({ x: px, y: py, n, t }); score = Math.min(40, score + n); J && J.tone(880, .08, 'square', .06) };
    const LIMIT = [0, 15, 12, 15, 20, 20][kind];
    const finish = () => { if (!over) over = t || .01 };
    const balloons = Array.from({ length: 9 }, (_, i) => ({ x: 12 + R() * 76, y: 40 + R() * 90, v: 12 + R() * 16, c: COL[i % 5], p: i < 2 ? 10 : 8 }));
    const fish = Array.from({ length: 6 }, (_, i) => ({ y: 40 + R() * 70, ph: R() * TAU, v: (14 + R() * 18) * (i % 2 ? 1 : -1), c: i === 0 ? '#ffd23a' : '#ff7a3a', p: i === 0 ? 16 : 8, off: 0 }));
    const cards = [20, 10, 10, 5, 5, 0, 0, 0, 0].map(v => [R(), v]).sort((m, n) => m[0] - n[0]).map(m => ({ v: m[1], open: false }));
    let mole = { i: 4, at: 0, hit: false }, hit = -9, pops = [], net = { t: 0 }, px = 50, py = 60;
    const hole = i => [22 + (i % 3) * 28, 50 + Math.floor(i / 3) * 28];
    const needle = () => 50 + Math.sin(t * 4.2) * 40;
    const fx = f => (((50 + f.v * t + f.ph * 16) % 120) + 120) % 120 - 10;

    function tap(x, y) {
      if (over) { if (t - over > .6) close(); return }
      px = x; py = y; if (kind === 3) net = { x, y, t }; if (kind === 5) hit = t;
      if (kind === 1) {
        if (shots <= 0) return; shots--; const b = balloons.find(b => Math.hypot(x - b.x, y - b.y) < 9);
        if (b) { add(b.p); b.y = 150; b.x = 12 + R() * 76 } else J && J.tone(200, .1, 'sawtooth', .05);
        if (!shots) finish();
      } else if (kind === 2) {
        const [mx, my] = hole(mole.i); if (!mole.hit && Math.hypot(x - mx, y - my) < 12) { mole.hit = true; add(5) }
      } else if (kind === 3) {
        const f = fish.find(f => t >= f.off && Math.hypot(x - fx(f), y - f.y) < 9);
        if (f) { add(f.p); f.off = t + 3 } else if (y > 30 && ++miss >= 3) finish();
      } else if (kind === 4) {
        const i = cards.findIndex((c, i) => { const [cx, cy] = hole(i); return Math.abs(x - cx) < 13 && Math.abs(y - cy) < 13 });
        if (i < 0 || cards[i].open || shots <= 0) return; cards[i].open = true; shots--; add(cards[i].v); if (!shots) finish();
      } else {
        if (shots <= 0) return; shots--; const d = Math.abs(needle() - 50); add(d < 4 ? 14 : d < 12 ? 9 : d < 24 ? 4 : 0); if (!shots) finish();
      }
    }
    const lin = (x0, y0, x1, y1, ...c) => { const q = g.createLinearGradient(X(x0), Y(y0), X(x1), Y(y1)); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q };
    const ball = (x, y, rx, ry, light, dark) => { const q = g.createRadialGradient(X(x - rx * .35), Y(y - ry * .4), rx * k * .1, X(x), Y(y), Math.max(rx, ry) * k * 1.15); q.addColorStop(0, light); q.addColorStop(1, dark); oval(x, y, rx, ry, q) };
    const line = (pts, c, w) => { g.strokeStyle = c; g.lineWidth = w * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(pts[0]), Y(pts[1])); for (let i = 2; i < pts.length; i += 2) g.lineTo(X(pts[i]), Y(pts[i + 1])); g.stroke() };
    const tri = (c, p) => { g.fillStyle = c; g.beginPath(); g.moveTo(X(p[0]), Y(p[1])); g.lineTo(X(p[2]), Y(p[3])); g.lineTo(X(p[4]), Y(p[5])); g.fill() };
    function stall() {   // 夜空、燈籠串、棚子、木框
      const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#160c38'); q.addColorStop(.55, '#46205a'); q.addColorStop(1, '#1c0e28'); g.fillStyle = q; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 46; i++) { g.globalAlpha = .35 + .35 * Math.sin(t * 2 + i); g.fillStyle = '#fff'; g.fillRect((i * 97.3) % W, (i * 53.7) % (H * .3), 2, 2) } g.globalAlpha = 1;
      line([-20, -7, 20, -2, 50, 0, 80, -2, 120, -7], '#1a0c10', .5);
      for (let i = 0; i < 7; i++) { const x = -4 + i * 18, y = -2 + Math.sin(i / 6 * Math.PI) * 3 + Math.sin(t * 2 + i) * .6; g.globalAlpha = .25; oval(x, y + 2, 7, 7, '#ffb03a'); g.globalAlpha = 1; ball(x, y + 2, 3.2, 3.6, '#ffd07a', '#d8302a'); rect(x - 1.6, y - 2, 3.2, 1.2, '#ffd23a', .4); line([x, y + 5.6, x, y + 8], '#ffd23a', .5) }
      rect(0, 27, 100, 105, lin(0, 27, 0, 132, '#a86a34', '#6a3a18'), 5);
      rect(3, 30, 94, 99, kind === 3 ? lin(0, 30, 0, 129, '#5ac8e8', '#12507a') : kind === 2 ? lin(0, 30, 0, 129, '#8ac850', '#3a6a28') : kind === 1 ? lin(0, 30, 0, 129, '#d8a868', '#a87438') : lin(0, 30, 0, 129, '#a8303a', '#54141e'), 3);
      for (let i = 0; i < 10; i++) { const x = i * 10, c = i % 2 ? '#fff4d8' : '#e0382c'; rect(x, 21, 10.2, 9, c, 0); oval(x + 5, 30, 5.1, 3.6, c) }
      rect(-1, 19.5, 102, 3, '#5a2a10', 1.5);
      rect(-2, 128, 104, 6, lin(0, 128, 0, 134, '#d89a54', '#8a5424'), 1.5);
      rect(14, -0.5 + 1, 72, 12, lin(0, 0, 0, 12, '#fff0a8', '#ffb828'), 4); text(NAMES[kind], 50, 7.6, 8.4, '#8a1c10'); text(HOW[kind], 50, 16, 4.1, '#fff4d8');
    }
    function draw() {
      stall();
      if (kind === 1) {
        for (let y = 38; y < 124; y += 9) for (let x = 9; x < 95; x += 9) oval(x + (y % 2) * 4, y, .6, .6, 'rgba(90,50,10,.4)');
        g.save(); g.beginPath(); g.rect(X(3), Y(30), 94 * k, 98 * k); g.clip();
        for (const b of balloons) { const sway = Math.sin(t * 2 + b.x) * 1.5; line([b.x, b.y + 8, b.x + 2 + sway, b.y + 13, b.x - sway, b.y + 18], 'rgba(60,30,10,.7)', .45); ball(b.x, b.y, 6.6, 8, '#fff', b.c); ball(b.x, b.y + .6, 6, 7.2, b.c, b.c); oval(b.x - 2.2, b.y - 3, 1.5, 2.5, 'rgba(255,255,255,.65)'); tri(b.c, [b.x - 1.4, b.y + 9.2, b.x + 1.4, b.y + 9.2, b.x, b.y + 7.4]); if (b.p > 8) text('★', b.x, b.y + .8, 6.5, '#fff4a8') }
        g.restore();
        for (let i = 0; i < shots; i++) { const x = 10 + i * 6; line([x, 118, x, 125], '#d8d8e0', .9); tri('#e0382c', [x - 2.2, 127, x + 2.2, 127, x, 123]) }
      }
      if (kind === 2) for (let i = 0; i < 9; i++) {
        const [x, y] = hole(i); oval(x, y + 7.5, 12.5, 5.5, '#8a5a2a'); oval(x, y + 6.5, 10.5, 4.2, '#241208');
        if (i === mole.i) { const up = Math.min(1, (t - mole.at) * 7), h = mole.hit ? 4 : (1 - up) * 8; ball(x, y + h, 8.4, 9.6, '#c89058', '#6a4220'); ball(x, y + 2.6 + h, 5, 3.8, '#ffe8c8', '#d8b088'); for (const d of [-1, 1]) { oval(x + d * 6.5, y - 6.5 + h, 2.2, 2.2, '#8a5a30'); if (mole.hit) text('×', x + d * 3, y - 2.6 + h, 4.5, '#1a1008'); else { oval(x + d * 3, y - 2.8 + h, 1.4, 1.7, '#1a1008'); oval(x + d * 3 - .4, y - 3.4 + h, .45, .45, '#fff') } } ball(x, y + .8 + h, 1.9, 1.4, '#ffa0ae', '#d8485a'); rect(x - .9, y + 3.4 + h, 1.8, 2, '#fff', .3)
          if (mole.hit) { line([x + 13, y - 15, x + 5, y - 7], '#8a5a30', 2.6); rect(x - 1, y - 12, 10, 7, '#e0382c', 2); text('✦', x - 8, y - 9, 7, '#ffe23a') } }
        rect(x - 11, y + 7.2, 22, 4, lin(0, y + 7, 0, y + 11, '#a8743c', '#6a4220'), 2);
        for (const d of [-10, 9]) tri('#5a9a38', [x + d, y + 11, x + d + 2, y + 5, x + d + 3.5, y + 11]);
      }
      if (kind === 3) {
        for (let i = 0; i < 6; i++) { const y = 40 + i * 16, x = ((t * 9 + i * 37) % 110); line([x - 5, y, x, y - 1.4, x + 5, y], 'rgba(255,255,255,.25)', .6) }
        for (const [x, y, r] of [[14, 118, 9], [86, 44, 7], [80, 114, 6]]) { oval(x, y, r, r * .55, '#2a8a4a'); tri('#1a6a8a', [x, y, x + r, y - 2, x + r, y + 2]); ball(x - 2, y - 1, 2, 1.6, '#fff', '#ff8ab8') }
        g.save(); g.beginPath(); g.rect(X(3), Y(30), 94 * k, 98 * k); g.clip();
        for (const f of fish) { if (t < f.off) continue; const x = fx(f), d = f.v > 0 ? 1 : -1, y = f.y + Math.sin(t * 3 + f.ph) * 2, wag = Math.sin(t * 11 + f.ph) * 2, gold = f.p > 8; oval(x + 1.5, y + 6, 7, 2.4, 'rgba(0,30,60,.3)'); tri(gold ? '#ffb000' : '#e8481c', [x - d * 5.5, y, x - d * 13, y - 5.5 + wag, x - d * 13, y + 5.5 + wag]); ball(x, y, 7.8, 4.6, gold ? '#fff8b0' : '#ffc078', gold ? '#f0a000' : '#e84818'); tri(gold ? '#ffb000' : '#e8481c', [x - d * 2, y - 4, x + d * 2, y - 4.4, x - d * 3, y - 8]); oval(x + d * 4, y - 1, 1.7, 1.7, '#fff'); oval(x + d * 4.4, y - 1, .95, .95, '#140a04') }
        g.restore();
        if (net.t && t - net.t < .35) { g.strokeStyle = '#fff4d8'; g.lineWidth = 1.4 * k; g.beginPath(); g.ellipse(X(net.x), Y(net.y), 8 * k, 8 * k, 0, 0, TAU); g.stroke(); line([net.x + 6, net.y + 6, net.x + 16, net.y + 18], '#d89a54', 2.4) }
      }
      if (kind === 4) cards.forEach((c, i) => { const [x, y] = hole(i), seen = c.open || over, win = seen && c.v; rect(x - 12.4, y - 11.4, 25, 25, 'rgba(0,0,0,.35)'); rect(x - 12.5, y - 12.5, 25, 25, '#ffd23a', 4); rect(x - 11, y - 11, 22, 22, seen ? (c.open ? (win ? lin(x, y - 11, x, y + 11, '#fffbe0', '#ffe27a') : '#f4ead8') : '#b8a898') : lin(x - 11, y - 11, x + 11, y + 11, '#f0f4fc', '#9aa4bc', '#e8ecf6', '#8a92aa'), 3); if (seen) { text(c.v ? String(c.v) : '銘謝', x, y - (c.v ? 2 : 0), c.v ? 11 : 6, c.v ? '#c01c14' : '#7a6a5a'); if (c.v) text('點', x, y + 7, 4.5, '#a86a10') } else { text('刮', x, y, 9.5, '#4a5270'); text('✦', x + 7, y - 7, 3.4 + Math.sin(t * 5 + i) * 1.2, '#fff') } });
      if (kind === 5) {
        const x = needle();
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * .5; g.globalAlpha = .12; tri('#ffd23a', [50, 48, 50 + Math.cos(a) * 30, 48 + Math.sin(a) * 30, 50 + Math.cos(a + .25) * 30, 48 + Math.sin(a + .25) * 30]) } g.globalAlpha = 1;
        const ring = t - hit < .6 ? Math.sin(t * 40) * 2 : 0; ball(50 + ring, 48, 11, 10, '#fff8b0', '#d89000'); rect(38 + ring, 55, 24, 4, '#c88800', 2); oval(50 + ring * 2, 61, 2.6, 2.6, '#8a5a00')
        rect(7, 68, 86, 18, '#3a1a08', 9); rect(10, 71, 80, 12, '#fff4d8', 6); rect(26, 71, 48, 12, '#ffd23a', 0); rect(38, 71, 24, 12, '#ff8a2a', 0); rect(46, 71, 8, 12, '#e0281c', 0); rect(10, 72, 80, 3, 'rgba(255,255,255,.45)', 1.5);
        tri('#fff', [x - 4, 62, x + 4, 62, x, 70]); rect(x - .9, 68, 1.8, 18, '#1a1008', .9);
        const down = t - hit < .18; ball(50, 111, 26, 12, '#ff7a6a', '#a8140c'); oval(50, 108, 22, 8, '#e0382c'); text('敲！', 50, 109, 11, '#fff');
        line(down ? [82, 118, 66, 106] : [88, 112, 76, 96], '#8a5a30', 3.4); rect(down ? 55 : 66, down ? 98 : 86, 18, 11, lin(0, 86, 0, 110, '#d8d8e4', '#6a6a7a'), 3);
      }
      for (const p of pops) { const a = t - p.t; if (a > .8) continue; g.globalAlpha = 1 - a / .8; for (let i = 0; i < 9; i++) { const q = i / 9 * TAU; oval(p.x + Math.cos(q) * a * 22, p.y + Math.sin(q) * a * 22, 1.3, 1.3, COL[i % 5]) } g.strokeStyle = '#5a1a08'; g.lineWidth = 1.4 * k; g.font = `900 ${9 * k}px sans-serif`; g.strokeText('+' + p.n, X(p.x), Y(p.y - a * 14)); text('+' + p.n, p.x, p.y - a * 14, 9, '#ffe23a'); g.globalAlpha = 1 }
      rect(26, 136, 48, 11, lin(0, 136, 0, 147, '#fff0a8', '#ffb828'), 5.5); text(`點數 ${score}`, 50, 141.8, 6.5, '#8a1c10');
      text(kind === 3 ? `破網 ${miss}/3` : kind === 2 ? `剩 ${Math.max(0, Math.ceil(LIMIT - t))} 秒` : `剩 ${shots} 次`, 50, 151, 4.4, '#fff4d8');
      if (over) { g.fillStyle = 'rgba(10,0,20,.55)'; g.fillRect(0, 0, W, H); rect(10, 54, 80, 42, '#ffd23a', 8); rect(12, 56, 76, 38, '#fff8e6', 7); text(score ? `贏到 ${score} 點！` : '槓龜了', 50, 71, 10, '#c01c14'); text(score >= 30 ? '超強！' : score ? '不錯喔' : '下次再來', 50, 82, 4.8, '#7a4a10'); text('點一下繼續', 50, 89.5, 3.8, '#a07040') }
    }
    function step(now) {
      if (ended) return; const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; t += dt;
      if (!over) {
        if (kind === 1) for (const b of balloons) { b.y -= b.v * dt; if (b.y < 30) { b.y = 130; b.x = 12 + R() * 76 } }
        if (kind === 2 && t - mole.at > (mole.hit ? .25 : .85)) { mole = { i: (mole.i + 1 + Math.floor(R() * 8)) % 9, at: t, hit: false } }
        if (t >= LIMIT) finish();
      } else if (t - over > 4) return close();
      draw(); root.requestAnimationFrame(step);
    }
    function close() { if (ended) return; ended = true; box.remove(); root.removeEventListener('resize', size); done(score) }
    box.addEventListener('pointerdown', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); tap((e.clientX - r.left - ox) / k, (e.clientY - r.top - oy) / k) });
    root.addEventListener('resize', size); size(); root.requestAnimationFrame(step);
  }
  root.ESMini = { NAMES, play };
})(typeof window === 'undefined' ? globalThis : window);
