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
    const add = n => { score = Math.min(40, score + n); J && J.tone(880, .08, 'square', .06) };
    const LIMIT = [0, 15, 12, 15, 20, 20][kind];
    const finish = () => { if (!over) over = t || .01 };
    const balloons = Array.from({ length: 9 }, (_, i) => ({ x: 12 + R() * 76, y: 40 + R() * 90, v: 12 + R() * 16, c: COL[i % 5], p: i < 2 ? 10 : 8 }));
    const fish = Array.from({ length: 6 }, (_, i) => ({ y: 40 + R() * 70, ph: R() * TAU, v: (14 + R() * 18) * (i % 2 ? 1 : -1), c: i === 0 ? '#ffd23a' : '#ff7a3a', p: i === 0 ? 16 : 8, off: 0 }));
    const cards = [20, 10, 10, 5, 5, 0, 0, 0, 0].map(v => [R(), v]).sort((m, n) => m[0] - n[0]).map(m => ({ v: m[1], open: false }));
    let mole = { i: 4, at: 0, hit: false };
    const hole = i => [22 + (i % 3) * 28, 50 + Math.floor(i / 3) * 28];
    const needle = () => 50 + Math.sin(t * 4.2) * 40;
    const fx = f => (((50 + f.v * t + f.ph * 16) % 120) + 120) % 120 - 10;

    function tap(x, y) {
      if (over) { if (t - over > .6) close(); return }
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
    function draw() {
      g.fillStyle = '#241634'; g.fillRect(0, 0, W, H);
      rect(2, 24, 96, 106, kind === 3 ? '#2a7ab8' : kind === 2 ? '#3f7a3a' : '#7a2a3a', 6);
      for (let i = 0; i < 9; i++) oval(8 + i * 10.5, 24, 5.5, 4, i % 2 ? '#fff4d8' : '#e8402c');
      text(NAMES[kind], 50, 5, 9, '#ffd23a'); text(HOW[kind], 50, 15, 4.2);
      if (kind === 1) for (const b of balloons) { g.strokeStyle = '#f0e0c0'; g.lineWidth = .5 * k; g.beginPath(); g.moveTo(X(b.x), Y(b.y + 8)); g.lineTo(X(b.x + 2), Y(b.y + 16)); g.stroke(); oval(b.x, b.y, 6.5, 8, b.c); oval(b.x - 2, b.y - 3, 1.6, 2.4, 'rgba(255,255,255,.6)'); if (b.p > 8) text('★', b.x, b.y, 6, '#fff') }
      if (kind === 2) for (let i = 0; i < 9; i++) { const [x, y] = hole(i); oval(x, y + 6, 11, 5, '#2a1a0a'); if (i === mole.i) { const h = mole.hit ? 3 : 0; oval(x, y + h, 8, 9, '#a8743c'); oval(x, y + 2 + h, 4.5, 3.5, '#e8c8a0'); for (const s of [-1, 1]) oval(x + s * 3, y - 3 + h, mole.hit ? 2 : 1.2, mole.hit ? .6 : 1.2, '#1a1008'); oval(x, y + h, 1.6, 1.2, '#e86a7a'); rect(x - 10, y + 6, 20, 4, '#3f7a3a', 1) } }
      if (kind === 3) for (const f of fish) { if (t < f.off) continue; const x = fx(f), d = f.v > 0 ? 1 : -1, y = f.y + Math.sin(t * 3 + f.ph) * 2; oval(x, y, 7, 4.2, f.c); g.fillStyle = f.c; g.beginPath(); g.moveTo(X(x - d * 5), Y(y)); g.lineTo(X(x - d * 11), Y(y - 5)); g.lineTo(X(x - d * 11), Y(y + 5)); g.fill(); oval(x + d * 3.5, y - 1, 1, 1, '#1a1008') }
      if (kind === 4) cards.forEach((c, i) => { const [x, y] = hole(i), seen = c.open || over; rect(x - 12, y - 12, 24, 24, seen ? (c.open ? '#fff4d8' : '#a89888') : '#c8ccd8'); if (seen) text(c.v ? String(c.v) : '銘謝', x, y, c.v ? 10 : 6, c.v ? '#b0281c' : '#6a5a4a'); else text('刮', x, y, 9, '#5a5a6a') });
      if (kind === 5) { rect(10, 70, 80, 12, '#fff4d8', 6); rect(26, 70, 48, 12, '#ffd23a', 0); rect(38, 70, 24, 12, '#ff8a2a', 0); rect(46, 70, 8, 12, '#e8402c', 0); const x = needle(); rect(x - 1.2, 64, 2.4, 24, '#1a1008', 1); text('敲！', 50, 108, 12, '#fff') }
      text(`點數 ${score}`, 50, 136, 7, '#ffd23a');
      text(kind === 3 ? `破網 ${miss}/3` : kind === 2 ? `${Math.max(0, Math.ceil(LIMIT - t))} 秒` : `剩 ${shots} 次`, 50, 144, 4.5);
      if (over) { rect(12, 58, 76, 34, 'rgba(255,248,230,.97)', 6); text(score ? `贏到 ${score} 點！` : '槓龜了', 50, 71, 10, '#b0281c'); text('點一下繼續', 50, 84, 4.5, '#7a4a10') }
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
