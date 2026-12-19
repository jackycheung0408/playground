// 電路連線：畫面、點格旋轉、進度、每日一題、排行榜
(function () {
  'use strict';
  const $ = s => document.querySelector(s), cv = $('#cv'), cx = cv.getContext('2d');
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d } catch (e) { return d } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } };
  let prog = load('cc.prog', { best: {}, open: 1 }), dd = load('cc.daily', {});
  let L, cur, E, n = 0, done = false, cs = 60, anim = {}, t0 = 0;
  const J = window.PGJuice || { sfx() { }, pop() { }, shake() { }, float() { }, buzz() { }, muteButton() { return document.createElement('span') } };
  document.body.append(J.muteButton());
  let combo = 0, lastPic = null;
  const RED = '#ff5a4f', BLUE = '#4fa3ff', DIM = '#59607a', BOTH = '#ffd23f';

  function title() {
    $('#title').hidden = false; $('#game').hidden = true; $('a.home').hidden = false; $('#msg').hidden = true; RUN = null; clearInterval(runTick);
    const rb = load('cc.runBest', 0); $('#rbest').textContent = rb ? '最佳：' + rb + ' 題（越來越難，跳過扣 20 秒）' : '時間內點亮幾題＝分數，越來越難；跳過扣 20 秒';
    const g = $('#lvls'); g.innerHTML = '';
    for (let i = 0; i < CC.N; i++) {
      const b = document.createElement('button'), r = prog.best[i]; b.className = 'lv' + (r ? ' done' : ''); b.disabled = i >= prog.open;
      b.innerHTML = (i + 1) + '<small>' + (r ? '★'.repeat(r.st) + '☆'.repeat(3 - r.st) : '&nbsp;') + '</small>';
      b.onclick = () => start(i); g.appendChild(b);
    }
    $('#dbest').textContent = dd.day === CC.twDate() ? `今日最佳 ${dd.n} 步` : '今天還沒挑戰';
  }
  $('#dailyBtn').onclick = () => start('d');
  // 限時連解：5 分鐘，題數＝分數（主榜 circuit）
  const RUN_SEC = 300, SKIP_SEC = 20; let RUN = null, runTick = null;
  const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  function startRun() { combo = 0; RUN = { k: 0, left: RUN_SEC, seed: String(Date.now()), skips: 0, done: false }; clearInterval(runTick);
    runTick = setInterval(() => { if (!RUN || RUN.done || document.hidden) return; RUN.left--; if (cur === 'r') hud(); if (RUN.left <= 0) endRun() }, 1000); start('r') }
  function skip() { if (!RUN || RUN.done || done) return; RUN.left -= SKIP_SEC; RUN.skips++; if (RUN.left <= 0) return endRun(); start('r') }
  function endRun() { if (!RUN || RUN.done) return; RUN.done = true; done = true; RUN.left = Math.max(0, RUN.left); clearInterval(runTick);
    const k = RUN.k, rb = load('cc.runBest', 0), nb = k > rb; if (nb) save('cc.runBest', k);
    $('#mst').textContent = k + ' 題'; $('#board').innerHTML = ''; $('#mt').textContent = '時間到！'; J.sfx(k ? 'win' : 'bad');
    $('#mp').textContent = `${nb ? '新紀錄！' : '最佳 ' + rb + ' 題'}・跳過 ${RUN.skips} 題・完美連擊 ${RUN.maxC || 0}`;
    if (window.PGBoard) PGBoard.pics.circuit = lastPic ? () => card(lastPic, k + ' 題', '限時連解 5 分鐘') : undefined; $('#mnext').textContent = '回首頁'; $('#mretry').textContent = '再來一局';
    $('#msg').hidden = false;
    if (window.PGBoard) try { PGBoard.submit('circuit', k > 0 ? k : null, $('#board')) } catch (e) { } }
  $('#runBtn').onclick = startRun; $('#skip').onclick = skip;
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('circuit') };
  $('#back').onclick = () => { if (cur === 'r' && RUN && !RUN.done) { if (confirm('結束這局限時連解？（以目前題數結算）')) endRun() } else title() };
  $('#reset').onclick = () => { if (cur === 'r') { if (!RUN || RUN.done) return; L = CC.clone(runL); n = 0; done = false; anim = {}; E = CC.evaluate(L); hud() } else start(cur) };
  $('#mretry').onclick = () => { if (cur === 'r') startRun(); else start(cur) };
  $('#mnext').onclick = () => { if (cur === 'r' || cur === 'd' || cur + 1 >= CC.N) title(); else start(cur + 1) };

  let runL = null;
  function start(which) {
    if (which === 'r') runL = CC.runLevel(RUN.k, RUN.seed + 's' + RUN.skips);
    cur = which; L = CC.clone(which === 'r' ? runL : which === 'd' ? CC.daily(CC.twDate()) : CC.level(which));
    n = 0; done = false; anim = {}; $('#msg').hidden = true; $('#title').hidden = true; $('#game').hidden = false; $('a.home').hidden = true;
    $('#skip').hidden = which !== 'r'; $('#back').textContent = which === 'r' ? '結束' : '選關';
    $('#mretry').textContent = '再玩一次';
    $('#lname').textContent = which === 'r' ? '連解第 ' + (RUN.k + 1) + ' 題' : which === 'd' ? '今日一題 ' + CC.twDate().slice(5) : '第 ' + (which + 1) + ' 關';
    E = CC.evaluate(L); fit(); hud();
    if (which === 'r') return tip(RUN.k ? '' : '時間內點亮越多題越好');
    tip(which === 'd' ? '步數越少排名越前面' : CC.tip(which));
  }
  function hud() { $('#lstat').textContent = cur === 'r' && RUN ? `${mmss(Math.max(0, RUN.left))}・已解 ${RUN.k}` : `${n} 步・三星 ≤${L.par}`; $('#lit').textContent = `燈 ${E.ok}/${E.bulbs.length}` + (E.short ? '　短路！' : '') }
  let tipT; function tip(s) { const t = $('#tip'); if (!s) { t.style.opacity = 0; return } t.textContent = s; t.style.opacity = 1; clearTimeout(tipT); tipT = setTimeout(() => t.style.opacity = 0, 4200) }

  function fit() {
    const r = $('#wrap').getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1);
    cs = Math.floor(Math.min((r.width - 4) / L.w, (r.height - 4) / L.h, 84));
    cv.style.width = cs * L.w + 'px'; cv.style.height = cs * L.h + 'px';
    cv.width = cs * L.w * dpr; cv.height = cs * L.h * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  addEventListener('resize', () => { if (L && !$('#game').hidden) fit() });

  cv.addEventListener('pointerdown', e => {
    if (done) return; const b = cv.getBoundingClientRect();
    const x = Math.floor((e.clientX - b.left) / cs), y = Math.floor((e.clientY - b.top) / cs);
    if (x < 0 || y < 0 || x >= L.w || y >= L.h) return;
    const i = y * L.w + x, t = L.cells[i];
    if (!CC.canRot(t)) { if (t.t === 'g') tip({ NOT: 'NOT：輸入沒電才輸出', AND: 'AND：兩邊都有電才輸出', OR: 'OR：任一邊有電就輸出' }[t.op]); return }
    t.m = CC.rot(t.m); n++; anim[i] = performance.now();
    const ok0 = E.ok, sh0 = E.short; E = CC.evaluate(L); hud();
    if (E.short && !sh0) { J.sfx('bad'); J.shake(cv) } else if (E.ok > ok0) { J.sfx('good'); J.pop($('#lit')) } else J.sfx('tap');
    if (E.win) win();
  });

  function win() {
    done = true; t0 = performance.now(); lastPic = snap(); J.sfx('win');
    if (cur === 'r') { if (!RUN || RUN.done) return; RUN.k++;
      if (n <= L.par) { combo++; RUN.maxC = Math.max(RUN.maxC || 0, combo); RUN.left += 10; J.sfx('coin'); J.float($('#lstat'), combo > 1 ? `完美 ×${combo}　+10 秒` : '完美 +10 秒', '#7dffb0') } else { combo = 0; J.float($('#lstat'), '+1 題') }
      hud(); return setTimeout(() => { if (!RUN || RUN.done) return; if (RUN.left <= 0) endRun(); else start('r') }, 450) }
    setTimeout(() => {
      const st = CC.stars(L.par, n);
      $('#mst').textContent = '★'.repeat(st) + '☆'.repeat(3 - st); J.pop($('#mst'));
      $('#board').innerHTML = '';
      if (cur === 'd') {
        const day = CC.twDate(); if (dd.day !== day || n < dd.n) { dd = { day, n }; save('cc.daily', dd) }
        $('#mt').textContent = '全部點亮！'; $('#mp').textContent = `今日一題 ${n} 步（標準 ${L.par}）`; $('#mnext').textContent = '回首頁';
        if (window.PGBoard) PGBoard.pics.circuit = () => card(lastPic, n + ' 步', '今日一題 ' + CC.twDate().slice(5));
        if (window.PGBoard) try { PGBoard.submitDaily('circuit', CC.validScore(n) ? n : null, $('#board')) } catch (e) { }
      } else {
        const b = prog.best[cur]; if (!b || st > b.st || (st === b.st && n < b.n)) prog.best[cur] = { st, n };
        prog.open = Math.max(prog.open, Math.min(CC.N, cur + 2)); save('cc.prog', prog);
        $('#mt').textContent = cur + 1 >= CC.N ? '全部破關！' : '通電了！'; $('#mp').textContent = `${n} 步（三星 ≤${L.par}）`;
        $('#mnext').textContent = cur + 1 >= CC.N ? '回首頁' : '下一關';
      }
      $('#msg').hidden = false;
    }, 700);
  }

  // ---------- 繪圖 ----------
  const colOf = c => c === 1 ? RED : c === 2 ? BLUE : c === 3 ? BOTH : DIM;
  const WO = '#0c0e16', SC = {};
  // 8×8 像素圖：'.'＝透明；快取後不平滑放大
  function spr(key, rows, pal) { if (SC[key]) return SC[key]; const c = document.createElement('canvas'); c.width = c.height = 8; const o = c.getContext('2d'); rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { o.fillStyle = pal[ch]; o.fillRect(x, y, 1, 1) } })); return SC[key] = c }
  function arms(m, c, wd, outline) {
    cx.lineCap = 'butt';
    for (const [col, w] of outline === false ? [[c, wd]] : [[WO, wd + 6], [c, wd]]) {
      cx.strokeStyle = col; cx.lineWidth = w; cx.beginPath();
      for (let s = 0; s < 4; s++) if (m & CC.BIT[s]) { cx.moveTo(0, 0); cx.lineTo(CC.DX[s] * cs / 2, CC.DY[s] * cs / 2) }
      cx.stroke(); cx.fillStyle = col; cx.fillRect(-w / 2, -w / 2, w, w);
    }
  }
  function draw(now, once) {
    if (!once) requestAnimationFrame(draw);
    if (!L || $('#game').hidden) return;
    cx.imageSmoothingEnabled = false;
    cx.clearRect(0, 0, cs * L.w, cs * L.h);
    const blink = Math.sin(now / 90) > 0, wd = Math.max(6, Math.round(cs * .17 / 3) * 3);
    for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
      const i = y * L.w + x, t = L.cells[i];
      cx.save(); cx.translate(x * cs + cs / 2, y * cs + cs / 2);
      cx.fillStyle = (x + y) & 1 ? '#232838' : '#272d3f'; cx.fillRect(-cs / 2, -cs / 2, cs, cs);
      if (CC.canRot(t)) { cx.fillStyle = '#2d3448'; cx.fillRect(-cs / 2 + 3, -cs / 2 + 3, cs - 6, 3); cx.fillRect(-cs / 2 + 3, -cs / 2 + 3, 3, cs - 6); cx.fillStyle = '#1b1f2c'; cx.fillRect(-cs / 2 + 3, cs / 2 - 6, cs - 6, 3); cx.fillRect(cs / 2 - 6, -cs / 2 + 3, 3, cs - 6) }
      const a = anim[i] != null ? Math.max(0, 1 - (now - anim[i]) / 120) : 0;
      if (a) cx.rotate(-Math.round(a * 2) * Math.PI / 4);
      let c = E.C(i * 4); const col = c === 3 ? (blink ? BOTH : '#ff3b2f') : colOf(c);
      const S = (img, f) => cx.drawImage(img, Math.round(-cs * f / 2), Math.round(-cs * f / 2), Math.round(cs * f), Math.round(cs * f));
      if (t.t === 'w') {
        arms(t.m, col, wd);
        if (c) { cx.save(); cx.setLineDash([wd * .6, wd * 1.2]); cx.lineDashOffset = -Math.floor(now / 60) * 2; cx.strokeStyle = '#fff'; cx.lineWidth = Math.max(3, Math.round(wd / 3 / 3) * 3); cx.beginPath(); for (let s = 0; s < 4; s++) if (t.m & CC.BIT[s]) { cx.moveTo(CC.DX[s] * cs / 2, CC.DY[s] * cs / 2); cx.lineTo(0, 0) } cx.stroke(); cx.restore() }
      } else if (t.t === 'x') {
        const c0 = colOf(E.C(i * 4)), c1 = colOf(E.C(i * 4 + 1));
        arms(5, c0, wd);
        cx.fillStyle = '#232838'; cx.fillRect(-cs / 2, -wd / 2 - 3, cs * .3, wd + 6); cx.fillRect(cs * .2, -wd / 2 - 3, cs * .3, wd + 6);
        const br = () => { cx.beginPath(); cx.moveTo(-cs / 2, 0); cx.lineTo(-cs * .22, 0); cx.lineTo(-cs * .22, -cs * .2); cx.lineTo(cs * .22, -cs * .2); cx.lineTo(cs * .22, 0); cx.lineTo(cs / 2, 0); cx.stroke() };
        cx.lineCap = 'butt'; cx.lineJoin = 'miter'; cx.strokeStyle = WO; cx.lineWidth = wd + 6; br(); cx.strokeStyle = c1; cx.lineWidth = wd; br();
      } else if (t.t === 's') {
        const k = t.c === 'R' ? RED : BLUE;
        arms(t.m, k, wd);
        S(spr('s' + k, ['kkkkkkkk', 'kCCCwwCk', 'kCCwwCCk', 'kCwwwwCk', 'kCCCwwCk', 'kCCwwCCk', 'kCwwCCCk', 'kkkkkkkk'], { k: '#0c0e16', C: k, w: '#fff' }), .7);
      } else if (t.t === 'b') {
        const k = t.c === 'R' ? RED : BLUE, b = E.bulbs.find(q => q.i === i), lit = b && b.st === 'ok';
        arms(t.m, col, wd);
        const body = lit ? k : b && b.st !== 'off' ? (blink ? '#ff3b2f' : '#3a3f52') : '#2e3344';
        if (lit) { cx.fillStyle = k + '55'; cx.fillRect(-cs * .46, -cs * .46, cs * .92, cs * .92) }
        S(spr('b' + k + body + lit, ['..kkkk..', '.kBBBBk.', 'kBBhhBBk', 'kBBhBBBk', 'kBBBBBBk', 'kBBBBBBk', '.kBBBBk.', '..kkkk..'], { k, B: body, h: lit ? '#fff' : body }), .72);
        cx.fillStyle = WO; cx.fillRect(-wd / 2, cs * .26, wd, 3);
      } else if (t.t === 'g') {
        const on = E.on[E.gates.indexOf(i)], k = t.c === 'R' ? RED : BLUE;
        for (const s of t.ins) { arms(CC.BIT[s], colOf(E.C(i * 4 + s)), wd * .8) }
        arms(CC.BIT[t.out], on ? k : DIM, wd);
        const q = Math.round(cs * .34);
        cx.fillStyle = on ? k : '#8a8f9f'; cx.fillRect(-q - 3, -q - 3, q * 2 + 6, q * 2 + 6); cx.fillStyle = '#e8e4d6'; cx.fillRect(-q + 1, -q + 1, q * 2 - 2, q * 2 - 2);
        cx.fillStyle = '#20232e'; cx.font = `900 ${cs * (t.op === 'AND' ? .22 : .25)}px system-ui`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(t.op, 0, -cs * .04);
        const ox = CC.DX[t.out] * cs * .34, oy = CC.DY[t.out] * cs * .34, d = Math.round(cs * .1);
        cx.fillStyle = k; cx.fillRect(ox - d, oy - d, d * 2, d * 2);
        cx.fillStyle = '#20232e'; cx.fillRect(-2, cs * .2 - 2, 4, 4);
      }
      cx.restore();
    }
  }
  function snap() { draw(performance.now(), true); const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); return c }
  function card(img, big, sub) {
    const W = 540, gw = W - 60, gh = Math.round(img.height * gw / img.width), H = gh + 210, o = document.createElement('canvas'); o.width = W; o.height = H;
    const x = o.getContext('2d'); x.fillStyle = '#1b1f2c'; x.fillRect(0, 0, W, H);
    x.textAlign = 'center'; x.fillStyle = '#ffe08a'; x.font = '900 36px system-ui,sans-serif'; x.fillText('電路連線', W / 2, 54);
    x.fillStyle = '#c8cede'; x.font = '600 18px system-ui,sans-serif'; x.fillText(sub, W / 2, 86);
    x.fillStyle = '#0c0e16'; x.fillRect(27, 105, gw + 6, gh + 6); x.drawImage(img, 30, 108, gw, gh);
    x.fillStyle = '#ffd166'; x.font = '900 44px system-ui,sans-serif'; x.fillText(big, W / 2, gh + 166);
    x.fillStyle = '#8a93ad'; x.font = '600 15px system-ui,sans-serif'; x.fillText('playgroundtw.com/circuit', W / 2, H - 14);
    return o;
  }
  requestAnimationFrame(draw);
  window.__cc = { card, get lastPic() { return lastPic }, start, startRun, endRun, skip, get RUN() { return RUN }, get L() { return L } };
  title();
})();
