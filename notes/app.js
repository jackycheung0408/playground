// 補習班抄筆記：畫面與流程
(function () {
  'use strict';
  const $ = s => document.querySelector(s), NT = window.NT;
  const ls = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) { } } };
  const J = window.PGJuice || { sfx() { }, pop() { }, shake() { }, float() { }, buzz() { } };
  const SAY = ['這邊抄起來！', '我要擦囉～', '考試會考喔', '不要只拍照', '後面的跟上', '下一題了', '抄快一點'];
  let G = null, raf = 0;
  function show(id) { for (const s of ['title', 'game', 'end']) $('#' + s).hidden = s !== id }
  function bestText() { const d = NT.twDate(Date.now()), b = JSON.parse(ls.get('nt.best') || '{}'); $('#best').textContent = b.d === d ? '今日最佳 ' + b.s + ' 分' : '' }
  function start(daily) {
    const today = NT.twDate(Date.now()), seed = daily ? NT.hash('notes' + today) : (Math.random() * 4e9) >>> 0;
    G = { daily, r: NT.rng(seed ^ 0x9e37), order: NT.lesson(seed), k: 0, score: 0, t0: performance.now(), done: 0, miss: 0, wrong: 0, combo: 0, best: 0, log: [], lastSec: 99 };
    combo();
    $('#note').innerHTML = ''; show('game'); nextLine(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
  }
  function nextLine() {
    const idx = G.order[G.k % G.order.length], parts = NT.chunks(NT.BOARD[idx]);
    G.log.push({ text: parts.join(''), ok: 0 });
    G.line = { idx, parts, pos: 0, stay: NT.stay(idx, G.k), t: performance.now(), erasing: 0 };
    $('#k').textContent = G.k + 1;
    $('#chalk').innerHTML = ''; $('#chalk').style.opacity = 1;
    parts.forEach(p => { const s = document.createElement('span'); s.textContent = p; $('#chalk').append(s) });
    $('#teacher').textContent = '老師：「' + SAY[G.k % SAY.length] + '」';
    const cur = document.createElement('div'); cur.className = 'cur'; cur.textContent = '　'; $('#note').append(cur); G.cur = cur;
    while ($('#note').children.length > 9) $('#note').firstChild.remove();
    const box = $('#cards'); box.innerHTML = '';
    for (const c of NT.cards(idx, G.k, G.r)) { const b = document.createElement('button'); b.className = 'card'; b.textContent = c; b.onclick = () => pick(b, c); box.append(b) }
  }
  function pop(txt, col) { const f = $('#float'); f.textContent = txt; f.style.color = col; f.style.opacity = 1; clearTimeout(f._t); f._t = setTimeout(() => f.style.opacity = 0, 450) }
  function pick(b, c) {
    const L = G && G.line; if (!L || L.erasing) return;
    if (c === L.parts[L.pos]) {
      b.classList.add('used'); $('#chalk').children[L.pos].className = 'done'; L.pos++;
      G.score += 5; G.cur.textContent = L.parts.slice(0, L.pos).join('');
      J.sfx('tap'); J.pop(b);
      if (L.pos === L.parts.length) {
        const left = L.stay - (performance.now() - L.t) / 1000, bonus = NT.lineScore(L.parts.length, true, left, L.stay);
        G.combo++; G.best = Math.max(G.best, G.combo); const gain = Math.round(bonus * NT.mult(G.combo));
        G.score += gain; G.done++; G.log[G.log.length - 1].ok = 1; G.cur.className = ''; J.sfx(G.combo >= 3 ? 'coin' : 'good'); J.float($('#s'), '+' + (gain + 5), '#7CFC9A'); J.pop($('#s')); combo(); endLine();
      }
    } else {
      G.score = Math.max(0, G.score + NT.WRONG); G.wrong++; b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad');
      J.sfx('bad'); J.float(b, String(NT.WRONG), '#ff6b6b'); G.combo = 0; combo();
    }
    $('#s').textContent = G.score;
  }
  function combo() { const c = $('#combo'); if (G.combo >= 2) { c.textContent = '連抄 ' + G.combo + '　×' + NT.mult(G.combo).toFixed(2).replace(/0$/, ''); c.hidden = false; J.pop(c) } else c.hidden = true }
  function sweep() { const e = $('#erase'); try { e.animate([{ left: '-50px', opacity: 1 }, { left: 'calc(100% + 10px)', opacity: 1 }], { duration: 300, easing: 'ease-in' }) } catch (x) { } }
  function endLine() { G.line.erasing = 1; $('#chalk').style.opacity = 0; setTimeout(() => { if (G && G.running !== false) { G.k++; nextLine() } }, 280) }
  function tick(now) {
    if (!G) return;
    const el = (now - G.t0) / 1000, left = Math.max(0, NT.LEN - el); $('#t').textContent = Math.ceil(left);
    const L = G.line;
    if (L && !L.erasing) {
      const f = 1 - (now - L.t) / 1000 / L.stay; $('#eraser').style.transform = 'scaleX(' + Math.max(0, f) + ')';
      $('#eraser').style.background = f < .3 ? '#ff6b6b' : '#ffd54a';
      if (f <= 0) { G.miss++; G.cur.className = 'miss'; G.cur.textContent = L.parts.join(''); pop('漏抄！', '#ff6b6b'); J.sfx('bad'); J.shake($('#board')); sweep(); G.combo = 0; combo(); endLine() }
    }
    const sec = Math.ceil(left); if (sec <= 5 && sec < G.lastSec && sec > 0) { J.sfx('tick'); $('#t').parentNode.classList.add('hurry') } G.lastSec = sec;
    if (left <= 0) return finish();
    raf = requestAnimationFrame(tick);
  }
  function finish() {
    G.running = false; show('end'); const s = Math.min(G.score, 5000); $('#t').parentNode.classList.remove('hurry'); J.sfx('win');
    const gr = NT.grade(G.done, G.miss, G.wrong); $('#grade').textContent = '老師評語：' + gr.t + '——' + gr.c;
    if (window.NTPic) { const cv = NTPic.draw(G.log, s, gr, G.best, G.daily ? NT.twDate(Date.now()) : ''); $('#pic').src = cv.toDataURL('image/png'); $('#sharePic').onclick = () => NTPic.share(cv, s) }
    $('#score').textContent = s + ' 分';
    $('#stats').textContent = `抄完 ${G.done} 句・漏抄 ${G.miss} 句・點錯 ${G.wrong} 次・最長連抄 ${G.best}`;
    $('#pgb').innerHTML = '';
    if (G.daily) {
      const d = NT.twDate(Date.now()), b = JSON.parse(ls.get('nt.best') || '{}');
      if (b.d !== d || s > b.s) ls.set('nt.best', JSON.stringify({ d, s }));
    }
    if (window.PGBoard) try { { const v = NT.validScore(s) ? s : null; if (G.daily) PGBoard.submitDaily('notes', v, $('#pgb')); else PGBoard.submit('notes', v, $('#pgb')) } } catch (e) { }
    const daily = G.daily; G = null; $('#again').onclick = () => start(daily);
  }
  $('#goDaily').onclick = () => start(true); $('#goFree').onclick = () => start(false);
  $('#back').onclick = () => { bestText(); show('title') };
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('notes') };
  bestText();
  if (J.muteButton) $('#mute').append(J.muteButton());
  // 切到背景的時間不算（回來時把計時起點往後挪）
  let awayAt = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { awayAt = Date.now(); return } if (!awayAt) return; const d = Date.now() - awayAt; awayAt = 0; if (G && G.line) { G.t0 += d; G.line.t += d } });
})();
