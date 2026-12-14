// 檳榔攤包葉：畫面與操作
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const ls = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) { } } };
  let S = null, sel = new Set(), last = 0, raf = 0, logN = 0, busyMax = 1;

  $('#acts1').innerHTML = BT.NS.map(n => `<button class="ab" data-n="${n}">${n}<small>顆</small></button>`).join('');
  $('#acts1').onpointerdown = e => { const b = e.target.closest('.ab'); if (b && S) doAct('take', +b.dataset.n) };
  $('#acts').onpointerdown = e => { const b = e.target.closest('.ab'); if (b && S) doAct(b.dataset.s) };
  $('#line').onpointerdown = e => { const b = e.target.closest('.cu'); if (!b || !S) return; const i = BT.seat(S, +b.dataset.i); if (i < 0) toast('砧板滿了，先出貨'); else { sel.clear(); sel.add(i); beep(660, .06) } draw() };
  $('#boards').onpointerdown = e => {
    if (!S) return;
    const sv = e.target.closest('.sv'); if (sv) { serve(+sv.dataset.i); return }
    const b = e.target.closest('.bd'); if (!b || b.classList.contains('free')) return;
    const i = +b.dataset.i; sel.has(i) ? sel.delete(i) : sel.add(i); draw();
  };
  $('#start').onclick = () => start(false); $('#startDaily').onclick = () => start(true); $('#again').onclick = () => start(lastDaily);
  $('#back').onclick = () => { $('#end').hidden = true; $('#game').hidden = true; $('#title').hidden = false; $('.home').hidden = false; showBest() };
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('betel') };

  let tt = 0;
  function toast(t, ms) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), ms || 1200) }
  function beep(f, d) { try { const A = beep.a || (beep.a = new (window.AudioContext || window.webkitAudioContext)()); const o = A.createOscillator(), g = A.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.07, A.currentTime); g.gain.exponentialRampToValueAtTime(.001, A.currentTime + d); o.connect(g).connect(A.destination); o.start(); o.stop(A.currentTime + d) } catch (e) { } }
  function vib(n) { try { navigator.vibrate && navigator.vibrate(n) } catch (e) { } }

  function doAct(step, n) {
    const idx = [...sel].filter(i => S.boards[i]);
    if (step === 'trash') { if (!idx.length) return toast('先選砧板'); idx.forEach(i => { const b = S.boards[i]; b.n = 0; b.lime = null; b.wrap = false }); toast('倒掉重來'); draw(); return }
    const err = BT.act(S, step, idx, n);
    if (err) { toast(err); vib(30); return }
    busyMax = S.busy; beep(step === 'wrap' ? 520 : 420, .05); draw();
  }
  function serve(i) {
    const r = BT.serve(S, i); if (!r) return;
    if (r.err) { toast(r.err); return }
    sel.delete(i);
    if (r.ok) { toast('+$' + r.pts); beep(880, .1) } else { vib(120); beep(180, .25) }
    busyMax = S.busy; draw();
  }

  let lastDaily = false;
  function start(daily) {
    lastDaily = !!daily; S = BT.newGame(daily ? BT.twDate() : 'r' + ((Math.random() * 4e9) >>> 0)); S.daily = !!daily; sel.clear(); logN = 0;
    $('#title').hidden = true; $('.home').hidden = true; $('#end').hidden = true; $('#game').hidden = false;
    last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); draw();
  }
  let seenNew = new Set();
  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const n0 = S.line.length + S.boards.filter(Boolean).length;
    const over = BT.tick(S, dt);
    while (logN < S.log.length) toast(S.log[logN++], 1600);
    for (const c of S.line) if (c.reg && !c.code && !seenNew.has(c.reg + c.at)) { seenNew.add(c.reg + c.at); toast(`熟客 ${c.reg}：記住我的「老樣子」＝${BT.desc(c)}`, 2600) }
    for (const i of [...sel]) if (!S.boards[i]) sel.delete(i);
    if (over) return end();
    draw();
    raf = requestAnimationFrame(loop);
  }
  const pc = c => Math.max(0, c.left / c.patience) * 100 + '%';
  const pcol = c => c.left / c.patience < .3 ? '#e04040' : c.left / c.patience < .6 ? '#e0b030' : '#3fbf5f';
  function tick(c) { return c.code ? `<b>${c.who}</b><div class="od">「老樣子」</div>` : `<b>${c.who}</b><div class="od">${BT.desc(c)}</div>` }
  function draw() {
    const left = Math.max(0, BT.GAME_SEC - S.t);
    $('#time').textContent = Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0');
    $('#score').textContent = '$' + S.score;
    $('#wk').style.width = (S.busy > 0 ? S.busy / busyMax * 100 : 0) + '%';
    $('#line').innerHTML = S.line.length ? S.line.map((c, i) => `<button class="cu${c.reg ? ' reg' : ''}" data-i="${i}">${c.reg && !c.code ? '<span class="new">熟客</span>' : ''}${tick(c)}<div style="color:#777">${c.code ? '' : c.say}</div><i class="pb" style="width:${pc(c)};background:${pcol(c)}"></i></button>`).join('') : '<span class="empty">目前沒人，等等…</span>';
    $('#boards').innerHTML = S.boards.map((b, i) => {
      if (!b) return `<div class="bd free" data-i="${i}">空砧板</div>`;
      const cls = b.wrap ? 'leaf' : b.lime || '';
      const st = [b.n ? b.n + ' 顆' : '還沒拿', b.lime ? BT.LIME[b.lime] : '', b.wrap ? '包葉' : ''].filter(Boolean).join('・');
      return `<div class="bd${sel.has(i) ? ' sel' : ''}" data-i="${i}"><div class="tk${b.c.code ? ' code' : ''}">${tick(b.c)}</div><div class="nuts">${('<i class="nut ' + cls + '"></i>').repeat(b.n)}</div><div class="st">${st}</div><button class="sv" data-i="${i}" ${b.n ? '' : 'disabled'}>出貨</button><i class="pb" style="width:${pc(b.c)};background:${pcol(b.c)}"></i></div>`;
    }).join('');
  }
  function end() {
    cancelAnimationFrame(raf);
    const sc = S.score;
    $('#endScore').textContent = '$' + sc;
    $('#endStat').textContent = `出了 ${S.served} 盒（${S.pieces} 顆）・熟客暗號對 ${S.codes} 次・包錯 ${S.wrong}・跑掉 ${S.gone}。老闆今晚一顆都沒吃，牙齒保住了。`;
    const key = 'bt.best'; let b = {}; try { b = JSON.parse(ls.get(key) || '{}') } catch (e) { }
    if (S.daily && (b.day !== S.day || sc > b.s)) ls.set(key, JSON.stringify({ day: S.day, s: sc }));
    $('#board').innerHTML = ''; $('#end').hidden = false;
    if (window.PGBoard) try { { const v = BT.validScore(sc) ? sc : null; if (S.daily) PGBoard.submitDaily('betel', v, $('#board')); else PGBoard.submit('betel', v, $('#board')) } } catch (e) { }
    window.__bt = { score: sc, served: S.served };
    S = null;
  }
  function showBest() {
    let b = {}; try { b = JSON.parse(ls.get('bt.best') || '{}') } catch (e) { }
    $('#best').textContent = b.day === BT.twDate() ? `今晚最佳 $${b.s}` : '';
  }
  showBest();
  window.__btS = () => S;
})();
