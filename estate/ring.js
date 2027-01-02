/* 寶島地產王「夜市套圈圈」格：3 個圈，套中拿點數（0～60）。獨立檔，core 只需要收最後的點數。
 * ESRing.play(seed, done)：蓋一層全螢幕小畫面，玩完呼叫 done(點數)。
 * ESRing.auto(r)：電腦角色的成績，r 是回傳 0～1 的亂數（接遊戲的固定亂數）。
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
  function auto(r) {
    let t = 0;
    for (let i = 0; i < RINGS; i++) { const x = r(); t += x < .55 ? 0 : x < .8 ? 5 : x < .95 ? 10 : 20 }
    return t;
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
    function draw() {
      g.clearRect(0, 0, W, H);
      g.fillStyle = '#8c2f39'; g.fillRect(X(2), Y(12), 96 * k, 88 * k);
      for (let i = 0; i < 8; i++) oval(8 + i * 12, 11, 3, 3.6, i % 2 ? '#ffb03a' : '#ff5c4d');
      text('夜市套圈圈', 50, 0, 8, '#ffd23e');
      for (const p of ps) {
        oval(p.x, p.y + 3, 7, 3, 'rgba(0,0,0,.35)');
        const h = p.v === 20 ? 11 : p.v === 10 ? 9 : 8;
        g.fillStyle = p.c; g.beginPath(); g.roundRect(X(p.x - 3.2), Y(p.y - h + 3), 6.4 * k, h * k, 2.4 * k); g.fill();
        if (p.v > 5) oval(p.x, p.y - h + 2, 3.6, 3.4, p.c);
        text(`${p.v}點`, p.x, p.y + 8.5, 4, '#ffe9c4');
      }
      for (const r of rings) ring(r.x, r.y, 6.5, r.win ? '#ffd23e' : '#b9a7c9');
      if (fly) ring(fly.x, fly.y - fly.z, 6.5);
      else if (left && !over) ring(50, 122, 7);
      // 瞄準線只畫前半段：看得出方向，力道要自己抓
      if (aim) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.setLineDash([k, 2 * k]); g.lineWidth = .8 * k; g.beginPath(); g.moveTo(X(50), Y(122)); g.lineTo(X(50 + (aim.x - 50) * .4), Y(122 + (aim.y - 122) * .4)); g.stroke(); g.setLineDash([]) }
      text(msg, 50, 133, 5.5);
      text(`剩 ${left} 圈　得到 ${total} 點`, 50, -9, 5, '#cfc0e0');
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
  root.ESRing = { RINGS, SPOTS, layout, land, hit, auto, play };
})(typeof window === 'undefined' ? globalThis : window);
