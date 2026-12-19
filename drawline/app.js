// 畫線物理：畫面、手指畫線、模擬、進度、排行榜
(function () {
  'use strict';
  const $ = s => document.querySelector(s), cv = $('#cv'); let cx = cv.getContext('2d'); const cx0 = cx;
  const N = DL.D.levels.length;
  const J = window.PGJuice || { sfx(){}, tone(){}, buzz(){}, pop(){}, shake(){}, float(){} };
  const RUSH_BONUS = 8, FX = []; let still = 0, lastWin = null, prevV = new Map(), drawTick = 0;
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d } catch (e) { return d } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } };
  let prog = load('dl.prog', { best: {}, open: 1 }), dd = load('dl.daily', {});
  let L, cur, strokes = [], drawing = null, dead = false, S = null, mode = 'draw', acc = 0, last = 0, scale = 1;

  function title() {
    $('#title').hidden = false; $('#game').hidden = true; $('#msg').hidden = true; mode = 'menu';
    const g = $('#lvls'); g.innerHTML = '';
    for (let i = 0; i < N; i++) {
      const b = document.createElement('button'), r = prog.best[i]; b.className = 'lv' + (r ? ' done' : ''); b.disabled = i >= prog.open;
      b.innerHTML = (i + 1) + '<small>' + (r ? '★'.repeat(r.st) + '☆'.repeat(3 - r.st) : '&nbsp;') + '</small>';
      b.onclick = () => start(i); g.appendChild(b);
    }
    const day = DL.twDate();
    const rb = load('dl.rush', 0); $('#rbest').textContent = rb ? `連解最佳 ${rb} 題` : '';
    $('#dbest').textContent = dd.day === day ? `今日最佳 ${dd.n} 筆・墨水 ${dd.ink}` : '今天還沒挑戰';
  }
  $('#dailyBtn').onclick = () => start('d');
  let rush = null;
  $('#rushBtn').onclick = () => { rush = { n: 0, left: DL.RUSH_T, seen: new Set(), streak: 0 }; start('r') };
  $('#skip').onclick = () => { if (!rush || mode === 'menu' || mode === 'over') return; rush.left -= DL.RUSH_SKIP; rush.streak = 0; J.sfx('bad'); tip('跳過 -' + DL.RUSH_SKIP + ' 秒'); if (rush.left <= 0) rushEnd(); else start('r') };
  function rushEnd() {
    mode = 'over'; S = null; rush.left = 0; const n = rush.n, best = load('dl.rush', 0); if (n > best) save('dl.rush', n);
    $('#msg').hidden = false; $('#board').innerHTML = ''; $('#mt').textContent = '時間到！解出 ' + n + ' 題';
    $('#mst').textContent = ''; $('#mp').textContent = n > best && n ? '新紀錄！' : best ? `最佳 ${best} 題` : '';
    $('#mnext').hidden = false; $('#mnext').textContent = '回選單'; $('#mretry').textContent = '再挑戰一次';
    J.sfx(n ? 'win' : 'bad'); if (window.PGBoard) PGBoard.pics.drawline = () => pic(n, Math.max(n, best));
    if (window.PGBoard) try { PGBoard.submit('drawline', DL.validRush(n) ? n : null, $('#board')) } catch (e) { }
    window.__dlRush = n;
  }
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('drawline') };
  $('#back').onclick = () => { rush = null; title() };

  function start(which) {
    if (which !== 'r') rush = null;
    cur = which; L = which === 'r' ? DL.rush(rush.n, (Math.random() * 4294967296) >>> 0, rush.seen) : which === 'd' ? DL.daily(DL.twDate()) : DL.level(which);
    $('#skip').hidden = !rush;
    strokes = []; S = null; mode = 'draw'; FX.length = 0; failed = false; $('#msg').hidden = true;
    $('#title').hidden = true; $('#game').hidden = false;
    $('#lname').textContent = which === 'r' ? `連解第 ${rush.n + 1} 題` : which === 'd' ? '今日一關 ' + DL.twDate().slice(5) : '第 ' + (which + 1) + ' 關';
    fit(); hud();
    tip(which === 0 ? '在紙上畫線，再按 ▶ 放球' : which === 'd' ? '筆數越少排名越前面' : '');
  }
  function hud() {
    const n = strokes.length, used = DL.inkOf(strokes);
    $('#lstat').textContent = rush ? `剩 ${Math.max(0, Math.ceil(rush.left))} 秒・${n} 筆` : `${n} 筆・三星 ≤${L.par} 筆`;
    $('#ink').style.width = Math.max(0, 100 - used / L.ink * 100) + '%';
    $('#go').textContent = mode === 'run' ? '■ 停' : '▶ 放球';
    $('#undo').disabled = $('#clr').disabled = mode === 'run';
  }
  let tipT; function tip(t) { if (!t) return; const e = $('#tip'); e.textContent = t; e.style.opacity = 1; clearTimeout(tipT); tipT = setTimeout(() => e.style.opacity = 0, 2200) }
  function fit() {
    const w = $('#wrap').clientWidth, h = $('#wrap').clientHeight; scale = Math.min(w / DL.W, h / DL.H);
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.style.width = DL.W * scale + 'px'; cv.style.height = DL.H * scale + 'px';
    cv.width = Math.round(DL.W * scale * dpr); cv.height = Math.round(DL.H * scale * dpr);
    cx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  }
  addEventListener('resize', () => { if (mode !== 'menu') fit() });

  // ---- 畫線 ----
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale] };
  cv.addEventListener('pointerdown', e => {
    if (mode !== 'draw') return; cv.setPointerCapture(e.pointerId);
    const [x, y] = pos(e); dead = false;
    if (DL.inkOf(strokes) + DL.SP > L.ink) { tip('墨水用完了，按復原'); return }
    if (!DL.canDraw(L, x, y, strokes)) { J.buzz(20); tip('這裡不能畫'); drawing = null; return }
    drawing = [[x, y]];
  });
  const mv = e => {
    if (!drawing || dead) return;
    const [tx, ty] = pos(e); let [x, y] = drawing[drawing.length - 1], d = Math.hypot(tx - x, ty - y);
    while (d >= DL.SP) {
      if (DL.inkOf(strokes) + drawing.length * DL.SP > L.ink) { dead = true; tip('墨水用完了'); break }
      const nx = x + (tx - x) * DL.SP / d, ny = y + (ty - y) * DL.SP / d;
      if (!DL.canDraw(L, nx, ny, strokes)) { dead = true; J.buzz(20); tip('碰到不能畫的地方，線停在這'); break }
      drawing.push([nx, ny]); x = nx; y = ny; d -= DL.SP; if (++drawTick % 4 === 0) J.tone(900 + Math.random() * 300, .02, 'square', .025);
    }
  };
  cv.addEventListener('pointermove', mv);
  const up = e => { if (drawing && e.type === 'pointerup') mv(e); if (drawing && DL.strokeOK(drawing)) { strokes.push(drawing); J.sfx('tap') } drawing = null; hud() };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  $('#undo').onclick = () => { strokes.pop(); hud() };
  $('#clr').onclick = () => { strokes = []; hud() };
  $('#go').onclick = () => {
    if (mode === 'run') { mode = 'draw'; S = null; hud(); return }
    if (mode !== 'draw') return;
    S = DL.newState(L, strokes); mode = 'run'; acc = 0; still = 0; prevV.clear(); FX.length = 0; J.sfx('put'); hud();
  };

  // ---- 結算 ----
  let failed = false;
  function finish() {
    mode = 'end'; failed = false; if (S.win) { lastWin = snap(); J.sfx('win'); confetti() } const n = strokes.length, ink = Math.round(DL.inkOf(strokes)), m = $('#msg'); m.hidden = false; $('#board').innerHTML = '';
    if (!S.win) {
      J.sfx('bad'); J.shake($('#wrap'));
      $('#mt').textContent = S.why || '沒進'; $('#mst').textContent = ''; $('#mp').textContent = '重試會清掉線重畫；也可以保留線修改';
      $('#mnext').hidden = false; $('#mnext').textContent = '重試'; $('#mretry').textContent = '保留線修改'; failed = true; return;
    }
    if (cur === 'r') { rush.n++; rush.streak++; rush.left += RUSH_BONUS; m.hidden = true; J.float($('#lstat'), '+' + RUSH_BONUS + ' 秒', '#7fe0a0'); tip(rush.streak >= 2 ? '連過 ' + rush.streak + ' 題！' : '過了！第 ' + rush.n + ' 題'); setTimeout(() => { if (rush && mode === 'end') start('r') }, 700); return }
    const st = DL.stars(L, n); J.pop($('#mst')); $('#mst').textContent = '★'.repeat(st) + '☆'.repeat(3 - st); $('#mretry').textContent = '再畫一次（挑戰更少筆）';
    $('#mnext').hidden = false;
    if (cur === 'd') {
      const day = DL.twDate(), sc = DL.score(n, ink);
      if (dd.day !== day || sc < DL.score(dd.n, dd.ink)) dd = { day, n, ink }; save('dl.daily', dd);
      $('#mt').textContent = '今日一關過了！'; $('#mp').textContent = `${n} 筆・墨水 ${ink}（今日最佳 ${dd.n} 筆）`;
      $('#mnext').textContent = '回選單';
      if (window.PGBoard) try { PGBoard.submitDaily('drawline', DL.validScore(sc) ? sc : null, $('#board')) } catch (e) { }
    } else {
      const r = prog.best[cur]; if (!r || n < r.n || (n === r.n && ink < r.ink)) prog.best[cur] = { n, ink, st: Math.max(st, r ? r.st : 0) };
      prog.open = Math.max(prog.open, Math.min(N, cur + 2)); save('dl.prog', prog);
      $('#mt').textContent = '進籃！'; $('#mp').textContent = `${n} 筆・墨水 ${ink}` + (st < 3 ? `（${L.par} 筆內拿三星）` : '');
      $('#mnext').textContent = cur + 1 < N ? '下一關' : '全破！回選單';
    }
  }
  $('#mnext').onclick = () => { if (failed) { failed = false; strokes = []; $('#msg').hidden = true; mode = 'draw'; S = null; FX.length = 0; hud(); return } if (mode === 'over') { rush = null; title(); return } if (cur === 'd' || cur + 1 >= N) title(); else start(cur + 1) };
  $('#mretry').onclick = () => { if (mode === 'over') { $('#rushBtn').click(); return } $('#msg').hidden = true; mode = 'draw'; S = null; hud() };

  // ---- 畫面 ----
  // 像素風：靜態場景（禁畫區／籃框／牆／尖刺／釘子）畫在 1/4 解析度畫布再不平滑放大；玩家的線與物理不動
  const PX = 4; let scene = null, sceneKey = null;
  function paper() {
    cx.fillStyle = '#f5efdf'; cx.fillRect(0, 0, DL.W, DL.H);
    cx.fillStyle = '#c9d6e4'; for (let y = 20; y < DL.H; y += 20) cx.fillRect(0, y, DL.W, 1);
    cx.fillStyle = '#e6b8b0'; cx.fillRect(30, 0, 1, DL.H);
  }
  function buildScene() {
    const c = document.createElement('canvas'); c.width = Math.ceil(DL.W / PX); c.height = Math.ceil(DL.H / PX);
    const o = c.getContext('2d'), k = cx; cx = o; o.setTransform(1 / PX, 0, 0, 1 / PX, 0, 0);
    for (const r of L.nd || []) {
      o.save(); o.fillStyle = '#f3c9c4'; o.fillRect(r[0], r[1], r[2], r[3]); o.beginPath(); o.rect(r[0], r[1], r[2], r[3]); o.clip();
      o.strokeStyle = '#d4505a'; o.lineWidth = 4; o.beginPath();
      for (let q = -r[3]; q < r[2]; q += 16) { o.moveTo(r[0] + q, r[1] + r[3]); o.lineTo(r[0] + q + r[3], r[1]) } o.stroke(); o.restore();
      o.strokeStyle = '#a02a34'; o.lineWidth = 4; o.strokeRect(r[0] + 2, r[1] + 2, r[2] - 4, r[3] - 4);
    }
    for (const g of L.g) {
      const [x, y, w, h] = g; o.fillStyle = '#bfe6c9'; o.fillRect(x, y, w, h);
      o.strokeStyle = '#6fb88a'; o.lineWidth = 4; o.beginPath();
      for (let q = 12; q < w; q += 16) { o.moveTo(x + q, y); o.lineTo(x + q, y + h) } for (let q = 12; q < h; q += 16) { o.moveTo(x, y + q); o.lineTo(x + w, y + q) } o.stroke();
      o.strokeStyle = '#1f6a3f'; o.lineWidth = 6; o.strokeRect(x + 3, y + 3, w - 6, h - 6);
    }
    for (const s of L.w) { seg(s, '#2a2320', DL.WT * 2 + 4); seg(s, '#7a5a3a', DL.WT * 2 - 2) }
    for (const s of L.h || []) spikes(s);
    for (const p of L.p || []) { o.fillStyle = '#2a2320'; o.beginPath(); o.arc(p[0], p[1], p[2] + 2, 0, 7); o.fill(); o.fillStyle = '#e0a830'; o.beginPath(); o.arc(p[0], p[1], p[2] - 1, 0, 7); o.fill() }
    cx = k;
    const d = o.getImageData(0, 0, c.width, c.height), a = d.data; for (let i = 3; i < a.length; i += 4) a[i] = a[i] > 110 ? 255 : 0; o.putImageData(d, 0, 0);
    return c;
  }
  function seg(s, col, w) { cx.strokeStyle = col; cx.lineWidth = w; cx.lineCap = 'butt'; cx.beginPath(); cx.moveTo(s[0], s[1]); cx.lineTo(s[2], s[3]); cx.stroke() }
  function spikes(s) {
    seg(s, '#2a2320', DL.WT * 2 + 4); seg(s, '#8a1f2a', DL.WT * 2 - 2); const dx = s[2] - s[0], dy = s[3] - s[1], l = Math.hypot(dx, dy), n = Math.max(2, Math.round(l / 12)), ux = dx / l, uy = dy / l;
    cx.fillStyle = '#e0394b'; cx.strokeStyle = '#2a2320'; cx.lineWidth = 3; cx.beginPath();
    for (const sg of [1, -1]) for (let i = 0; i < n; i++) { const a = (i + .5) / n * l, x = s[0] + ux * a, y = s[1] + uy * a;
      cx.moveTo(x - ux * 6, y - uy * 6); cx.lineTo(x - uy * 11 * sg, y + ux * 11 * sg); cx.lineTo(x + ux * 6, y + uy * 6) }
    cx.fill();
  }
  // 玩家的線：保持平滑，只換成平色＋深色描邊（無柔影、無高光）
  function line(pts, col) {
    if (pts.length < 2) return; cx.lineCap = cx.lineJoin = 'round';
    const path = () => { cx.beginPath(); cx.moveTo(pts[0][0], pts[0][1]); for (const p of pts) cx.lineTo(p[0], p[1]) };
    cx.strokeStyle = '#2a2320'; cx.lineWidth = DL.LR * 2 + 3; path(); cx.stroke();
    cx.strokeStyle = col; cx.lineWidth = DL.LR * 2 - 1; path(); cx.stroke();
  }
  function confetti() {
    const cols = ['#ff7a2f', '#ffd166', '#4f8ef7', '#2f8a55', '#e0394b'];
    for (const g of L.g) for (let i = 0; i < 26; i++) FX.push({ x: g[0] + g[2] / 2, y: g[1], vx: (Math.random() - .5) * 320, vy: -200 - Math.random() * 260, a: 0, w: (Math.random() - .5) * 20, t: 1.2, c: cols[i % 5] });
  }
  function snap() { try { const c = document.createElement('canvas'); c.width = DL.W; c.height = DL.H; const o = c.getContext('2d'); o.drawImage(cv, 0, 0, DL.W, DL.H); return c } catch (e) { return null } }
  function pic(n, best) {
    const W = 540, H = 720, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#2b2f3a'; x.fillRect(0, 0, W, H); x.textAlign = 'center';
    x.fillStyle = '#ffe08a'; x.font = '900 40px system-ui'; x.fillText('畫線物理・限時連解', W / 2, 64);
    x.fillStyle = '#fff'; x.font = '900 96px system-ui'; x.fillText(n + ' 題', W / 2, 170);
    x.fillStyle = '#c8cede'; x.font = '600 22px system-ui'; x.fillText('5 分鐘解出・最佳 ' + best + ' 題', W / 2, 210);
    const iw = 440, ih = lastWin ? iw * lastWin.height / lastWin.width : 0, ix = (W - iw) / 2, iy = 240, mh = H - iy - 60, sc = ih > mh ? mh / ih : 1;
    if (lastWin) { const w2 = iw * sc, h2 = ih * sc; x.drawImage(lastWin, (W - w2) / 2, iy, w2, h2); x.fillStyle = '#c8cede'; x.font = '600 18px system-ui'; x.fillText('最後解開的那一題', W / 2, iy + h2 + 26) }
    x.fillStyle = '#8a92a6'; x.font = '600 16px system-ui'; x.fillText('playgroundtw.com/drawline', W / 2, H - 16);
    return c;
  }
  function ball(x, y, a) {
    const R = DL.BR, u = 3; cx.fillStyle = '#2a2320';
    const disc = (r, col) => { cx.fillStyle = col; const g0 = Math.floor((x - r) / u), g1 = Math.ceil((x + r) / u), h0 = Math.floor((y - r) / u), h1 = Math.ceil((y + r) / u); for (let gy = h0; gy <= h1; gy++) for (let gx = g0; gx <= g1; gx++) { const px = gx * u + u / 2 - x, py = gy * u + u / 2 - y; if (px * px + py * py <= r * r) cx.fillRect(gx * u, gy * u, u, u) } };
    disc(R + 3, '#2a2320'); disc(R, '#ff7a2f');
    const ca = Math.cos(a), sa = Math.sin(a); cx.fillStyle = '#7a2e08';
    for (let t = -R + 2; t <= R - 2; t += u) { cx.fillRect(Math.round((x + t * ca) / u) * u - 1, Math.round((y + t * sa) / u) * u - 1, 3, 3) }
    cx.fillStyle = '#ffd9b0'; cx.fillRect(Math.round((x - R * .45) / u) * u - 3, Math.round((y - R * .5) / u) * u - 3, 6, 6);
  }
  function draw() {
    paper();
    if (sceneKey !== L) { scene = buildScene(); sceneKey = L }
    cx.imageSmoothingEnabled = false; cx.drawImage(scene, 0, 0, scene.width * PX, scene.height * PX);
    for (const c of L.c || []) { cx.fillStyle = '#1f6a3f'; cx.font = '900 13px system-ui'; cx.textAlign = 'center'; cx.fillText('籃框', c[0] + c[2] / 2, c[1] + c[3] - 10) }
    if (S) {
      for (const B of S.bodies) {
        if (B.ball) { if (B.trail) B.trail.forEach((p, i) => { if (i % 3 === 0) { cx.fillStyle = '#ffb27a'; const s = 3 + Math.floor(i / B.trail.length * 6); cx.fillRect(Math.round(p[0] / 3) * 3 - s / 2, Math.round(p[1] / 3) * 3 - s / 2, s, s) } }); ball(B.x, B.y, B.a); continue }
        const c = Math.cos(B.a), s = Math.sin(B.a); line(B.cs.map(k => [B.x + k.lx * c - k.ly * s, B.y + k.lx * s + k.ly * c]), '#2f5fc4');
      }
    } else {
      for (const s of strokes) line(s, '#2f5fc4');
      if (drawing) line(drawing, dead ? '#a0a8b8' : '#4f8ef7');
      for (const b of L.b) ball(b[0], b[1], 0);
    }
    for (const f of FX) { cx.save(); cx.translate(f.x, f.y); cx.rotate(f.a); cx.fillStyle = f.c; cx.fillRect(-4, -2.5, 8, 5); cx.restore() }
  }
  function loop(t) {
    requestAnimationFrame(loop);
    if (mode === 'menu') return;
    const dt = Math.min(0.1, (t - last) / 1000 || 0); last = t;
    if (rush && mode !== 'over' && mode !== 'end') { const s0 = Math.ceil(rush.left); rush.left -= dt; if (rush.left <= 0) { rushEnd(); return } if (Math.ceil(rush.left) !== s0) hud() }
    if (mode === 'run' && S) {
      acc += dt; while (acc >= DL.DT && !S.done) { DL.step(S); acc -= DL.DT }
      for (const b of S.balls) { const pv = prevV.get(b); if (pv) { const dv = Math.hypot(b.vx - pv[0], b.vy - pv[1]); if (dv > 160) { J.tone(380 + Math.min(500, dv), .05, 'triangle', Math.min(.12, dv / 3000)); if (dv > 400) J.buzz(10) } } prevV.set(b, [b.vx, b.vy]);
        const t = b.trail || (b.trail = []); t.push([b.x, b.y]); if (t.length > 14) t.shift() }
      if (!S.done) { const slow = S.balls.every(b => Math.hypot(b.vx, b.vy) < 6) && !S.balls.every(b => L.g.some(g => b.x >= g[0] && b.x <= g[0] + g[2] && b.y >= g[1] && b.y <= g[1] + g[3]));
        still = slow ? still + dt : 0; if (still >= 2) { S.done = true; S.win = false; S.why = '球停住了' } }
      if (S.done) finish()
    }
    for (let i = FX.length - 1; i >= 0; i--) { const f = FX[i]; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 500 * dt; f.a += f.w * dt; if ((f.t -= dt) <= 0) FX.splice(i, 1) }
    draw();
  }
  if (window.PGJuice) $('#mute').replaceWith(PGJuice.muteButton());
  title(); requestAnimationFrame(loop);
  window.__dl = { get rush() { return rush }, get S() { return S }, get L() { return L }, get strokes() { return strokes }, set strokes(v) { strokes = v; hud() }, start, go: () => $('#go').click() };
})();
