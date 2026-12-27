// 塔羅抽牌：畫面。文字一律用 textContent；問題只存本機，不進網址也不畫上分享圖。
(function () {
  'use strict';
  const T = TAROT, A = TAROTART, J = window.PGJuice, $ = s => document.querySelector(s);
  const load = k => { try { return JSON.parse(localStorage[k]) } catch (e) { return null } };
  const save = (k, v) => { try { localStorage[k] = JSON.stringify(v) } catch (e) {} };
  const count = p => { try { window.goatcounter && goatcounter.count({ path: p, title: p, event: true }) } catch (e) {} };
  const sfx = n => J && J.sfx(n), buzz = p => J && J.buzz(p);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
  const u32 = () => crypto.getRandomValues(new Uint32Array(1))[0];
  const today = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  const DPR = Math.min(3, window.devicePixelRatio || 1);
  const valid = r => !!(r && T.SPREADS[r.s] && Array.isArray(r.p) && r.p.length === T.SPREADS[r.s].length && r.p.every(p => p && T.CARDS[p.i] && typeof p.r === 'boolean') && new Set(r.p.map(p => p.i)).size === r.p.length);
  let last = valid(load('tarot.last')) ? load('tarot.last') : null;
  let spread = 'one', deck = [], picks = [], cur = null, shown = 0, busy = false, timer = 0;

  function show(id) { clearTimeout(timer); busy = false; for (const v of ['home', 'draw', 'read']) $('#' + v).hidden = v !== id; scrollTo(0, 0) }
  function home() {
    $('#last').hidden = !last;
    if (last) $('#last').textContent = last.d === today() && last.s === 'one' ? '看今天抽到的那張' : `看上次的牌（${last.d.slice(5).replace('-', '/')}）`;
    show('home');
  }
  function choose(s) { spread = s; for (const b of document.querySelectorAll('[data-s]')) b.setAttribute('aria-pressed', b.dataset.s === s) }

  // 洗牌動畫 → 攤牌
  function shuffle() {
    deck = T.shuffle(u32); picks = [];
    show('draw'); busy = true;
    $('#deck').replaceChildren(); $('#slots').replaceChildren(); $('#redo').hidden = true;
    $('#hint').textContent = '洗牌中…心裡想著你的問題';
    const pile = el('div', 'pile'), back = A.back(100 * DPR);
    for (let i = 0; i < 9; i++) { const c = el('canvas'); c.width = back.width; c.height = back.height; c.getContext('2d').drawImage(back, 0, 0); c.style.setProperty('--x', (i % 2 ? 1 : -1) * (30 + i * 9) + 'px'); c.style.setProperty('--r', (i % 2 ? 1 : -1) * (4 + i * 2) + 'deg'); c.style.animationDelay = i * 60 + 'ms'; pile.append(c) }
    $('#deck').append(pile);
    for (let i = 0; i < 7; i++) setTimeout(() => { if (busy && !$('#draw').hidden) { sfx('tick'); buzz(6) } }, i * 190);
    timer = setTimeout(fan, 1500);
  }
  function slotNames() { return T.SPREADS[spread] }
  function ask() { const n = slotNames()[picks.length]; $('#hint').textContent = spread === 'one' ? '憑直覺點一張' : `點一張當「${n}」（還要 ${3 - picks.length} 張）` }
  function fan() {
    busy = false; const back = A.back(48 * DPR).toDataURL();
    $('#slots').replaceChildren(...slotNames().map(n => { const w = el('div', 'slot'); w.append(el('div', 'hole'), el('small', '', n)); return w }));
    const box = el('div', 'fan'); box.style.setProperty('--back', `url(${back})`);
    for (let r = 0; r < 6; r++) {
      const row = el('div', 'row');
      for (let k = r * 13; k < r * 13 + 13; k++) { const b = el('button'); b.type = 'button'; b.setAttribute('aria-label', `第 ${k + 1} 張牌`); b.onclick = () => pick(k, b); row.append(b) }
      box.append(row);
    }
    $('#deck').replaceChildren(box); $('#redo').hidden = false; ask(); sfx('put');
  }
  function pick(k, b) {
    if (busy || b.disabled || picks.length >= slotNames().length) return;
    b.disabled = true; picks.push(deck[k]); sfx('tap'); buzz(18);
    const hole = $('#slots').children[picks.length - 1].querySelector('.hole'), c = A.back(96 * DPR);
    hole.replaceChildren(c); hole.classList.add('in');
    if (picks.length < slotNames().length) return ask();
    busy = true; $('#redo').hidden = true; $('#hint').textContent = '抽好了';
    timer = setTimeout(() => {
      cur = { s: spread, p: picks.map(p => ({ i: p.i, r: p.r })), d: today(), q: $('#q').value.trim().slice(0, 80) };
      last = cur; save('tarot.last', cur); count('tarot-' + spread); reading(false);
    }, 800);
  }

  // 翻牌與解讀
  function reading(open) {
    const names = T.SPREADS[cur.s]; shown = 0; show('read');
    $('#myq').hidden = !cur.q; $('#myq').textContent = cur.q ? '你問的是：' + cur.q : '';
    $('#texts').replaceChildren(); $('#after').hidden = true;
    $('#table').className = names.length === 1 ? 'one' : 'three';
    $('#table').replaceChildren(...cur.p.map((p, i) => {
      const card = T.CARDS[p.i], w = el('div', 'slot'), b = el('button', 'flip'), inner = el('span', 'inner'), px = (names.length === 1 ? 200 : 108) * DPR;
      const f = A.face(card, px, p.r); f.className = 'f'; const k = A.back(px); k.className = 'b';
      inner.append(k, f); b.append(inner); b.type = 'button'; b.setAttribute('aria-label', `翻開「${names[i]}」的牌`);
      b.onclick = () => flip(i, b);
      w.append(el('small', '', names[i]), b); return w;
    }));
    $('#tap').hidden = false;
    if (open) [...document.querySelectorAll('.flip')].forEach((b, i) => flip(i, b, true));
  }
  function flip(i, b, quiet) {
    if (b.classList.contains('on')) return;
    const p = cur.p[i], card = T.CARDS[p.i], name = T.SPREADS[cur.s][i], m = p.r ? card.rev : card.up;
    b.classList.add('on'); b.setAttribute('aria-label', `${name}：${card.name}${p.r ? '逆位' : '正位'}`);
    if (!quiet) { sfx('put'); buzz([10, 190, 28]); setTimeout(() => sfx('good'), 260) }
    const box = el('article', 'note'); box.dataset.i = i;
    const h = el('h2'); h.append(el('span', '', card.name), el('em', p.r ? 'rv' : '', p.r ? '逆位' : '正位'));
    box.append(el('small', '', name + '　' + card.sub), h, el('b', '', m.k), el('p', '', `${T.LEAD[name]}：${m.t}`));
    const after = [...$('#texts').children].find(n => +n.dataset.i > i); $('#texts').insertBefore(box, after || null);
    if (++shown === cur.p.length) {
      $('#tap').hidden = true; $('#after').hidden = false;
      $('#sum').hidden = cur.p.length < 3;
      if (cur.p.length === 3) $('#sum').replaceChildren(el('h2', '', '整體來看'), ...T.summary(cur.p).map(t => el('p', '', t)));
    }
  }

  // 分享圖：只有牌和關鍵字，沒有問題
  function picture() {
    const names = T.SPREADS[cur.s], one = names.length === 1, c = el('canvas'), x = c.getContext('2d'); c.width = 960; c.height = 1060;
    x.fillStyle = '#100e1c'; x.fillRect(0, 0, 960, 1060);
    x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    const text = (t, cx, y, size, color, max) => { x.fillStyle = color; do { x.font = `400 ${size}px ${A.FONT}`; size -= 2 } while (max && x.measureText(t).width > max && size > 18); x.fillText(t, cx, y) };
    text(one ? '塔羅・今日一張' : '塔羅・過去 現在 未來', 480, 82, 52, '#d9bd7c', 900);
    const w = one ? 440 : 288, h = w * 5 / 3, y = one ? 132 : 250;
    cur.p.forEach((p, i) => {
      const X = one ? (960 - w) / 2 : 24 + i * 312, cx = X + w / 2;
      if (!one) text(names[i], cx, y - 26, 38, '#b9b2cf');
      x.drawImage(A.face(T.CARDS[p.i], w, p.r), X, y);
      const m = p.r ? T.CARDS[p.i].rev : T.CARDS[p.i].up;
      text(`${T.CARDS[p.i].name}・${p.r ? '逆位' : '正位'}`, cx, y + h + 60, one ? 50 : 34, '#f3ecdc', w);
      text(m.k, cx, y + h + (one ? 116 : 108), one ? 40 : 28, '#d9bd7c', one ? 900 : w);
    });
    text('僅供娛樂', 480, 1038, 28, '#8a84a3');
    return c;
  }
  async function share() {
    const b = $('#share'); if (b.disabled) return; b.disabled = true;
    try {
      const url = 'https://playgroundtw.com/tarot/', one = cur.s === 'one';
      const msg = one ? `我抽到「${T.CARDS[cur.p[0].i].name}」${cur.p[0].r ? '逆位' : '正位'}，你今天是哪張？` : '我抽了過去、現在、未來三張塔羅，你也來抽';
      const pics = cur.p.map(p => T.CARDS[p.i].name + (p.r ? T.CARDS[p.i].rev.k : T.CARDS[p.i].up.k)).join('');
      try { await document.fonts.load('48px Cubic11', '塔羅・今日一張過去現在未來正逆位僅供娛樂' + pics) } catch (e) {}
      const blob = await PGShare.make({ id: 'tarot', name: '塔羅抽牌', val: '', url, pic: picture() });
      await PGShare.send({ text: msg, url, blob, file: '塔羅抽牌' }); count('share-tarot');
    } finally { b.disabled = false }
  }

  for (const b of document.querySelectorAll('[data-s]')) b.onclick = () => { sfx('tap'); choose(b.dataset.s) };
  $('#start').onclick = () => { sfx('tap'); shuffle() };
  $('#last').onclick = () => { cur = last; reading(true) };
  $('#redo').onclick = () => { if (!busy) shuffle() };
  $('#back').onclick = home;
  $('#again').onclick = () => { $('#q').value = ''; home() };
  $('#share').onclick = share;
  choose('one');
  document.fonts && document.fonts.load('32px Cubic11', T.CARDS.map(c => c.name).join('')).catch(() => {});
  home();
})();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
