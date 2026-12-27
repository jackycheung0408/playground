// 擲骰子：畫面
(function () {
  'use strict';
  const $ = s => document.querySelector(s), box = $('#dice'), btn = $('#go'), J = window.PGJuice;
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  let n = 4, busy = false, log = [];
  try { n = Math.min(6, Math.max(1, +localStorage['dice.n'] || 4)) } catch (e) {}
  function die(v) { const d = document.createElement('div'); d.className = 'die' + (v === 1 || v === 4 ? ' red' : ''); d.setAttribute('aria-label', v + ' 點');
    for (let i = 0; i < 9; i++) { const p = document.createElement('i'); if (PIPS[v].includes(i)) p.className = 'on'; d.appendChild(p) } return d }
  const show = d => { box.classList.toggle('four', d.length === 4); box.replaceChildren(...d.map(die)) };
  function result(d) {
    const sum = d.reduce((a, b) => a + b, 0), e = Dice.eighteen(d);
    $('#res').textContent = e || '合計 ' + sum; $('#sub').textContent = e ? '十八仔算法 · 合計 ' + sum : '';
  }
  function throwDice() {
    if (busy) return; busy = true; btn.disabled = true; $('#res').textContent = '…'; $('#sub').textContent = '';
    box.classList.add('rolling'); let k = 0;
    const t = setInterval(() => {
      show(Dice.roll(n)); J && J.sfx('tick');
      if (++k < 8) return;
      clearInterval(t); box.classList.remove('rolling');
      const d = Dice.roll(n); show(d); result(d); J && J.sfx('put');
      log = [$('#res').textContent + '（' + d.join(' ') + '）', ...log].slice(0, 8);
      $('#log').replaceChildren(...log.slice(1).map(s => { const li = document.createElement('li'); li.textContent = s; return li }));
      busy = false; btn.disabled = false;
    }, 80);
  }
  function pick(v) { if (busy) return; n = v; try { localStorage['dice.n'] = v } catch (e) {}
    for (const b of $('#count').children) b.setAttribute('aria-pressed', +b.textContent === v);
    show(Array.from({ length: n }, (_, i) => i % 6 + 1)); $('#res').textContent = '按下面擲骰'; $('#sub').textContent = '' }
  for (let i = 1; i <= 6; i++) { const b = document.createElement('button'); b.type = 'button'; b.textContent = i; b.onclick = () => pick(i); $('#count').appendChild(b) }
  btn.onclick = throwDice; box.onclick = throwDice;
  if (J && J.muteButton) { const m = J.muteButton(); m.id = 'mute'; document.body.appendChild(m) }
  pick(n);
})();
