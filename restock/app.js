// 便利商店補貨：畫面、拖曳、計時、排行榜
(() => {
  'use strict';
  const $ = s => document.querySelector(s), R = window.RS;
  const todayMs = Date.parse(R.twDate() + 'T00:00:00Z');
  const md = d => { const x = new Date(todayMs + d * 864e5); return (x.getUTCMonth() + 1) + '/' + x.getUTCDate() };
  $('#today').textContent = '今天 ' + md(0);
  let g, daily, run = false, last = 0, rushOn = false, lastSec = 99;
  const J = window.PGJuice || { sfx() { }, pop() { }, shake() { }, float() { } };
  const shelf = $('#shelf');
  if (window.PGJuice) $('#hud').append(PGJuice.muteButton());
  R.P.forEach((p, i) => {
    const l = document.createElement('div'); l.className = 'lane ' + (p.cat === '牛奶' ? 'cold' : p.cat === '便當' ? 'warm' : ''); l.dataset.i = i;
    l.innerHTML = `<div class="tag">${p.name}<b>$${p.price}</b></div><div class="slots"><div class="ins"></div></div>`;
    shelf.appendChild(l);
  });
  const lanes = [...shelf.children];
  const clear = (root) => root.querySelectorAll('.it').forEach(e => e.parentNode.removeChild(e));
  function card(it) { const p = R.P[it.p], e = document.createElement('div'); e.className = 'it'; e.style.background = p.col; e.innerHTML = `<span class="e">${p.emo}</span>${p.name.slice(-2)}<span class="dt${it.d < 0 ? ' x' : it.d <= 1 ? ' soon' : ''}">${md(it.d)}</span>`; return e }
  function draw() {
    lanes.forEach((l, i) => { const s = l.querySelector('.slots'); clear(s); g.lanes[i].forEach(it => s.appendChild(card(it))) });
    const b = $('#box'); clear(b);
    const it = R.cur(g); if (it) b.prepend(card(it));
    $('#score').textContent = g.score; $('#combo').textContent = g.combo > 1 ? '🔥' + g.combo : '';
    $('#left').textContent = '已補 ' + g.stats.ok + ' 件';
  }
  function pop(t, c) { const p = $('#pop'); p.textContent = t; p.style.color = c; p.style.opacity = 1; clearTimeout(pop.t); pop.t = setTimeout(() => p.style.opacity = 0, 600) }
    function start(isDaily) {
    daily = isDaily; g = R.newGame(isDaily ? R.twDate() : Math.random());
    $('#start').style.display = 'none'; $('#end').style.display = 'none'; $('#board').innerHTML = '';
    rushOn = false; lastSec = 99; document.body.classList.remove('rush', 'hurry'); $('#rushTag').style.opacity = 0;
    draw(); run = true; last = performance.now(); requestAnimationFrame(loop);
  }
  function loop(now) {
    if (!run) return;
    const ev = R.tick(g, Math.min(0.1, (now - last) / 1000)); last = now;
    ev.forEach(e => {
      if (e.r === 'buy') { const f = lanes[e.lane].querySelector('.it'); if (f) { J.float(f, '+3', '#1f9e7a'); f.classList.add('sold'); setTimeout(draw, 350) } }
      else { lanes[e.lane].classList.add('bad'); setTimeout(() => lanes[e.lane].classList.remove('bad'), 300); pop('缺貨！-5', '#c0392b'); J.sfx('bad') }
    });
    const sec = Math.ceil(Math.max(0, R.TIME - g.t)); $('#time').textContent = sec + 's';
    $('#bar i').style.width = (100 * Math.max(0, 1 - g.t / R.TIME)) + '%';
    if (!rushOn && R.rush(g)) { rushOn = true; document.body.classList.add('rush'); const t = $('#rushTag'); t.style.opacity = 1; J.pop(t); J.sfx('coin'); setTimeout(() => t.style.opacity = 0, 1600) }
    if (sec <= 10 && sec !== lastSec) { lastSec = sec; document.body.classList.add('hurry'); J.sfx('tick'); J.pop($('#time')) } $('#score').textContent = g.score;
    if (R.over(g)) return end();
    requestAnimationFrame(loop);
  }
  function end() {
    run = false; dragEnd();
    $('#eScore').textContent = g.score + ' 分';
    $('#eStat').textContent = `上架 ${g.stats.ok}・丟過期 ${g.stats.trash}・失誤 ${g.stats.bad}・缺貨 ${g.stats.out}・最高連擊 ${g.best}`;
    document.body.classList.remove('rush', 'hurry'); J.sfx('win');
    const pic = window.RSPic ? RSPic.draw(g, md) : null, v = R.verdict(g);
    if (pic) { $('#pic').src = pic.toDataURL('image/jpeg', .85); $('#pic').alt = v.name + '：' + v.say; $('#pic').style.display = 'block' }
    if (window.PGBoard && PGBoard.pics && pic) PGBoard.pics.restock = () => pic;
    $('#end').style.display = 'flex';
    if (window.PGBoard) try { { const v = R.validScore(g.score) ? g.score : null; if (daily) PGBoard.submitDaily('restock', v, $('#board')); else PGBoard.submit('restock', v, $('#board')) } } catch (e) { }
  }
  // 拖曳
  const dg = $('#drag'); let dragging = false, tgt = null;
  function where(x, y) {
    const el = document.elementFromPoint(x, y);
    if (!el) return null; if (el.closest('#bin')) return { bin: 1 };
    const l = el.closest('.lane'); if (!l) return null;
    const its = [...l.querySelectorAll('.slots .it')]; let pos = 0;
    its.forEach(e => { const r = e.getBoundingClientRect(); if (x > r.left + r.width / 2) pos++ });
    return { lane: +l.dataset.i, pos, its, l };
  }
  function mark(t) {
    lanes.forEach(l => { l.classList.remove('hot'); l.querySelector('.ins').style.display = 'none' }); $('#bin').classList.remove('hot');
    if (!t) return; if (t.bin) return $('#bin').classList.add('hot');
    t.l.classList.add('hot'); const ins = t.l.querySelector('.ins'), s = t.l.querySelector('.slots').getBoundingClientRect();
    const x = t.pos < t.its.length ? t.its[t.pos].getBoundingClientRect().left - 4 : (t.its.length ? t.its[t.its.length - 1].getBoundingClientRect().right : s.left + 2);
    ins.style.left = (x - s.left) + 'px'; ins.style.display = 'block';
  }
  $('#box').addEventListener('pointerdown', e => {
    if (!run || !R.cur(g)) return; dragging = true; dg.innerHTML = ''; const c = card(R.cur(g)); c.style.width = c.style.height = '100%'; dg.appendChild(c);
    dg.style.display = 'block'; move(e);
  });
  function move(e) { if (!dragging) return; dg.style.left = e.clientX + 'px'; dg.style.top = e.clientY + 'px'; tgt = where(e.clientX, e.clientY - 30); mark(tgt) }
  function dragEnd() { dragging = false; dg.style.display = 'none'; mark(null) }
  addEventListener('pointermove', move);
  addEventListener('pointerup', () => {
    if (!dragging) return; const t = tgt; dragEnd(); if (!t || !run) return;
    const r = t.bin ? R.trash(g) : R.place(g, t.lane, t.pos);
    const msg = { ok: ['+' + r.pts, '#1f9e7a'], trash: ['丟得好 +15', '#1f9e7a'], waste: ['還沒過期！-10', '#c0392b'], expired: ['過期了！-10', '#c0392b'], wrong: ['價標不對 -5', '#c0392b'], order: ['舊的要放前面 -5', '#c0392b'], full: ['滿了，等客人買', '#7a8a84'] }[r.r];
    pop(msg[0], msg[1]);
    if (r.pts < 0) { J.sfx('bad'); J.shake(t.l || $('#bin')) } else if (r.r === 'trash') J.sfx('good'); else if (r.r === 'ok') J.sfx(g.combo >= 5 ? 'good' : 'put');
    draw();
    if (r.pts) { const tg = t.bin ? $('#bin') : t.l.querySelectorAll('.slots .it')[Math.min(t.pos, t.l.querySelectorAll('.slots .it').length - 1)] || t.l; J.float(tg, (r.pts > 0 ? '+' : '') + r.pts, r.pts > 0 ? '#1f9e7a' : '#c0392b'); if (r.pts > 0) J.pop($('#score')) }
  });
  $('#bDaily').onclick = () => start(true); $('#bFree').onclick = () => start(false);
  $('#bAgain').onclick = () => start(daily); $('#bMenu').onclick = () => { $('#end').style.display = 'none'; $('#start').style.display = 'flex' };
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('restock') };
  window.__rs = () => g;
})();
