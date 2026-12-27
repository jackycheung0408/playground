/* 姓名學：畫面、分享。姓名只進 localStorage['xm.name']。 */
(function () {
  'use strict';
  const X = window.XM, T = window.XM_TEXT, $ = s => document.querySelector(s);
  const KEY = 'xm.name', URL_ = 'https://playgroundtw.com/xingming/';
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e };
  const count = p => { try { window.goatcounter && goatcounter.count({ path: p, event: true }) } catch (e) {} };
  let own = {}, cur = null; // own：使用者改過或自己填的筆劃 {字: 劃}

  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s) { $('#sur').value = s.sur || ''; $('#given').value = s.given || ''; own = s.own || {} }
  } catch (e) {}

  const value = c => own[c] != null ? own[c] : X.strokes(c);
  const nameChars = () => [...X.chars($('#sur').value).slice(0, 2), ...X.chars($('#given').value).slice(0, 2)];

  /* 邊打邊列出每個字的筆劃 */
  function chips() {
    const list = nameChars();
    $('#chips').replaceChildren(...list.map(c => {
      const d = el('div'), i = el('input');
      i.type = 'number'; i.inputMode = 'numeric'; i.min = 1; i.max = 64; i.value = value(c) || ''; i.placeholder = '?';
      i.setAttribute('aria-label', c + ' 的筆劃');
      i.classList.toggle('miss', !value(c));
      i.oninput = () => {
        const n = Math.floor(+i.value);
        if (n >= 1 && n <= 64) own[c] = n; else delete own[c];
        i.classList.toggle('miss', !value(c));
        for (const o of $('#chips').querySelectorAll('input')) if (o !== i && o.getAttribute('aria-label') === i.getAttribute('aria-label')) o.value = i.value;
      };
      d.append(el('b', c), i); return d;
    }));
    $('#chipNote').hidden = !list.length;
    const miss = list.filter(c => !value(c)), simp = list.filter(X.isSimplified);
    const msg = [];
    if (simp.length) msg.push(`「${simp.join('、')}」看起來是簡體字，請改打繁體再算。`);
    if (miss.length) msg.push(`查不到「${miss.join('、')}」的筆劃，請自己在框裡填康熙筆劃。`);
    $('#warn').textContent = msg.join(''); $('#warn').hidden = !msg.length;
  }
  $('#sur').oninput = $('#given').oninput = chips;
  chips();

  $('#go').onclick = () => {
    const sur = X.clean($('#sur').value), given = X.clean($('#given').value);
    let error = X.check(sur, given);
    const miss = error ? [] : nameChars().filter(c => !value(c));
    if (miss.length) error = `請先填「${miss.join('、')}」的筆劃`;
    $('#err').hidden = !error; $('#err').textContent = error;
    if (error) return;
    const kept = {}; for (const c of nameChars()) if (own[c] != null) kept[c] = own[c];
    try { localStorage.setItem(KEY, JSON.stringify({ sur, given, own: kept })) } catch (e) {}
    const s = [...sur].map(value), g = [...given].map(value);
    cur = { sur, given, s, g, ...X.analyze(s, g, n => T.N81[n - 1][0]) };
    render(); $('#start').hidden = true; $('#result').hidden = false; scrollTo(0, 0);
    window.PGJuice && PGJuice.sfx('win'); count('xingming-calc');
  };
  $('#edit').onclick = () => { $('#result').hidden = true; $('#start').hidden = false; scrollTo(0, 0) };
  $('#clear').onclick = () => {
    try { localStorage.removeItem(KEY) } catch (e) {}
    $('#sur').value = $('#given').value = ''; own = {}; cur = null; chips(); $('#edit').onclick();
  };

  const verdict = () => T.VERDICT.find(v => cur.score >= v[0]);
  const info = k => { const n = cur.five[k], m = X.num81(n), [lv, title, text] = T.N81[m - 1]; return { n, lv, title, text, el: X.element(n) } };

  function render() {
    $('#who').textContent = cur.sur + cur.given;
    $('#whoStrokes').textContent = [...cur.sur + cur.given].map((c, i) => `${c} ${[...cur.s, ...cur.g][i]} 劃`).join('・');
    $('#score').textContent = cur.score;
    $('#verdict').textContent = verdict()[1]; $('#verdictText').textContent = verdict()[2];

    $('#five').replaceChildren(...Object.keys(T.GRID).map(k => {
      const x = info(k), d = el('div');
      d.append(el('small', T.GRID[k][0]), el('b', String(x.n)), el('i', k === 'tian' ? x.el : T.LEVELS[x.lv], k === 'tian' ? '' : 'lv' + x.lv));
      return d;
    }));

    $('#san').replaceChildren(...['天', '人', '地'].map((k, i) => { const d = el('div'); d.append(el('small', k), el('b', cur.san[i])); return d }));
    $('#nature').textContent = `人格屬${cur.san[1]}：${T.NATURE[cur.san[1]]}`;
    $('#up').textContent = '天與人：' + T.UP[cur.up];
    $('#down').textContent = '地與人：' + T.DOWN[cur.down];

    $('#read').replaceChildren(...['ren', 'zong', 'di', 'wai', 'tian'].map(k => {
      const x = info(k), [name, what, note] = T.GRID[k], d = el('div', null, 'panel item'), h = el('h3', `${name} ${x.n}（${x.el}）`);
      if (k !== 'tian') h.append(el('span', `${T.LEVELS[x.lv]}・${x.title}`, 'lv' + x.lv));
      d.append(h, el('p', `${what}。${note}`, 'what'));
      if (k !== 'tian') d.append(el('p', x.text));
      return d;
    }));
  }

  /* ---------- 分享圖：預設只放姓，名用○；不放筆劃（免得反推名字） ---------- */
  function picture(full) {
    const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350;
    const x = cv.getContext('2d');
    const box = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h) };
    const text = (s, cx, y, size, color, align) => { x.fillStyle = color; x.textAlign = align || 'center'; x.textBaseline = 'alphabetic'; do { x.font = PGFont.css(size); size -= 2 } while (x.measureText(s).width > 940 && size > 22); x.fillText(s, cx, y) };
    box(0, 0, 1080, 1350, '#f1e8d3');
    x.strokeStyle = '#a8382a'; x.lineWidth = 8; x.strokeRect(32, 32, 1016, 1286); x.lineWidth = 2; x.strokeRect(50, 50, 980, 1250);
    text('姓 名 學', 540, 140, 56, '#a8382a');
    text(full ? cur.sur + cur.given : cur.sur + '○'.repeat([...cur.given].length), 540, 300, 128, '#1c1a17');
    text(String(cur.score), 540, 560, 220, '#a8382a');
    text(verdict()[1], 540, 650, 56, '#1c1a17');
    ['ren', 'zong', 'di', 'wai'].forEach((k, i) => {
      const v = info(k), a = 90 + i * 228;
      box(a, 710, 216, 200, '#e4d8bb');
      text(T.GRID[k][0], a + 108, 762, 36, '#6b604c');
      text(T.LEVELS[v.lv], a + 108, 836, v.lv === 3 ? 42 : 54, '#a8382a');
      text(v.title, a + 108, 890, 36, '#1c1a17');
    });
    text('三才　' + cur.san.join(' · '), 540, 975, 52, '#1c1a17');
    text(T.NATURE[cur.san[1]].split('；')[0] + '。', 540, 1035, 34, '#6b604c');
    const q = window.PGShare && PGShare.qr(URL_);
    if (q) { const s = 5, z = (q.length + 8) * s, a = 1005 - z, b = 1275 - z; box(a, b, z, z, '#fff'); q.forEach((r, i) => r.forEach((v, j) => { if (v) box(a + (j + 4) * s, b + (i + 4) * s, s, s, '#000') })) }
    text('換你算算看', 90, 1190, 46, '#1c1a17', 'left');
    text('playgroundtw.com/xingming・僅供娛樂', 90, 1250, 30, '#6b604c', 'left');
    return cv;
  }
  $('#share').onclick = () => {
    if (!cur || !window.PGShare) return;
    const words = `我的姓名學分數 ${cur.score} 分（${verdict()[1]}），你的名字幾分？`;
    const full = $('#full').checked;
    (document.fonts ? document.fonts.load('40px Cubic11', words) : Promise.resolve()).catch(() => {}).then(() =>
      picture(full).toBlob(blob => PGShare.send({ text: words, url: URL_, blob, file: '我的姓名學' }), 'image/png'));
    count('share-xingming');
  };

  if (window.PGJuice) { const m = PGJuice.muteButton(); m.style.cssText = 'float:right;width:44px;margin:0'; $('main').prepend(m) }
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
