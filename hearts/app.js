/* 傷心小棧：畫面、操作、聲音。規則在 core.js（HT），外殼在 ../pg-arcade.js。
 * 構圖照原作：綠色桌面，自己在下（牌攤開）、三家電腦在左上右（牌背），出的牌擺中間朝各家方向，最下面灰色狀態列，傳牌鈕在中間，每手打完跳計分表。 */
(function () {
  'use strict';
  const H = HT, J = window.PGJuice, F = 'Arial,"PingFang TC","Noto Sans TC",sans-serif', TAU = Math.PI * 2;
  const NAME = ['你', '小美', '老王', '阿芬'], SUIT = ['♣', '♦', '♠', '♥'], RK = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'], RED = [0, 1, 0, 1];
  const DIRN = { L: '左邊的小美', R: '右邊的阿芬', A: '對面的老王' }, BTN = { L: '傳給左家', R: '傳給右家', A: '傳給對家' };
  let g, L = {}, sel = [], wait = 0, sheet = false, cursor = 0, flash = null, slide = null, recv = null;
  const P = (c, f, w = 0, s = '#000') => { g.beginPath(); f(); if (c) { g.fillStyle = c; g.fill() } if (w) { g.strokeStyle = s; g.lineWidth = w; g.stroke() } };
  const rr = (c, x, y, w, h, r, o, s) => P(c, () => g.roundRect(x, y, w, h, r), o, s);
  const T = (s, x, y, z, c, al = 'center', wt = 700) => { g.font = `${wt} ${z}px ${F}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y) };
  function pip(u, x, y, z) { T(SUIT[u], x, y, z, RED[u] ? '#d40000' : '#000') }
  // 牌面（自己畫）：白底、左上右下角標、中間大花色；J Q K 畫皇冠小人頭
  function card(c, x, y, w, dim, up) {
    const h = w * 1.4, u = H.suit(c), r = H.rank(c), col = RED[u] ? '#d40000' : '#000'; y -= up ? h * .18 : 0;
    rr('#fff', x, y, w, h, w * .08, 1, '#333'); const z = w * .3;
    T(RK[r], x + w * .17, y + z * .62, r === 8 ? z * .82 : z, col, 'center', 800); pip(u, x + w * .17, y + z * 1.55, z * .85);
    g.save(); g.translate(x + w, y + h); g.rotate(Math.PI); T(RK[r], w * .17, z * .62, r === 8 ? z * .82 : z, col, 'center', 800); pip(u, w * .17, z * 1.55, z * .85); g.restore();
    if (r >= 9 && r <= 11) { rr(RED[u] ? '#ffe4c8' : '#e4ecff', x + w * .3, y + h * .2, w * .4, h * .6, 3, 1, col); const cx = x + w / 2, cy = y + h * .5; P('#ffd23a', () => { g.moveTo(cx - w * .13, cy - h * .08); g.lineTo(cx - w * .13, cy - h * .2); g.lineTo(cx - w * .06, cy - h * .13); g.lineTo(cx, cy - h * .22); g.lineTo(cx + w * .06, cy - h * .13); g.lineTo(cx + w * .13, cy - h * .2); g.lineTo(cx + w * .13, cy - h * .08); g.closePath() }, 1, '#a07000'); P('#ffe0c0', () => g.arc(cx, cy, w * .1, 0, TAU), 1, '#7a4a20'); T(RK[r], cx, cy + h * .16, w * .2, col, 'center', 900) }
    else pip(u, x + w / 2, y + h * .52, w * (r === 12 ? .62 : .48));
    if (dim) rr('rgba(0,40,0,.45)', x, y, w, h, w * .08);
    return h;
  }
  // 牌背（自己畫）：藍底菱格＋紅心
  function back(x, y, w, h) { rr('#fff', x, y, w, h, Math.min(w, h) * .08, 1, '#333'); rr('#1c4aa8', x + 3, y + 3, w - 6, h - 6, Math.min(w, h) * .06); g.save(); g.beginPath(); g.rect(x + 3, y + 3, w - 6, h - 6); g.clip(); g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1; for (let i = -h; i < w + h; i += 7) { g.beginPath(); g.moveTo(x + i, y); g.lineTo(x + i + h, y + h); g.moveTo(x + i + h, y); g.lineTo(x + i, y + h); g.stroke() } g.restore(); T('♥', x + w / 2, y + h / 2, Math.min(w, h) * .4, '#ff7a8a') }
  function layout(W, Hh, safe) {
    const land = W > Hh * 1.2, top = safe + (land ? 8 : 52), sb = 26, hw = Math.min(96, W * (land ? .09 : .2), (Hh - top) * .2), hh = hw * 1.4;
    const step = Math.min(hw * .62, (W - 16 - hw) / 12), bw0 = Math.min(hw * .82, 80) * .72, tw = Math.min(hw * .82, 80, (Hh - sb - hh - 10 - top - bw0 * 1.4 - 24) / 2.45), bw = bw0, bh = bw * 1.4;
    L = { W, H: Hh, top, sb, hw, hh, step, tw, th: tw * 1.4, bw, bh, hy: Hh - sb - hh - 10, cx: W / 2, cy: (top + bh + 18 + Hh - sb - hh - 10) / 2, land };
  }
  const handX = (n, i) => L.cx - (L.hw + L.step * (n - 1)) / 2 + i * L.step;
  function seatPos(p) { // 桌上出牌的位置：朝向出牌的人
    const o = L.tw * .62, v = L.th * .36; return [[L.cx - L.tw / 2, L.cy - L.th / 2 + v], [L.cx - L.tw / 2 - o, L.cy - L.th / 2], [L.cx - L.tw / 2, L.cy - L.th / 2 - v], [L.cx - L.tw / 2 + o, L.cy - L.th / 2]][p] }
  function opp(s, p) { const n = s.hands[p].length, w = L.bw, h = L.bh;
    if (p === 2) { const st = Math.min(w * .32, 18), x0 = L.cx - (w + st * (n - 1)) / 2; for (let i = 0; i < n; i++) back(x0 + i * st, L.top, w, h); nameTag(s, p, L.cx, L.top + h + 11) }
    else { const st = Math.min(h * .2, (L.hy - L.top - h * 1.6) / 13), x = p === 1 ? 8 : L.W - 8 - h, y0 = L.cy - (w + st * (n - 1)) / 2; for (let i = 0; i < n; i++) back(x, y0 + i * st, h, w); nameTag(s, p, x + h / 2, y0 - 13) } }
  function nameTag(s, p, x, y) { const turn = s.phase === 'play' && s.turn === p && s.done < 0; T(`${NAME[p]}  ${s.scores[p]}`, x, y, 14, turn ? '#ffef5a' : '#eaffea', 'center', 800) }
  function btn(label, on) { const w = Math.min(180, L.W * .5), h = 42, x = L.cx - w / 2, y = L.cy - h / 2; L.btn = on ? [x, y, w, h] : null; rr(on ? '#ece9d8' : '#b8b8a8', x, y, w, h, 4, 2, on ? '#333' : '#777'); T(label, L.cx, y + h / 2, 17, on ? '#000' : '#666', 'center', 800) }
  function status(s) { let t = '';
    if (sheet) t = '計分表'; else if (s.phase === 'pass') t = sel.length < 3 ? `選三張要傳給${DIRN[s.dir]}的牌（還差 ${3 - sel.length} 張）` : '按中間的按鈕傳牌';
    else if (s.phase === 'play') { if (s.done >= 0) t = `${NAME[s.done]}吃下這一墩`; else if (s.turn === 0) { const Lg = H.legal(s, 0); if (s.first && !s.trick.length) t = '你有梅花 2，請先出'; else if (s.trick.length && H.suit(Lg[0]) === H.suit(s.trick[0].c)) t = `要跟花色：出${['梅花', '方塊', '黑桃', '紅心'][H.suit(s.trick[0].c)]}`; else if (!s.trick.length && !s.broken && Lg.every(c => H.suit(c) !== 3) && s.hands[0].some(c => H.suit(c) === 3)) t = '紅心還沒破，不能先出紅心'; else t = '輪到你出牌' } else t = `等${NAME[s.turn]}出牌…` }
    rr('#ece9d8', 0, L.H - L.sb, L.W, L.sb, 0); g.fillStyle = '#999'; g.fillRect(0, L.H - L.sb, L.W, 1); T(t, 10, L.H - L.sb / 2, 13, '#000', 'left', 600);
  }
  function drawSheet(s) { const n = s.hist.length, rows = Math.min(n, 12), w = Math.min(L.W - 20, 420), rh = 22, h = 74 + rows * rh + 56, x = L.cx - w / 2, y = Math.max(L.top, (L.H - h) / 2 - 10);
    rr('#ece9d8', x, y, w, h, 4, 2, '#0a246a'); rr('#0a246a', x, y, w, 26, [4, 4, 0, 0]); const pl = s.scores.map((_, p) => H.place(s, p)), lead = pl.map(q => q === 1);
    T('計分表' + (s.phase === 'over' ? '　─　遊戲結束' : `　─　你第 ${pl[0]} 名`), x + 10, y + 13, 14, '#fff', 'left', 800);
    const cw = (w - 20) / 4; for (let p = 0; p < 4; p++) T(NAME[p], x + 10 + cw * (p + .5), y + 42, 14, lead[p] ? '#0030c0' : '#000', 'center', 800);
    for (let i = 0; i < rows; i++) { const hst = s.hist[n - rows + i], yy = y + 64 + i * rh, last = i === rows - 1; for (let p = 0; p < 4; p++) { const xx = x + 10 + cw * (p + .5); T(String(hst.tot[p]), xx, yy, 15, last ? (lead[p] ? '#0030c0' : '#000') : '#777', 'center', last ? 800 : 500); if (!last) { g.fillStyle = '#777'; g.fillRect(xx - 12, yy, 24, 1.2) } if (hst.moon === p) T('全收', xx + 26, yy, 10, '#d40000') } }
    const bw = 110, bx = L.cx - bw / 2, by = y + h - 46; L.ok = [bx, by, bw, 36]; rr('#fff', bx, by, bw, 36, 4, 2, '#333'); T('確定', L.cx, by + 18, 16, '#000', 'center', 800) }
  function draw(q, W, Hh, s, t, safe) {
    g = q; layout(W, Hh, safe); g.fillStyle = '#078a2a'; g.fillRect(0, 0, W, Hh); g.fillStyle = 'rgba(0,0,0,.06)'; for (let i = 0; i < 60; i++) g.fillRect((i * 97) % W, (i * 53) % Hh, 2, 2);
    const d = s || demo; L.btn = null; L.ok = null;
    for (const p of [1, 2, 3]) opp(d, p);
    // 桌上的牌
    d.trick.forEach(tk => { let [x, y] = seatPos(tk.p); if (slide) { const k = Math.min(1, slide.t / .35), [tx, ty] = slide.to; x += (tx - x) * k; y += (ty - y) * k } card(tk.c, x, y, L.tw) });
    // 自己的手牌
    const h = d.hands[0], Lg = s && d.phase === 'play' && d.turn === 0 && d.done < 0 && !sheet ? H.legal(d, 0) : null;
    h.forEach((c, i) => { const dim = s && d.phase === 'play' && !sheet && (!Lg || !Lg.includes(c)), up = d.phase === 'pass' ? sel.includes(c) : (recv && recv.c.includes(c)); card(c, handX(h.length, i), L.hy, L.hw, dim && Lg, up); if (s && cursor === i && kb) rr(null, handX(h.length, i), L.hy - (up ? L.hh * .18 : 0), L.hw, L.hh, 6, 3, '#ffef5a') });
    if (L.land && handX(13, 0) > 70) nameTag(d, 0, handX(13, 0) / 2, L.hy + L.hh / 2); else nameTag(d, 0, L.cx, L.hy - L.hh * .18 - 12);
    if (s && d.phase === 'pass' && !sheet) btn(BTN[d.dir], sel.length === 3);
    if (s && recv && d.phase === 'play') T('收到的三張已經翹起來', L.cx, L.cy, 14, '#fff', 'center', 700);
    if (flash) { g.globalAlpha = Math.min(1, flash.t * 2); T(flash.s, L.cx, L.cy - L.th * .9, 22, '#ffef5a', 'center', 900); g.globalAlpha = 1 }
    if (s) status(d); if (s && sheet) drawSheet(d);
  }
  let kb = false; const demo = H.newGame({ seed: 4 });
  const tn = (...a) => J.tone(...a);
  function afterPlay(s) { tn(520, .04, 'triangle', .05); if (s.done >= 0) { wait = .9; const tp = s.trick.reduce((a, t) => a + H.pts(t.c), 0); if (tp) { tn(220, .2, 'sawtooth', .06); if (s.done === 0) J.buzz(20) } } else wait = .45 }
  function step(s) {
    if (s.phase === 'pass') return;
    if (s.phase === 'hand' || s.phase === 'over') { if (!sheet) { sheet = true; const hst = s.hist[s.hist.length - 1]; if (hst.moon >= 0) { flash = { s: `${NAME[hst.moon]}全收了！其他人各加 26 分`, t: 2.4 }; J.sfx(hst.moon === 0 ? 'win' : 'bad') } else J.sfx('good') } return }
    if (s.done >= 0) { if (!slide) { const p = s.done, to = [[L.cx - L.tw / 2, L.H], [-L.tw, L.cy], [L.cx - L.tw / 2, -L.th], [L.W, L.cy]][p]; slide = { t: 0, to } } return }
    if (s.turn !== 0) { const c = H.aiPlay(s, s.turn); H.play(s, s.turn, c); recv = null; afterPlay(s) }
  }
  function choose(s, c) { if (sheet) return;
    if (s.phase === 'pass') { const i = sel.indexOf(c); if (i >= 0) sel.splice(i, 1); else if (sel.length < 3) sel.push(c); tn(700, .03, 'square', .03); return }
    if (s.phase === 'play' && s.turn === 0 && s.done < 0 && wait <= 0) { if (H.play(s, 0, c)) { recv = null; afterPlay(s) } else tn(150, .1, 'square', .05) } }
  function doPass(s) { if (sel.length !== 3) return; const picks = [sel.slice(), H.aiPass(s, 1), H.aiPass(s, 2), H.aiPass(s, 3)]; if (H.pass(s, picks)) { recv = { c: s.got[0].slice() }; sel = []; wait = .8; J.sfx('good') } }
  function okSheet(s) { sheet = false; flash = null; if (s.phase === 'over') { sheet = false; A.end(.6); return } /* 晚一點結算，免得同一下點到結算畫面的按鈕 */ H.next(s); sel = []; recv = null; wait = .5; cursor = 0 }
  const A = PGArcade({ id: 'hearts',
    start() { sel = []; sheet = false; flash = null; slide = null; recv = null; wait = .3; cursor = 0; return H.newGame({ seed: Math.random() * 1e9 | 0 }) },
    tick(dt, s) { if (flash && (flash.t -= dt) <= 0) flash = null;
      if (slide) { slide.t += dt; if (slide.t > .4) { slide = null; H.collect(s); wait = .35 } return }
      if (wait > 0) { wait -= dt; return } step(s) },
    draw,
    down(x, y) { const s = A.S, In = b => b && x >= b[0] && x <= b[0] + b[2] && y >= b[1] && y <= b[1] + b[3]; kb = false;
      if (sheet) { if (In(L.ok)) okSheet(s); return } if (In(L.btn)) { doPass(s); return }
      const h = s.hands[0]; for (let i = h.length - 1; i >= 0; i--) { const hx = handX(h.length, i), up = s.phase === 'pass' && sel.includes(h[i]) ? L.hh * .18 : 0; if (x >= hx && x <= hx + L.hw && y >= L.hy - up - 6 && y <= L.hy + L.hh) { choose(s, h[i]); return } } },
    key(c, d) { if (!d) return; const s = A.S, h = s.hands[0]; kb = true;
      if (sheet) { if (c === 'Space' || c === 'Enter') okSheet(s); return }
      if (c === 'ArrowLeft') cursor = Math.max(0, cursor - 1); else if (c === 'ArrowRight') cursor = Math.min(h.length - 1, cursor + 1);
      else if (c === 'Space' && h[cursor] != null) { choose(s, h[cursor]); cursor = Math.min(cursor, s.hands[0].length - 1) } else if (c === 'Enter') doPass(s) },
    over(s) { const pl = H.place(s, 0), v = H.rankScore(s), [b, nw] = PGArcade.best('hearts', v); return { t: pl === 1 ? '你贏了！' : `第 ${pl} 名`, d: v.toLocaleString() + ' 分', p: `你 ${s.scores[0]} 分・打了 ${s.hist.length} 手・` + (nw ? '個人新紀錄' : '個人最佳 ' + b.toLocaleString()), score: v, submit: (x, e) => PGBoard.submit('hearts', x, e) } } });
  window.__ht = { L: () => L, handX, sel: () => sel };
  window.__icon = (c, m) => { g = c; g.fillStyle = '#078a2a'; g.fillRect(0, 0, 512, 512); const k = m ? .78 : 1; g.save(); g.translate(256, 256); g.scale(k, k); g.translate(-256, -256); g.save(); g.translate(150, 120); g.rotate(-.18); card(H.QS, 0, 0, 170); g.restore(); g.save(); g.translate(210, 110); g.rotate(.14); card(3 * 13 + 12, 0, 0, 170); g.restore(); g.restore() };
})();
