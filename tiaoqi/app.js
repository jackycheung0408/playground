// 跳棋：畫面。人類固定座位 0（下方紅色），其他座位電腦。
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const cv = $('#cv'), cx = cv.getContext('2d');
  const LS = { get: (k, d) => { try { const v = localStorage.getItem('tq.' + k); return v == null ? d : JSON.parse(v) } catch (e) { return d } }, set: (k, v) => { try { localStorage.setItem('tq.' + k, JSON.stringify(v)) } catch (e) { } } };
  const COL = ['#ff5a5a', '#4aa3ff', '#4cd07a', '#ffd23f', '#b67cff', '#ff9a3c'];
  const NAME = ['你', '藍', '綠', '黃', '紫', '橘'];
  let n = LS.get('n', 2), lv = LS.get('lv', 'easy'), g = null, sel = -1, opts = null, anim = null, busy = false, undoUsed = false, token = 0, lastPath = null, done = false, maxJump = 0, inCamp = [];
  const J = window.PGJuice || { sfx() { }, tone() { }, buzz() { }, pop() { }, float() { } };
  const campCnt = p => TQ.CAMP[TQ.target(g, p)].filter(i => g.b[i] === p).length;
  // 每個座位用的顏色：依座位（人類紅）
  const colOf = p => COL[[0, 1, 2, 3, 4, 5][p]];

  // ---------- 座標 ----------
  const S3 = Math.sqrt(3) / 2;
  const P = TQ.cells.map(([q, r]) => [q + r / 2, r * S3]);
  let scale = 1, ox = 0, oy = 0, R = 10;
  function resize() {
    const w = cv.clientWidth || 360, d = Math.min(devicePixelRatio || 1, 2.5);
    cv.width = cv.height = Math.round(w * d);
    scale = cv.width / 18.2; ox = oy = cv.width / 2; R = scale * 0.36; draw();
  }
  addEventListener('resize', resize);
  const px = i => [ox + P[i][0] * scale, oy + P[i][1] * scale];

  // ---------- 畫 ----------
  function draw() {
    if (!g) return;
    const W = cv.width; cx.clearRect(0, 0, W, W);
    // 星形底
    cx.save(); cx.fillStyle = '#e9d6a8';
    for (const tri of [[[4, -8], [4, 4], [-8, 4]], [[-4, 8], [-4, -4], [8, -4]]]) {
      cx.beginPath(); tri.forEach(([q, r], k) => { const s = 1.25, x = ox + (q + r / 2) * scale * s, y = oy + r * S3 * scale * s; k ? cx.lineTo(x, y) : cx.moveTo(x, y) }); cx.closePath(); cx.fill(); cx.strokeStyle = '#2a2320'; cx.lineWidth = Math.max(2, scale * 0.12); cx.lineJoin = 'miter'; cx.stroke();
    }
    cx.restore();
    // 營地上色
    for (let k = 0; k < 6; k++) {
      const owner = g.seats.indexOf(k), tgtOf = g.seats.findIndex(s => (s + 3) % 6 === k);
      const c = owner >= 0 ? colOf(owner) : tgtOf >= 0 ? colOf(tgtOf) : null;
      if (!c) continue;
      for (const i of TQ.CAMP[k]) { const [x, y] = px(i); disc(x, y, 5, unit(), c + '40') }
    }
    // 格子線（相鄰）
    cx.strokeStyle = 'rgba(90,70,40,.25)'; cx.lineWidth = Math.max(1, scale * 0.04);
    for (let i = 0; i < TQ.N; i++) { const [q, r] = TQ.cells[i]; for (const [dq, dr] of TQ.DIRS.slice(0, 3)) { const j = TQ.cells.findIndex(c => c[0] === q + dq && c[1] === r + dr); if (j >= 0) { const a = px(i), b = px(j); cx.beginPath(); cx.moveTo(...a); cx.lineTo(...b); cx.stroke() } } }
    // 上一手路徑
    if (lastPath && !anim) pathLine(lastPath.path, colOf(lastPath.p) + '99', 0.12);
    // 洞
    for (let i = 0; i < TQ.N; i++) { const [x, y] = px(i); disc(x, y, 2, unit(), '#a38d63') }
    // 可走
    if (opts) for (const [d, path] of opts) {
      const [x, y] = px(d), jmp = TQ.isJump(path); disc(x, y, 4, unit(), '#2a2320'); disc(x, y, 3, unit(), jmp ? '#ffd34a' : '#ffffff');
      if (TQ.isJump(path)) { cx.fillStyle = "#3a2a10"; cx.font = `bold ${R * 0.7}px Cubic11,system-ui`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(path.length - 1, x, y + 1) }
    }
    if (hover) pathLine(hover, '#ffd34a', 0.12);
    // 棋子
    for (let i = 0; i < TQ.N; i++) { const p = g.b[i]; if (p < 0 || (anim && anim.to === i)) continue; stone(...px(i), p, i === sel) }
    if (anim) { const t = Math.min(1, (performance.now() - anim.t0) / anim.dur), segs = anim.path.length - 1, f = t * segs, k = Math.min(segs - 1, Math.floor(f)), u = f - k; const a = px(anim.path[k]), b = px(anim.path[k + 1]); const hop = TQ.isJump(anim.path) ? Math.sin(u * Math.PI) * R * 0.9 : 0; pathLine(anim.path, colOf(anim.p) + '88', 0.1); stone(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - hop, anim.p, false) }
  }
  let hover = null;
  function pathLine(path, c, w) { cx.strokeStyle = c; cx.lineWidth = scale * w; cx.lineCap = 'butt'; cx.lineJoin = 'miter'; cx.beginPath(); path.forEach((i, k) => { const [x, y] = px(i); k ? cx.lineTo(x, y) : cx.moveTo(x, y) }); cx.stroke() }
  function stone(x, y, p, on) {
    const u = unit(), n = 4, c = colOf(p);
    if (on) disc(x, y, n + 2, u, '#ffffff');
    disc(x + u, y + u, n + 1, u, 'rgba(0,0,0,.45)');
    disc(x, y, n + 1, u, '#2a2320'); disc(x, y, n, u, c);
    disc(x + u, y + u, n - 2, u, shade(c));
    disc(x - u, y - u, n - 3, u, c);
    cx.fillStyle = '#ffffffcc'; const gx = Math.round(x / u) * u, gy = Math.round(y / u) * u; cx.fillRect(gx - 2 * u, gy - 3 * u - u / 2, 2 * u, u); cx.fillRect(gx - 3 * u, gy - 2 * u - u / 2, u, 2 * u);
  }
  // 方塊像素圓：以 u 為一格（整數像素）畫出圓形
  function disc(x, y, n, u, col) {
    const gx = Math.round(x / u) * u, gy = Math.round(y / u) * u; cx.fillStyle = col;
    for (let j = -n; j <= n; j++) { const w = Math.round(Math.sqrt(n * n + n * 0.7 - j * j)); cx.fillRect(gx - w * u, gy + j * u - u / 2, (2 * w + 1) * u, u) }
  }
  const unit = () => Math.max(2, Math.round(R / 4.5));
  function shade(h) { const v = parseInt(h.slice(1), 16); return `rgb(${(v >> 16) * .55 | 0},${(v >> 8 & 255) * .55 | 0},${(v & 255) * .55 | 0})` }

  // ---------- 流程 ----------
  function title() {
    token++; g = null; $('#title').hidden = false; $('#game').hidden = true; $('#ov').hidden = true;
    document.querySelectorAll('#nOpt .opt').forEach(b => b.classList.toggle('on', +b.dataset.n === n));
    document.querySelectorAll('#lvOpt .opt').forEach(b => b.classList.toggle('on', b.dataset.l === lv));
    $('#goResume').hidden = !LS.get('save', null);
    const r = LS.get('rec', {}), b = LS.get('best', 0);
    $('#best').textContent = Object.keys(r).map(k => k.replace('-', ' 人・').replace('easy', '簡單').replace('hard', '困難') + ' ' + r[k][0] + '勝' + r[k][1] + '敗').join('　') + (b ? '　最少 ' + b + ' 手打贏困難' : '');
  }
  document.querySelectorAll('#nOpt .opt').forEach(b => b.onclick = () => { n = +b.dataset.n; LS.set('n', n); title() });
  document.querySelectorAll('#lvOpt .opt').forEach(b => b.onclick = () => { lv = b.dataset.l; LS.set('lv', lv); title() });
  $('#goPlay').onclick = () => { LS.set('save', null); start(null) };
  $('#goResume').onclick = () => { const s = LS.get('save', null); if (s) { n = s.n; lv = s.lv; start(s) } };
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('tiaoqi') };

  function start(save) {
    token++; g = TQ.newGame(n); maxJump = 0; undoUsed = false; done = false; sel = -1; opts = null; anim = null; lastPath = null; busy = false;
    if (save) { undoUsed = save.undo; for (const h of save.hist) { if (h.pass) TQ.pass(g); else TQ.play(g, { from: h.from, to: h.to, path: h.path }) } lastPath = g.hist.length ? g.hist[g.hist.length - 1] : null }
    $('#title').hidden = true; $('#game').hidden = false; $('#ov').hidden = true;
    $('#who').innerHTML = g.seats.map((_, p) => `<span style="background:${colOf(p)}44">${NAME[p]} <i>0</i>/10</span>`).join('');
    inCamp = g.seats.map((_, p) => campCnt(p));
    if (save) maxJump = Math.max(0, ...g.hist.filter(h => !h.pass && h.p === 0 && TQ.isJump(h.path)).map(h => h.path.length - 1));
    const bar = $('#bar'); bar.innerHTML = ''; bar.style.gridTemplateColumns = 'repeat(3,1fr)';
    for (const [t, f] of [['↶ 悔棋', doUndo], ['💡 提示', hint], ['選單', () => { save_(); title() }]]) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = t; b.onclick = f; bar.appendChild(b) }
    if (window.PGJuice && !$('#hud .pgj-mute')) $('#hud').append(PGJuice.muteButton());
    resize(); next();
  }
  function save_() { if (g && !done) LS.set('save', { n, lv, undo: undoUsed, hist: g.hist.map(h => h.pass ? { pass: 1 } : { from: h.from, to: h.to, path: h.path }) }) }
  function hud() {
    [...$('#who').children].forEach((el, p) => { el.classList.toggle('on', p === g.turn); const c = campCnt(p); el.querySelector('i').textContent = c; if (inCamp[p] != null && c > inCamp[p]) { J.pop(el); if (p === 0) J.sfx('coin') } inCamp[p] = c });
    $('#cnt').textContent = '第 ' + (g.moves[0] + 1) + ' 手' + (undoUsed ? '・悔過' : '');
  }
  function msg(h) { $('#msg').innerHTML = h }
  function next() {
    hud(); draw();
    if (g.winner >= 0) return finish();
    if (g.turn === 0) {
      if (!TQ.allMoves(g, 0).length) { TQ.pass(g); msg('你沒有棋可以走，跳過。'); return setTimeout(next, 600) }
      msg(sel < 0 ? '點一顆<b>紅棋</b>，再點亮起來的格子。黃點＝連跳（數字是跳幾次）。' : '');
      return;
    }
    busy = true; const my = token; msg(NAME[g.turn] + ' 色思考中…');
    setTimeout(() => {
      if (my !== token) return;
      const m = TQ.aiMove(g, lv);
      if (!m) { TQ.pass(g); busy = false; return next() }
      animate(g.turn, m, () => { TQ.play(g, m); lastPath = g.hist[g.hist.length - 1]; busy = false; save_(); next() });
    }, n === 6 ? 120 : 260);
  }
  function animate(p, m, cb) {
    const my = token; anim = { p, path: m.path, to: m.from, t0: performance.now(), dur: 170 * (m.path.length - 1) + 60 };
    const jump = TQ.isJump(m.path), segs = m.path.length - 1; let seg = -1;
    const tick = () => { if (my !== token) return; draw(); const k = Math.min(segs, Math.floor((performance.now() - anim.t0) / anim.dur * segs)); if (k > seg) { seg = k; if (k < segs && jump) J.tone(440 * Math.pow(1.122, k), .07, 'triangle', p === 0 ? .12 : .06); if (k === segs) { J.tone(330, .06, 'sine', p === 0 ? .12 : .05); if (p === 0) J.buzz(12) } } if (performance.now() - anim.t0 < anim.dur) requestAnimationFrame(tick); else { anim = null; cb() } };
    requestAnimationFrame(tick);
  }
  function finish() {
    done = true; LS.set('save', null); J.sfx(g.winner === 0 ? 'win' : 'bad');
    const win = g.winner === 0, key = n + '-' + lv, rec = LS.get('rec', {}); rec[key] = rec[key] || [0, 0]; rec[key][win ? 0 : 1]++; LS.set('rec', rec);
    const ranked = win && n === 2 && lv === 'hard' && !undoUsed, mv = g.moves[0];
    if (ranked) { const b = LS.get('best', 0); if (!b || mv < b) LS.set('best', mv) }
    const c = $('#card');
    c.innerHTML = `<h2>${win ? '🎉 你贏了！' : NAME[g.winner] + ' 色先到了'}</h2><div class="big">你走了 <b>${mv}</b> 手${win && undoUsed ? '（悔過棋，不上榜）' : ''}</div>` + (win && !ranked && !undoUsed ? '<div class="small">2 人局打贏「困難」才上排行榜</div>' : '') + `<img id="pic" alt="終局棋盤" style="width:100%">` + '<div id="pgSlot"></div>';
    for (const [t, f, main] of [['再一局', () => { LS.set('save', null); start(null) }, 1], ['回選單', title]]) { const b = document.createElement('button'); b.className = 'btn' + (main ? ' main' : ''); b.textContent = t; b.onclick = f; c.insertBefore(b, $('#pgSlot')) }
    const pic = makePic(win, mv); $('#pic').src = pic.toDataURL('image/jpeg', .85); if (window.PGBoard && PGBoard.pics) PGBoard.pics.tiaoqi = () => pic;
    $('#ov').hidden = false;
    if (!(n === 2 && lv === 'hard' && ranked) && window.PGBoard) try { PGBoard.shareRow('tiaoqi', mv, $('#pgSlot')) } catch (e) { }
    if (n === 2 && lv === 'hard' && window.PGBoard) try { PGBoard.submit('tiaoqi', ranked && mv >= 10 && mv <= 300 ? mv : null, $('#pgSlot')) } catch (e) { }
  }
  function makePic(win, mv) {
    draw(); const W = 1080, c = document.createElement('canvas'); c.width = W; c.height = W; const x = c.getContext('2d'), F = 'Cubic11,system-ui,"PingFang TC","Noto Sans TC",sans-serif';
    x.fillStyle = '#1d2340'; x.fillRect(0, 0, W, W);
    x.drawImage(cv, 150, 190, 780, 780); x.textAlign = 'center';
    x.fillStyle = '#ffd166'; x.font = `900 76px ${F}`; x.fillText(win ? '跳棋・我贏了！' : '跳棋・' + NAME[g.winner] + '色先到', W / 2, 100);
    x.fillStyle = '#fff'; x.font = `800 44px ${F}`; x.fillText(`${n} 人・${lv === 'hard' ? '困難' : '簡單'}　${mv} 手　最長 ${maxJump} 連跳`, W / 2, 168);
    x.fillStyle = '#aab3d8'; x.font = `700 34px ${F}`; x.fillText('playgroundtw.com/tiaoqi', W / 2, 1040);
    return c;
  }
  function doUndo() {
    if (busy || done || !g) return;
    if (!TQ.undo(g)) return msg('已經是開局了。');
    undoUsed = true; sel = -1; opts = null; hover = null; lastPath = g.hist.length ? g.hist[g.hist.length - 1] : null; save_(); next(); msg('悔了一手（這局不上排行榜）。');
  }
  function hint() {
    if (busy || done || g.turn !== 0) return;
    const m = TQ.aiMove(g, 'hard'); if (!m) return;
    sel = m.from; opts = TQ.dests(g.b, sel); hover = m.path; draw(); msg('建議：走這條' + (TQ.isJump(m.path) ? "（跳 " + (m.path.length - 1) + " 次）" : "") + '。');
  }
  // ---------- 點擊 ----------
  function hit(e) {
    const r = cv.getBoundingClientRect(), k = cv.width / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k;
    let bi = -1, bd = Infinity; for (let i = 0; i < TQ.N; i++) { const [a, b] = px(i), d = (a - x) ** 2 + (b - y) ** 2; if (d < bd) { bd = d; bi = i } }
    return bd < (scale * 0.75) ** 2 ? bi : -1;
  }
  cv.addEventListener('pointerdown', e => {
    if (!g || busy || done || g.turn !== 0 || anim) return;
    const i = hit(e); if (i < 0) { sel = -1; opts = null; hover = null; draw(); return }
    if (g.b[i] === 0) { sel = i; opts = TQ.dests(g.b, i); hover = null; draw(); msg(opts.size ? '選好了，點亮起來的格子。' : '這顆現在動不了，換一顆。'); return }
    if (sel >= 0 && opts && opts.has(i)) {
      const m = { from: sel, to: i, path: opts.get(i) }; sel = -1; opts = null; hover = null; busy = true;
      const hops = TQ.isJump(m.path) ? m.path.length - 1 : 0; if (hops > maxJump) maxJump = hops;
      animate(0, m, () => { if (hops >= 3) { J.float(cv, hops + ' 連跳！'); J.sfx('good') } TQ.play(g, m); lastPath = g.hist[g.hist.length - 1]; busy = false; save_(); next() });
      return;
    }
    sel = -1; opts = null; hover = null; draw();
  });
  cv.addEventListener('pointermove', e => { if (!opts || e.pointerType !== 'mouse') return; const i = hit(e), h = i >= 0 && opts.has(i) ? opts.get(i) : null; if (h !== hover) { hover = h; draw() } });
  title();
})();
