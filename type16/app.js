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
  let ver = load('t16.ver') === 'f' ? 'f' : 'q';   // 作答中的版本；舊進度沒記＝快速版
  let ans = load('t16.ans'); if (!Array.isArray(ans) || ans.length >= T.VERS[ver].len || !ans.every(v => v === 0 || v === 1)) ans = [];

  // 型別圖騰畫到畫布上（x,y 左上角，size 邊長）
  function mark(x, code, X, Y, size, color, width) {
    const k = size / 100, rad = d => d * Math.PI / 180; x.save(); x.translate(X, Y); x.scale(k, k);
    x.strokeStyle = x.fillStyle = color; x.lineWidth = width / k; x.lineCap = 'round'; x.lineJoin = 'round';
    for (const [t, a, b, c, d, e] of T.MARKS[code]) {
      x.beginPath();
      if (t === 'c' || t === 'd') x.arc(a, b, c, 0, Math.PI * 2);
      else if (t === 'a') x.arc(a, b, c, rad(d), rad(e));
      else if (t === 'l') { x.moveTo(a, b); x.lineTo(c, d) }
      else { a.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); if (t === 'p') x.closePath() }
      t === 'd' ? x.fill() : x.stroke();
    }
    x.restore();
  }
  function art(code, px) {   // px：畫布邊長
    const c = el('canvas'), t = T.byCode(code); c.width = c.height = px; mark(c.getContext('2d'), code, 0, 0, px, t.col, Math.max(2, px / 62));
    c.setAttribute('role', 'img'); c.setAttribute('aria-label', t.n + '圖騰'); return c;
  }
  function show(id) { for (const v of ['home', 'quiz', 'result']) $('#' + v).hidden = v !== id; scrollTo(0, 0) }
  function pairRow(box, code, label, tag) {
    const t = T.byCode(code), w = el('span'); w.append(el('small', '', label), el('b', '', `${t.n} ${tag || code}`), el('small', '', t.s));
    box.replaceChildren(art(code, 160), w);
  }
  function home() {
    $('#crew').replaceChildren(...['ENFP', 'INTJ', 'ISFJ', 'ISTP'].map(c => art(c, 160)));
    if (friend) { $('#friend').hidden = false; pairRow($('#friend'), friend.code, me ? '朋友的結果（按下面看你們合不合）' : '朋友是這一型，換你測，看你們合不合', T.full(friend)); }
    $('#resume').hidden = !ans.length; $('#resume').textContent = `繼續作答（${T.VERS[ver].n}第 ${ans.length + 1} 題）`;
    for (const [k, v] of Object.entries(T.VERS)) $('#' + k + 'Start').replaceChildren(el('b', '', `${v.n} ${v.len} 題`), el('small', '', `約 ${v.min} 分鐘${k === 'f' ? '，題目多、比較細' : ''}`));
    $('#qStart').classList.toggle('main', !ans.length);
    $('#mine').hidden = !me; $('#mine').textContent = friend && me ? `用我上次的結果比對（${T.full(me)}）` : '看我上次的結果';
    show('home');
  }
  let lock = false;
  function question() {
    const i = ans.length, q = T.Q[i], len = T.VERS[ver].len;
    $('#num').textContent = `${i + 1} / ${len}`; $('#bar i').style.width = i / len * 100 + '%';
    $('#bar').setAttribute('aria-valuemin', 0); $('#bar').setAttribute('aria-valuemax', len); $('#bar').setAttribute('aria-valuenow', i);
    $('#q').textContent = q[0]; $('#o0').textContent = q[1]; $('#o1').textContent = q[2];
    document.activeElement && document.activeElement.blur(); show('quiz');
  }
  function pick(v) {
    if (lock) return; lock = true; setTimeout(() => lock = false, 220);   // 擋連點跳兩題
    ans.push(v); sfx('tap'); J && J.buzz(12);
    if (ans.length < T.VERS[ver].len) { save('t16.ans', ans); return question() }
    me = { ...T.score(ans), ver }; ans = []; save('t16.me', me); save('t16.ans', ans); sfx('win'); count('type16-done-' + ver); if (friend) count('type16-compare'); result();
  }
  function result() {
    const t = T.byCode(me.code), hero = $('#hero');
    hero.style.setProperty('--acc', t.col); hero.replaceChildren(el('span', 'kicker', '你的類型'), art(me.code, 440), el('h2', '', t.n), el('b', 'code', T.full(me)), el('b', 'say', t.s), el('p', '', t.d), el('p', '', me.at ? T.MOOD[me.at] : '重新測一次，就能知道你是 -A 還是 -T'), el('p', 'kv', '長處｜' + t.g), el('p', 'kv', '留意｜' + t.x), ...(T.VERS[me.ver] ? [el('p', 'ver', `這次做的是${T.VERS[me.ver].n}（${T.VERS[me.ver].len} 題）`)] : []));
    $('#dims').replaceChildren(...T.DIMS.slice(0, me.pct.length).map((d, i) => {
      const first = (me.code + (me.at || ''))[i] === d.a, p = me.pct[i], box = el('div', 'dim'), l = el('div', 'l'), m = el('div', first ? 'm' : 'm r'), f = el('i');
      l.append(el('span', first ? 'on' : '', `${d.a} ${d.an}${first ? ' ' + p + '%' : ''}`), el('span', first ? '' : 'on', `${first ? '' : p + '% '}${d.bn} ${d.b}`));
      f.style.width = p + '%'; m.append(f); box.append(l, m); return box;
    }));
    pairRow($('#bestB'), T.best(me.code), `最合拍 ${T.match(me.code, T.best(me.code))}%`); $('#bestB').onclick = () => detail(T.best(me.code));
    pairRow($('#hardB'), T.hard(me.code), `最需要磨合 ${T.match(me.code, T.hard(me.code))}%`); $('#hardB').onclick = () => detail(T.hard(me.code));
    const cmp = $('#cmp'); cmp.hidden = !friend;
    if (friend) {
      const s = T.match(me.code, friend.code), vs = el('div', 'vs'), side = (r, who) => { const w = el('div'); w.append(art(r.code, 240), el('div', '', `${who} ${T.full(r)}`)); return w };
      const ul = el('ul'); ul.append(...T.notes(me.code, friend.code, me.at, friend.at).map(n => el('li', '', n.text)));
      vs.append(side(me, '你'), el('b', 's', s + '%'), side(friend, '朋友'));
      cmp.replaceChildren(el('h3', '', '你和朋友的合拍度'), vs, el('p', 'c', T.verdict(s)), ul);
    }
    $('#share').textContent = friend ? '把比對結果傳回去' : '分享給朋友比一比';
    $('#all').replaceChildren(...T.TYPES.map(x => { const b = el('button'); b.type = 'button'; b.append(art(x.c, 160), el('b', '', x.n), el('span', '', x.c)); b.setAttribute('aria-label', x.n + ' ' + x.c); b.onclick = () => detail(x.c); return b }));
    show('result');
  }
  function detail(code) {
    const t = T.byCode(code), h = el('div', 'hero');
    h.append(art(code, 320), el('h2', '', t.n), el('b', 'code', code), el('b', 'say', t.s), el('p', '', t.d));
    if (me) h.append(el('p', '', `跟你（${T.full(me)}）合拍 ${T.match(me.code, code)}%：${T.verdict(T.match(me.code, code))}`));
    $('#dbody').replaceChildren(h); const d = $('#dlg'); d.showModal ? d.showModal() : d.setAttribute('open', '');
  }
  const FONT = 'system-ui,-apple-system,"PingFang TC","Noto Sans TC",sans-serif';
  function picture(url) {   // 1080×1350，整張自己畫（pg-share.js 只拿來產生 QR 和送出）
    const c = el('canvas'), x = c.getContext('2d'), t = T.byCode(me.code); c.width = 1080; c.height = 1350;
    x.fillStyle = '#f6f5f2'; x.fillRect(0, 0, 1080, 1350);
    const text = (s, X, y, px, col, w = 920, weight = 400, align = 'center') => { x.textAlign = align; x.fillStyle = col; do x.font = `${weight} ${px}px ${FONT}`; while (x.measureText(s).width > w && --px > 18); x.fillText(s, X, y) };
    const rule = y => { x.fillStyle = '#d9d7d0'; x.fillRect(80, y, 920, 2) };
    const INK = '#1d1d1f', MUT = '#6b6b70';
    text(friend ? '我們的合拍度' : '我的 16 型人格', 540, 110, 34, MUT);
    if (friend) {
      const s = T.match(me.code, friend.code), f = T.byCode(friend.code);
      [[me, t, '我', 290], [friend, f, '朋友', 790]].forEach(([r, ty, who, X]) => { mark(x, r.code, X - 160, 170, 320, ty.col, 5); text(`${who}　${T.full(r)}`, X, 560, 34, MUT, 420); text(ty.n, X, 620, 48, INK, 420, 600) });
      rule(680); text(s + '%', 540, 860, 160, t.col, 920, 300); text(T.verdict(s), 540, 940, 44, INK);
      T.notes(me.code, friend.code, me.at, friend.at).filter(n => !n.same).slice(0, 3).forEach((n, i) => text(n.text, 540, 1010 + i * 46, 30, MUT));
    } else {
      mark(x, me.code, 370, 160, 340, t.col, 5);
      text(t.n, 540, 600, 84, INK, 920, 600); text(T.full(me), 540, 668, 40, t.col, 920, 500); text(t.s, 540, 734, 36, MUT);
      rule(784);
      T.DIMS.slice(0, me.pct.length).forEach((d, i) => { const y = 840 + i * 60, first = (me.code + (me.at || ''))[i] === d.a, w = 520 * me.pct[i] / 100;
        x.fillStyle = '#e4e2dc'; x.fillRect(280, y - 4, 520, 6); x.fillStyle = t.col; x.fillRect(first ? 280 : 800 - w, y - 4, w, 6);
        text(d.an, 80, y + 9, 28, first ? INK : MUT, 180, first ? 600 : 400, 'left'); text(d.bn, 1000, y + 9, 28, first ? MUT : INK, 180, first ? 400 : 600, 'right') });
    }
    rule(1150);
    const q = window.PGShare && PGShare.qr(url);
    if (q) { const s = 4, z = (q.length + 8) * s, qx = 1000 - z, qy = 1166; x.fillStyle = '#fff'; x.fillRect(qx, qy, z, z); x.fillStyle = '#000'; q.forEach((r, i) => r.forEach((v, j) => { if (v) x.fillRect(qx + (j + 4) * s, qy + (i + 4) * s, s, s) })) }
    text('換你測測看', 80, 1222, 36, INK, 700, 600, 'left'); text('playgroundtw.com/type16', 80, 1270, 30, MUT, 700, 400, 'left');
    text((T.VERS[me.ver] ? T.VERS[me.ver].n + '・' : '') + '僅供娛樂', 80, 1314, 24, MUT, 700, 400, 'left');
    return c;
  }
  async function share() {
    if (!window.PGShare) return; const b = $('#share'); if (b.disabled) return; b.disabled = true;
    try {
      const t = T.byCode(me.code), url = 'https://playgroundtw.com/type16/' + T.query(me);
      const textMsg = friend ? `我們的合拍度 ${T.match(me.code, friend.code)}%！我是${t.n}（${T.full(me)}）` : `我是「${t.n}」${T.full(me)}，你是哪一隻？測完看我們合不合`;
      const blob = await new Promise(r => picture(url).toBlob(r, 'image/png'));
      await PGShare.send({ text: textMsg, url, blob, file: '16型人格' }); count('share-type16');
    } finally { b.disabled = false }
  }
  const begin = k => { sfx('tap'); ver = k; ans = []; save('t16.ver', ver); save('t16.ans', ans); question() };
  $('#resume').onclick = () => { sfx('tap'); question() };
  $('#qStart').onclick = () => begin('q'); $('#fStart').onclick = () => begin('f');
  $('#mine').onclick = () => result();
  $('#prev').onclick = () => { if (!ans.length) return home(); ans.pop(); save('t16.ans', ans); question() };
  $('#again').onclick = home;   // 回首頁重新選版本
  $('#o0').onclick = () => pick(0); $('#o1').onclick = () => pick(1);
  $('#share').onclick = share;
  $('#dclose').onclick = () => $('#dlg').close();
  $('#dlg').onclick = e => { if (e.target === $('#dlg')) $('#dlg').close() };
  home();
})();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
