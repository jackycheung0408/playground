// 象棋：畫面。模式 ai（對電腦）/ pvp（雙人同機）
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const cv = $('#cv'), cx = cv.getContext('2d');
  const LS = { get: (k, d) => { try { const v = localStorage.getItem('xiangqi.' + k); return v == null ? d : JSON.parse(v) } catch (e) { return d } }, set: (k, v) => { try { localStorage.setItem('xiangqi.' + k, JSON.stringify(v)) } catch (e) { } } };
  let st = LS.get('opt', { mode: 'ai', lv: 'easy', human: 1, autoflip: false });
  let g = null, sel = -1, targets = [], thinking = false, over = null, flip = false, hint = 0, aid = false, reqId = 0;
  const msg = h => $('#msg').innerHTML = h;
  const SIDE = s => s > 0 ? '<b class="r">紅方</b>' : '<b class="k">黑方</b>';

  // ---------- AI（Web Worker，不行就主執行緒） ----------
  let wk = null, cb = {};
  try { wk = new Worker('worker.js'); wk.onmessage = e => { const f = cb[e.data.id]; delete cb[e.data.id]; f && f(e.data) }; wk.onerror = () => { wk = null } } catch (e) { wk = null }
  function ask(opt, f) {
    const id = ++reqId, hist = g.hist.map(h => h.key), data = { id, b: Array.from(g.b), side: g.side, opt, hist };
    if (wk) { cb[id] = f; wk.postMessage(data) } else setTimeout(() => f(Object.assign({ id }, XQ.think(data.b, data.side, Object.assign({}, opt, { hist })))), 30);
    return id;
  }

  // ---------- 殘局（產生器窮舉驗證過：紅先，n 步內必殺；位置 sq:子） ----------
  const PZ = [
    { n: 2, b: '14:-1,22:-3,33:5,57:5,75:1' }, { n: 2, b: '4:-1,5:-2,8:5,41:5,68:1' }, { n: 2, b: '13:-1,21:-2,38:5,41:5,77:1' },
    { n: 2, b: '4:5,12:-1,38:-4,42:5,76:1' }, { n: 2, b: '2:5,3:-2,12:-1,55:-4,68:1,74:5' }, { n: 2, b: '7:5,13:-1,22:-4,24:5,86:1' },
    { n: 3, b: '0:-7,14:-1,21:-4,74:5,75:1,76:5' }, { n: 3, b: '5:-2,13:-1,21:-2,54:5,68:1,75:5' }, { n: 3, b: '5:-1,9:-7,38:-3,39:5,40:5,50:-4,84:1' }];
  const pzBoard = i => { const b = new Int8Array(90); for (const t of PZ[i].b.split(',')) { const [q, v] = t.split(':'); b[+q] = +v } return b };
  const J = () => window.PGJuice;

  // ---------- 標題 ----------
  function title() {
    g = null; reqId++; thinking = false; $('#title').hidden = false; $('#game').hidden = true; $('#ov').hidden = true;
    document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === st.mode));
    document.querySelectorAll('[data-lv]').forEach(b => b.classList.toggle('on', b.dataset.lv === st.lv));
    document.querySelectorAll('[data-hu]').forEach(b => b.classList.toggle('on', +b.dataset.hu === st.human));
    $('#aiOpt').hidden = st.mode !== 'ai'; $('#pvpOpt').hidden = st.mode !== 'pvp'; $('#pzOpt').hidden = st.mode !== 'pz';
    const done = LS.get('pz', {}); st.pz = st.pz || 0;
    $('#pzl').innerHTML = PZ.map((p, i) => `<button class="lv${i === st.pz ? ' on' : ''}" data-pz="${i}">第 ${i + 1} 局<small>${p.n} 步殺 ${done[i] ? '✅' : ''}</small></button>`).join('');
    document.querySelectorAll('[data-pz]').forEach(b => b.onclick = () => { st.pz = +b.dataset.pz; saveOpt(); title() });
    $('#goPlay').textContent = st.mode === 'pz' ? '開始殘局' : '開始對局';
    $('#af').classList.toggle('on', st.autoflip);
    $('#goResume').hidden = !LS.get('save', null);
    const r = LS.get('rec', {});
    $('#best').textContent = Object.keys(XQ.LEVELS).map(k => r[k] ? XQ.LEVELS[k].name + ' ' + r[k][0] + '勝' + r[k][1] + '敗' + (r[k][2] ? r[k][2] + '和' : '') : '').filter(Boolean).join('・') + (LS.get('bestMaster', 0) ? '　贏大師最少 ' + LS.get('bestMaster') + ' 手' : '');
  }
  const saveOpt = () => LS.set('opt', st);
  document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { st.mode = b.dataset.mode; saveOpt(); title() });
  document.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { st.lv = b.dataset.lv; saveOpt(); title() });
  document.querySelectorAll('[data-hu]').forEach(b => b.onclick = () => { st.human = +b.dataset.hu; saveOpt(); title() });
  $('#af').onclick = () => { st.autoflip = !st.autoflip; saveOpt(); title() };
  $('#goPlay').onclick = () => { LS.set('save', null); start([], { pz: st.pz, mode: st.mode, lv: st.lv, human: st.human, autoflip: st.autoflip, aid: false }) };
  $('#goResume').onclick = () => { const s = LS.get('save', null); if (s) start(s.moves, s) };
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('xiangqi') };
  $('#rules').onclick = () => overlay(`<h2>規則小抄</h2><div class="rl">
    <p>紅先黑後，吃掉…其實是<b>將死</b>對方的帥／將就贏。對方無子可動（困斃）也算贏。</p>
    <p><b>帥將</b>九宮內直走一格；兩王同一直線中間沒子＝<b>照面</b>，不能這樣走。<br><b>仕士</b>九宮內斜一格。<br><b>相象</b>斜走田字、不能過河；田字中心有子＝<b>塞象眼</b>。<br><b>馬</b>走日字；直走那一格有子＝<b>蹩馬腿</b>。<br><b>車</b>直線任走。<b>炮</b>走法同車，吃子要隔一子翻山。<br><b>兵卒</b>只能前進一格，過河後可左右走。</p>
    <p>不能走完讓自己被將（送將）。同一局面重複三次：一方一直在將軍＝<b>長將判負</b>，否則和棋。60 回合沒吃子、雙方都沒有攻擊子也和棋。</p></div>`, [['知道了', () => $('#ov').hidden = true, true]]);

  function overlay(html, btns) { const c = $('#card'); c.innerHTML = html; for (const [t, f, main] of btns) { const b = document.createElement('button'); b.className = 'btn' + (main ? ' main' : ''); b.textContent = t; b.onclick = f; c.appendChild(b) } $('#ov').hidden = false }

  // ---------- 對局 ----------
  let cfg = null;
  function start(moves, c) {
    cfg = Object.assign({}, c); aid = !!c.aid; g = XQ.newGame(cfg.mode === 'pz' ? pzBoard(cfg.pz) : null); if (cfg.mode === 'pz') cfg.human = 1; over = null; sel = -1; targets = []; hint = 0; thinking = false; reqId++;
    for (const m of moves) { if (!XQ.isLegal(g, m)) break; XQ.play(g, m) }
    over = XQ.status(g);
    flip = cfg.mode !== 'pvp' ? cfg.human < 0 : (cfg.autoflip ? g.side < 0 : false);
    $('#title').hidden = true; $('#game').hidden = false; $('#ov').hidden = true;
    $('#hl').innerHTML = cfg.mode === 'pz' ? '殘局 ' + (cfg.pz + 1) + '・' + PZ[cfg.pz].n + ' 步殺' : cfg.mode === 'ai' ? '對 ' + XQ.LEVELS[cfg.lv].name + (cfg.lv === 'master' ? ' 🏆' : '') : '雙人同機';
    resize(); turn();
  }
  function save() { if (!g || over) { LS.set('save', null); return } LS.set('save', Object.assign({}, cfg, { aid, moves: g.moves.map(u => u.m) })) }
  const aiTurn = () => cfg.mode !== 'pvp' && g.side !== cfg.human;
  function turn() {
    save(); targets = []; sel = -1; draw();
    caps();
    if (!over && cfg.mode === 'pz' && g.side > 0 && g.moves.length >= PZ[cfg.pz].n * 2) over = { win: -1, why: PZ[cfg.pz].n + ' 步內沒將死' };
    if (over) return finish();
    const chk = XQ.check(g), last = g.moves.length ? lastNote() : '';
    $('#hr').textContent = cfg.mode === 'pz' ? '剩 ' + (PZ[cfg.pz].n - Math.floor(g.moves.length / 2)) + ' 步' : '第 ' + (Math.floor(g.moves.length / 2) + 1) + ' 回合';
    if (aiTurn()) {
      thinking = true; msg((last ? last + '　' : '') + (chk ? '<b class="warn">將軍！</b>' : '') + '電腦思考中…');
      const id = ask(cfg.mode === 'pz' ? { depth: 8, time: 900 } : XQ.LEVELS[cfg.lv], r => { if (id !== reqId || !g) return; thinking = false; if (r.move) move(r.move) });
    } else msg((last ? last + '　' : '') + (chk ? '<b class="warn">將軍！</b>' : '') + '輪到' + SIDE(g.side) + (g.moves.length < 1 ? '：點一顆棋子，再點要去的位置' : ''));
  }
  let noteCache = '';
  function lastNote() { return noteCache }
  function move(m) {
    const b0 = Int8Array.from(g.b); noteCache = (b0[m >> 8] > 0 ? '紅' : '黑') + '：' + XQ.notation(b0, m);
    over = XQ.play(g, m); hint = 0; anim = { m, p: b0[m >> 8], x: b0[m & 255], t: performance.now() };
    if (cfg.mode === 'pvp' && cfg.autoflip && !over) flip = g.side < 0;
    sound(b0[m & 255] ? 'cap' : 'mv'); if (b0[m & 255] && J()) J().shake(cv); if (XQ.check(g) && !over) setTimeout(() => { sound('chk'); if (J()) { J().shake(cv); J().pop($('#msg')) } }, 120);
    turn(); loop();
  }
  function finish() {
    reqId++; thinking = false; LS.set('save', null);
    const w = over.win, rec = LS.get('rec', {});
    let head, sub = over.why, board = false;
    if (cfg.mode === 'ai') {
      const r = rec[cfg.lv] || [0, 0, 0]; r[w === cfg.human ? 0 : w === 0 ? 2 : 1]++; rec[cfg.lv] = r; LS.set('rec', rec);
      head = w === 0 ? '和棋' : w === cfg.human ? '你贏了！' : '你輸了';
      if (w === cfg.human && cfg.lv === 'master') {
        const n = Math.ceil(g.moves.length / 2); board = true;
        if (!aid) { const b = LS.get('bestMaster', 0); if (!b || n < b) LS.set('bestMaster', n); sub += `<br>用了 <b>${n}</b> 手贏大師！` }
        else sub += `<br>${n} 手贏大師（用過悔棋／提示，這盤不上榜）`;
        setTimeout(() => { if (window.PGBoard) try { PGBoard.submit('xiangqi', aid || n < 3 || n > 500 ? null : n, $('#board')) } catch (e) { } }, 50);
      }
    } else if (cfg.mode === 'pz') {
      const ok = w === 1; head = ok ? '破解！' : '差一點'; sub = ok ? `${Math.ceil(g.moves.length / 2)} 步將死，漂亮！` : over.why + '，換個思路再試';
      if (ok) { const d = LS.get('pz', {}); d[cfg.pz] = 1; LS.set('pz', d) }
    } else head = w === 0 ? '和棋' : (w > 0 ? '紅方' : '黑方') + '勝';
    msg('<b>' + head + '</b>　' + over.why);
    const nx = cfg.mode === 'pz' && w === 1 && cfg.pz < PZ.length - 1;
    overlay(`<h2>${head}</h2><p>${sub}</p><div id="board"></div>`, [
      nx ? ['下一局 ▶', () => { st.pz = cfg.pz + 1; saveOpt(); start([], Object.assign({}, cfg, { pz: cfg.pz + 1 })) }, true] : [cfg.mode === 'pz' ? '再試一次' : '再來一盤', () => start([], cfg), true], ['看棋盤', () => { $('#ov').hidden = true }], ['回選單', title]]);
    if (!board) $('#board').remove();
    glowT = performance.now(); loop(1400);
    sound(w === 0 ? 'mv' : (cfg.mode === 'pvp' || w === cfg.human) ? 'win' : 'lose');
  }
  function undoMove() {
    if (!g || !g.moves.length) return;
    reqId++; thinking = false; over = null;
    if (cfg.mode !== 'pvp') { aid = true; XQ.undo(g); if (g.side !== cfg.human && g.moves.length) XQ.undo(g); if (g.side !== cfg.human) { turn(); return } }
    else { XQ.undo(g); if (cfg.autoflip) flip = g.side < 0 }
    noteCache = ''; anim = null; turn();
  }
  function doHint() {
    if (!g || over || thinking || aiTurn()) return;
    aid = cfg.mode !== 'pvp' ? true : aid; thinking = true; msg('想一下…');
    const id = ask({ depth: 30, time: 1200 }, r => { if (id !== reqId || !g) return; thinking = false; hint = r.move; draw(); msg('提示：<b>' + XQ.notation(g.b, r.move) + '</b>（綠框）'); save() });
  }
  $('#bUndo').onclick = undoMove; $('#bHint').onclick = doHint;
  $('#bFlip').onclick = () => { flip = !flip; caps(); draw() };
  $('#bMenu').onclick = () => overlay('<h2>選單</h2>', [
    ['繼續下', () => $('#ov').hidden = true, true],
    ['認輸', () => { if (!g || over) return; over = { win: cfg.mode === 'ai' ? -cfg.human : -g.side, why: cfg.mode === 'ai' ? '你認輸' : (g.side > 0 ? '紅方' : '黑方') + '認輸' }; turn() }],
    ['規則', () => $('#rules').onclick()], ['回選單（保留這盤）', title]]);

  // ---------- 點擊 ----------
  cv.addEventListener('pointerdown', e => {
    if (!g || over || thinking || aiTurn()) return;
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let c = Math.round((x - M) / Cc), rr = Math.round((y - M) / Cc);
    if (c < 0 || c > 8 || rr < 0 || rr > 9) return;
    if (flip) { c = 8 - c; rr = 9 - rr }
    const s = rr * 9 + c, p = g.b[s];
    if (sel >= 0 && targets.includes(s)) { const m = sel << 8 | s; sel = -1; targets = []; move(m); return }
    if (p && (p > 0) === (g.side > 0)) {
      sel = s; targets = XQ.legalMoves(g).filter(m => m >> 8 === s).map(m => m & 255); sound('tap');
      if (!targets.length) msg('這顆現在不能動' + (XQ.check(g) ? '（要先解將）' : ''));
    } else if (sel >= 0) {
      const why = whyNot(sel, s); sel = -1; targets = []; if (why) msg(why);
    }
    draw();
  });
  function whyNot(f, t) { // 解釋為什麼不能走（常見規則）
    const ms = XQ.gen(new XQ.Pos(g.b, g.side), false);
    if (ms.includes(f << 8 | t)) return '不能這樣走：走完自己會被將（送將或將帥照面）';
    const p = Math.abs(g.b[f]), [r1, c1] = [(f / 9) | 0, f % 9], [r2, c2] = [(t / 9) | 0, t % 9];
    if (p === XQ.N && Math.abs(r1 - r2) + Math.abs(c1 - c2) === 3 && r1 !== r2 && c1 !== c2) return '蹩馬腿：馬腳前面有子擋住';
    if (p === XQ.B && Math.abs(r1 - r2) === 2 && Math.abs(c1 - c2) === 2) return g.b[(r1 + r2) / 2 * 9 + (c1 + c2) / 2] ? '塞象眼：田字中間有子' : '相（象）不能過河';
    return '';
  }

  // ---------- 吃掉的子 ----------
  function caps() {
    const lost = { 1: [], '-1': [] }, cnt = {}; for (let s = 0; s < 90; s++) if (g.b[s]) cnt[g.b[s]] = (cnt[g.b[s]] || 0) + 1;
    const start0 = cfg.mode === 'pz' ? pzBoard(cfg.pz) : XQ.initBoard(), c0 = {}; for (const v of start0) if (v) c0[v] = (c0[v] || 0) + 1;
    for (const k in c0) for (let i = (cnt[k] || 0); i < c0[k]; i++) lost[k > 0 ? 1 : -1].push(+k);
    const h = side => lost[-side].sort((a, b) => Math.abs(a) - Math.abs(b)).map(p => `<i class="${p > 0 ? 'r' : 'k'}">${XQ.NAMES[p > 0 ? 1 : -1][Math.abs(p) - 1]}</i>`).join('');
    const bottom = flip ? -1 : 1; $('#capB').innerHTML = h(bottom); $('#capT').innerHTML = h(-bottom); // 下方玩家吃到的子
  }

  // ---------- 畫面 ----------
  let W = 0, H = 0, Cc = 0, M = 0, anim = null, raf = 0, glowT = 0;
  function resize() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1);
    W = r.width; Cc = W / 9.4; M = Cc * 0.7; H = Cc * 9 + M * 2;
    cv.style.height = H + 'px'; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cx.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
  }
  window.addEventListener('resize', () => { if (!$('#game').hidden) resize() });
  const XY = s => { let r = (s / 9) | 0, c = s % 9; if (flip) { r = 9 - r; c = 8 - c } return [M + c * Cc, M + r * Cc] };
  function grid() {
    const g2 = cx.createLinearGradient(0, 0, W, H); g2.addColorStop(0, '#e9c486'); g2.addColorStop(1, '#d6a85e');
    cx.fillStyle = g2; cx.fillRect(0, 0, W, H);
    cx.strokeStyle = 'rgba(120,70,20,.08)'; cx.lineWidth = 2; // 木紋
    for (let i = 0; i < 26; i++) { cx.beginPath(); const y = i * H / 26 + Math.sin(i * 7) * 6; cx.moveTo(0, y); cx.bezierCurveTo(W * .3, y + 8 * Math.sin(i), W * .7, y - 8 * Math.cos(i), W, y + 3); cx.stroke() }
    cx.strokeStyle = '#6b4216'; cx.lineWidth = 1.2;
    const L = (a, b, c, d) => { cx.beginPath(); cx.moveTo(M + a * Cc, M + b * Cc); cx.lineTo(M + c * Cc, M + d * Cc); cx.stroke() };
    for (let r = 0; r < 10; r++) L(0, r, 8, r);
    for (let c = 0; c < 9; c++) { if (c === 0 || c === 8) L(c, 0, c, 9); else { L(c, 0, c, 4); L(c, 5, c, 9) } }
    L(3, 0, 5, 2); L(5, 0, 3, 2); L(3, 7, 5, 9); L(5, 7, 3, 9);
    cx.lineWidth = 2.4; cx.strokeRect(M - 5, M - 5, 8 * Cc + 10, 9 * Cc + 10);
    cx.lineWidth = 1.2; // 兵炮位記號
    const mk = (c, r) => { const x = M + c * Cc, y = M + r * Cc, d = Cc * .08, l = Cc * .18; cx.beginPath(); for (const sx of [-1, 1]) { if ((c === 0 && sx < 0) || (c === 8 && sx > 0)) continue; for (const sy of [-1, 1]) { cx.moveTo(x + sx * (d + l), y + sy * d); cx.lineTo(x + sx * d, y + sy * d); cx.lineTo(x + sx * d, y + sy * (d + l)) } } cx.stroke() };
    for (const [c, r] of [[1, 2], [7, 2], [1, 7], [7, 7], [0, 3], [2, 3], [4, 3], [6, 3], [8, 3], [0, 6], [2, 6], [4, 6], [6, 6], [8, 6]]) mk(c, r);
    cx.fillStyle = 'rgba(90,50,10,.55)'; cx.font = `bold ${Cc * .5}px "Kaiti TC","STKaiti","BiauKai",serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    const ry = M + 4.5 * Cc; cx.fillText(flip ? '漢　界' : '楚　河', M + 2 * Cc, ry); cx.fillText(flip ? '楚　河' : '漢　界', M + 6 * Cc, ry);
  }
  function piece(p, x, y, lift, rad) {
    const R0 = rad || Cc * .45;
    cx.save(); cx.translate(x, y - lift);
    cx.fillStyle = 'rgba(40,20,0,.35)'; cx.beginPath(); cx.arc(2, 3 + lift, R0, 0, 7); cx.fill();
    const gr = cx.createRadialGradient(-R0 * .35, -R0 * .4, R0 * .1, 0, 0, R0); gr.addColorStop(0, '#fbe7c0'); gr.addColorStop(.75, '#e8c28a'); gr.addColorStop(1, '#b98a4c');
    cx.fillStyle = gr; cx.beginPath(); cx.arc(0, 0, R0, 0, 7); cx.fill();
    cx.strokeStyle = '#8a5d28'; cx.lineWidth = 1; cx.stroke();
    const col = p > 0 ? '#b8231b' : '#1f1a16';
    cx.strokeStyle = col; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(0, 0, R0 * .8, 0, 7); cx.stroke();
    cx.fillStyle = col; cx.font = `bold ${R0 * 1.12}px "Kaiti TC","STKaiti","BiauKai","DFKai-SB",serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillText(XQ.NAMES[p > 0 ? 1 : -1][Math.abs(p) - 1], 0, R0 * .06);
    cx.restore();
  }
  function draw() {
    if (!g || !W) return; grid();
    const now = performance.now(), last = g.moves.length ? g.moves[g.moves.length - 1].m : 0;
    let A = anim && now - anim.t < 180 ? anim : null;
    if (last) { // 上一步：起點框、終點框
      for (const s of [last >> 8, last & 255]) { const [x, y] = XY(s), d = Cc * .5; cx.strokeStyle = 'rgba(40,120,220,.85)'; cx.lineWidth = 2.5; cx.beginPath(); for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { cx.moveTo(x + sx * d, y + sy * d * .55); cx.lineTo(x + sx * d, y + sy * d); cx.lineTo(x + sx * d * .55, y + sy * d) } cx.stroke() }
    }
    if (hint) for (const s of [hint >> 8, hint & 255]) { const [x, y] = XY(s); cx.strokeStyle = '#1fa64a'; cx.lineWidth = 3.5; cx.beginPath(); cx.arc(x, y, Cc * .5, 0, 7); cx.stroke() }
    if (over && over.win) { // 勝方帥／將金光
      for (let s = 0; s < 90; s++) if (g.b[s] === over.win * XQ.K) { const [x, y] = XY(s), k = Math.min(1, (now - glowT) / 600), rr = Cc * (.55 + .25 * k), gl = cx.createRadialGradient(x, y, Cc * .3, x, y, rr); gl.addColorStop(0, 'rgba(255,220,90,.9)'); gl.addColorStop(1, 'rgba(255,200,60,0)'); cx.fillStyle = gl; cx.beginPath(); cx.arc(x, y, rr, 0, 7); cx.fill() }
    }
    const chk = !over && XQ.check(g);
    for (let s = 0; s < 90; s++) {
      const p = g.b[s]; if (!p || (A && s === (A.m & 255))) continue;
      const [x, y] = XY(s);
      if (chk && p === g.side * XQ.K) { cx.fillStyle = 'rgba(230,30,30,.45)'; cx.beginPath(); cx.arc(x, y, Cc * .56, 0, 7); cx.fill() }
      piece(p, x, y, s === sel ? 4 : 0);
      if (s === sel) { cx.strokeStyle = '#ffde59'; cx.lineWidth = 3; cx.beginPath(); cx.arc(x, y - 4, Cc * .48, 0, 7); cx.stroke() }
    }
    for (const t of targets) { const [x, y] = XY(t); if (g.b[t]) { cx.strokeStyle = 'rgba(220,40,30,.9)'; cx.lineWidth = 3; cx.beginPath(); cx.arc(x, y, Cc * .5, 0, 7); cx.stroke() } else { cx.fillStyle = 'rgba(30,140,60,.75)'; cx.beginPath(); cx.arc(x, y, Cc * .13, 0, 7); cx.fill() } }
    if (anim && anim.x && now - anim.t < 420) { // 被吃的子噴飛淡出
      const k = (now - anim.t) / 420, [x, y] = XY(anim.m & 255), dir = anim.x > 0 ? 1 : -1;
      cx.save(); cx.globalAlpha = 1 - k; cx.translate(x + dir * Cc * 1.2 * k, y - Cc * 1.4 * k + Cc * 2 * k * k); cx.rotate(dir * k * 4); piece(anim.x, 0, 0, 0, Cc * .45 * (1 - .3 * k)); cx.restore();
    }
    if (A) { const k = Math.min(1, (now - A.t) / 180), e = 1 - (1 - k) * (1 - k), [x1, y1] = XY(A.m >> 8), [x2, y2] = XY(A.m & 255); piece(A.p, x1 + (x2 - x1) * e, y1 + (y2 - y1) * e, 6 * Math.sin(k * Math.PI)) }
  }
  function loop(ms) { cancelAnimationFrame(raf); const t0 = performance.now(), dur = ms || 450; const f = () => { draw(); if (performance.now() - t0 < dur) raf = requestAnimationFrame(f); else { anim = null; draw() } }; raf = requestAnimationFrame(f) }

  // ---------- 音效（共用 pg-juice：全站靜音、震動） ----------
  function sound(k) {
    const j = J(); if (!j) return; const t = j.tone;
    if (k === 'tap') t(900, .05, 'sine', .05);
    else if (k === 'mv') { t(220, .07, 'square', .12); t(140, .1, 'sine', .2); j.buzz(12) }
    else if (k === 'cap') { t(180, .1, 'square', .2); t(90, .18, 'sine', .3, .02); j.buzz([25, 30, 20]) }
    else if (k === 'chk') { t(660, .12, 'triangle', .15); t(880, .18, 'triangle', .15, .1); j.buzz([40, 50, 40]) }
    else if (k === 'win') j.sfx('win');
    else if (k === 'lose') { [392, 330, 262].forEach((f, i) => t(f, .3, 'sine', .15, i * .15)); j.buzz(80) }
  }
  // 成品圖：終局棋盤＋結果
  if (window.PGBoard) PGBoard.pics = PGBoard.pics || {};
  function pic() {
    if (!g) return null; const c = document.createElement('canvas'), w = cv.width, hd = Math.round(w * .16); c.width = w; c.height = cv.height + hd;
    const x = c.getContext('2d'); x.fillStyle = '#2a1a10'; x.fillRect(0, 0, c.width, c.height); x.drawImage(cv, 0, hd);
    x.fillStyle = '#ffcf5a'; x.font = `900 ${hd * .5}px "Kaiti TC","STKaiti",serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    const n = Math.ceil(g.moves.length / 2);
    x.fillText(cfg.mode === 'pz' ? `殘局 ${cfg.pz + 1}・${n} 步將死` : cfg.mode === 'ai' ? `${over && over.win === cfg.human ? '贏' : '對'}${XQ.LEVELS[cfg.lv].name}・${n} 手` : `象棋・${n} 手`, w / 2, hd / 2);
    return c;
  }
  window.addEventListener('load', () => { if (window.PGBoard) { PGBoard.pics = PGBoard.pics || {}; PGBoard.pics.xiangqi = pic } });
  if (J()) document.body.appendChild(J().muteButton());
  title();
  window.XQAPP = { get g() { return g }, move, start, get over() { return over }, get thinking() { return thinking } };
})();
