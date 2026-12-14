// 畫線物理：畫面、手指畫線、模擬、進度、排行榜
(function () {
  'use strict';
  const $ = s => document.querySelector(s), cv = $('#cv'), cx = cv.getContext('2d');
  const N = DL.D.levels.length;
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
  $('#rushBtn').onclick = () => { rush = { n: 0, left: DL.RUSH_T, seen: new Set() }; start('r') };
  $('#skip').onclick = () => { if (!rush || mode === 'menu' || mode === 'over') return; rush.left -= DL.RUSH_SKIP; tip('跳過 -' + DL.RUSH_SKIP + ' 秒'); if (rush.left <= 0) rushEnd(); else start('r') };
  function rushEnd() {
    mode = 'over'; S = null; rush.left = 0; const n = rush.n, best = load('dl.rush', 0); if (n > best) save('dl.rush', n);
    $('#msg').hidden = false; $('#board').innerHTML = ''; $('#mt').textContent = '時間到！解出 ' + n + ' 題';
    $('#mst').textContent = ''; $('#mp').textContent = n > best && n ? '新紀錄！' : best ? `最佳 ${best} 題` : '';
    $('#mnext').hidden = false; $('#mnext').textContent = '回選單'; $('#mretry').textContent = '再挑戰一次';
    if (window.PGBoard) try { PGBoard.submit('drawline', DL.validRush(n) ? n : null, $('#board')) } catch (e) { }
    window.__dlRush = n;
  }
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('drawline') };
  $('#back').onclick = () => { rush = null; title() };

  function start(which) {
    if (which !== 'r') rush = null;
    cur = which; L = which === 'r' ? DL.rush(rush.n, (Math.random() * 4294967296) >>> 0, rush.seen) : which === 'd' ? DL.daily(DL.twDate()) : DL.level(which);
    $('#skip').hidden = !rush;
    strokes = []; S = null; mode = 'draw'; $('#msg').hidden = true;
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
    if (!DL.canDraw(L, x, y, strokes)) { tip('這裡不能畫'); drawing = null; return }
    drawing = [[x, y]];
  });
  const mv = e => {
    if (!drawing || dead) return;
    const [tx, ty] = pos(e); let [x, y] = drawing[drawing.length - 1], d = Math.hypot(tx - x, ty - y);
    while (d >= DL.SP) {
      if (DL.inkOf(strokes) + drawing.length * DL.SP > L.ink) { dead = true; tip('墨水用完了'); break }
      const nx = x + (tx - x) * DL.SP / d, ny = y + (ty - y) * DL.SP / d;
      if (!DL.canDraw(L, nx, ny, strokes)) { dead = true; tip('碰到不能畫的地方，線停在這'); break }
      drawing.push([nx, ny]); x = nx; y = ny; d -= DL.SP;
    }
  };
  cv.addEventListener('pointermove', mv);
  const up = e => { if (drawing && e.type === 'pointerup') mv(e); if (drawing && DL.strokeOK(drawing)) strokes.push(drawing); drawing = null; hud() };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  $('#undo').onclick = () => { strokes.pop(); hud() };
  $('#clr').onclick = () => { strokes = []; hud() };
  $('#go').onclick = () => {
    if (mode === 'run') { mode = 'draw'; S = null; hud(); return }
    if (mode !== 'draw') return;
    S = DL.newState(L, strokes); mode = 'run'; acc = 0; hud();
  };

  // ---- 結算 ----
  function finish() {
    mode = 'end'; const n = strokes.length, ink = Math.round(DL.inkOf(strokes)), m = $('#msg'); m.hidden = false; $('#board').innerHTML = '';
    if (!S.win) {
      $('#mt').textContent = S.why || '沒進'; $('#mst').textContent = ''; $('#mp').textContent = '線會保留，改一改再試';
      $('#mnext').hidden = true; $('#mretry').textContent = '改線再試'; return;
    }
    if (cur === 'r') { rush.n++; tip('過了！第 ' + rush.n + ' 題'); m.hidden = true; start('r'); return }
    const st = DL.stars(L, n); $('#mst').textContent = '★'.repeat(st) + '☆'.repeat(3 - st); $('#mretry').textContent = '再畫一次（挑戰更少筆）';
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
  $('#mnext').onclick = () => { if (mode === 'over') { rush = null; title(); return } if (cur === 'd' || cur + 1 >= N) title(); else start(cur + 1) };
  $('#mretry').onclick = () => { if (mode === 'over') { $('#rushBtn').click(); return } $('#msg').hidden = true; mode = 'draw'; S = null; hud() };

  // ---- 畫面 ----
  function paper() {
    cx.fillStyle = '#f5efdf'; cx.fillRect(0, 0, DL.W, DL.H);
    cx.strokeStyle = 'rgba(90,140,200,.18)'; cx.lineWidth = 1; cx.beginPath();
    for (let y = 20; y < DL.H; y += 20) { cx.moveTo(0, y); cx.lineTo(DL.W, y) } cx.stroke();
    cx.strokeStyle = 'rgba(220,90,90,.25)'; cx.beginPath(); cx.moveTo(30, 0); cx.lineTo(30, DL.H); cx.stroke();
  }
  function seg(s, col, w) { cx.strokeStyle = col; cx.lineWidth = w; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(s[0], s[1]); cx.lineTo(s[2], s[3]); cx.stroke() }
  function spikes(s) {
    seg(s, '#8a1f2a', DL.WT * 2); const dx = s[2] - s[0], dy = s[3] - s[1], l = Math.hypot(dx, dy), n = Math.max(2, Math.round(l / 10)), ux = dx / l, uy = dy / l;
    cx.fillStyle = '#e0394b'; cx.beginPath();
    for (const sg of [1, -1]) for (let i = 0; i < n; i++) { const a = (i + .5) / n * l, x = s[0] + ux * a, y = s[1] + uy * a;
      cx.moveTo(x - ux * 5, y - uy * 5); cx.lineTo(x - uy * 9 * sg, y + ux * 9 * sg); cx.lineTo(x + ux * 5, y + uy * 5) }
    cx.fill();
  }
  function line(pts, col) {
    if (pts.length < 2) return; cx.strokeStyle = col; cx.lineWidth = DL.LR * 2; cx.lineCap = cx.lineJoin = 'round';
    cx.beginPath(); cx.moveTo(pts[0][0], pts[0][1]); for (const p of pts) cx.lineTo(p[0], p[1]); cx.stroke();
  }
  function ball(x, y, a) {
    cx.save(); cx.translate(x, y); cx.rotate(a);
    cx.fillStyle = '#ff7a2f'; cx.beginPath(); cx.arc(0, 0, DL.BR, 0, 7); cx.fill();
    cx.strokeStyle = '#7a2e08'; cx.lineWidth = 1.6; cx.beginPath(); cx.arc(0, 0, DL.BR, 0, 7); cx.moveTo(-DL.BR, 0); cx.lineTo(DL.BR, 0); cx.moveTo(0, -DL.BR); cx.lineTo(0, DL.BR); cx.stroke();
    cx.restore();
  }
  function draw() {
    paper();
    for (const r of L.nd || []) {
      cx.save(); cx.fillStyle = 'rgba(220,60,70,.10)'; cx.fillRect(r[0], r[1], r[2], r[3]); cx.beginPath(); cx.rect(r[0], r[1], r[2], r[3]); cx.clip();
      cx.strokeStyle = 'rgba(200,50,60,.45)'; cx.lineWidth = 2; cx.beginPath();
      for (let k = -r[3]; k < r[2]; k += 12) { cx.moveTo(r[0] + k, r[1] + r[3]); cx.lineTo(r[0] + k + r[3], r[1]) } cx.stroke(); cx.restore();
      cx.strokeStyle = 'rgba(200,50,60,.6)'; cx.setLineDash([5, 4]); cx.strokeRect(r[0], r[1], r[2], r[3]); cx.setLineDash([]);
    }
    for (const g of L.g) { cx.fillStyle = 'rgba(80,190,120,.22)'; cx.fillRect(g[0], g[1], g[2], g[3]) }
    for (const s of L.w) seg(s, '#5a4632', DL.WT * 2);
    for (const c of L.c || []) { cx.fillStyle = '#2f8a55'; cx.font = '900 13px system-ui'; cx.textAlign = 'center'; cx.fillText('籃框', c[0] + c[2] / 2, c[1] + c[3] - 10) }
    for (const s of L.h || []) spikes(s);
    for (const p of L.p || []) { cx.fillStyle = '#c9952a'; cx.beginPath(); cx.arc(p[0], p[1], p[2], 0, 7); cx.fill(); cx.fillStyle = '#ffe08a'; cx.beginPath(); cx.arc(p[0] - p[2] * .3, p[1] - p[2] * .3, p[2] * .35, 0, 7); cx.fill() }
    if (S) {
      for (const B of S.bodies) {
        if (B.ball) { ball(B.x, B.y, B.a); continue }
        const c = Math.cos(B.a), s = Math.sin(B.a); line(B.cs.map(k => [B.x + k.lx * c - k.ly * s, B.y + k.lx * s + k.ly * c]), '#2f5fc4');
      }
    } else {
      for (const s of strokes) line(s, '#2f5fc4');
      if (drawing) line(drawing, dead ? '#a0a8b8' : '#4f8ef7');
      for (const b of L.b) ball(b[0], b[1], 0);
    }
  }
  function loop(t) {
    requestAnimationFrame(loop);
    if (mode === 'menu') return;
    const dt = Math.min(0.1, (t - last) / 1000 || 0); last = t;
    if (rush && mode !== 'over') { const s0 = Math.ceil(rush.left); rush.left -= dt; if (rush.left <= 0) { rushEnd(); return } if (Math.ceil(rush.left) !== s0) hud() }
    if (mode === 'run' && S) { acc += dt; while (acc >= DL.DT && !S.done) { DL.step(S); acc -= DL.DT } if (S.done) finish() }
    draw();
  }
  title(); requestAnimationFrame(loop);
  window.__dl = { get rush() { return rush }, get S() { return S }, get L() { return L }, get strokes() { return strokes }, set strokes(v) { strokes = v; hud() }, start, go: () => $('#go').click() };
})();
