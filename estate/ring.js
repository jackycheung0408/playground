/* 寶島地產王「夜市套圈圈」格：3 個圈，套中拿點數（0～60）。獨立檔，core 只需要收最後的點數。
 * ESRing.play(seed, done)：蓋一層全螢幕小畫面，玩完呼叫 done(點數)。
 * 電腦角色不開畫面，成績在 core.js 抽（ringAuto）。
 * 座標：攤位寬 100、高 130，丟圈的手在 (50,122)。 */
(function (root) {
  'use strict';
  const RINGS = 3, HIT = 7.5;
  const SPOTS = [ // x, y, 點數, 名稱, 顏色：越遠越值錢
    [22, 80, 5, '汽水', '#e8863a'], [50, 76, 5, '汽水', '#e8863a'], [78, 80, 5, '汽水', '#e8863a'],
    [33, 53, 10, '公仔', '#4aa3d8'], [67, 53, 10, '公仔', '#4aa3d8'], [50, 28, 20, '大娃娃', '#e2558a']];
  // 左右微調獎品位置（同一個 seed 擺法一樣）
  function layout(seed) {
    let a = seed | 0;
    return SPOTS.map(s => { a = (Math.imul(a ^ (a >>> 13), 1540483477) + 12345) | 0; return { x: s[0] + ((a >>> 7) % 9) - 4, y: s[1], v: s[2], n: s[3], c: s[4], got: false } });
  }
  // 手指往上滑的向量（畫面高度的比例）→ 圈落在哪
  const land = (dx, dy) => ({ x: Math.max(4, Math.min(96, 50 + dx * 150)), y: Math.max(8, Math.min(118, 122 + dy * 230)) });
  // 回傳套中的獎品編號，-1＝沒中；套過的不能再套
  function hit(ps, at) {
    let b = -1, bd = HIT;
    ps.forEach((p, i) => { const d = Math.hypot(p.x - at.x, p.y - at.y); if (!p.got && d <= bd) { b = i; bd = d } });
    return b;
  }
  function play(seed, done) {
    const doc = root.document, ps = layout(seed), J = root.PGJuice;
    const box = doc.createElement('div'); box.id = 'esring';
    box.style.cssText = 'position:fixed;inset:0;z-index:60;background:#241634;touch-action:none;user-select:none;-webkit-user-select:none';
    const cv = doc.createElement('canvas'); cv.style.cssText = 'display:block;width:100%;height:100%'; box.appendChild(cv); doc.body.appendChild(box);
    const g = cv.getContext('2d');
    let W, H, k, ox, oy, left = RINGS, total = 0, from = null, aim = null, fly = null, over = false, ended = false, msg = '往上滑，把圈丟出去';
    const rings = [];
    function size() {
      const d = root.devicePixelRatio || 1; W = box.clientWidth; H = box.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
      k = Math.min(W / 100, H / 150); ox = (W - 100 * k) / 2; oy = (H - 130 * k) / 2; draw();
    }
    const X = x => ox + x * k, Y = y => oy + y * k;
    const text = (t, x, y, s, c) => { g.fillStyle = c || '#fff'; g.font = `bold ${s * k}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, X(x), Y(y)) };
    const ring = (x, y, r, c) => { g.strokeStyle = c || '#ffd23e'; g.lineWidth = 1.8 * k; g.beginPath(); g.ellipse(X(x), Y(y), r * k, r * .6 * k, 0, 0, 7); g.stroke() };
    const oval = (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(X(x), Y(y), rx * k, ry * k, 0, 0, 7); g.fill() };
    const grad = (x0, y0, x1, y1, stops) => { const q = g.createLinearGradient(X(x0), Y(y0), X(x1), Y(y1)); stops.forEach((c, i) => q.addColorStop(i / (stops.length - 1), c)); return q };
    const ball = (x, y, r, light, dark) => { const q = g.createRadialGradient(X(x - r * .35), Y(y - r * .4), r * k * .1, X(x), Y(y), r * k * 1.15); q.addColorStop(0, light); q.addColorStop(1, dark); oval(x, y, r, r, q) };
    const box2 = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(X(x), Y(y), w * k, h * k, r * k); g.fill() };
    function prize(p) {
      const { x, y } = p; oval(x + 1, y + 3.4, 7.5, 2.6, 'rgba(0,0,0,.4)');
      if (p.v === 5) {   // 汽水瓶：瓶身、標籤、瓶蓋、反光
        box2(x - 3, y - 8, 6, 11.5, 2, grad(x - 3, y, x + 3, y, ['#b8521a', '#ffa645', '#c85e1e'])); box2(x - 1.4, y - 12, 2.8, 5, 1, grad(x - 1.4, y, x + 1.4, y, ['#c85e1e', '#ffb866', '#b8521a'])); box2(x - 1.8, y - 13.4, 3.6, 1.9, .5, '#d8262a'); box2(x - 3, y - 4.6, 6, 4.4, .3, '#fff6e0'); oval(x, y - 2.4, 1.6, 1.3, '#d8262a'); box2(x - 2.2, y - 7, .9, 8.6, .45, 'rgba(255,255,255,.55)');
      } else if (p.v === 10) {   // 小熊公仔
        ball(x - 3.6, y - 10.4, 1.9, '#e0a868', '#8a5a2a'); ball(x + 3.6, y - 10.4, 1.9, '#e0a868', '#8a5a2a'); ball(x, y - .8, 4.6, '#d89a58', '#7a4a20'); ball(x - 4, y - 1.6, 1.7, '#e0a868', '#8a5a2a'); ball(x + 4, y - 1.6, 1.7, '#e0a868', '#8a5a2a'); ball(x - 2.8, y + 2.4, 1.9, '#e0a868', '#8a5a2a'); ball(x + 2.8, y + 2.4, 1.9, '#e0a868', '#8a5a2a'); ball(x, y - 7.4, 4.2, '#ecbc80', '#9a642e'); oval(x, y - 6, 2.2, 1.7, '#fbe8cc'); oval(x, y - 6.7, .8, .6, '#3a2010'); oval(x - 1.6, y - 8.4, .55, .7, '#2a1408'); oval(x + 1.6, y - 8.4, .55, .7, '#2a1408'); box2(x - 2.4, y - 4, 4.8, 1.5, .7, '#3a8ad8');
      } else {   // 大兔娃娃
        for (const d of [-1, 1]) { g.save(); g.translate(X(x + d * 2.6), Y(y - 15)); g.rotate(d * .18); g.fillStyle = '#ffd8e6'; g.beginPath(); g.ellipse(0, 0, 1.9 * k, 5.4 * k, 0, 0, 7); g.fill(); g.fillStyle = '#ff8ab4'; g.beginPath(); g.ellipse(0, .4 * k, .9 * k, 3.8 * k, 0, 0, 7); g.fill(); g.restore() }
        ball(x, y - .6, 5.6, '#ff9cc2', '#b83a6e'); ball(x - 5, y - 1.4, 2, '#fff0f6', '#d888a8'); ball(x + 5, y - 1.4, 2, '#fff0f6', '#d888a8'); ball(x - 3.2, y + 3, 2.3, '#fff0f6', '#d888a8'); ball(x + 3.2, y + 3, 2.3, '#fff0f6', '#d888a8'); ball(x, y - 8.4, 5, '#fffafc', '#e0a0bc'); oval(x - 1.9, y - 9, .7, .95, '#2a1020'); oval(x + 1.9, y - 9, .7, .95, '#2a1020'); oval(x - 3.2, y - 7, 1.1, .7, 'rgba(255,100,140,.5)'); oval(x + 3.2, y - 7, 1.1, .7, 'rgba(255,100,140,.5)'); oval(x, y - 7.3, .7, .5, '#d84a7a'); box2(x - 1.6, y - 3.8, 3.2, 1.8, .8, '#ffd23e');
      }
      box2(x - 5, y + 5.4, 10, 5, 2.5, '#fff4d8'); text(`${p.v}點`, x, y + 8, 3.6, '#a8241c');
    }
    function draw() {
      g.clearRect(0, 0, W, H);
      g.fillStyle = grad(0, -12, 0, 140, ['#141033', '#3a1f55', '#1a1028']); g.fillRect(0, 0, W, H);
      for (let i = 0; i < 40; i++) oval((i * 37) % 140 - 20, (i * 53) % 150 - 20, .3, .3, 'rgba(255,255,255,.35)');
      // 攤位背板、紅布桌面（有透視）
      box2(3, 13, 94, 24, 2, grad(0, 13, 0, 37, ['#5a1a28', '#82283a']));
      g.fillStyle = grad(0, 36, 0, 100, ['#8e2430', '#d84040', '#e65648']); g.beginPath(); g.moveTo(X(10), Y(36)); g.lineTo(X(90), Y(36)); g.lineTo(X(100), Y(98)); g.lineTo(X(0), Y(98)); g.closePath(); g.fill();
      for (let i = 1; i < 10; i++) { g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = .5 * k; g.beginPath(); g.moveTo(X(10 + i * 8), Y(36)); g.lineTo(X(i * 10), Y(98)); g.stroke() }
      for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#c8283a' : '#fff0d8'; g.beginPath(); g.arc(X(5 + i * 10), Y(98), 5 * k, 0, Math.PI); g.fill() }
      // 遮雨棚、招牌、燈泡串
      for (let i = 0; i < 10; i++) { box2(i * 10, 6, 10.2, 7, 0, i % 2 ? '#fff0d8' : '#e03a3a'); g.fillStyle = i % 2 ? '#fff0d8' : '#e03a3a'; g.beginPath(); g.arc(X(5 + i * 10), Y(13), 5 * k, 0, Math.PI); g.fill() }
      box2(20, -6, 60, 11, 3, grad(0, -6, 0, 5, ['#ffd860', '#f09a20'])); text('夜市套圈圈', 50, -.3, 7, '#6a1410');
      for (let i = 0; i < 11; i++) { const x = 4 + i * 9.2, y = 20 + Math.sin(i / 10 * Math.PI) * 3, q = g.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), 5 * k); q.addColorStop(0, 'rgba(255,230,140,.9)'); q.addColorStop(1, 'rgba(255,200,80,0)'); oval(x, y, 5, 5, q); oval(x, y, 1.2, 1.5, '#fff6c0') }
      for (const p of ps) prize(p);
      const hoop = (x, y, r, c) => { ring(x, y + .9, r, 'rgba(0,0,0,.35)'); ring(x, y, r, c || '#ffd23e'); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = .6 * k; g.beginPath(); g.ellipse(X(x), Y(y - .5), r * k, r * .6 * k, 0, Math.PI * 1.1, Math.PI * 1.6); g.stroke() };
      for (const r of rings) { hoop(r.x, r.y, 6.5, r.win ? '#ffd23e' : '#b9a7c9'); if (r.win) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; oval(r.x + Math.cos(a) * 9, r.y + Math.sin(a) * 6, .7, .7, '#fff2a0') } }
      if (fly) { oval(fly.x, fly.y + 2, 5, 1.8, 'rgba(0,0,0,.25)'); hoop(fly.x, fly.y - fly.z, 6.5) }
      else if (left && !over) hoop(50, 122, 8);
      // 瞄準線只畫前半段：看得出方向，力道要自己抓
      if (aim) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.setLineDash([k, 2 * k]); g.lineWidth = .8 * k; g.beginPath(); g.moveTo(X(50), Y(122)); g.lineTo(X(50 + (aim.x - 50) * .4), Y(122 + (aim.y - 122) * .4)); g.stroke(); g.setLineDash([]) }
      for (let i = 0; i < left - (fly || over ? 0 : 1); i++) hoop(8 + i * 9, 122, 4.5);
      text(msg, 50, 134, 5.5); text(`剩 ${left} 圈　得到 ${total} 點`, 50, -10, 4.6, '#ffe9c4');
    }
    function toss(to) {
      left--; const t0 = root.performance.now(), a = { x: 50, y: 122 }; msg = '';
      if (J && J.tone) J.tone(420, .12);
      (function step(now) {
        const t = Math.min(1, Math.max(0, (now - t0) / 550));
        fly = { x: a.x + (to.x - a.x) * t, y: a.y + (to.y - a.y) * t, z: Math.sin(t * Math.PI) * 22 };
        if (t < 1) { draw(); root.requestAnimationFrame(step); return }
        fly = null; const i = hit(ps, to);
        if (i >= 0) { const p = ps[i]; p.got = true; total += p.v; rings.push({ x: p.x, y: p.y, win: true }); msg = `套中${p.n}！＋${p.v} 點` }
        else { rings.push({ x: to.x, y: to.y }); msg = '差一點！' }
        if (!left) { over = true; msg = `共 ${total} 點，點一下回棋盤` }
        draw();
      })(t0);
    }
    const vec = e => ({ dx: (e.clientX - from.x) / H, dy: (e.clientY - from.y) / H });
    box.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      if (over) { if (ended) return; ended = true; root.removeEventListener('resize', size); box.remove(); done(total); return }
      if (!fly) { from = { x: e.clientX, y: e.clientY }; box.setPointerCapture(e.pointerId) }
    });
    box.addEventListener('pointermove', e => { if (!from) return; const v = vec(e); aim = v.dy < -.03 ? land(v.dx, v.dy) : null; draw() });
    box.addEventListener('pointerup', e => { if (!from) return; const v = vec(e); from = aim = null; if (v.dy < -.03) toss(land(v.dx, v.dy)); else draw() });
    box.addEventListener('pointercancel', () => { from = aim = null; draw() });
    root.addEventListener('resize', size); size();
  }
  root.ESRing = { RINGS, SPOTS, layout, land, hit, play };
})(typeof window === 'undefined' ? globalThis : window);
