// 補習班抄筆記：畫面與流程
(function () {
  'use strict';
  const $ = s => document.querySelector(s), NT = window.NT;
  const ls = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) { } } };
  const SAY = ['這邊抄起來！', '我要擦囉～', '考試會考喔', '不要只拍照', '後面的跟上', '下一題了', '抄快一點'];
  let G = null, raf = 0;
  function show(id) { for (const s of ['title', 'game', 'end']) $('#' + s).hidden = s !== id }
  function bestText() { const d = NT.twDate(Date.now()), b = JSON.parse(ls.get('nt.best') || '{}'); $('#best').textContent = b.d === d ? '今日最佳 ' + b.s + ' 分' : '' }
  function start(daily) {
    const today = NT.twDate(Date.now()), seed = daily ? NT.hash('notes' + today) : (Math.random() * 4e9) >>> 0;
    G = { daily, r: NT.rng(seed ^ 0x9e37), order: NT.lesson(seed), k: 0, score: 0, t0: performance.now(), done: 0, miss: 0, wrong: 0 };
    $('#note').innerHTML = ''; show('game'); nextLine(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
  }
  function nextLine() {
    const idx = G.order[G.k % G.order.length], parts = NT.chunks(NT.BOARD[idx]);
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
      if (navigator.vibrate) navigator.vibrate(8);
      if (L.pos === L.parts.length) {
        const left = L.stay - (performance.now() - L.t) / 1000, bonus = NT.lineScore(L.parts.length, true, left, L.stay);
        G.score += bonus; G.done++; G.cur.className = ''; pop('+' + (bonus + 5), '#7CFC9A'); endLine();
      }
    } else {
      G.score = Math.max(0, G.score + NT.WRONG); G.wrong++; b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad');
      pop(String(NT.WRONG), '#ff6b6b'); if (navigator.vibrate) navigator.vibrate([30, 30, 30]);
    }
    $('#s').textContent = G.score;
  }
  function endLine() { G.line.erasing = 1; $('#chalk').style.opacity = 0; setTimeout(() => { if (G && G.running !== false) { G.k++; nextLine() } }, 280) }
  function tick(now) {
    if (!G) return;
    const el = (now - G.t0) / 1000, left = Math.max(0, NT.LEN - el); $('#t').textContent = Math.ceil(left);
    const L = G.line;
    if (L && !L.erasing) {
      const f = 1 - (now - L.t) / 1000 / L.stay; $('#eraser').style.transform = 'scaleX(' + Math.max(0, f) + ')';
      $('#eraser').style.background = f < .3 ? '#ff6b6b' : '#ffd54a';
      if (f <= 0) { G.miss++; G.cur.className = 'miss'; G.cur.textContent = L.parts.join(''); pop('漏抄！', '#ff6b6b'); endLine() }
    }
    if (left <= 0) return finish();
    raf = requestAnimationFrame(tick);
  }
  function finish() {
    G.running = false; show('end'); const s = G.score;
    $('#score').textContent = s + ' 分';
    $('#stats').textContent = `抄完 ${G.done} 句・漏抄 ${G.miss} 句・點錯 ${G.wrong} 次`;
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
})();
