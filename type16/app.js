// 16 型人格：畫面。文字一律用 textContent；朋友網址只讀型別與百分比。
(function () {
  'use strict';
  const T = T16, J = window.PGJuice, $ = s => document.querySelector(s);
  const load = k => { try { return JSON.parse(localStorage[k]) } catch (e) { return null } };
  const save = (k, v) => { try { localStorage[k] = JSON.stringify(v) } catch (e) {} };
  const count = p => { try { window.goatcounter && goatcounter.count({ path: p, title: p, event: true }) } catch (e) {} };
  const sfx = n => J && J.sfx(n);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
  const friend = T.parse(location.search);
  const valid = r => !!(r && T.byCode(r.code) && Array.isArray(r.pct) && (r.at ? (r.at === 'A' || r.at === 'T') && r.pct.length === 5 : r.pct.length === 4));
  let me = valid(load('t16.me')) ? load('t16.me') : null;
  let ans = load('t16.ans'); if (!Array.isArray(ans) || ans.length >= T.Q.length || !ans.every(v => v === 0 || v === 1)) ans = [];

  function art(code, px) {   // px：畫布邊長（40 的倍數）
    const c = el('canvas'), k = px / T.N, g = T.sprite(code); c.width = c.height = px; const x = c.getContext('2d');
    x.fillStyle = T.byCode(code).col; x.fillRect(0, 0, px, px);
    g.forEach((col, i) => { if (col) { x.fillStyle = col; x.fillRect(i % T.N * k, (i / T.N | 0) * k, k, k) } });
    c.setAttribute('role', 'img'); c.setAttribute('aria-label', T.byCode(code).n); return c;
  }
  function show(id) { for (const v of ['home', 'quiz', 'result']) $('#' + v).hidden = v !== id; scrollTo(0, 0) }
  function pairRow(box, code, label, tag) {
    const t = T.byCode(code), w = el('span'); w.append(el('small', '', label), el('b', '', `${t.n} ${tag || code}`), el('small', '', t.s));
    box.replaceChildren(art(code, 80), w);
  }
  function home() {
    $('#crew').replaceChildren(...['ENFP', 'INTJ', 'ISFJ', 'ISTP'].map(c => art(c, 80)));
    if (friend) { $('#friend').hidden = false; pairRow($('#friend'), friend.code, me ? '朋友的結果（按下面看你們合不合）' : '朋友是這隻，換你測，看你們合不合', T.full(friend)); }
    $('#start').textContent = ans.length ? `繼續作答（第 ${ans.length + 1} 題）` : me ? '再測一次' : '開始測';
    $('#mine').hidden = !me; $('#mine').textContent = friend && me ? `用我上次的結果比對（${T.full(me)}）` : '看我上次的結果';
    show('home');
  }
  let lock = false;
  function question() {
    const i = ans.length, q = T.Q[i];
    $('#num').textContent = `${i + 1} / ${T.Q.length}`; $('#bar i').style.width = i / T.Q.length * 100 + '%';
    $('#bar').setAttribute('aria-valuemin', 0); $('#bar').setAttribute('aria-valuemax', T.Q.length); $('#bar').setAttribute('aria-valuenow', i);
    $('#q').textContent = q[0]; $('#o0').textContent = q[1]; $('#o1').textContent = q[2];
    document.activeElement && document.activeElement.blur(); show('quiz');
  }
  function pick(v) {
    if (lock) return; lock = true; setTimeout(() => lock = false, 220);   // 擋連點跳兩題
    ans.push(v); sfx('tap'); J && J.buzz(12);
    if (ans.length < T.Q.length) { save('t16.ans', ans); return question() }
    me = T.score(ans); ans = []; save('t16.me', me); save('t16.ans', ans); sfx('win'); count('type16-done'); if (friend) count('type16-compare'); result();
  }
  function result() {
    const t = T.byCode(me.code), hero = $('#hero');
    hero.replaceChildren(el('span', '', '你是'), art(me.code, 200), el('h2', '', t.n), el('b', 'code', T.full(me)), el('b', '', '「' + t.s + '」'), el('p', '', t.d), el('p', '', me.at ? T.MOOD[me.at] : '重新測一次，就能知道你是 -A 還是 -T'), el('p', '', '✚ 長處：' + t.g), el('p', '', '⚠ 雷點：' + t.x));
    $('#dims').replaceChildren(...T.DIMS.slice(0, me.pct.length).map((d, i) => {
      const first = (me.code + (me.at || ''))[i] === d.a, p = me.pct[i], box = el('div', 'dim'), l = el('div', 'l'), m = el('div', first ? 'm' : 'm r'), f = el('i');
      l.append(el('span', first ? 'on' : '', `${d.a} ${d.an}${first ? ' ' + p + '%' : ''}`), el('span', first ? '' : 'on', `${first ? '' : p + '% '}${d.bn} ${d.b}`));
      f.style.width = p + '%'; m.append(f); box.append(l, m); return box;
    }));
    pairRow($('#bestB'), T.best(me.code), `最合拍 ${T.match(me.code, T.best(me.code))}%`); $('#bestB').onclick = () => detail(T.best(me.code));
    pairRow($('#hardB'), T.hard(me.code), `最需要磨合 ${T.match(me.code, T.hard(me.code))}%`); $('#hardB').onclick = () => detail(T.hard(me.code));
    const cmp = $('#cmp'); cmp.hidden = !friend;
    if (friend) {
      const s = T.match(me.code, friend.code), vs = el('div', 'vs'), side = (r, who) => { const w = el('div'); w.append(art(r.code, 120), el('div', '', `${who} ${T.full(r)}`)); return w };
      const ul = el('ul'); ul.append(...T.notes(me.code, friend.code, me.at, friend.at).map(n => el('li', '', n.text)));
      vs.append(side(me, '你'), el('b', 's', s + '%'), side(friend, '朋友'));
      cmp.replaceChildren(el('h3', '', '你和朋友的合拍度'), vs, el('p', 'c', T.verdict(s)), ul);
    }
    $('#share').textContent = friend ? '把比對結果傳回去' : '分享給朋友比一比';
    $('#all').replaceChildren(...T.TYPES.map(x => { const b = el('button'); b.type = 'button'; b.append(art(x.c, 80), el('span', '', x.c)); b.setAttribute('aria-label', x.n + ' ' + x.c); b.onclick = () => detail(x.c); return b }));
    show('result');
  }
  function detail(code) {
    const t = T.byCode(code), h = el('div', 'hero');
    h.append(art(code, 160), el('h2', '', t.n), el('b', 'code', code), el('b', '', '「' + t.s + '」'), el('p', '', t.d));
    if (me) h.append(el('p', '', `跟你（${T.full(me)}）合拍 ${T.match(me.code, code)}%：${T.verdict(T.match(me.code, code))}`));
    $('#dbody').replaceChildren(h); const d = $('#dlg'); d.showModal ? d.showModal() : d.setAttribute('open', '');
  }
  function picture() {   // 960×1060，pg-share.js 會再裝框加 QR
    const c = el('canvas'), x = c.getContext('2d'), t = T.byCode(me.code); c.width = 960; c.height = 1060;
    x.fillStyle = '#fffaf3'; x.fillRect(0, 0, 960, 1060); x.textAlign = 'center';
    const text = (s, y, px, col, cx = 480, w = 900) => { x.fillStyle = col; do x.font = PGFont.css(px); while (x.measureText(s).width > w && --px > 20); x.fillText(s, cx, y) };
    text(friend ? '我們的合拍度' : '我的 16 型人格是', 68, 44, '#6a5a80');
    x.imageSmoothingEnabled = false;
    if (friend) {
      const s = T.match(me.code, friend.code), f = T.byCode(friend.code);
      x.drawImage(art(me.code, 400), 50, 110); x.drawImage(art(friend.code, 400), 510, 110);
      text(`我 ${T.full(me)}`, 565, 40, '#2a2320', 250, 400); text(t.n, 615, 40, '#2a2320', 250, 400);
      text(`朋友 ${T.full(friend)}`, 565, 40, '#2a2320', 710, 400); text(f.n, 615, 40, '#2a2320', 710, 400);
      text(s + '%', 780, 150, '#c2307e'); text(T.verdict(s), 860, 46, '#2a2320');
      T.notes(me.code, friend.code, me.at, friend.at).filter(n => !n.same).slice(0, 2).forEach((n, i) => text(n.text, 930 + i * 46, 30, '#6a5a80'));
    } else {
      x.drawImage(art(me.code, 400), 280, 100);
      text(t.n, 585, 76, '#2a2320'); text(T.full(me) + '　「' + t.s + '」', 648, 38, '#6a4fc0');
      T.DIMS.slice(0, me.pct.length).forEach((d, i) => { const y = 690 + i * 54, first = (me.code + (me.at || ''))[i] === d.a, w = 440 * me.pct[i] / 100;
        x.fillStyle = '#e6ddf5'; x.fillRect(260, y, 440, 26); x.fillStyle = '#6a4fc0'; x.fillRect(first ? 260 : 700 - w, y, w, 26);
        text(d.an, y + 24, 30, first ? '#2a2320' : '#8a80a0', 150, 200); text(d.bn, y + 24, 30, first ? '#8a80a0' : '#2a2320', 810, 200) });
      const b = T.byCode(T.best(me.code)); text(`最合拍：${b.n} ${b.c}`, 995, 40, '#c2307e');
    }
    text('僅供娛樂', 1042, 26, '#8a80a0'); return c;
  }
  async function share() {
    if (!window.PGShare) return; const b = $('#share'); if (b.disabled) return; b.disabled = true;
    try {
      const t = T.byCode(me.code), url = 'https://playgroundtw.com/type16/' + T.query(me);
      const textMsg = friend ? `我們的合拍度 ${T.match(me.code, friend.code)}%！我是${t.n}（${T.full(me)}）` : `我是「${t.n}」${T.full(me)}，你是哪一隻？測完看我們合不合`;
      try { await document.fonts.load('48px Cubic11', t.n + textMsg) } catch (e) {}
      const blob = await PGShare.make({ id: 'type16', name: '16 型人格', val: T.full(me), url, pic: picture() });
      await PGShare.send({ text: textMsg, url, blob, file: '16型人格' }); count('share-type16');
    } finally { b.disabled = false }
  }
  $('#start').onclick = () => { sfx('tap'); question() };
  $('#mine').onclick = () => result();
  $('#prev').onclick = () => { if (!ans.length) return home(); ans.pop(); save('t16.ans', ans); question() };
  $('#again').onclick = () => { ans = []; save('t16.ans', ans); question() };
  $('#o0').onclick = () => pick(0); $('#o1').onclick = () => pick(1);
  $('#share').onclick = share;
  $('#dclose').onclick = () => $('#dlg').close();
  $('#dlg').onclick = e => { if (e.target === $('#dlg')) $('#dlg').close() };
  home();
})();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
