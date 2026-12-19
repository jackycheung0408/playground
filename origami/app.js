/* 折紙解謎：畫面、拖曳／點線折紙、動畫、悔一步、提示、進度、排行榜 */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), LV = window.OG_LEVELS;
  const ld = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d } catch (e) { return d } };
  const sv = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } };
  let prog = ld('og.prog', { best: {} }), dl = ld('og.daily', {});
  const cv = $('#cv'), cx = cv.getContext('2d'), tcv = $('#tcv'), tx = tcv.getContext('2d'), bcv = $('#bcv');
  let G = null;
  const J = window.PGJuice || { sfx() { }, pop() { }, shake() { }, float() { }, buzz() { } };
  const BONUS_SEC = 10; // 限時連解：用最少折數解出加秒
  let FX = []; // 過關紙花

  // 顏色與花紋（色弱也分得出來）
  const PAL = {
    r: ['#e5484d', 'dot'], y: ['#f3c21b', 'dia'], b: ['#3d7be0', 'line'], g: ['#38a858', 'tri'],
    o: ['#f08424', 'plus'], w: ['#f4efe4', ''], p: ['#e58fc2', 'dots'], k: ['#3a3f5c', 'x'],
  };
  const NAME = { r: '紅', y: '黃', b: '藍', g: '綠', o: '橘', w: '白', p: '粉', k: '深藍' };
  function cell(c, X, Y, W, H, col, depth, alpha) {
    const p = PAL[col] || ['#888', ''], r = Math.min(W, H) * .12;
    c.save(); c.globalAlpha = alpha == null ? 1 : alpha;
    if (depth > 1) { c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(X + 2, Y + 3, W - 1, H - 1) }
    c.fillStyle = '#2a2320'; c.fillRect(X, Y, W, H); const bd = W > 12 ? 2 : 1; c.fillStyle = p[0]; c.fillRect(X + bd, Y + bd, W - 2 * bd, H - 2 * bd);
    const m = p[1], cxm = X + W / 2, cym = Y + H / 2, s = Math.min(W, H) * .2;
    c.fillStyle = c.strokeStyle = col === 'y' || col === 'w' ? 'rgba(80,60,0,.35)' : 'rgba(255,255,255,.5)'; c.lineWidth = Math.max(1, s * .3);
    if (W > 6) {
      if (m === 'dot') { c.fillRect(cxm - s * .5, cym - s * .5, s, s) }
      else if (m === 'dia') { c.beginPath(); c.moveTo(cxm, cym - s); c.lineTo(cxm + s * .7, cym); c.lineTo(cxm, cym + s); c.lineTo(cxm - s * .7, cym); c.fill() }
      else if (m === 'line') { c.beginPath(); c.moveTo(cxm - s, cym - s * .4); c.lineTo(cxm + s, cym - s * .4); c.moveTo(cxm - s, cym + s * .4); c.lineTo(cxm + s, cym + s * .4); c.stroke() }
      else if (m === 'tri') { c.beginPath(); c.moveTo(cxm, cym - s * .8); c.lineTo(cxm + s * .85, cym + s * .6); c.lineTo(cxm - s * .85, cym + s * .6); c.fill() }
      else if (m === 'plus') { c.beginPath(); c.moveTo(cxm - s * .8, cym); c.lineTo(cxm + s * .8, cym); c.moveTo(cxm, cym - s * .8); c.lineTo(cxm, cym + s * .8); c.stroke() }
      else if (m === 'dots') { for (const [a, b] of [[-.6, -.6], [.6, -.6], [0, .5]]) c.fillRect(cxm + a * s - s * .25, cym + b * s - s * .25, s * .5, s * .5) }
      else if (m === 'x') { c.beginPath(); c.moveTo(cxm - s * .6, cym - s * .6); c.lineTo(cxm + s * .6, cym + s * .6); c.moveTo(cxm + s * .6, cym - s * .6); c.lineTo(cxm - s * .6, cym + s * .6); c.stroke() }
    }
    if (depth > 1 && W > 16) { // 層數小標
      c.globalAlpha = (alpha == null ? 1 : alpha) * .85; c.fillStyle = 'rgba(0,0,0,.45)'; const R = Math.min(W, H) * .17;
      c.fillRect(X + W - R * 2.2, Y + R * .2, R * 2, R * 2);
      c.fillStyle = '#fff'; c.font = '700 ' + Math.round(R * 1.3) + 'px Cubic11,system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(depth, X + W - R * 1.2, Y + R * 1.25);
    }
    c.restore();
  }

  function unlocked(i) { return i === 0 || prog.best[i - 1] != null || prog.best[i] != null }
  function menu() {
    $('#game').hidden = true; $('#msg').hidden = true; $('#title').hidden = false; G = null; document.body.classList.remove('play');
    const box = $('#lvls'); box.innerHTML = ''; let lastT = '';
    LV.forEach((l, i) => {
      if (l.t !== lastT) { lastT = l.t; const d = document.createElement('div'); d.className = 'sec'; d.style.gridColumn = '1/-1'; d.textContent = l.t; box.appendChild(d) }
      const b = document.createElement('button'), bs = prog.best[i];
      b.className = 'lv' + (bs ? ' done' : ''); b.disabled = !unlocked(i);
      b.innerHTML = (i + 1) + '<small>' + (bs ? '★'.repeat(bs.s) : '') + '</small>';
      b.onclick = () => start(i); box.appendChild(b);
    });
    const rb = ld('og.rush', 0); $('#rbest').textContent = rb ? '連解最佳：' + rb + ' 題' : '';
    const today = OG.twDate();
    $('#dbest').textContent = dl.date === today && dl.best ? '今天最佳：' + fmt(dl.best) : '';
  }
  const fmt = s => Math.floor(s / 1000) + ' 折・' + (s % 1000) + ' 秒';
  // 限時連解：RUSH_SEC 秒內解幾題＝分數；跳過扣 SKIP_SEC 秒；不能提示
  let RU = null;
  const left = () => Math.max(0, Math.ceil((RU.end - Date.now()) / 1000));
  function startRush() { RU = { seed: Date.now() % 1e9, k: 0, skip: 0, end: Date.now() + OG.RUSH_SEC * 1000, over: false, done: [], perfect: 0 }; start('rush') }
  function skip() { if (!G || !G.rush || G.over || G.anim || RU.over) return; RU.end -= OG.SKIP_SEC * 1000; RU.k++; RU.skip++; if (left() > 0) start('rush'); else rushOver() }
  function rushOver() {
    if (RU.over) return; RU.over = true; if (G) G.over = true; const n = RU.k - RU.skip;
    if (n > ld('og.rush', 0)) sv('og.rush', n);
    $('#board').innerHTML = '';
    J.sfx('win'); setPic('限時連解', n + ' 題', RU.done);
    show('時間到！', '🧩 × ' + n, (OG.RUSH_SEC / 60) + ' 分鐘解出 ' + n + ' 題' + (RU.perfect ? '\n最少折數 ' + RU.perfect + ' 題（共加 ' + RU.perfect * BONUS_SEC + ' 秒）' : ''), '再玩一局', startRush);
    $('#mretry').textContent = '回選單'; $('#mretry').onclick = menu;
    if (window.PGBoard) try { PGBoard.submit('origami', n > 0 ? n : null, $('#board')) } catch (e) { }
  }
  function start(i) {
    let lv, name; $('#mretry').textContent = '再玩一次'; $('#hint').textContent = i === 'rush' ? '跳過 −' + OG.SKIP_SEC + '秒' : '💡 提示';
    if (i === 'rush') { lv = OG.rush(RU.seed, RU.k, RU.k - RU.skip); name = '限時連解・第 ' + (RU.k - RU.skip + 1) + ' 題' }
    else if (i === 'daily') { lv = OG.daily(OG.twDate()); name = '今日一題 ' + OG.twDate().slice(5) }
    else { lv = LV[i]; name = '第 ' + (i + 1) + ' 關・' + lv.t }
    const P = OG.parse(lv), T = OG.target(lv);
    G = { P, lv, T, tk: OG.vkey(T), par: lv.par, name, daily: i === 'daily', rush: i === 'rush', idx: i, S: P.start, hist: [], anim: null, over: false, sel: null, drag: null, hintUsed: false, hint: null, t0: performance.now(), off: null };
    $('#title').hidden = true; $('#game').hidden = false; document.body.classList.add('play'); $('#msg').hidden = true;
    $('#lname').textContent = name; $('#tpar').textContent = '最少 ' + G.par + ' 折';
    G.demo = i === 0 || (i === 'rush' && RU.k < 2 && !ld('og.rush', 0)) || (i !== 'rush' && i !== 'daily' && i < 3 && !prog.best[i]);
    tip(G.demo ? '👆 照著手指：按住紙的一邊，拖過虛線放開＝折過去' : G.rush ? '最少折數解出 +' + BONUS_SEC + ' 秒' : '按住紙的一邊拖過虛線＝折；也可點虛線再點要翻的那半');
    hud(); resize(); drawTarget();
  }
  function tip(t) { $('#tip').textContent = t }
  function hud() {
    if (!G) return; let t = G.hist.length + ' 折｜最少 ' + G.par;
    if (G.daily) t += '｜' + Math.floor(((G.end || performance.now()) - G.t0) / 1000) + ' 秒';
    if (G.rush) { const s = left(); t = '⏱ ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + '｜解出 ' + (RU.k - RU.skip) + '｜' + G.hist.length + '/' + G.par + ' 折' }
    $('#lstat').textContent = t;
  }
  setInterval(() => { if (G && (G.daily || G.rush) && !G.over) { hud(); if (G.rush && left() <= 0) rushOver() } }, 250);

  // ── 畫面配置 ──
  let W = 300, H = 300, dpr = 1, cs = 40;
  function resize() {
    if (!G) return; const wr = $('#wrap');
    W = wr.clientWidth; H = wr.clientHeight; dpr = window.devicePixelRatio || 1;
    cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.width = W * dpr; cv.height = H * dpr;
    const S = G.P.start; G.base = Math.floor(Math.min(W / (S.w + .8), H / (S.h + .8), 80));
    fitCs(); G.off = home(G.S);
  }
  addEventListener('resize', () => { resize(); drawTarget() });
  function fitCs() { cs = Math.max(14, Math.min(G.base, Math.floor(Math.min(W / (G.S.w + .6), H / (G.S.h + .6))))) }
  const home = S => ({ x: (W - S.w * cs) / 2, y: (H - S.h * cs) / 2 });
  function drawTarget() {
    if (!G) return; const T = G.T, mx = Math.min(innerWidth * .32, 130), mh = Math.min(innerHeight * .14, 110);
    const ts = Math.max(8, Math.floor(Math.min(mx / T.w, mh / T.h, 26))), d = window.devicePixelRatio || 1;
    tcv.style.width = T.w * ts + 'px'; tcv.style.height = T.h * ts + 'px'; tcv.width = T.w * ts * d; tcv.height = T.h * ts * d;
    tx.setTransform(d, 0, 0, d, 0, 0); tx.clearRect(0, 0, T.w * ts, T.h * ts);
    for (let y = 0; y < T.h; y++) for (let x = 0; x < T.w; x++) { const c = T.c[y * T.w + x]; if (c) cell(tx, x * ts, y * ts, ts, ts, c, 1) }
    // 背面小圖：整張紙左右翻過來看到的樣子
    const S = G.P.start, bs = Math.max(5, Math.floor(Math.min(innerWidth * .16 / S.w, mh * .8 / S.h, 14))), bx = bcv.getContext('2d');
    bcv.style.width = S.w * bs + 'px'; bcv.style.height = S.h * bs + 'px'; bcv.width = S.w * bs * d; bcv.height = S.h * bs * d;
    bx.setTransform(d, 0, 0, d, 0, 0); bx.clearRect(0, 0, S.w * bs, S.h * bs);
    for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) { const st = S.s[y * S.w + x]; if (st) cell(bx, (S.w - 1 - x) * bs, y * bs, bs, bs, OG.color(G.P, st[0] ^ 1), 1) }
  }

  // ── 折 ──
  function doFold(m, fromHint) {
    if (!G || G.anim || G.over) return;
    const S = G.S, N = OG.fold(S, m), inf = OG.foldInfo(S, m);
    G.hist.push(S); G.sel = null; G.hint = null;
    G.anim = { S, m, t0: performance.now(), N, inf }; G.demo = false;
    J.sfx('tap'); hud(); tip('');
  }
  function endAnim() {
    const A = G.anim; G.anim = null;
    // 讓紙不跳：新座標的原點＝舊原點－平移量，再慢慢移回中間
    const o = G.off; G.S = A.N; fitCs();
    G.off = { x: o.x - A.inf.dx * cs, y: o.y - A.inf.dy * cs };
    J.sfx('put'); J.pop($('#lstat'));
    if (OG.vkey(OG.view(G.P, G.S)) === G.tk) win();
  }
  function undo() {
    if (!G || G.anim || !G.hist.length || (G.rush && G.over)) return; J.sfx('tap');
    G.S = G.hist.pop(); G.over = false; G.sel = null; G.hint = null; $('#msg').hidden = true; fitCs(); G.off = home(G.S); hud(); tip('');
  }
  function reset() {
    if (!G || G.anim) return;
    G.S = G.P.start; G.hist = []; G.over = false; G.sel = null; G.hint = null; $('#msg').hidden = true; fitCs(); G.off = home(G.S); hud(); tip('');
    if (G.daily && G.won) { G.t0 = performance.now(); G.end = null; G.won = false }
  }
  function hint() {
    if (G && G.rush) return skip();
    if (!G || G.anim || G.over) return;
    const r = OG.solve(G.P, G.tk, G.S, G.par + 2, 300000);
    if (!r.sol || !r.sol.length) {
      let back = 1; for (let j = G.hist.length - 1; j > 0; j--, back++) if (OG.solve(G.P, G.tk, G.hist[j], G.par + 2, 300000).sol) break;
      J.sfx('bad'); J.shake($('#tip')); tip('這樣折下去到不了目標，先悔 ' + back + ' 步'); return;
    }
    G.hintUsed = true; G.hint = r.sol[0]; G.sel = { a: r.sol[0].a, k: r.sol[0].k };
    const m = r.sol[0];
    tip('提示：沿亮起來的線，把' + (m.a === 0 ? (m.s ? '右' : '左') : (m.s ? '下' : '上')) + '邊翻過去（還要 ' + r.n + ' 折）');
  }
  function win() {
    burst();
    if (G.rush) {
      if (RU.over) return; if (left() <= 0) return rushOver(); G.over = true; RU.k++; RU.done.push(G.T);
      const perfect = G.hist.length <= G.par;
      if (perfect) { RU.end += BONUS_SEC * 1000; RU.perfect++; J.sfx('coin'); J.float($('#lstat'), '+' + BONUS_SEC + ' 秒', '#6fe0d2'); tip('最少折數！+' + BONUS_SEC + ' 秒') }
      else { J.sfx('good'); tip('解開了！（' + G.hist.length + ' 折，最少 ' + G.par + '）') }
      hud(); setTimeout(() => { if (G && G.rush && !RU.over) start('rush') }, 700); return
    }
    J.sfx('win');
    G.over = true; G.end = performance.now(); G.won = true; hud();
    const n = G.hist.length, s = OG.stars(G.par, n, G.hintUsed);
    $('#board').innerHTML = '';
    if (G.daily) {
      const sec = (G.end - G.t0) / 1000, sc = OG.score(n, sec), today = OG.twDate();
      if (dl.date !== today) dl = { date: today };
      if (!G.hintUsed && (!dl.best || sc < dl.best)) dl.best = sc; sv('og.daily', dl);
      setPic('今日一題 ' + today.slice(5), n + ' 折・' + Math.round(sec) + ' 秒', [G.T]);
      show('今日一題完成', '★'.repeat(s) + '☆'.repeat(3 - s), n + ' 折・' + Math.round(sec) + ' 秒（最少 ' + G.par + ' 折）' + (G.hintUsed ? '\n用了提示，這次不上榜' : ''), '回選單', menu);
      if (window.PGBoard) try { PGBoard.submitDaily('origami', !G.hintUsed && OG.validScore(sc) ? sc : null, $('#board')) } catch (e) { }
    } else {
      const i = G.idx, old = prog.best[i];
      if (!old || s > old.s || (s === old.s && n < old.n)) prog.best[i] = { s, n }; sv('og.prog', prog);
      const last = i === LV.length - 1; setPic('第 ' + (i + 1) + ' 關', '★'.repeat(s) + '☆'.repeat(3 - s) + ' ' + n + ' 折', [G.T]);
      show(s === 3 ? '完美！' : '過關', '★'.repeat(s) + '☆'.repeat(3 - s), n + ' 折（最少 ' + G.par + ' 折）' + (G.hintUsed ? '，用了提示' : s < 3 ? '，還能更少' : ''), last ? '回選單' : '下一關', last ? menu : () => start(i + 1));
    }
  }
  function show(t, st, p, nextTxt, next) {
    $('#mt').textContent = t; $('#mst').textContent = st; $('#mp').textContent = p; $('#mp').style.whiteSpace = 'pre-line';
    $('#mnext').textContent = nextTxt; $('#mnext').onclick = next; $('#mretry').onclick = reset;
    setTimeout(() => { if (G && G.over) $('#msg').hidden = false }, 350);
  }

  // ── 操作：拖曳（摺痕在起點和終點中間）或點線再點邊 ──
  const toG = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - G.off.x) / cs, (e.clientY - r.top - G.off.y) / cs] };
  function dragMove(a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], ax = Math.abs(dx) >= Math.abs(dy) ? 0 : 1;
    const sa = a[ax], ea = b[ax]; if (Math.abs(ea - sa) < .5) return null;
    const n = ax === 0 ? G.S.w : G.S.h, k = Math.round((sa + ea) / 2);
    if (k < 1 || k > n - 1) return null;
    if (sa < 0 || sa > n) return null;
    return { a: ax, k, s: sa < k ? 0 : 1 };
  }
  function nearLine(g) {
    let best = null, bd = .3;
    for (let k = 1; k < G.S.w; k++) { const d = Math.abs(g[0] - k); if (d < bd && g[1] > -.3 && g[1] < G.S.h + .3) { bd = d; best = { a: 0, k } } }
    for (let k = 1; k < G.S.h; k++) { const d = Math.abs(g[1] - k); if (d < bd && g[0] > -.3 && g[0] < G.S.w + .3) { bd = d; best = { a: 1, k } } }
    return best;
  }
  cv.addEventListener('pointerdown', e => { if (!G || G.anim || G.over) return; G.drag = { a: toG(e), b: toG(e), px: [e.clientX, e.clientY] }; cv.setPointerCapture(e.pointerId) });
  cv.addEventListener('pointermove', e => { if (G && G.drag) G.drag.b = toG(e) });
  cv.addEventListener('pointerup', e => {
    if (!G || !G.drag) return; const D = G.drag; G.drag = null; D.b = toG(e);
    const moved = Math.hypot(e.clientX - D.px[0], e.clientY - D.px[1]);
    if (moved > 14) { const m = dragMove(D.a, D.b); if (m) doFold(m); else { J.sfx('bad'); J.shake(cv); tip('要拖過一條虛線才折得起來') } return }
    const g = D.b, L = nearLine(g);
    if (L && !(G.sel && G.sel.a === L.a && G.sel.k === L.k)) { G.sel = L; G.demo = false; J.sfx('tap'); tip('再點要翻過去的那一半'); return }
    if (G.sel) {
      const v = G.sel.a === 0 ? g[0] : g[1], o = G.sel.a === 0 ? g[1] : g[0], on = G.sel.a === 0 ? G.S.h : G.S.w;
      if (o < -.5 || o > on + .5 || Math.abs(v - G.sel.k) < .15) { G.sel = null; tip(''); return }
      doFold({ a: G.sel.a, k: G.sel.k, s: v < G.sel.k ? 0 : 1 }); return;
    }
    tip('拖曳來折，或點一條格線');
  });
  cv.addEventListener('pointercancel', () => { if (G) G.drag = null });
  addEventListener('keydown', e => { if (e.key === 'z' || e.key === 'Backspace') undo(); else if (e.key === 'r') reset() });

  // ── 繪圖 ──
  function drawState(S, ox, oy, skip) {
    for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) {
      const st = S.s[y * S.w + x]; if (!st || (skip && skip(x, y))) continue;
      cell(cx, ox + x * cs, oy + y * cs, cs, cs, OG.color(G.P, st[st.length - 1]), st.length);
    }
  }
  function lineAt(ox, oy, S, L, col, w, dash) {
    cx.save(); cx.strokeStyle = col; cx.lineWidth = w; cx.setLineDash(dash || []); cx.beginPath();
    if (L.a === 0) { cx.moveTo(ox + L.k * cs, oy - cs * .25); cx.lineTo(ox + L.k * cs, oy + S.h * cs + cs * .25) }
    else { cx.moveTo(ox - cs * .25, oy + L.k * cs); cx.lineTo(ox + S.w * cs + cs * .25, oy + L.k * cs) }
    cx.stroke(); cx.restore();
  }
  function shade(ox, oy, S, m, col) {
    cx.fillStyle = col;
    if (m.a === 0) { const x0 = m.s ? m.k : 0, x1 = m.s ? S.w : m.k; cx.fillRect(ox + x0 * cs, oy, (x1 - x0) * cs, S.h * cs) }
    else { const y0 = m.s ? m.k : 0, y1 = m.s ? S.h : m.k; cx.fillRect(ox, oy + y0 * cs, S.w * cs, (y1 - y0) * cs) }
  }
  function arrow(ox, oy, S, m, now) {
    // 在要翻的那一半中間畫一個彎箭頭，指向摺痕另一邊
    const dir = m.s ? -1 : 1, wob = Math.sin(now / 200) * cs * .08;
    let x, y; if (m.a === 0) { x = ox + (m.s ? (m.k + S.w) / 2 : m.k / 2) * cs + wob * dir; y = oy + S.h * cs / 2 } else { x = ox + S.w * cs / 2; y = oy + (m.s ? (m.k + S.h) / 2 : m.k / 2) * cs + wob * dir }
    cx.save(); cx.translate(x, y); if (m.a === 1) cx.rotate(Math.PI / 2); cx.scale(dir, 1);
    const r = cs * .45; cx.strokeStyle = '#fff'; cx.lineWidth = Math.max(3, cs * .1); cx.lineCap = 'butt';
    cx.beginPath(); cx.arc(0, r * .4, r, Math.PI * 1.15, Math.PI * 1.85); cx.stroke();
    const ex = Math.cos(Math.PI * 1.85) * r, ey = r * .4 + Math.sin(Math.PI * 1.85) * r;
    cx.beginPath(); cx.moveTo(ex - r * .35, ey - r * .1); cx.lineTo(ex, ey); cx.lineTo(ex - r * .1, ey + r * .35); cx.stroke();
    cx.restore();
  }
  function draw(now) {
    requestAnimationFrame(draw);
    if (!G) return; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    try { drawBody(now) } finally { fx() }
  }
  function drawBody(now) {
    // 桌面紋路
    cx.fillStyle = 'rgba(255,255,255,.03)'; for (let i = -H; i < W; i += 22) { cx.beginPath(); cx.moveTo(i, 0); cx.lineTo(i + H, H); cx.lineTo(i + H + 8, H); cx.lineTo(i + 8, 0); cx.fill() }
    if (!G.anim) { const h = home(G.S); G.off.x += (h.x - G.off.x) * .2; G.off.y += (h.y - G.off.y) * .2 }
    const ox = G.off.x, oy = G.off.y;
    if (G.anim) {
      const A = G.anim, S = A.S, m = A.m, t = Math.min(1, (now - A.t0) / 380), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const isFlap = (x, y) => { const v = m.a === 0 ? x : y; return m.s === 0 ? v < m.k : v >= m.k };
      drawState(S, ox, oy, isFlap);
      const c = Math.cos(Math.PI * e), L = m.a === 0 ? ox + m.k * cs : oy + m.k * cs;
      // 先畫離摺痕遠的，近的蓋上去
      const flap = [];
      for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) if (S.s[y * S.w + x] && isFlap(x, y)) flap.push([x, y]);
      flap.sort((p, q) => { const d = v => Math.abs((m.a === 0 ? v[0] : v[1]) + .5 - m.k); return c >= 0 ? d(q) - d(p) : d(p) - d(q) });
      for (const [x, y] of flap) {
        const st = S.s[y * S.w + x], col = c >= 0 ? OG.color(G.P, st[st.length - 1]) : OG.color(G.P, st[0] ^ 1);
        const lift = Math.sin(Math.PI * e) * cs * .15;
        if (m.a === 0) { const a = L + (ox + x * cs - L) * c, b = L + (ox + (x + 1) * cs - L) * c; cell(cx, Math.min(a, b), oy + y * cs - lift, Math.abs(b - a), cs, col, st.length) }
        else { const a = L + (oy + y * cs - L) * c, b = L + (oy + (y + 1) * cs - L) * c; cell(cx, ox + x * cs, Math.min(a, b) - lift, cs, Math.abs(b - a), col, st.length) }
      }
      if (t >= 1) endAnim();
      return;
    }
    const S = G.S; drawState(S, ox, oy);
    // 格線（可折的位置）
    cx.save(); cx.strokeStyle = 'rgba(255,255,255,.22)'; cx.lineWidth = 1; cx.setLineDash([3, 4]);
    for (let k = 1; k < S.w; k++) { cx.beginPath(); cx.moveTo(ox + k * cs, oy - 6); cx.lineTo(ox + k * cs, oy + S.h * cs + 6); cx.stroke() }
    for (let k = 1; k < S.h; k++) { cx.beginPath(); cx.moveTo(ox - 6, oy + k * cs); cx.lineTo(ox + S.w * cs + 6, oy + k * cs); cx.stroke() }
    cx.restore();
    if (G.demo && !G.drag && !G.sel) demo(ox, oy, S, now);
    if (G.drag) { const m = dragMove(G.drag.a, G.drag.b); if (m) { shade(ox, oy, S, m, 'rgba(111,224,210,.22)'); lineAt(ox, oy, S, m, '#6fe0d2', 3); ghost(ox, oy, S, m); arrow(ox, oy, S, m, now) } }
    else if (G.sel) {
      lineAt(ox, oy, S, G.sel, G.hint ? '#ffd166' : '#6fe0d2', 3, [8, 5]);
      if (G.hint) { shade(ox, oy, S, G.hint, 'rgba(255,209,102,.18)'); arrow(ox, oy, S, G.hint, now) }
    }
  }
  // 拖曳時預覽：翻過去的那半會落在哪、露出什麼顏色
  function ghost(ox, oy, S, m) {
    for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) {
      const st = S.s[y * S.w + x]; if (!st) continue; const v = m.a === 0 ? x : y; if (m.s === 0 ? v >= m.k : v < m.k) continue;
      const nv = 2 * m.k - 1 - v, X = m.a === 0 ? nv : x, Y = m.a === 0 ? y : nv;
      cell(cx, ox + X * cs + cs * .08, oy + Y * cs + cs * .08, cs * .84, cs * .84, OG.color(G.P, st[0] ^ 1), 1, .7);
      cx.save(); cx.strokeStyle = '#fff'; cx.setLineDash([4, 3]); cx.lineWidth = 2; cx.strokeRect(ox + X * cs + cs * .08, oy + Y * cs + cs * .08, cs * .84, cs * .84); cx.restore();
    }
  }
  // 教學手指：第 1 關（和第一次玩連解）還沒折之前，示範一次「按住→拖過虛線→放開」
  function demo(ox, oy, S, now) {
    const sol = G.demoM || (G.demoM = (OG.solve(G.P, G.tk, G.S, G.par, 200000).sol || [])[0]); if (!sol) return;
    const n = sol.a === 0 ? S.w : S.h, a = sol.s ? (sol.k + n) / 2 : sol.k / 2, b = 2 * sol.k - a;
    const t = (now % 2200) / 2200, p = t < .15 ? 0 : t > .75 ? 1 : (t - .15) / .6, e = p * p * (3 - 2 * p), v = a + (b - a) * e;
    const m = { a: sol.a, k: sol.k, s: sol.s };
    if (t > .2 && t < .9) { shade(ox, oy, S, m, 'rgba(111,224,210,.16)'); lineAt(ox, oy, S, m, 'rgba(111,224,210,.9)', 3, [8, 5]) }
    if (t > .55 && t < .9) ghost(ox, oy, S, m);
    const px = sol.a === 0 ? ox + v * cs : ox + S.w * cs / 2, py = sol.a === 0 ? oy + S.h * cs / 2 : oy + v * cs;
    cx.save(); cx.globalAlpha = t > .9 ? 0 : .95; 
    { const A = (window.OG_ART || {})['👆'], u = Math.max(2, Math.round(cs * .09)); if (A) { const PAL = { k: '#2a2320', w: '#fff', y: '#ffd34a', t: '#e9c48a', n: '#8b5a2b', o: '#ff9f1c', s: '#9aa3ad', l: '#d6dbe0' }, x0 = Math.round(px - u * 2), y0 = Math.round(py); cx.globalAlpha *= 1; for (let yy = -1; yy <= A.length; yy++) for (let xx = -1; xx <= A[0].length; xx++) { const on = (x, y) => y >= 0 && y < A.length && x >= 0 && x < A[y].length && A[y][x] !== '.'; if (on(xx, yy)) { cx.fillStyle = PAL[A[yy][xx]] || '#fff'; cx.fillRect(x0 + xx * u, y0 + yy * u, u, u) } else if (on(xx - 1, yy) || on(xx + 1, yy) || on(xx, yy - 1) || on(xx, yy + 1)) { cx.fillStyle = '#2a2320'; cx.fillRect(x0 + xx * u, y0 + yy * u, u, u) } } } }
    if (t > .12 && t < .78) { cx.fillStyle = 'rgba(255,255,255,.45)'; cx.fillRect(px - cs * .25, py - cs * .25, cs * .5, cs * .5) }
    cx.restore();
  }
  // 過關紙花
  function burst() {
    const r = cv.getBoundingClientRect(), cols = Object.values(PAL).map(p => p[0]);
    for (let i = 0; i < 40; i++) FX.push({ x: W / 2, y: H / 2, vx: (Math.random() - .5) * 9, vy: -Math.random() * 9 - 2, r: Math.random() * 6, c: cols[i % cols.length], a: 1 });
  }
  function fx() {
    if (!FX.length) return;
    for (const f of FX) { f.x += f.vx; f.y += f.vy; f.vy += .35; f.r += .15; f.a -= .016; cx.save(); cx.globalAlpha = Math.max(0, f.a); cx.fillStyle = f.c; cx.translate(f.x, f.y); cx.rotate(f.r); cx.fillRect(-5, -3, 10, 6); cx.restore() }
    FX = FX.filter(f => f.a > 0 && f.y < H + 20);
  }
  // 結算成品圖：這局解出的折紙排成一張（分享鈕用）
  function setPic(title, line, list) {
    const shapes = list.slice(-12), cols = Math.min(4, Math.max(1, shapes.length)), rows = Math.max(1, Math.ceil(shapes.length / cols));
    const CW = 540, box = (CW - 60) / cols, Ht = 150 + rows * box + 50;
    const make = () => {
      const c = document.createElement('canvas'); c.width = CW; c.height = Ht; const x = c.getContext('2d');
      x.fillStyle = '#26334a'; x.fillRect(0, 0, CW, Ht);
      x.fillStyle = '#fff4dc'; x.font = '900 40px Cubic11,system-ui,"PingFang TC",sans-serif'; x.fillText('折紙解謎', 30, 62);
      x.fillStyle = '#c9d4e4'; x.font = '700 22px Cubic11,system-ui,"PingFang TC",sans-serif'; x.fillText(title, 30, 100);
      x.textAlign = 'right'; x.fillStyle = '#ffd166'; x.font = '900 36px Cubic11,system-ui,"PingFang TC",sans-serif'; x.fillText(line, CW - 30, 100); x.textAlign = 'left';
      shapes.forEach((T, i) => {
        const bx = 30 + (i % cols) * box, by = 130 + Math.floor(i / cols) * box, s = Math.floor((box - 24) / Math.max(T.w, T.h));
        x.fillStyle = '#18202f'; x.fillRect(bx + 4, by + 4, box - 8, box - 8);
        const ox = bx + (box - T.w * s) / 2, oy = by + (box - T.h * s) / 2;
        for (let y = 0; y < T.h; y++) for (let X = 0; X < T.w; X++) { const cc = T.c[y * T.w + X]; if (cc) cell(x, ox + X * s, oy + y * s, s, s, cc, 1) }
      });
      if (!shapes.length) { x.fillStyle = '#9fb6d0'; x.font = '700 22px Cubic11,system-ui'; x.fillText('下次多解幾題！', 30, 160) }
      x.fillStyle = '#9fb6d0'; x.font = '600 16px Cubic11,system-ui'; x.fillText('playgroundtw.com/origami', 30, Ht - 18);
      return c;
    };
    if (window.PGBoard && PGBoard.pics) PGBoard.pics.origami = make;
  }
  requestAnimationFrame(draw);

  $('#undo').onclick = undo; $('#reset').onclick = reset; $('#back').onclick = () => { if (RU) RU.over = true; menu() };
  $('#rushBtn').onclick = startRush; $('#hint').onclick = hint;
  $('#dailyBtn').onclick = () => start('daily');
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('origami') };
  window.__og = { start, startRush, skip, doFold, undo, hint, get G() { return G }, get RU() { return RU } };
  if (J.muteButton) $('#mute').append(J.muteButton());
  menu();
  // 切到背景的時間不算（回來時把計時起點往後挪）
  let awayAt = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { awayAt = Date.now(); return } if (!awayAt) return; const d = Date.now() - awayAt; awayAt = 0; if (RU && !RU.over) RU.end += d; if (G && G.daily && !G.over) G.t0 += d });
})();
