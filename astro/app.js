/* 星座命盤：畫面、星盤圖、解讀、分享。出生資料只進 localStorage['as.birth']。 */
(function () {
  'use strict';
  const A = window.ASTRO, T = window.ASTRO_TEXT, P = window.ASTRO_PLACES, $ = s => document.querySelector(s);
  const KEY = 'as.birth', URL_ = 'https://playgroundtw.com/astro/';
  const EL_COLOR = ['#ff8a6a', '#c9d86a', '#8fd4ff', '#b9a0ff'];
  const SYM = '"Apple Symbols","Segoe UI Symbol","Noto Sans Symbols2","Noto Sans Symbols",serif';
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e };
  const count = p => { try { window.goatcounter && goatcounter.count({ path: p, event: true }) } catch (e) {} };
  let data = null, info = null;

  /* ---------- 表單 ---------- */
  const place = $('#place');
  for (const [label, list] of [['台灣', P.TW], ['其他地方', P.WORLD]]) {
    const g = el('optgroup'); g.label = label;
    for (const p of list) { const o = el('option', p[0]); o.value = p[0]; g.append(o) }
    place.append(g);
  }
  { const o = el('option', '自己填經緯度…'); o.value = '*'; place.append(o) }
  const zones = Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : [...new Set([...P.TW, ...P.WORLD].map(p => p[3]))];
  for (const z of zones) { const o = el('option', z); o.value = z; $('#tz').append(o) }
  $('#tz').value = 'Asia/Taipei';
  const sync = () => { $('#custom').hidden = place.value !== '*'; $('#time').disabled = $('#noTime').checked };
  place.onchange = $('#noTime').onchange = sync;

  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s) { for (const k of ['date', 'time', 'place', 'lat', 'lon', 'tz']) if (s[k] != null) $('#' + k).value = s[k]; $('#noTime').checked = !!s.noTime }
  } catch (e) {}
  if (!place.value) place.value = '台北市';
  sync();

  function read() {
    const s = { date: $('#date').value, time: $('#time').value, noTime: $('#noTime').checked, place: place.value, lat: $('#lat').value, lon: $('#lon').value, tz: $('#tz').value };
    const y = +s.date.slice(0, 4);
    if (!/^\d{4}-\d\d-\d\d$/.test(s.date) || y < 1900 || y > 2099) return { error: '請填出生日期（1900–2099 年）' };
    if (!s.noTime && !s.time) return { error: '請填出生時間，或勾「不知道出生時間」' };
    let where;
    if (s.place === '*') {
      const lat = Number(s.lat), lon = Number(s.lon);
      if (s.lat === '' || s.lon === '' || !(Math.abs(lat) <= 89) || !(Math.abs(lon) <= 180)) return { error: '緯度填 -89～89、經度填 -180～180' };
      where = { lat, lon, tz: s.tz };
    } else {
      const p = [...P.TW, ...P.WORLD].find(x => x[0] === s.place) || P.TW[0];
      where = { lat: p[1], lon: p[2], tz: p[3] };
    }
    return { save: s, input: { date: s.date, time: s.noTime ? '' : s.time, ...where } };
  }
  $('#go').onclick = () => {
    const r = read(), err = $('#err');
    err.hidden = !r.error; err.textContent = r.error || '';
    if (r.error) return;
    try { localStorage.setItem(KEY, JSON.stringify(r.save)) } catch (e) {}
    data = A.chart(r.input); info = r;
    render(); $('#start').hidden = true; $('#result').hidden = false; scrollTo(0, 0);
    window.PGJuice && PGJuice.sfx('win'); count('astro-chart');
  };
  $('#edit').onclick = () => { $('#result').hidden = true; $('#start').hidden = false; scrollTo(0, 0) };
  $('#clear').onclick = () => {
    try { localStorage.removeItem(KEY) } catch (e) {}
    for (const id of ['date', 'time', 'lat', 'lon']) $('#' + id).value = '';
    $('#noTime').checked = false; place.value = '台北市'; data = info = null; sync(); $('#edit').onclick();
  };

  /* ---------- 結果 ---------- */
  const sign = i => T.SIGNS[i] + '座';
  const signName = p => p.maybe ? T.SIGNS[p.maybe[0]] + '或' + T.SIGNS[p.maybe[1]] : sign(p.sign);
  const degText = lon => { const d = lon % 30; return Math.floor(d) + '°' + String(Math.floor((d % 1) * 60)).padStart(2, '0') + '′' };
  function bigThree() {
    const p = data.planets, h = data.houses;
    const list = [['太陽', p.sun.sign, signName(p.sun)], ['月亮', p.moon.sign, signName(p.moon)]];
    if (h) list.push(['上升', A.signOf(h.asc), sign(A.signOf(h.asc))]);
    else list.push(['上升', null, '不知道']);
    return list;
  }
  function render() {
    const p = data.planets, h = data.houses, s = info.save;
    $('#when').textContent = `${s.date.replace(/-/g, '/')} ${s.noTime ? '' : s.time}・${s.place === '*' ? '自訂地點' : s.place}`;
    $('#noTimeNote').hidden = data.timeKnown;

    $('#big').replaceChildren(...bigThree().map(([k, i, n]) => { const d = el('div'); d.append(el('small', k), el('i', i == null ? '？' : T.GLYPH[i]), el('b', n)); return d }));

    const items = [];
    const item = (title, what, lines, house) => {
      const d = el('div', null, 'panel item'); d.append(el('h3', title), el('p', what, 'what'), ...lines.map(x => el('p', x)));
      if (house) d.append(el('p', `在${T.HOUSE[house - 1][0]}（${T.HOUSE[house - 1][1]}）：這股力量常在這個舞台上演出。`, 'house'));
      items.push(d);
    };
    const one = (k, texts) => {
      const x = p[k], lines = x.maybe ? x.maybe.map(i => `如果是${sign(i)}：${texts[i]}`) : [texts[x.sign]];
      if (x.maybe) lines.unshift('這一天剛好換星座，要知道出生時間才分得出來。');
      if (x.retro) lines.push('逆行中：這方面你習慣先往內想一輪，再拿出來。');
      item(`${T.PLANETS[k][0]}在${signName(x)}`, T.PLANETS[k][2], lines, x.house);
    };
    one('sun', T.SUN); one('moon', T.MOON);
    if (h) item(`上升${sign(A.signOf(h.asc))}`, '別人第一眼看到的你', [T.ASC[A.signOf(h.asc)]]);
    one('mercury', T.MERCURY); one('venus', T.VENUS); one('mars', T.MARS); one('jupiter', T.JUPITER); one('saturn', T.SATURN);
    const outer = ['uranus', 'neptune', 'pluto'].map(k => `${T.PLANETS[k][0]}在${signName(p[k])}` + (p[k].house ? `・${T.HOUSE[p[k].house - 1][0]}：你的${T.THEME[k]}多半冒在「${T.HOUSE[p[k].house - 1][1]}」` : ''));
    item('三顆慢星', '走得很慢，同年出生的人幾乎一樣' + (h ? '；宮位才是你的個人版本' : ''), outer);
    $('#read').replaceChildren(...items);

    const tb = el('tbody'), row = (cells, tag) => { const tr = el('tr'); cells.forEach(c => tr.append(el(tag || 'td', c))); tb.append(tr) };
    row(h ? ['行星', '星座', '度數', '宮位'] : ['行星', '星座', '度數'], 'th');
    for (const k of A.BODIES) { const x = p[k]; row([T.PLANETS[k][0] + (x.retro ? ' 逆' : ''), signName(x), x.maybe ? '—' : (data.timeKnown ? '' : '約 ') + degText(x.lon), ...(h ? [String(x.house)] : [])]) }
    if (h) { row(['上升', sign(A.signOf(h.asc)), degText(h.asc), '1']); row(['天頂', sign(A.signOf(h.mc)), degText(h.mc), '10']) }
    $('#table').replaceChildren(tb);
    if (h) $('#table').append(Object.assign(el('caption', h.system === 'whole' ? '高緯度地區改用整宮制' : '宮位制：Placidus'), { className: 'note' }));

    const max = Math.max(...data.elements);
    $('#bars').replaceChildren(...data.elements.flatMap((n, i) => { const b = el('s'); b.style.width = (n / max * 100) + '%'; b.style.background = EL_COLOR[i]; const w = el('div'); w.append(b); return [el('span', T.ELEMENTS[i]), w, el('span', String(n))] }));
    $('#elText').textContent = T.EL_TEXT[data.elements.indexOf(max)];

    const top = data.aspects.filter(a => !(['uranus', 'neptune', 'pluto'].includes(a.a) && ['uranus', 'neptune', 'pluto'].includes(a.b))).slice(0, 5);
    $('#aspWrap').hidden = !top.length;
    $('#asp').replaceChildren(...top.map(a => el('p', `${T.THEME[a.a]} × ${T.THEME[a.b]}（${T.PLANETS[a.a][0]}${T.ASPECT[a.type][0]}${T.PLANETS[a.b][0]}）：${T.ASPECT[a.type][1]}。`)));
    wheel($('#wheel'), data);
  }

  /* ---------- 星盤圖：上升在左邊（不知道時間就把牡羊 0° 放左邊），逆時針走 ---------- */
  function wheel(cv, d) {
    const x = cv.getContext('2d'), c = 360, ref = d.houses ? d.houses.asc : 0;
    const at = (lon, r) => { const t = (180 + lon - ref) * Math.PI / 180; return [c + r * Math.cos(t), c - r * Math.sin(t)] };
    const line = (a, b, color, w) => { x.strokeStyle = color; x.lineWidth = w || 2; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke() };
    const circle = (r, color, fill) => { x.beginPath(); x.arc(c, c, r, 0, 7); if (fill) { x.fillStyle = fill; x.fill() } x.strokeStyle = color; x.lineWidth = 2; x.stroke() };
    const text = (s, p, size, color, font) => { x.fillStyle = color; x.font = `400 ${size}px ${font || PGFont.family}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, ...p) };
    x.clearRect(0, 0, 720, 720);
    circle(356, '#6a70c0', '#1d2148'); circle(282, '#6a70c0'); circle(150, '#4a5096', '#171a3a');
    for (let i = 0; i < 12; i++) {
      line(at(i * 30, 282), at(i * 30, 356), '#6a70c0');
      text(T.GLYPH[i], at(i * 30 + 15, 338), 30, EL_COLOR[i % 4], SYM);
      text(T.SIGNS[i], at(i * 30 + 15, 300), 17, EL_COLOR[i % 4]);
    }
    for (let i = 0; i < 72; i++) line(at(i * 5, 282), at(i * 5, i % 2 ? 278 : 274), '#6a70c0', 1);
    if (d.houses) {
      const cu = d.houses.cusps;
      cu.forEach((v, i) => {
        const main = i % 3 === 0;
        line(at(v, 150), at(v, 282), main ? '#ffd84a' : '#4a5096', main ? 3 : 1);
        text(String(i + 1), at(v + A.norm(cu[(i + 1) % 12] - v) / 2, 170), 18, '#bcc0ea');
      });
      text('上升', at(d.houses.asc + 5, 262), 16, '#ffd84a');
      text('天頂', at(d.houses.mc + 5, 262), 16, '#ffd84a');
    }
    for (const a of d.aspects) if (a.type !== 'conj') line(at(d.planets[a.a].lon, 150), at(d.planets[a.b].lon, 150), a.type === 'trine' || a.type === 'sext' ? '#5fb8e8aa' : '#ff7a7aaa', 2);
    // 擠在一起的行星左右推開，原本位置用小線指回去
    const list = A.BODIES.map(k => ({ k, lon: d.planets[k].lon, at: d.planets[k].lon })).sort((a, b) => a.lon - b.lon);
    for (let n = 0; n < 200; n++) {
      let moved = false;
      for (let i = 0; i < list.length; i++) {
        const a = list[i], b = list[(i + 1) % list.length], gap = A.norm(b.at - a.at);
        if (gap < 9.5 || gap > 350) { const s = A.diff(b.at, a.at), push = (9.6 - s) / 2; if (push > 0) { a.at -= push; b.at += push; moved = true } }
      }
      if (!moved) break;
    }
    for (const o of list) {
      line(at(o.lon, 282), at(o.at, 244), '#8a90d8', 1);
      const p = at(o.at, 222);
      x.beginPath(); x.arc(p[0], p[1], 18, 0, 7); x.fillStyle = o.k === 'sun' || o.k === 'moon' ? '#ffd84a' : '#f1eefb'; x.fill();
      text(T.PLANETS[o.k][1], [p[0], p[1] + 1], 22, '#1a1a2a');
    }
  }

  /* ---------- 分享圖：只放星座，不放生日、時間、地點 ---------- */
  function picture(withWheel) {
    const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350;
    const x = cv.getContext('2d'); x.fillStyle = '#171a3a'; x.fillRect(0, 0, 1080, 1350);
    const text = (s, cx, y, size, color, font, align) => { x.fillStyle = color; x.textAlign = align || 'center'; x.textBaseline = 'alphabetic'; do { x.font = `400 ${size}px ${font || PGFont.family}`; size -= 2 } while (x.measureText(s).width > 1000 && size > 22); x.fillText(s, cx, y) };
    for (let i = 0; i < 70; i++) { x.fillStyle = i % 5 ? '#4a5096' : '#ffd84a'; x.fillRect((i * 397) % 1070, (i * 631) % 1340, 5, 5) }
    text('我的星座命盤', 540, 110, 72, '#ffd84a');
    const big = bigThree(), cols = big.length;
    big.forEach(([k, i, n], j) => {
      const w = 320, X = 540 - (cols * w + (cols - 1) * 24) / 2 + j * (w + 24), Y = 160, h = withWheel ? 230 : 380;
      x.fillStyle = '#252a58'; x.fillRect(X, Y, w, h);
      text(k, X + w / 2, Y + 50, 36, '#bcc0ea');
      text(i == null ? '？' : T.GLYPH[i], X + w / 2, Y + (withWheel ? 145 : 225), withWheel ? 84 : 150, i == null ? '#bcc0ea' : EL_COLOR[i % 4], SYM);
      x.font = `400 ${n.length > 4 ? 36 : 48}px ${PGFont.family}`; x.fillStyle = '#f1eefb'; x.fillText(n, X + w / 2, Y + h - 30);
    });
    if (withWheel) x.drawImage($('#wheel'), 150, 410, 780, 780);
    else {
      const first = s => s.split('。')[0] + '。';
      text(first(T.SUN[data.planets.sun.sign]), 540, 660, 48, '#f1eefb');
      text(first(T.MOON[data.planets.moon.sign]), 540, 750, 38, '#bcc0ea');
      const max = Math.max(...data.elements);
      data.elements.forEach((n, i) => {
        const Y = 850 + i * 64; text(T.ELEMENTS[i], 150, Y + 30, 40, EL_COLOR[i]);
        x.fillStyle = EL_COLOR[i]; x.fillRect(200, Y, 700 * n / max, 36); text(String(n), 940, Y + 30, 36, '#f1eefb');
      });
    }
    const q = window.PGShare && PGShare.qr(URL_);
    if (q) { const s = withWheel ? 4 : 5, z = (q.length + 8) * s, X = 1040 - z, Y = 1325 - z; x.fillStyle = '#fff'; x.fillRect(X, Y, z, z); x.fillStyle = '#000'; q.forEach((r, i) => r.forEach((v, j) => { if (v) x.fillRect(X + (j + 4) * s, Y + (i + 4) * s, s, s) })) }
    text('換你看看你的', 48, 1240, 44, '#f1eefb', null, 'left');
    text('playgroundtw.com/astro・僅供娛樂', 48, 1298, 30, '#bcc0ea', null, 'left');
    return cv;
  }
  $('#share').onclick = () => {
    if (!data || !window.PGShare) return;
    const words = '我是' + bigThree().filter(b => b[1] != null).map(b => b[0] + b[2]).join('、') + '，你呢？';
    picture($('#withWheel').checked).toBlob(blob => PGShare.send({ text: words, url: URL_, blob, file: '我的星座命盤' }), 'image/png');
    count('share-astro');
  };

  if (window.PGJuice) { const m = PGJuice.muteButton(); m.style.cssText = 'float:right;width:44px;margin:0'; $('main').prepend(m) }
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
