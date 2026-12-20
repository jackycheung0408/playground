// 五子棋畫面
(function () {
  'use strict';
  const G = window.Gomoku, N = 15, $ = s => document.querySelector(s);
  const LVN = ['簡單', '普通', '困難'];
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v } catch (e) { return d } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } };
  let cfg = Object.assign({ mode: 'ai', lv: 1, side: 1, renju: 0, nums: 0, tap2: 1 }, load('gomoku.cfg', {}));
  let S = null; // {mode,lv,side,renju,moves:[],undo:false,over:null}
  let board = new Int8Array(225), pend = -1, busy = false, reqId = 0, worker = null, forb = [], aiInfo = '';
  const stats = load('gomoku.stats', { w: [0, 0, 0], l: [0, 0, 0], best: 0 });

  // ===== 設定畫面 =====
  function seg(id, key, conv) {
    const el = $(id);
    const paint = () => el.querySelectorAll('.op').forEach(b => b.classList.toggle('on', String(cfg[key]) == b.dataset.v));
    el.onclick = e => { const b = e.target.closest('.op'); if (!b) return; cfg[key] = conv(b.dataset.v); save('gomoku.cfg', cfg); paint(); refreshTitle() };
    paint();
  }
  seg('#opMode', 'mode', v => v); seg('#opLv', 'lv', Number); seg('#opSide', 'side', Number); seg('#opRule', 'renju', Number);
  function refreshTitle() {
    $('#aiOpts').hidden = cfg.mode != 'ai';
    $('#ruleNote').textContent = cfg.renju ? '黑方不能下三三、四四、長連（白方沒有限制；白連六也算贏）。' : '誰先連成五顆（含五顆以上）就贏。';
    const sv = load('gomoku.save', null); $('#goResume').hidden = !(sv && sv.moves && sv.moves.length && !sv.over);
    $('#best').textContent = '戰績（贏／輸）　簡單 ' + stats.w[0] + '/' + stats.l[0] + '　普通 ' + stats.w[1] + '/' + stats.l[1] + '　困難 ' + stats.w[2] + '/' + stats.l[2] + (stats.best ? '　・最快打贏困難 ' + stats.best + ' 手' : '');
  }
  $('#goPlay').onclick = () => start({ mode: cfg.mode, lv: cfg.lv, side: cfg.side, renju: !!cfg.renju, moves: [], undo: false, over: null });
  $('#goResume').onclick = () => start(load('gomoku.save', null));
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('gomoku') };
  refreshTitle();

  // ===== 對局 =====
  const turn = () => S.moves.length % 2 ? 2 : 1;
  const isAI = c => S.mode == 'ai' && c != S.side;
  const cname = c => c == 1 ? '<span class="st b"></span>黑' : '<span class="st w"></span>白';
  function rebuild() { board = new Int8Array(225); S.moves.forEach((p, i) => board[p] = i % 2 ? 2 : 1) }
  function start(st) {
    S = st; rebuild(); pend = -1; keyP = -1; drop = null; killWorker();
    $('#title').hidden = true; $('#game').hidden = false; $('#ov').hidden = true;
    resize(); update();
    if (!S.over) maybeAI();
  }
  function persist() { save('gomoku.save', S) }
  function calcForb() {
    forb = [];
    if (!S.renju || S.over || turn() != 1 || isAI(1)) return;
    const E = new G.Engine(board, true);
    for (let p = 0; p < 225; p++) if (!board[p] && E.nb[p] && G.ptScore(board, p, 1) >= 5e4) { const k = G.forbidKind(board, p); if (k) forb.push(p) }
  }
  function update() {
    calcForb();
    const t = turn();
    $('#hl').innerHTML = S.mode == 'ai' ? '對電腦・' + LVN[S.lv] : '兩人同機';
    $('#hr').innerHTML = '第 ' + (S.moves.length + (S.over ? 0 : 1)) + ' 手' + (S.renju ? '・禁手' : '');
    $('#bNum').textContent = cfg.nums ? '手順 ✓' : '手順';
    $('#bTap').textContent = cfg.tap2 ? '點兩下' : '點一下';
    $('#bUndo').disabled = !S.moves.length || (S.mode == 'ai' && S.moves.length < (S.side == 1 ? 1 : 2) && !S.over);
    let m;
    if (S.over) m = S.over.w ? cname(S.over.w) + '連成五顆！' + (S.mode == 'ai' ? (S.over.w == S.side ? '<b>你贏了</b>' : '電腦贏了') : '') : '平手，棋盤下滿了';
    else if (busy) m = '電腦（' + cname(t) + '）<span class="think">思考中…</span>';
    else {
      m = (S.mode == 'ai' ? '輪到你（' + cname(t) + '）' : '輪到' + cname(t)) + '・' + (cfg.tap2 ? '點一下預覽、再點一下落子' : '點交叉點落子');
      if (forb.length) m += '<br><span class="small">紅 × 是黑方禁手點</span>';
    }
    $('#msg').innerHTML = m;
    draw();
  }
  function place(p) {
    if (S.over || board[p]) return false;
    const c = turn();
    if (S.renju && c == 1) { const k = G.forbidKind(board, p); if (k) { $('#msg').innerHTML = '這裡是<b>禁手（' + k + '）</b>，黑方不能下'; J('sfx', 'bad'); J('shake', $('#msg')); return false } }
    S.moves.push(p); board[p] = c; pend = -1;
    const line = G.winLine(board, p, S.renju);
    if (line) S.over = { w: c, line };
    else if (S.moves.length >= 225) S.over = { w: 0, line: [] };
    drop = { p, t: performance.now() }; clack(c, isAI(c)); persist(); update(); kick();
    if (S.over) { winT = performance.now() + 200; setTimeout(winSfx, 250); setTimeout(finish, 450 + 5 * 110) } else maybeAI();
    return true;
  }
  function maybeAI() {
    if (S.over || !isAI(turn())) return;
    busy = true; update();
    const id = ++reqId, side = turn();
    if (!worker) { try { worker = new Worker('worker.js'); worker.onmessage = onAI } catch (e) { worker = null } }
    const msg = { id, b: Array.from(board), side, level: S.lv, renju: S.renju };
    const t0 = Date.now();
    if (worker) worker.postMessage(msg);
    else setTimeout(() => { const r = G.think(board, side, { level: S.lv, renju: S.renju }); onAI({ data: { id, move: r.move, info: r.info } }) }, 30);
    onAI.t0 = t0;
  }
  function onAI(e) {
    const d = e.data; if (d.id != reqId) return;
    const wait = Math.max(0, 350 - (Date.now() - (onAI.t0 || 0)));
    setTimeout(() => { if (d.id != reqId) return; busy = false; aiInfo = d.info; if (d.move >= 0) place(d.move); else update() }, wait);
  }
  function killWorker() { reqId++; busy = false; if (worker) { worker.terminate(); worker = null } }
  function undo() {
    if (!S.moves.length) return;
    killWorker(); S.undo = true; S.over = null; pend = -1; keyP = -1; drop = null; J('sfx', 'tap');
    if (S.mode == 'ai') { do S.moves.pop(); while (S.moves.length && isAI(turn())); }
    else S.moves.pop();
    rebuild(); persist(); update(); maybeAI();
  }
  function finish() {
    const o = S.over; if (!o) return;
    let h = '', title;
    const humanStones = S.moves.filter((p, i) => (i % 2 ? 2 : 1) == S.side).length;
    if (S.mode == 'pvp') title = o.w ? (o.w == 1 ? '⚫ 黑方勝' : '⚪ 白方勝') : '平手';
    else {
      const won = o.w == S.side;
      title = o.w ? (won ? '🎉 你贏了！' : '電腦贏了') : '平手';
      if (o.w) { (won ? stats.w : stats.l)[S.lv]++ }
      if (won && S.lv == 2 && !S.undo && (!stats.best || humanStones < stats.best)) stats.best = humanStones;
      save('gomoku.stats', stats);
      h += '<p>' + (won ? '你用了 <b>' + humanStones + '</b> 手' : '共 ' + S.moves.length + ' 手') + '（' + LVN[S.lv] + '・' + (S.side == 1 ? '執黑' : '執白') + (S.renju ? '・禁手' : '') + '）</p>';
      if (S.lv == 2 && won && S.undo) h += '<p class="small">這盤用過悔棋，不列入排行榜。</p>';
      if (S.lv < 2 && won) h += '<p class="small">打贏「困難」才能上排行榜。</p>';
    }
    const km = keyMove(S.moves, o.w, S.renju); keyP = km ? S.moves[km.i] : -1;
    if (km) h += '<p class="small">關鍵一手：<span class="key">第 ' + (km.i + 1) + ' 手</span>（' + (km.i % 2 ? '⚪' : '⚫') + km.why + '），按「看棋盤」有標記</p>';
    $('#card').innerHTML = '<h2>' + title + '</h2>' + h + '<div id="pgSlot"></div><button class="btn main" id="oAgain">再來一盤</button><button class="btn" id="oLook">看棋盤</button><button class="btn" id="oMenu">回選單</button>';
    $('#ov').hidden = false; J('pop', $('#card').firstChild);
    if (S.mode == 'ai' && S.lv == 2 && window.PGBoard) try {
      const ok = o.w == S.side && !S.undo && humanStones >= 5 && humanStones <= 113;
      PGBoard.submit('gomoku', ok ? humanStones : null, $('#pgSlot'));
    } catch (e) { }
    $('#oAgain').onclick = () => start({ mode: S.mode, lv: S.lv, side: S.side, renju: S.renju, moves: [], undo: false, over: null });
    $('#oLook').onclick = () => { $('#ov').hidden = true };
    $('#oMenu').onclick = toMenu;
  }
  function toMenu() { killWorker(); $('#ov').hidden = true; $('#game').hidden = true; $('#title').hidden = false; refreshTitle() }
  $('#bUndo').onclick = undo;
  $('#bMenu').onclick = () => { if (S && S.over && $('#ov').hidden) { finish(); return } toMenu() };
  $('#bNum').onclick = () => { cfg.nums ^= 1; save('gomoku.cfg', cfg); update() };
  $('#bTap').onclick = () => { cfg.tap2 ^= 1; pend = -1; save('gomoku.cfg', cfg); update() };
  const J = (f, ...a) => { try { window.PGJuice && PGJuice[f](...a) } catch (e) { } };
  // 落子「喀」：短促低頻＋高頻敲擊；電腦的子聲音稍低、不震動
  function clack(c, ai) {
    const f = ai ? 0.85 : 1;
    J('tone', 1900 * f, .025, 'square', .05); J('tone', 300 * f, .07, 'triangle', .16, 0, 160 * f);
    if (!ai) J('buzz', 12);
  }
  function winSfx() {
    const o = S && S.over; if (!o) return;
    if (!o.w) J('sfx', 'tick'); else if (S.mode == 'pvp' || o.w == S.side) J('sfx', 'win'); else J('sfx', 'bad');
  }
  // 關鍵一手：贏方第一次下出「對方擋不完」（兩個以上成五點）的那手；沒有就找輸方漏擋的那手
  function keyMove(moves, w, renju) {
    if (!w) return null;
    const b = new Int8Array(225);
    const wins = c => { let n = 0; for (let q = 0; q < 225; q++) if (!b[q]) { b[q] = c; if (G.winLine(b, q, renju)) n++; b[q] = 0; if (n > 1) break } return n };
    for (let i = 0; i < moves.length; i++) {
      const c = i % 2 ? 2 : 1; b[moves[i]] = c;
      if (c == w && i < moves.length - 1 && wins(w) >= 2) return { i, why: '下出兩個成五點，對方擋不完' };
      if (c != w && i < moves.length - 1 && wins(w) >= 1) return { i, why: '這手沒擋到對方的四' };
    }
    return null;
  }

  // ===== 畫棋盤 =====
  const cv = $('#cv'), cx = cv.getContext('2d'); let W = 0, cell = 0, m0 = 0;
  function resize() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1);
    W = Math.max(200, r.width); cv.width = cv.height = Math.round(W * dpr); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cell = W / (N + 0.6); m0 = cell * 0.8; draw();
  }
  window.addEventListener('resize', () => { if (S) resize() });
  const XY = p => [m0 + (p % N) * cell, m0 + ((p / N) | 0) * cell];
  let drop = null, winT = 0, keyP = -1, raf = 0;
  // 動畫期間才跑 rAF（落子彈一下、光圈、連五亮起）
  function kick() { if (raf) return; const f = () => { draw(); const t = performance.now(); if ((drop && t - drop.t < 600) || (S && S.over && t < winT + 1000)) raf = requestAnimationFrame(f); else { raf = 0; draw() } }; raf = requestAnimationFrame(f) }
  function wood() {
    const g = cx.createLinearGradient(0, 0, W, W); g.addColorStop(0, '#e6c07a'); g.addColorStop(.5, '#d9ac5e'); g.addColorStop(1, '#c99a4c');
    cx.fillStyle = g; cx.fillRect(0, 0, W, W);
    // 木紋（固定亂數）
    let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    cx.globalAlpha = .13; cx.strokeStyle = '#7a4f1c';
    for (let i = 0; i < 26; i++) { const y0 = r() * W, a = 3 + r() * 9, f = .004 + r() * .01; cx.lineWidth = .6 + r() * 1.6; cx.beginPath();
      for (let x = 0; x <= W; x += 6) cx.lineTo(x, y0 + Math.sin(x * f + i) * a + x * .08); cx.stroke() }
    cx.globalAlpha = 1;
  }
  function stone(x, y, c, a, sc) {
    const r = cell * .46 * (sc || 1); cx.globalAlpha = a || 1;
    cx.fillStyle = 'rgba(0,0,0,.28)'; cx.beginPath(); cx.arc(x + r * .12, y + r * .16, r, 0, 7); cx.fill();
    const g = cx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r);
    if (c == 1) { g.addColorStop(0, '#6a6a6a'); g.addColorStop(.45, '#1c1c1c'); g.addColorStop(1, '#000') }
    else { g.addColorStop(0, '#ffffff'); g.addColorStop(.6, '#ece7dc'); g.addColorStop(1, '#bdb5a3') }
    cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); cx.globalAlpha = 1;
  }
  function draw() {
    if (!W || !S) return;
    wood();
    cx.strokeStyle = '#4a3212'; cx.lineWidth = 1;
    for (let i = 0; i < N; i++) { const v = m0 + i * cell; cx.beginPath(); cx.moveTo(m0, v); cx.lineTo(m0 + 14 * cell, v); cx.moveTo(v, m0); cx.lineTo(v, m0 + 14 * cell); cx.stroke() }
    cx.lineWidth = 2; cx.strokeRect(m0, m0, 14 * cell, 14 * cell);
    cx.fillStyle = '#4a3212'; for (const [a, b] of [[3, 3], [11, 3], [7, 7], [3, 11], [11, 11]]) { cx.beginPath(); cx.arc(m0 + a * cell, m0 + b * cell, cell * .12, 0, 7); cx.fill() }
    const now = performance.now();
    S.moves.forEach((p, i) => { const [x, y] = XY(p); let sc = 1;
      if (drop && drop.p == p) { const k = Math.min(1, (now - drop.t) / 160); sc = k < 1 ? 1.25 - .25 * k * k : 1 }
      stone(x, y, i % 2 ? 2 : 1, 1, sc) });
    if (cfg.nums) { cx.font = '700 ' + Math.round(cell * .42) + 'px system-ui'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      S.moves.forEach((p, i) => { const [x, y] = XY(p); cx.fillStyle = i % 2 ? '#222' : '#eee'; cx.fillText(i + 1, x, y + 1) }) }
    for (const p of forb) { const [x, y] = XY(p), k = cell * .2; cx.strokeStyle = '#d0261a'; cx.lineWidth = 2.2; cx.beginPath(); cx.moveTo(x - k, y - k); cx.lineTo(x + k, y + k); cx.moveTo(x + k, y - k); cx.lineTo(x - k, y + k); cx.stroke() }
    const last = S.moves[S.moves.length - 1];
    if (last != null && !cfg.nums) { const [x, y] = XY(last); cx.fillStyle = '#e8322a'; cx.beginPath(); cx.arc(x, y, cell * .14, 0, 7); cx.fill();
      if (drop && drop.p == last && now - drop.t < 600) { const k = (now - drop.t) / 600; cx.globalAlpha = 1 - k; cx.strokeStyle = '#ffcf5a'; cx.lineWidth = 2; cx.beginPath(); cx.arc(x, y, cell * (.5 + .5 * k), 0, 7); cx.stroke(); cx.globalAlpha = 1 } }
    else if (last != null) { const [x, y] = XY(last); cx.strokeStyle = '#e8322a'; cx.lineWidth = 2; cx.beginPath(); cx.arc(x, y, cell * .48, 0, 7); cx.stroke() }
    if (S.over && S.over.line && S.over.line.length) {
      const ps = S.over.line.map(XY).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      // 連五逐顆亮起
      ps.forEach((q, j) => { const k = Math.max(0, Math.min(1, (now - winT - j * 110) / 220)); if (!k) return;
        cx.globalAlpha = k; cx.strokeStyle = '#ffcf5a'; cx.lineWidth = 3; cx.beginPath(); cx.arc(q[0], q[1], cell * (.62 - .12 * k), 0, 7); cx.stroke(); cx.globalAlpha = 1 });
      if (now < winT + ps.length * 110 + 220) return; // 全亮後才拉線
      cx.strokeStyle = 'rgba(255,60,40,.85)'; cx.lineWidth = cell * .14; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(...ps[0]); cx.lineTo(...ps[ps.length - 1]); cx.stroke(); cx.lineCap = 'butt';
    }
    if (keyP >= 0 && S.over) { const [x, y] = XY(keyP), k = cell * .62; cx.strokeStyle = '#2f7de0'; cx.lineWidth = 2.5; cx.setLineDash([4, 3]); cx.strokeRect(x - k, y - k, 2 * k, 2 * k); cx.setLineDash([]) }
    if (pend >= 0 && !board[pend]) { const [x, y] = XY(pend); stone(x, y, turn(), .55);
      cx.strokeStyle = '#ffcf5a'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x - cell * .7, y); cx.lineTo(x + cell * .7, y); cx.moveTo(x, y - cell * .7); cx.lineTo(x, y + cell * .7); cx.stroke() }
  }
  cv.addEventListener('pointerdown', e => {
    if (!S || S.over || busy || isAI(turn())) return;
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * W / r.height;
    const gx = Math.round((x - m0) / cell), gy = Math.round((y - m0) / cell);
    if (gx < 0 || gy < 0 || gx >= N || gy >= N) return;
    const p = gy * N + gx; if (board[p]) return;
    if (cfg.tap2 && pend != p) { pend = p; J('sfx', 'tick'); draw(); return }
    place(p);
  });
  window.__gomoku = { get S() { return S }, place, undo, board: () => board };
})();
