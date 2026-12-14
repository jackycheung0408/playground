// 黑白棋畫面
(function () {
  'use strict';
  const R = window.Reversi, $ = s => document.querySelector(s);
  const LVN = ['簡單', '普通', '困難', '大師'];
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v } catch (e) { return d } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } };
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') };
  let cfg = Object.assign({ mode: 'ai', lv: 1, side: 1, hint: 1 }, load('reversi.cfg', {}));
  const stats = Object.assign({ w: [0, 0, 0, 0], l: [0, 0, 0, 0], d: [0, 0, 0, 0], best: 0 }, load('reversi.stats', {}));
  // S = {mode:'ai'|'pvp'|'daily', lv, side, b, c, last, H:[{b,c,last}], undo, over, pz, pzMoves, pzLost}
  let S = null, busy = false, reqId = 0, worker = null, note = '', anim = null, hintAns = null;

  // ===== Worker =====
  const pending = {};
  function ask(msg) {
    const id = ++reqId; msg.id = id;
    return new Promise(res => {
      pending[id] = res;
      if (!worker) { try { worker = new Worker('worker.js'); worker.onmessage = e => { const f = pending[e.data.id]; delete pending[e.data.id]; if (f) f(e.data) } } catch (e) { worker = null } }
      if (worker) worker.postMessage(msg);
      else setTimeout(() => { // 沒 Worker 時退回主執行緒
        let out;
        if (msg.cmd == 'think') { const r = R.think(msg.b, msg.side, { level: msg.level }); out = { move: r.move, info: r.info } }
        else if (msg.cmd == 'daily') out = { pz: R.genDaily(msg.date) };
        else if (msg.cmd == 'reply') out = { move: R.puzzleReply(msg.b, msg.side) };
        else if (msg.cmd == 'val') out = { v: R.solveVal(msg.b, msg.side) };
        delete pending[id]; res(Object.assign({ id }, out));
      }, 30);
    });
  }
  function killWorker() { for (const k in pending) delete pending[k]; reqId++; busy = false; if (worker) { worker.terminate(); worker = null } }

  // ===== 選單 =====
  function seg(id, key, conv) {
    const el = $(id);
    const paint = () => el.querySelectorAll('.op').forEach(b => b.classList.toggle('on', String(cfg[key]) == b.dataset.v));
    el.onclick = e => { const b = e.target.closest('.op'); if (!b) return; cfg[key] = conv(b.dataset.v); save('reversi.cfg', cfg); paint(); refreshTitle() };
    paint();
  }
  seg('#opMode', 'mode', v => v); seg('#opLv', 'lv', Number); seg('#opSide', 'side', Number);
  function dailyRec() { const d = load('reversi.daily', {}); return d.date == today() ? d : { date: today(), tries: 0, stars: 0, done: false } }
  function refreshTitle() {
    $('#aiOpts').hidden = cfg.mode != 'ai';
    const sv = load('reversi.save', null); $('#goResume').hidden = !(sv && sv.b && sv.H && sv.H.length && !sv.over);
    $('#best').textContent = '戰績（贏／輸）　' + LVN.map((n, i) => n + ' ' + stats.w[i] + '/' + stats.l[i]).join('　') + (stats.best ? '　・打贏大師最多 +' + stats.best : '');
    const d = dailyRec();
    $('#goDaily').textContent = '📅 今日殘局' + (d.done ? '　' + (d.stars ? '★'.repeat(d.stars) + '☆'.repeat(3 - d.stars) : '✓ 解開') : '');
    $('#dailyNote').textContent = d.done ? '今天的題目解開了，明天換新題。' : '每天一題，所有人同一題：輪流出「N 手內贏棋」和「贏最多子」。';
  }
  $('#goPlay').onclick = () => start(fresh(cfg.mode, cfg.lv, cfg.side));
  $('#goResume').onclick = () => start(load('reversi.save', null));
  $('#goDaily').onclick = startDaily;
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('reversi') };
  refreshTitle();

  // ===== 對局 =====
  function fresh(mode, lv, side) { return { mode, lv, side, b: R.initial(), c: 1, last: -1, H: [], undo: false, over: null } }
  const isAI = c => (S.mode == 'ai' || S.mode == 'daily') && c != S.side;
  const cname = c => c == 1 ? '<span class="st b"></span> 黑' : '<span class="st w"></span> 白';
  function start(st) {
    S = st; note = ''; anim = null; hintAns = null; killWorker();
    $('#title').hidden = true; $('#game').hidden = false; $('#ov').hidden = true;
    resize(); update();
    if (!S.over) maybeAI();
  }
  function persist() { if (S.mode != 'daily') save('reversi.save', S) }
  function update() {
    const n = R.count(S.b);
    $('#nB').textContent = n.b; $('#nW').textContent = n.w;
    const who = c => S.mode == 'pvp' ? '' : c == S.side ? '你' : S.mode == 'daily' ? '對手' : '電腦';
    $('#tB').textContent = who(1); $('#tW').textContent = who(2);
    $('#pB').classList.toggle('on', !S.over && S.c == 1); $('#pW').classList.toggle('on', !S.over && S.c == 2);
    $('#hl').textContent = S.mode == 'ai' ? '對電腦・' + LVN[S.lv] : S.mode == 'pvp' ? '兩人同機' : '今日殘局';
    $('#bHint').textContent = cfg.hint ? '可下位置 ✓' : '可下位置';
    $('#bUndo').disabled = !S.H.length || (S.mode != 'pvp' && !S.H.some(h => h.c == S.side));
    $('#bUndo').textContent = S.mode == 'daily' ? '↶ 退一手' : '↶ 悔棋';
    let m = note ? note + '<br>' : '';
    if (S.over) m += overText();
    else if (busy) m += (S.mode == 'daily' ? '對手' : '電腦') + '（' + cname(S.c) + '）<span class="think">思考中…</span>';
    else if (S.mode == 'daily') m += pzGoal() + '<br>輪到你（' + cname(S.c) + '）';
    else m += (S.mode == 'ai' ? '輪到你（' + cname(S.c) + '）' : '輪到' + cname(S.c)) + '・點' + (cfg.hint ? '有小點的格子' : '格子') + '落子';
    $('#msg').innerHTML = m;
    draw();
  }
  function overText() {
    const n = R.count(S.b), d = R.finalDiff(S.b, 1);
    const sc = n.b + ' : ' + n.w + (n.e ? '（空 ' + n.e + ' 格歸贏家）' : '');
    if (!d) return '平手　' + sc;
    const w = d > 0 ? 1 : 2;
    return cname(w) + '贏 <b>' + Math.abs(d) + '</b> 子　' + sc;
  }
  function place(s) {
    if (S.over) return false;
    const c = S.c, r = R.play(S.b, s, c); if (!r) return false;
    S.H.push({ b: S.b, c, last: S.last });
    const old = S.b; S.b = r.b; S.last = s;
    anim = { flips: r.flips, put: s, from: 3 - c, to: c, t0: performance.now() }; kick();
    const nx = R.nextSide(S.b, c);
    note = '';
    if (!nx) S.over = { d: R.finalDiff(S.b, 1) };
    else { if (nx == c) note = cname(3 - c) + '沒有地方可以下，<b>跳過</b>'; S.c = nx }
    buzz(r.flips.length > 4 ? 18 : 8); persist(); update();
    if (S.mode == 'daily' && c == S.side) pzAfterMove(old);
    if (S.over) setTimeout(finish, 700); else maybeAI();
    return true;
  }
  function maybeAI() {
    if (!S || S.over || !isAI(S.c)) return;
    busy = true; update();
    const t0 = Date.now(), mode = S.mode, me = S;
    const p = mode == 'daily' ? ask({ cmd: 'reply', b: S.b, side: S.c }) : ask({ cmd: 'think', b: S.b, side: S.c, level: S.lv });
    p.then(d => {
      if (S !== me) return;
      setTimeout(() => { if (S !== me || !busy) return; busy = false; if (d.move >= 0) place(d.move); else update() }, Math.max(0, 450 - (Date.now() - t0)));
    });
  }
  function undo() {
    if (!S.H.length) return;
    killWorker(); note = ''; anim = null; hintAns = null;
    if (S.mode != 'daily') S.undo = true;
    let h;
    if (S.mode == 'pvp') h = S.H.pop();
    else { do h = S.H.pop(); while (S.H.length && h.c != S.side) }
    S.b = h.b; S.c = h.c; S.last = h.last; S.over = null;
    if (S.mode == 'daily') { S.pzMoves = S.H.filter(x => x.c == S.side).length; pzCheckNow() }
    persist(); update(); maybeAI();
  }
  function finish() {
    if (!S || !S.over) return;
    if (S.mode == 'daily') return pzFinish();
    const d = R.finalDiff(S.b, 1); let h = '', title;
    if (S.mode == 'pvp') title = d > 0 ? '⚫ 黑方勝' : d < 0 ? '⚪ 白方勝' : '平手';
    else {
      const my = S.side == 1 ? d : -d, won = my > 0;
      title = won ? '🎉 你贏了！' : my < 0 ? '電腦贏了' : '平手';
      (won ? stats.w : my < 0 ? stats.l : stats.d)[S.lv]++;
      if (won && S.lv == 3 && !S.undo && my > stats.best) stats.best = my;
      save('reversi.stats', stats);
      h += '<p>' + (won ? '贏了 <b>' + my + '</b> 子' : my < 0 ? '輸了 ' + -my + ' 子' : '') + '（' + LVN[S.lv] + '・' + (S.side == 1 ? '執黑' : '執白') + '）</p>';
      if (S.lv == 3 && won && S.undo) h += '<p class="small">這盤用過悔棋，不列入排行榜。</p>';
      if (S.lv < 3 && won) h += '<p class="small">打贏「大師」才能上排行榜' + (S.lv == 2 ? '，試試看吧！' : '。') + '</p>';
    }
    const n = R.count(S.b);
    $('#card').innerHTML = '<h2>' + title + '</h2><p>⚫ ' + n.b + ' ： ⚪ ' + n.w + (n.e ? '　空 ' + n.e + ' 格' : '') + '</p>' + h + '<div id="pgSlot"></div><button class="btn main" id="oAgain">再來一盤</button><button class="btn" id="oLook">看棋盤</button><button class="btn" id="oMenu">回選單</button>';
    $('#ov').hidden = false;
    if (S.mode == 'ai' && S.lv == 3 && window.PGBoard) try {
      const my = S.side == 1 ? d : -d, ok = my > 0 && !S.undo && my <= 64;
      PGBoard.submit('reversi', ok ? my : null, $('#pgSlot'));
    } catch (e) { }
    $('#oAgain').onclick = () => start(fresh(S.mode, S.lv, S.side));
    $('#oLook').onclick = () => { $('#ov').hidden = true };
    $('#oMenu').onclick = toMenu;
  }
  function toMenu() { killWorker(); $('#ov').hidden = true; $('#game').hidden = true; $('#title').hidden = false; refreshTitle() }
  $('#bUndo').onclick = undo;
  $('#bMenu').onclick = () => { if (S && S.over && $('#ov').hidden) { finish(); return } toMenu() };
  $('#bHint').onclick = () => { cfg.hint ^= 1; save('reversi.cfg', cfg); update() };
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms) } catch (e) { } };

  // ===== 每日殘局 =====
  let PZ = null; // 今日題目快取
  async function startDaily() {
    const date = today();
    if (!PZ || PZ.date != date) PZ = load('reversi.pz', null);
    if (!PZ || PZ.date != date) {
      $('#goDaily').textContent = '📅 出題中…'; $('#goDaily').disabled = true;
      const d = await ask({ cmd: 'daily', date }); PZ = d.pz; $('#goDaily').disabled = false;
      if (!PZ) { refreshTitle(); alert('今天的題目產生失敗，請稍後再試'); return }
      save('reversi.pz', PZ);
    }
    const rec = dailyRec(); rec.tries++; save('reversi.daily', rec);
    start({ mode: 'daily', lv: 0, side: PZ.side, b: PZ.b.slice(), c: PZ.side, last: -1, H: [], undo: false, over: null, pz: PZ, pzMoves: 0, pzLost: false, pzCan: PZ.best });
  }
  function pzGoal() {
    const z = S.pz;
    if (z.type == 'win') return '🎯 <b>' + z.n + ' 手內贏棋</b>（剩 ' + z.empties + ' 格・對手每步都下最好）・你已下 ' + (S.pzMoves || 0) + ' 手' + (S.pzLost ? '<br>⚠️ 這樣下已經贏不了，退一手再想想' : '');
    return '🎯 <b>贏最多子</b>：最好能贏 ' + z.best + ' 子（剩 ' + z.empties + ' 格）' + (S.pzCan != null && S.pzCan < z.best ? '<br>這樣下最多只能 ' + (S.pzCan > 0 ? '贏 ' + S.pzCan : S.pzCan < 0 ? '輸 ' + -S.pzCan : '平手') + '，還想拿三顆星就退一手' : '');
  }
  async function pzAfterMove() {
    S.pzMoves = (S.pzMoves || 0) + 1;
    await pzCheckNow();
  }
  async function pzCheckNow() { // 從目前局面算玩家最多能拿多少
    const me = S; let v;
    if (S.over) v = R.finalDiff(S.b, S.side);
    else { const d = await ask({ cmd: 'val', b: S.b, side: S.c }); if (S !== me) return; v = S.c == S.side ? d.v : -d.v }
    S.pzCan = v; S.pzLost = S.pz.type == 'win' && v <= 0; update();
  }
  function pzFinish() {
    const z = S.pz, my = R.finalDiff(S.b, S.side), rec = dailyRec();
    let title, h = '', stars = 0, ok;
    if (z.type == 'win') { ok = my > 0; stars = ok ? 3 : 0; title = ok ? '🎉 解開了！' : '沒贏…'; h = '<p>' + (ok ? '贏 ' + my + ' 子・用了 ' + S.pzMoves + ' 手' : my < 0 ? '輸 ' + -my + ' 子' : '平手') + '</p>' }
    else { stars = my >= z.best ? 3 : my >= z.best - 4 ? 2 : my > 0 ? 1 : 0; ok = stars > 0; title = stars == 3 ? '🎉 最佳解！' : ok ? '贏了，但還能更多' : '沒贏…'; h = '<p>你贏 <b>' + my + '</b> 子／最佳 ' + z.best + ' 子</p>' }
    if (stars) h = '<div class="stars">' + '★'.repeat(stars) + '☆'.repeat(3 - stars) + '</div>' + h;
    if (ok) { rec.done = true; rec.stars = Math.max(rec.stars || 0, stars) }
    save('reversi.daily', rec);
    h += '<p class="small">今天第 ' + rec.tries + ' 次挑戰' + (rec.done && rec.stars < 3 ? '・最好 ' + '★'.repeat(rec.stars) : '') + '</p>';
    $('#card').innerHTML = '<h2>' + title + '</h2>' + h + '<button class="btn main" id="oAgain">' + (stars == 3 ? '再玩一次' : '重來') + '</button>' + (stars < 3 ? '<button class="btn" id="oAns">看第一手答案</button>' : '') + '<button class="btn" id="oLook">看棋盤</button><button class="btn" id="oMenu">回選單</button>';
    $('#ov').hidden = false;
    $('#oAgain').onclick = startDaily;
    if ($('#oAns')) $('#oAns').onclick = () => { startDaily().then(() => { hintAns = z.ans; note = '💡 第一手可以下在<b>亮框</b>' + (z.ans.length > 1 ? '的其中一格' : ''); update() }) };
    $('#oLook').onclick = () => { $('#ov').hidden = true };
    $('#oMenu').onclick = toMenu;
  }

  // ===== 畫棋盤 =====
  const cv = $('#cv'), cx = cv.getContext('2d'); let W = 0, cell = 0, m0 = 0;
  function resize() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1);
    W = Math.max(200, r.width); cv.width = cv.height = Math.round(W * dpr); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    m0 = W * .035; cell = (W - 2 * m0) / 8; felt = null; draw();
  }
  window.addEventListener('resize', () => { if (S) resize() });
  let felt = null;
  function feltBg() { // 絨布底（離屏畫一次）
    if (felt) return felt;
    const c = document.createElement('canvas'); c.width = c.height = Math.round(W * 2); const g = c.getContext('2d'); g.scale(2, 2);
    const gr = g.createRadialGradient(W * .45, W * .4, W * .1, W / 2, W / 2, W * .75); gr.addColorStop(0, '#2f9a5c'); gr.addColorStop(1, '#1a6b3c');
    g.fillStyle = '#123f26'; g.fillRect(0, 0, W, W); g.fillStyle = gr; g.fillRect(m0, m0, W - 2 * m0, W - 2 * m0);
    let s = 9; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < W * 6; k++) { g.fillStyle = rnd() < .5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)'; g.fillRect(m0 + rnd() * (W - 2 * m0), m0 + rnd() * (W - 2 * m0), 1.2, 1.2) }
    g.strokeStyle = 'rgba(8,40,20,.85)'; g.lineWidth = 1.3;
    for (let i = 0; i <= 8; i++) { const v = m0 + i * cell; g.beginPath(); g.moveTo(m0, v); g.lineTo(W - m0, v); g.moveTo(v, m0); g.lineTo(v, W - m0); g.stroke() }
    g.fillStyle = 'rgba(8,40,20,.9)'; for (const [a, b] of [[2, 2], [6, 2], [2, 6], [6, 6]]) { g.beginPath(); g.arc(m0 + a * cell, m0 + b * cell, cell * .07, 0, 7); g.fill() }
    return felt = c;
  }
  const XY = s => [m0 + ((s & 7) + .5) * cell, m0 + ((s >> 3) + .5) * cell];
  function disc(x, y, c, sx, a) {
    const r = cell * .42; sx = sx == null ? 1 : sx; cx.globalAlpha = a || 1;
    cx.save(); cx.translate(x, y); cx.scale(Math.max(.04, sx), 1);
    cx.fillStyle = 'rgba(0,0,0,.35)'; cx.beginPath(); cx.arc(r * .08, r * .14, r, 0, 7); cx.fill();
    const g = cx.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r);
    if (c == 1) { g.addColorStop(0, '#6c6c6c'); g.addColorStop(.45, '#1d1d1d'); g.addColorStop(1, '#000') }
    else { g.addColorStop(0, '#ffffff'); g.addColorStop(.6, '#eeeae0'); g.addColorStop(1, '#b9b2a2') }
    cx.fillStyle = g; cx.beginPath(); cx.arc(0, 0, r, 0, 7); cx.fill(); cx.restore(); cx.globalAlpha = 1;
  }
  let raf = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(tick) }
  function tick() { raf = 0; draw(); if (anim && performance.now() - anim.t0 < 520) kick(); else if (anim) { anim = null; draw() } }
  function draw() {
    if (!W || !S) return;
    cx.clearRect(0, 0, W, W); cx.drawImage(feltBg(), 0, 0, W, W);
    const now = performance.now(), A = anim;
    const fset = A ? new Map(A.flips.map((s, k) => [s, k])) : null;
    for (let s = 0; s < 64; s++) {
      const v = S.b[s]; if (!v) continue; const [x, y] = XY(s);
      if (A && s == A.put) { const t = Math.min(1, (now - A.t0) / 160); disc(x, y, v, 1, .35 + .65 * t); continue }
      if (A && fset.has(s)) { // 依距離錯開翻面
        const t = Math.min(1, Math.max(0, (now - A.t0 - 60 - fset.get(s) * 25) / 300));
        disc(x, y, t < .5 ? A.from : A.to, Math.abs(Math.cos(Math.PI * t))); continue
      }
      disc(x, y, v);
    }
    if (S.last >= 0) { const [x, y] = XY(S.last); cx.fillStyle = '#ff4b3a'; cx.beginPath(); cx.arc(x, y, cell * .08, 0, 7); cx.fill() }
    if (!S.over && !busy && !isAI(S.c)) {
      const ms = R.legal(S.b, S.c);
      if (cfg.hint) for (const s of ms) { const [x, y] = XY(s); cx.fillStyle = S.c == 1 ? 'rgba(0,0,0,.4)' : 'rgba(255,255,255,.5)'; cx.beginPath(); cx.arc(x, y, cell * .12, 0, 7); cx.fill() }
      if (hintAns && S.H.length == 0) for (const s of hintAns) { const [x, y] = XY(s); cx.strokeStyle = '#ffd45e'; cx.lineWidth = 3; cx.strokeRect(x - cell * .44, y - cell * .44, cell * .88, cell * .88) }
    }
  }
  cv.addEventListener('pointerdown', e => {
    if (!S || S.over || busy || isAI(S.c)) return;
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * W / r.height;
    const gx = Math.floor((x - m0) / cell), gy = Math.floor((y - m0) / cell);
    if (gx < 0 || gy < 0 || gx > 7 || gy > 7) return;
    const s = gy * 8 + gx;
    if (!place(s)) { if (!S.b[s]) { $('#msg').innerHTML = '這格夾不到對手的子，不能下'; buzz(25) } }
  });
  window.__reversi = { get S() { return S }, place, undo, startDaily, start, fresh };
})();
