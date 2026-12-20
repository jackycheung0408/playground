// 迷你圍棋：畫面。模式 play（對電腦）/ pz（吃子題：每日或練習）/ tut（教學）
(function () {
  'use strict';
  const $ = s => document.querySelector(s), N = 9, PASS = -1;
  const cv = $('#cv'), cx = cv.getContext('2d');
  const LS = { get: (k, d) => { try { const v = localStorage.getItem('go9.' + k); return v == null ? d : JSON.parse(v) } catch (e) { return d } }, set: (k, v) => { try { localStorage.setItem('go9.' + k, JSON.stringify(v)) } catch (e) { } } };
  let mode = null, g = null, lv = LS.get('lv', 'easy'), thinking = false, hints = [], dead = null, own = null, token = 0;
  let pz = null, daily = null, tut = null, ghost = -1, fx = [], raf = 0, streak = 0;
  const J = window.PGJuice || { sfx() { }, pop() { }, shake() { }, float() { }, buzz() { } };
  if (J.muteButton) $('#mute').appendChild(J.muteButton());
  const msg = h => $('#msg').innerHTML = h;
  const coord = p => 'ABCDEFGHJ'[p % N] + (N - ((p / N) | 0));

  // ---------- 標題 ----------
  function title() {
    mode = null; token++; $('#title').hidden = false; $('#game').hidden = true; $('#ov').hidden = true;
    document.querySelectorAll('.lv').forEach(b => b.classList.toggle('on', b.dataset.l === lv));
    $('#goResume').hidden = !LS.get('save', null);
    const r = LS.get('rec', {}), d = LS.get('dbest', {})[G9.taipeiDate()];
    $('#best').textContent = ['easy', 'normal', 'hard'].map(k => r[k] ? G9.LEVELS[k].name + ' ' + r[k][0] + '勝' + r[k][1] + '敗' : '').filter(Boolean).join('・') + (d ? '　今日最快 ' + (d / 10).toFixed(1) + ' 秒' : '');
  }
  document.querySelectorAll('.lv').forEach(b => b.onclick = () => { lv = b.dataset.l; LS.set('lv', lv); title() });
  $('#goPlay').onclick = () => { LS.set('save', null); startPlay([]) };
  $('#goResume').onclick = () => { const s = LS.get('save', null); if (s) { lv = s.lv; startPlay(s.moves) } };
  $('#goTut').onclick = () => startTut(0);
  $('#goDaily').onclick = () => startDaily(); $('#goFree').onclick = () => startDaily(true);
  $('#goDrill').onclick = () => startDrill();
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('go9') };
  function show() { if (mode !== 'tut') tut = null; if (mode !== 'pz' && mode !== 'tut') pz = null; if (mode !== 'pz') daily = null; $('#title').hidden = true; $('#game').hidden = false; $('#ov').hidden = true; hints = []; dead = null; own = null; resize() }
  function bar(btns) { const el = $('#bar'); el.innerHTML = ''; el.style.gridTemplateColumns = `repeat(${btns.length},1fr)`; for (const [t, f, main] of btns) { const b = document.createElement('button'); b.className = 'btn' + (main ? ' main' : ''); b.textContent = t; b.onclick = f; el.appendChild(b) } }
  function overlay(html, btns) { const c = $('#card'); c.innerHTML = html; for (const [t, f, main] of btns) { const b = document.createElement('button'); b.className = 'btn' + (main ? ' main' : ''); b.textContent = t; b.onclick = f; c.appendChild(b) } const bd = c.querySelector('#board'); if (bd) c.appendChild(bd); $('#ov').hidden = false }

  // ---------- 畫棋盤 ----------
  let S = 0, M = 0, C = 0;
  let wood = null;
  function mkWood() {
    const w = document.createElement('canvas'); w.width = w.height = cv.width; const x = w.getContext('2d'), Z = w.width;
    const gr = x.createLinearGradient(0, 0, Z, Z); gr.addColorStop(0, '#e6bf76'); gr.addColorStop(.5, '#d9ae62'); gr.addColorStop(1, '#cf9f52'); x.fillStyle = gr; x.fillRect(0, 0, Z, Z);
    let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 46; i++) { const y0 = rn() * Z, a = 2 + rn() * 6, f = 1 + rn() * 3; x.strokeStyle = `rgba(${120 + rn() * 40 | 0},${70 + rn() * 30 | 0},20,${.06 + rn() * .1})`; x.lineWidth = .5 + rn() * Z / 300; x.beginPath(); for (let X = 0; X <= Z; X += Z / 40) { const Y = y0 + Math.sin(X / Z * f * 6.28 + i) * a * Z / 300; X ? x.lineTo(X, Y) : x.moveTo(X, Y) } x.stroke() }
    wood = w;
  }
  function resize() { const r = cv.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1); S = r.width; cv.width = cv.height = Math.round(S * dpr); cx.setTransform(dpr, 0, 0, dpr, 0, 0); C = S / (N + 0.6); M = C * 0.8; mkWood(); draw() }
  window.addEventListener('resize', () => { if (!$('#game').hidden) resize() });
  const XY = p => [M + (p % N) * C, M + ((p / N) | 0) * C];
  function board() { const P2 = mode === 'pz' || mode === 'tut' && tut && tut.pz; return P2 ? (pz ? pz.b : null) : g ? g.b : null }
  function draw() {
    const b = board(); if (!b || !S) return;
    if (wood) cx.drawImage(wood, 0, 0, S, S); else { cx.fillStyle = '#dcb36a'; cx.fillRect(0, 0, S, S) }
    const now = performance.now();
    cx.strokeStyle = '#5a3d14'; cx.lineWidth = 1;
    for (let i = 0; i < N; i++) { cx.beginPath(); cx.moveTo(M, M + i * C); cx.lineTo(M + 8 * C, M + i * C); cx.moveTo(M + i * C, M); cx.lineTo(M + i * C, M + 8 * C); cx.stroke() }
    cx.fillStyle = '#5a3d14'; for (const p of [20, 24, 40, 56, 60]) { const [x, y] = XY(p); cx.beginPath(); cx.arc(x, y, C * 0.09, 0, 7); cx.fill() }
    cx.font = `${C * 0.28}px Cubic11,system-ui`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    if (own) for (let p = 0; p < 81; p++) if (own[p] && (!b[p] || (dead && dead.includes(p)))) { const [x, y] = XY(p); cx.fillStyle = own[p] === 1 ? '#111' : '#fff'; cx.fillRect(x - C * .14, y - C * .14, C * .28, C * .28) }
    const stone = (p, c, a, sc) => {
      const [x, y] = XY(p), r = C * 0.47 * sc; cx.globalAlpha = a;
      cx.fillStyle = 'rgba(40,20,0,.35)'; cx.beginPath(); cx.arc(x + r * .1, y + r * .14, r, 0, 7); cx.fill();
      const gr = cx.createRadialGradient(x - r * .35, y - r * .4, r * .08, x, y, r);
      if (c === 1) { gr.addColorStop(0, '#7a7a7a'); gr.addColorStop(.35, '#2a2a2a'); gr.addColorStop(1, '#050505') } else { gr.addColorStop(0, '#ffffff'); gr.addColorStop(.6, '#ece8df'); gr.addColorStop(1, '#bdb6a8') }
      cx.fillStyle = gr; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); cx.globalAlpha = 1;
    };
    for (let p = 0; p < 81; p++) if (b[p]) {
      const f = fx.find(e => e.k === 'in' && e.p === p), t = f ? Math.min(1, (now - f.t0) / 180) : 1;
      stone(p, b[p], (dead && dead.includes(p) ? 0.45 : 1) * (0.3 + 0.7 * t), 1.25 - 0.25 * t);
    }
    for (const e of fx) if (e.k === 'cap' && !b[e.p]) { const t = Math.min(1, (now - e.t0) / 380); stone(e.p, e.c, 1 - t, 1 + t * .35) }
    if (ghost >= 0 && !b[ghost]) stone(ghost, 1, .5, 1);
    const last = mode === 'play' ? g.moves[g.moves.length - 1] : pz && pz.last;
    if (last >= 0 && b[last]) { const [x, y] = XY(last); cx.fillStyle = '#e8322a'; cx.strokeStyle = b[last] === 1 ? '#fff' : '#000'; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(x, y, C * .13, 0, 7); cx.fill(); cx.stroke() }
    if (pz && (mode === 'pz' || tut && tut.pz) && pz.b[pz.t] === 2) for (const p of G9.libsOf(pz.b, pz.t).stones) { const [x, y] = XY(p), r = C * .2; cx.fillStyle = '#d02020'; cx.beginPath(); cx.moveTo(x, y - r); cx.lineTo(x + r, y + r * .8); cx.lineTo(x - r, y + r * .8); cx.fill() }
    const ko = mode === 'play' ? g.ko : -1; if (ko >= 0) { const [x, y] = XY(ko); cx.strokeStyle = '#a02020'; cx.lineWidth = 2; cx.strokeRect(x - C * .2, y - C * .2, C * .4, C * .4) }
    if (dead) for (const p of dead) { const [x, y] = XY(p), r = C * .2; cx.strokeStyle = '#e02020'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(x - r, y - r); cx.lineTo(x + r, y + r); cx.moveTo(x + r, y - r); cx.lineTo(x - r, y + r); cx.stroke() }
    hints.forEach((p, i) => { if (p < 0) return; const [x, y] = XY(p); cx.fillStyle = i ? 'rgba(60,140,255,.55)' : 'rgba(40,200,90,.85)'; cx.beginPath(); cx.arc(x, y, C * .3, 0, 7); cx.fill(); cx.fillStyle = '#fff'; cx.font = `bold ${C * .32}px Cubic11,system-ui`; cx.fillText(i + 1, x, y + 1) });
    if (tut && tut.mark >= 0) { const [x, y] = XY(tut.mark); cx.strokeStyle = '#e0302a'; cx.lineWidth = 3; cx.beginPath(); cx.arc(x, y, C * .32, 0, 7); cx.stroke() }
    fx = fx.filter(e => now - e.t0 < 400);
    if (fx.length && !raf) raf = requestAnimationFrame(() => { raf = 0; draw() });
  }
  // 落子／提子的動畫與音效
  function juice(p, caps, c) {
    const t0 = performance.now(); if (p >= 0) fx.push({ k: 'in', p, t0 });
    for (const q of caps || []) fx.push({ k: 'cap', p: q, c: 3 - c, t0 });
    if (caps && caps.length) { J.sfx(c === 1 ? 'coin' : 'bad'); J.buzz(c === 1 ? [15, 30, 25] : 30); floatAt(caps[0], (c === 1 ? '+' : '−') + caps.length + ' 子', c === 1 ? '#ffd84a' : '#ff8a7a') }
    else if (p >= 0) { J.tone ? J.tone(c === 1 ? 1500 : 1300, .04, 'square', .08) : J.sfx('tap'); J.buzz(10) }
  }
  function floatAt(p, t, col) { const r = cv.getBoundingClientRect(), [x, y] = XY(p), d = document.createElement('i'); d.style.cssText = `position:fixed;left:${r.left + x}px;top:${r.top + y - 10}px;width:1px;height:1px`; document.body.appendChild(d); J.float(d, t, col); setTimeout(() => d.remove(), 50) }
  // 按住顯示半透明預覽（手指上方一點，避免擋住），放開才下；拖到棋盤外取消
  let down = false;
  function ptAt(e) { const r = cv.getBoundingClientRect(), off = e.pointerType === 'touch' ? C * .9 : 0, x = Math.round((e.clientX - r.left - M) / C), y = Math.round((e.clientY - r.top - off - M) / C); return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x }
  function canTap() { const b = board(); return b && !thinking && !(mode === 'play' && (g.over || g.turn !== 1)) && !(mode === 'pz' && (!pz || pz.done)) }
  cv.addEventListener('pointerdown', e => { if (!canTap()) return; down = true; try { cv.setPointerCapture(e.pointerId) } catch (er) { } const p = ptAt(e); if (p !== ghost) { ghost = p; draw() } });
  cv.addEventListener('pointermove', e => { if (!down) return; const p = ptAt(e); if (p !== ghost) { ghost = p; if (p >= 0) J.sfx('tick'); draw() } });
  cv.addEventListener('pointercancel', () => { down = false; ghost = -1; draw() });
  cv.addEventListener('pointerup', e => {
    if (!down) return; down = false; const p = ptAt(e); ghost = -1; draw(); if (p < 0) return;
    if (mode === 'play') tapPlay(p); else if (mode === 'pz') tapPz(p); else if (mode === 'tut') tapTut(p);
  });

  // ---------- 對電腦 ----------
  function startPlay(moves) {
    mode = 'play'; g = G9.newGame(); for (const m of moves) G9.play(g, m); show();
    $('#dots').hidden = true;
    bar([['悔棋', undoMove], ['提示', hint], ['虛手', () => tapPlay(PASS)], ['選單', () => overlay('<h2>暫停</h2><p>棋局會自動存檔。</p>', [['繼續', () => $('#ov').hidden = true, 1], ['認輸', resign], ['回標題', title]])]]);
    hud(); if (g.turn === 2) aiMove(); else msg(moves.length ? '繼續上一盤。輪你（黑）。' : `對手：<b>${G9.LEVELS[lv].name}</b>。點交叉點下子。圍住對方的子就能提走，最後<b>子＋地</b>多的贏（白貼 7 目）。`);
  }
  function hud() { $('#hl').innerHTML = `<span class="stone b"></span>你 提${g.caps[1]}`; $('#hr').innerHTML = `${G9.LEVELS[lv].name} <span class="stone w"></span>提${g.caps[2]}`; LS.set('save', g.over ? null : { lv, moves: g.moves }); draw() }
  function tapPlay(p) {
    if (thinking || g.over || g.turn !== 1) return;
    const why = G9.play(g, p); if (why) { msg('⛔ ' + why); J.sfx('bad'); J.shake(cv); return }
    hints = []; if (p >= 0) juice(p, g.lastCaps, 1); hud(); if (g.lastCaps && g.lastCaps.length) J.pop($('#hl'));
    if (g.over) return finish(); aiMove();
  }
  function aiMove() {
    thinking = true; msg('電腦思考中…'); const my = ++token, L = G9.LEVELS[lv], S2 = G9.search(g, {});
    const tick = () => {
      if (my !== token) return; S2.step(Math.min(250, L.n - S2.done));
      if (S2.done < L.n) { msg(`電腦思考中… ${Math.round(S2.done / L.n * 100)}%`); return setTimeout(tick, 0) }
      let { move, rate } = S2.best(L.temp);
      // 你剛虛手：電腦算過已經贏了就跟著虛手結束
      if (g.moves[g.moves.length - 1] === PASS) { const d = endScore().diff; if (d < 0) move = PASS }
      if (g.moves.length > 30 && rate < 0.04 && lv !== 'easy') { thinking = false; return finish('ai-resign') }
      G9.play(g, move); thinking = false; if (move >= 0) juice(move, g.lastCaps, 2); hud();
      if (g.over) return finish();
      const caps = g.lastCaps && g.lastCaps.length && move >= 0 ? `，提了你 ${g.lastCaps.length} 子` : '';
      msg(move === PASS ? '電腦<b>虛手</b>（覺得沒地方下了）。你也虛手就數子。' : `電腦下 ${coord(move)}${caps}。輪你。` + (g.ko >= 0 ? '（紅框是劫，這手不能提）' : ''));
    };
    setTimeout(tick, 30);
  }
  function undoMove() { if (thinking) { token++; thinking = false } if (!g.moves.length) return; G9.undo(g, g.turn === 1 ? 2 : 1); hints = []; dead = own = null; fx = []; hud(); J.sfx('tap'); msg('悔了一步（連電腦那手一起退）。輪你。') }
  function hint() {
    if (thinking || g.over) return; msg('想一下…'); const S2 = G9.search(g, {}); S2.step(900); hints = S2.best(0).top || [];
    draw(); msg('建議：<b>1</b> 最好，2、3 也可以。' + (hints[0] === PASS ? '（建議虛手）' : ''));
  }
  function endScore() { dead = G9.deadStones(g.b, g.turn); const s = G9.score(g.b, dead); return s }
  function resign() { finish('resign') }
  function finish(why) {
    token++; thinking = false; let win, txt;
    if (why === 'resign') { win = false; txt = '你認輸了。' }
    else if (why === 'ai-resign') { win = true; txt = '電腦認輸了！' }
    else { const s = endScore(); own = s.own; win = s.diff > 0; const bk = s.black, wk = s.white - 7; txt = `黑 子＋地 <b>${bk}</b><br>白 子＋地 ${wk} ＋ 貼 7 ＝ <b>${s.white}</b><br>${win ? '黑' : '白'}勝 ${Math.abs(s.diff)} 目<br><span class="small" style="color:#6e5638">打 × 的是死子，算對方的地</span>` }
    g.over = true; LS.set('save', null); const r = LS.get('rec', {}); r[lv] = r[lv] || [0, 0]; r[lv][win ? 0 : 1]++; LS.set('rec', r); draw(); J.sfx(win ? 'win' : 'bad');
    msg((win ? '🎉 你贏了！' : '這盤輸了。') + ' ' + txt.split('<br>').slice(0, 3).join('，'));
    setTimeout(() => overlay(`<h2>${win ? '🎉 你贏了！' : '輸了'}</h2><p>${txt}</p>` + (win && lv !== 'hard' ? '<p>試試更難的對手？</p>' : ''), [['再一盤', () => startPlay([]), 1], ['看棋盤', () => { $('#ov').hidden = true; bar([['再一盤', () => startPlay([]), 1], ['回標題', title]]) }], ['回標題', title]]), 500);
  }

  // ---------- 吃子題 ----------
  function loadPz(q) { const { b, t } = G9.parse(q.rows); pz = { q, b, t, ko: -1, used: 0, last: -1, done: false }; hints = []; draw() }
  function tapPz(p) {
    if (!pz || pz.done || thinking) return;
    const nb = pz.b.slice(), caps = [], n = G9.place(nb, p, 1, pz.ko, caps);
    if (n < 0) { msg('⛔ ' + G9.whyIllegal(pz.b, p, 1, pz.ko)); J.sfx('bad'); return }
    const ko2 = G9.koAfter(nb, p, n, caps), rem = pz.q.d - pz.used - 1;
    pz.b = nb; pz.last = p; hints = []; juice(p, caps, 1);
    if (nb[pz.t] !== 2) { pz.done = true; draw(); return pzSolved() }
    if (G9.defends(nb, pz.t, ko2, rem) === null) {
      const w = G9.bestDefense(nb, pz.t, ko2, rem); pz.used += 2; thinking = true; draw(); msg('👍 對！白棋在想怎麼逃…');
      setTimeout(() => { thinking = false; if (w >= 0) { const c2 = []; const n2 = G9.place(pz.b, w, 2, ko2, c2); pz.ko = G9.koAfter(pz.b, w, n2, c2); pz.last = w; juice(w, c2, 2) } else pz.ko = -1; draw(); msg('白棋應了一手，繼續把 ▲ 吃掉。') }, 450);
    } else { draw(); pzWrong() }
  }
  function pzWrong() {
    thinking = true; streak = 0; J.sfx('bad'); J.shake(cv); msg('❌ 這手讓白棋逃掉了' + (daily ? '（+30 秒）' : '') + '，重來。'); if (daily) daily.pen += 30;
    setTimeout(() => { thinking = false; loadPz(pz.q); msg('再試一次：黑先，吃掉 ▲ 白子。') }, 1100);
  }
  function pzHint() { if (!pz || pz.done) return; const s = G9.solutions(pz.b, pz.t, pz.q.d - pz.used); hints = s.slice(0, 1); streak = 0; if (daily) daily.pen += 30; draw(); msg('下綠色那點' + (daily ? '（提示 +30 秒）' : '')) }
  const LVN = { e: '入門', m: '中等', h: '進階' };
  function pzIntro() { msg(`黑先，<b>吃掉 ▲ 白子</b>（${LVN[pz.q.lv]}・${pz.q.d === 3 ? '2 手' : pz.q.d === 5 ? '3 手' : '4 手'}內）。電腦會盡力逃。`) }
  function startDrill(lvk, keep) {
    if (!keep) streak = 0; mode = 'pz'; show(); daily = null; $('#dots').hidden = true; lvk = lvk || LS.get('drillLv', 'e'); LS.set('drillLv', lvk);
    const a = G9_PUZZLES.filter(q => q.lv === lvk); loadPz(a[(Math.random() * a.length) | 0]);
    $('#hl').textContent = '練習題'; $('#hr').textContent = LVN[lvk]; pzIntro();
    bar([['提示', pzHint], ['重來', () => { loadPz(pz.q); pzIntro() }], ['換難度', () => startDrill({ e: 'm', m: 'h', h: 'e' }[lvk])], ['回標題', title]]);
  }
  function pzSolved() {
    if (mode === 'tut') return tutDone();
    streak++; J.sfx('good'); if (streak >= 2) { J.float($('#msg'), '連對 ×' + streak + ' 🔥', '#ffcf5a'); J.pop($('#hr')) }
    if (daily) daily.ends.push(pz.b.slice());
    const sx = streak >= 2 ? `（連對 ${streak} 題）` : '';
    if (!daily) { msg('🎉 吃掉了！' + sx); setTimeout(() => startDrill(null, 1), 900); return }
    daily.i++; dots();
    if (daily.i < 3) { msg('🎉 吃掉了！' + sx + '下一題…'); setTimeout(() => { loadPz(daily.qs[daily.i]); pzIntro() }, 900); return }
    const sec = (Date.now() - daily.t0) / 1000 + daily.pen, sc = Math.round(sec * 10); token++;
    const fr = daily.free, D = fr ? 'free' : G9.taipeiDate(), best = LS.get('dbest', {}); const nb = !best[D] || sc < best[D]; if (nb) { best[D] = sc; LS.set('dbest', best) }
    J.sfx('win'); const ends = daily.ends, qs = daily.qs, pen = daily.pen; if (window.PGBoard && window.G9Pic) PGBoard.pics.go9 = () => G9Pic.draw(ends, qs, sec, pen, fr ? '' : G9.taipeiDate(), nb);
    overlay(`<h2>🎉 ${fr ? '隨機' : '今日'} 3 題完成</h2><p style="font-size:30px;margin:0"><b>${sec.toFixed(1)}</b> 秒</p><p class="small" style="margin:0">${daily.pen ? '含罰秒 ' + daily.pen + ' 秒' : '零失誤'}${nb ? (fr ? '・個人最佳' : '・今日最佳') : ''}</p><div id="board"></div>`, [['再挑戰一次', () => startDaily(fr), 1], ['回標題', title]]);
    if (window.PGBoard) try { fr ? PGBoard.submit('go9', sc >= 50 && sc <= 36000 ? sc : null, $('#board')) : PGBoard.submitDaily('go9', sc >= 50 && sc <= 36000 ? sc : null, $('#board')) } catch (e) { }
  }
  function dots() { const d = $('#dots'); d.hidden = false; d.innerHTML = [0, 1, 2].map(i => `<i class="${i < daily.i ? 'ok' : i === daily.i ? 'now' : ''}"></i>`).join('') }
  function startDaily(free) {
    mode = 'pz'; show(); daily = { free: !!free, qs: G9.daily(free ? 'free' + Math.random() : G9.taipeiDate(), G9_PUZZLES), i: 0, pen: 0, t0: Date.now(), ends: [] }; streak = 0; dots();
    loadPz(daily.qs[0]); pzIntro(); $('#hl').textContent = free ? '隨機 3 題' : '今日 3 題';
    const my = ++token; const tk = () => { if (my !== token || !daily) return; $('#hr').textContent = ((Date.now() - daily.t0) / 1000 + daily.pen).toFixed(1) + ' 秒'; setTimeout(tk, 100) }; tk();
    bar([['提示 +30秒', pzHint], ['放棄', title]]);
  }

  // ---------- 教學 ----------
  const P = (x, y) => y * N + x;
  const STEPS = [
    { t: '<b>1/5 提子</b>：白子的上下左右叫「氣」。把氣全堵住就能<b>提走</b>。點紅圈把它吃掉！', b: { X: [[3, 4], [5, 4], [4, 3]], O: [[4, 4]] }, mark: P(4, 5), ok: (r) => r.cap > 0 },
    { t: '<b>2/5 禁手</b>：自己下下去沒氣、又沒提到對方的子＝<b>自殺</b>，不能下。點紅圈試試看。', b: { O: [[1, 0], [0, 1], [1, 1]], X: [[2, 0], [0, 2], [1, 2], [5, 5]] }, mark: P(0, 0), ok: (r) => r.why },
    { t: '<b>3/5 打劫</b>：白剛提了你一子。點紅圈<b>馬上提回來</b>看看。', seq: [[1, 0], [2, 0], [0, 1], [3, 1], [1, 2], [2, 2], [2, 1], [8, 8], [8, 7], [1, 1]], mark: P(2, 1), ok: (r) => r.why },
    { t: '<b>4/5 吃子題</b>：黑先，吃掉 ▲ 白子。白會逃，要讀兩步。', pz: true },
    { t: '<b>5/5 數子</b>：雙方都<b>虛手</b>就結束。你的<b>子＋圍住的空點</b>就是你的分；白先天少一手，所以加<b>貼 7 目</b>。81 點裡黑要拿 45 以上才贏。', end: true }
  ];
  const DONE_TXT = ['🎉 提走了！提子會記在上方「提」的數字。', '👆 就是這樣：會被擋下來。但如果這手能<b>提到</b>對方的子，就不算自殺。', '👆 不行！這叫<b>打劫</b>：要先在別處下一手（劫材），下一輪才可以提回。紅框標的就是劫。'];
  function startTut(i) {
    mode = 'tut'; const s = STEPS[i]; tut = { i, mark: s.mark ?? -1, pz: !!s.pz, done: false }; show(); $('#dots').hidden = true;
    g = G9.newGame();
    if (s.b) { for (const [x, y] of s.b.X || []) g.b[P(x, y)] = 1; for (const [x, y] of s.b.O || []) g.b[P(x, y)] = 2 }
    if (s.seq) for (const [x, y] of s.seq) G9.play(g, P(x, y));
    if (s.pz) pz = null, loadPz(G9_PUZZLES.filter(q => q.lv === 'e')[0]);
    if (s.end) { const b = g.b; for (let y = 0; y < 9; y++) { b[P(4, y)] = 1; b[P(5, y)] = 2 } own = G9.score(b).own }
    $('#hl').textContent = '新手教學'; $('#hr').textContent = (i + 1) + ' / 5'; msg(s.t); draw();
    bar(s.end ? [['完成！開始對局', () => { LS.set('tut', 1); lv = 'easy'; LS.set('lv', lv); startPlay([]) }, 1], ['回標題', title]] : [['跳過', () => startTut(i + 1)], ['回標題', title]]);
  }
  function tapTut(p) {
    const s = STEPS[tut.i]; if (tut.done || s.end) return;
    if (tut.pz) return tapPz(p);
    if (p !== tut.mark) { msg(s.t + '<br>👉 點<b>紅圈</b>那點'); return }
    const why = G9.play(g, p); const r = { why, cap: why ? 0 : (g.lastCaps || []).length };
    if (s.ok(r)) { tut.done = true; tut.mark = -1; draw(); msg((why ? '⛔ ' + why + '<br>' : '') + DONE_TXT[tut.i]); bar([['下一步 →', () => startTut(tut.i + 1), 1], ['回標題', title]]) }
  }
  function tutDone() { tut.done = true; msg('🎉 讀對了！先打吃、逼它往死路走。'); bar([['下一步 →', () => startTut(tut.i + 1), 1], ['回標題', title]]) }

  title();
  if (!LS.get('tut', 0)) $('#goTut').textContent = '📖 新手教學（5 步）← 先看這個';
  window.__go9 = { get g() { return g }, get pz() { return pz }, tapPlay, tapPz };
  // 切到背景的時間不算（回來時把計時起點往後挪）
  let awayAt = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { awayAt = Date.now(); return } if (!awayAt) return; const d = Date.now() - awayAt; awayAt = 0; if (daily) daily.t0 += d });
})();
