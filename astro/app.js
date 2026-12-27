/* 星座命盤：畫面、星盤圖、解讀、分享。出生資料只進 localStorage['as.birth']。 */
(function () {
  'use strict';
  const A = window.ASTRO, T = window.ASTRO_TEXT, P = window.ASTRO_PLACES, $ = s => document.querySelector(s);
  const KEY = 'as.birth', URL_ = 'https://playgroundtw.com/astro/';
  const PKEY = 'as.partner';
  const EL_COLOR = ['#ff8a6a', '#c9d86a', '#8fd4ff', '#b9a0ff'];
  const SYM = '"Apple Symbols","Segoe UI Symbol","Noto Sans Symbols2","Noto Sans Symbols",serif';
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e };
  const count = p => { try { window.goatcounter && goatcounter.count({ path: p, event: true }) } catch (e) {} };
  let data = null, info = null, pair = null;

  /* ---------- 表單 ---------- */
  const place = $('#place'), pplace = $('#p_place');
  const findPlace = n => [...P.TW, ...P.WORLD].find(x => x[0] === n) || P.TW[0];
  for (const sel of [place, pplace]) for (const [label, list] of [['台灣', P.TW], ['其他地方', P.WORLD]]) {
    const g = el('optgroup'); g.label = label;
    for (const p of list) { const o = el('option', p[0]); o.value = p[0]; g.append(o) }
    sel.append(g);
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
      const p = findPlace(s.place);
      where = { lat: p[1], lon: p[2], tz: p[3] };
    }
    return { save: s, input: { date: s.date, time: s.noTime ? '' : s.time, ...where } };
  }

  /* ---------- 對方資料（合盤） ---------- */
  const psync = () => { $('#p_time').disabled = $('#p_noTime').checked };
  $('#p_noTime').onchange = psync;
  try {
    const s = JSON.parse(localStorage.getItem(PKEY));
    if (s) { for (const k of ['date', 'time', 'place']) if (s[k] != null) $('#p_' + k).value = s[k]; $('#p_noTime').checked = !!s.noTime }
  } catch (e) {}
  if (!pplace.value) pplace.value = '台北市';
  psync();
  function readPartner() {
    const s = { date: $('#p_date').value, time: $('#p_time').value, noTime: $('#p_noTime').checked, place: pplace.value };
    const y = +s.date.slice(0, 4);
    if (!/^\d{4}-\d\d-\d\d$/.test(s.date) || y < 1900 || y > 2099) return { error: '請填對方的出生日期（1900–2099 年）' };
    if (!s.noTime && !s.time) return { error: '請填出生時間，或勾「不知道對方的出生時間」' };
    const p = findPlace(s.place);
    return { save: s, input: { date: s.date, time: s.noTime ? '' : s.time, lat: p[1], lon: p[2], tz: p[3] } };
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
    try { localStorage.removeItem(KEY); localStorage.removeItem(PKEY) } catch (e) {}
    for (const id of ['date', 'time', 'lat', 'lon', 'p_date', 'p_time']) $('#' + id).value = '';
    $('#noTime').checked = $('#p_noTime').checked = false; place.value = pplace.value = '台北市'; data = info = pair = null; sync(); psync(); closeMatch(); $('#edit').onclick();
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
    today(); closeMatch();
  }

  /* ---------- 今日提醒 ---------- */
  function today() {
    const n = new Date(), two = v => String(v).padStart(2, '0'), date = `${n.getFullYear()}-${two(n.getMonth() + 1)}-${two(n.getDate())}`;
    const d = A.daily(data, date, 'Asia/Taipei'), box = $('#today');
    const lines = [el('h3', `今日提醒 ${n.getMonth() + 1}/${n.getDate()}`), el('p', T.DAY_PHASE[d.phase])];
    if (d.hit) lines.push(el('p', (d.hit.good ? T.DAY_GOOD : T.DAY_TENSE)[d.hit.n]));
    lines.push(el('p', '今日小任務：' + T.DAY_TASK[(d.day + data.planets.sun.sign * 5) % T.DAY_TASK.length], 'task'));
    box.replaceChildren(...lines);
  }
  // 頁面放到隔天再回來看，換成新的一天
  document.addEventListener('visibilitychange', () => { if (!document.hidden && data) today() });

  /* ---------- 合盤 ---------- */
  function closeMatch() { $('#match').hidden = $('#matchResult').hidden = true; $('#openMatch').setAttribute('aria-expanded', 'false') }
  $('#openMatch').onclick = () => { const open = $('#match').hidden; $('#match').hidden = !open; $('#openMatch').setAttribute('aria-expanded', String(open)) };
  const level = v => v >= 75 ? 0 : v >= 60 ? 1 : 2;
  const verdict = v => T.VERDICT.find(x => v >= x[0])[1];
  $('#p_go').onclick = () => {
    const r = readPartner(), err = $('#p_err');
    err.hidden = !r.error; err.textContent = r.error || '';
    if (r.error || !data) return;
    try { localStorage.setItem(PKEY, JSON.stringify(r.save)) } catch (e) {}
    const other = A.chart(r.input), m = A.match(data, other);
    pair = { other, m };
    $('#m_pair').textContent = `你（太陽${signName(data.planets.sun)}）× 對方（太陽${signName(other.planets.sun)}）`;
    $('#m_total').textContent = m.total + ' 分';
    $('#m_verdict').textContent = verdict(m.total);
    const items = Object.entries(T.MATCH_NAME).map(([k, [name, what]]) => { const d = el('div', null, 'panel item'); d.append(el('h3', `${name} ${m.scores[k]}`), el('p', what, 'what'), el('p', T.MATCH_TEXT[k][level(m.scores[k])])); return d });
    if (m.hits.length) {
      const nm = k => k === 'asc' ? '上升' : T.PLANETS[k][0], d = el('div', null, 'panel item');
      d.append(el('h3', '你們之間最明顯的連線'), ...m.hits.slice(0, 3).map(h => el('p', `你的${nm(h.a)} × 對方的${nm(h.b)}（${T.ASPECT[h.type][0]}）：${T.ASPECT[h.type][1]}。`)));
      items.push(d);
    }
    if (!other.timeKnown || !data.timeKnown) items.push(el('p', '有人沒填出生時間：上升不列入，月亮可能有誤差。', 'note'));
    $('#m_items').replaceChildren(...items);
    $('#matchResult').hidden = false; $('#matchResult').scrollIntoView({ block: 'start' });
    window.PGJuice && PGJuice.sfx('good'); count('astro-match');
  };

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

  /* ---------- 分享圖：只放星座和分數，不放生日、時間、地點 ---------- */
  function canvas() {
    const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350;
    const x = cv.getContext('2d'), bg = x.createLinearGradient(0, 0, 0, 1350);
    bg.addColorStop(0, '#2b2f6e'); bg.addColorStop(1, '#10122a'); x.fillStyle = bg; x.fillRect(0, 0, 1080, 1350);
    for (let i = 0; i < 90; i++) { const z = i % 9 ? 4 : 8; x.fillStyle = i % 7 ? '#6a70c0' : '#ffd84a'; x.fillRect((i * 397) % 1070, (i * 631) % 1340, z, z) }
    const text = (s, X, y, size, color, o = {}) => { x.fillStyle = color; x.textAlign = o.align || 'center'; x.textBaseline = o.base || 'alphabetic'; do { x.font = `400 ${size}px ${o.font || PGFont.family}`; size -= 2 } while (x.measureText(s).width > (o.w || 1000) && size > 22); x.fillText(s, X, y) };
    const card = (X, Y, w, h) => { x.fillStyle = '#080a1c'; x.fillRect(X + 10, Y + 10, w, h); x.fillStyle = '#252a58'; x.fillRect(X, Y, w, h); x.strokeStyle = '#6a70c0'; x.lineWidth = 4; x.strokeRect(X, Y, w, h) };
    const disc = (X, Y, r, i) => { x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = i == null ? '#6a70c0' : EL_COLOR[i % 4]; x.fill(); text(i == null ? '？' : T.GLYPH[i], X, Y + r * .06, Math.round(r * 1.25), '#171a3a', { font: SYM, base: 'middle' }) };
    return { cv, x, text, card, disc };
  }
  function foot({ x, text }, words) {
    const q = window.PGShare && PGShare.qr(URL_);
    if (q) { const s = 4, z = (q.length + 8) * s, X = 1040 - z, Y = 1325 - z; x.fillStyle = '#fff'; x.fillRect(X, Y, z, z); x.fillStyle = '#000'; q.forEach((r, i) => r.forEach((v, j) => { if (v) x.fillRect(X + (j + 4) * s, Y + (i + 4) * s, s, s) })) }
    text(words, 48, 1244, 44, '#f1eefb', { align: 'left', w: 780 });
    text('playgroundtw.com/astro・僅供娛樂', 48, 1298, 30, '#bcc0ea', { align: 'left', w: 780 });
  }
  const first = s => s.replace('第一印象：', '').split('。')[0] + '。';
  function picture(withWheel) {
    const k = canvas(), { cv, x, text, card, disc } = k, big = bigThree();
    text('我的星座三本命', 540, 110, 76, '#ffd84a');
    if (withWheel) {
      big.forEach(([name, i, n], j) => { const X = 48 + j * 336; card(X, 160, 312, 220); text(name, X + 156, 206, 34, '#bcc0ea'); disc(X + 156, 272, 52, i); text(n, X + 156, 362, 42, '#f1eefb', { w: 290 }) });
      x.drawImage($('#wheel'), 150, 410, 780, 780);
    } else {
      const what = { 太陽: '太陽・你的核心', 月亮: '月亮・你的內心', 上升: '上升・第一印象' }, texts = { 太陽: T.SUN, 月亮: T.MOON, 上升: T.ASC };
      big.forEach(([name, i, n], j) => {
        const Y = 160 + j * 330; card(60, Y, 950, 298); disc(215, Y + 149, 112, i);
        const L = { align: 'left', w: 610 };
        text(what[name], 370, Y + 76, 34, i == null ? '#bcc0ea' : EL_COLOR[i % 4], L);
        text(n, 370, Y + 182, 92, '#f1eefb', L);
        text(i == null ? '要出生時間才算得出來' : first(texts[name][i]), 370, Y + 250, 32, '#bcc0ea', L);
      });
    }
    foot(k, '換你看看你的'); return cv;
  }
  function matchPicture() {
    const k = canvas(), { cv, x, text, card, disc } = k, m = pair.m;
    text('我們的星座合盤', 540, 110, 76, '#ffd84a');
    [['我', data, 290], ['對方', pair.other, 790]].forEach(([who, c, X]) => {
      card(X - 230, 160, 460, 420); text(who, X, 220, 38, '#bcc0ea'); disc(X, 340, 92, c.planets.sun.sign);
      text('太陽' + signName(c.planets.sun), X, 490, 44, '#f1eefb', { w: 430 });
      text('月亮' + signName(c.planets.moon), X, 548, 34, '#bcc0ea', { w: 430 });
    });
    text('♥', 540, 390, 70, '#ff8a9a', { font: SYM });
    text(m.total + ' 分', 540, 760, 170, '#ffd84a');
    text(verdict(m.total), 540, 840, 44, '#f1eefb');
    Object.entries(T.MATCH_NAME).forEach(([key, [name]], i) => {
      const Y = 900 + i * 62; text(name, 150, Y + 32, 40, '#f1eefb');
      x.fillStyle = '#3a4080'; x.fillRect(220, Y, 700, 36); x.fillStyle = EL_COLOR[i]; x.fillRect(220, Y, 7 * m.scores[key], 36);
      text(String(m.scores[key]), 975, Y + 32, 36, '#f1eefb');
    });
    foot(k, '你跟誰最合？'); return cv;
  }
  const send = (cv, words, file) => cv.toBlob(blob => PGShare.send({ text: words, url: URL_, blob, file }), 'image/png');
  $('#share').onclick = () => {
    if (!data || !window.PGShare) return;
    const words = '我是' + bigThree().filter(b => b[1] != null).map(b => b[0] + b[2]).join('、') + '，你呢？';
    send(picture($('#withWheel').checked), words, '我的星座卡'); count('share-astro');
  };
  $('#m_share').onclick = () => {
    if (!pair || !window.PGShare) return;
    send(matchPicture(), `我們的星座合盤 ${pair.m.total} 分，你跟誰最合？`, '星座合盤'); count('share-astro-match');
  };

  if (window.PGJuice) { const m = PGJuice.muteButton(); m.style.cssText = 'float:right;width:44px;margin:0'; $('main').prepend(m) }
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
