// 陣頭護遶境：畫面與操作
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const ls = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) { } } };
  const cv = $('#cv'), cx = cv.getContext('2d');
  const KEYS = Object.keys(PD.TOWERS);
  const TC = { drum: '#d8432a', lion: '#e8b020', fire: '#ff6a2a', flag: '#3a8ae0' };
  let G = null, pick = 'drum', sel = null, speed = 1, acc = 0, last = 0, raf = 0, paid = true, C = 40;

  $('#build').innerHTML = KEYS.map(k => { const T = PD.TOWERS[k]; return `<button class="tw" data-k="${k}"><span class="e">${T.e}</span>${T.n.slice(0, 2)} $${T.cost}</button>` }).join('');
  $('#build').onclick = e => { const b = e.target.closest('.tw'); if (!b) return; pick = b.dataset.k; sel = null; ui() };
  let daily = false;
  $('#start').onclick = () => start(false); $('#startD').onclick = () => start(true); $('#again').onclick = () => start(daily);
  $('#back').onclick = () => { $('#end').hidden = true; $('#game').hidden = true; $('#title').hidden = false; $('.home').hidden = false; showTitle() };
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('parade') };
  $('#spd').onclick = () => { speed = speed == 1 ? 2 : speed == 2 ? 3 : 1; $('#spd').textContent = speed + '×' };
  $('#go').onclick = () => { if (G && PD.startWave(G)) { paid = false; beep(330); ui() } };
  $('#up').onclick = () => { if (sel && PD.upgrade(G, sel)) { beep(660); ui() } else toast('香油錢不夠') };
  $('#sell').onclick = () => { if (sel) { PD.sell(G, sel); sel = null; ui() } };

  let tt = 0;
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 1200) }
  // 聲音：全站 PGJuice（pg.mute）；原本沒有靜音設定
  const SFX = { 330: 'tap', 660: 'good', 520: 'put', 140: 'bad' };
  function beep(f) { if (window.PGJuice) PGJuice.sfx(SFX[f] || 'tap') }

  function showTitle() { const d = PD.makeDay(PD.twDate()); $('#mapn').textContent = PD.MAPS[d.mi].n + `（${PD.MAPS[d.mi].paths.length} 條路）`; const b = +ls.get('pd.best') || 0; $('#best').textContent = b ? '我的最佳 ' + b.toLocaleString() : '' }
  showTitle();
  if (window.PGJuice) { $('#hud').appendChild(PGJuice.muteButton()); const mt = PGJuice.muteButton(); mt.id = 'mute2'; document.querySelector('#title .box').appendChild(mt) }
  // 成品圖：標題＋最後戰況＋分數
  function pic() {
    const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#7a2010'); bg.addColorStop(1, '#2a0d0d'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.fillStyle = '#ffd98a'; g.font = '900 84px Cubic11,system-ui,sans-serif'; g.fillText('陣頭護遶境', W / 2, 130);
    g.fillStyle = '#f0d0b8'; g.font = '700 42px Cubic11,system-ui,sans-serif'; g.fillText($('#endt').textContent, W / 2, 200);
    const sw = cv.width, sh = cv.height, sc = Math.min(960 / sw, 700 / sh), dw = sw * sc, dh = sh * sc;
    try { g.drawImage(cv, (W - dw) / 2, 250, dw, dh) } catch (e) { }
    g.fillStyle = '#ffc83c'; g.font = '900 150px Cubic11,system-ui,sans-serif'; g.fillText($('#big').textContent, W / 2, 1100);
    g.fillStyle = '#f3dcc8'; g.font = '700 38px Cubic11,system-ui,sans-serif'; g.fillText($('#ends').textContent.slice(0, 26), W / 2, 1180);
    return c;
  }
  const setPic = () => { if (window.PGBoard) PGBoard.pics.parade = pic }; setPic(); addEventListener('load', setPic);

  function start(d) {
    daily = !!d; G = PD.newGame(daily ? PD.twDate() : 'free' + Math.random().toString(36).slice(2)); sel = null; paid = true; speed = 1; $('#spd').textContent = '1×';
    $('#title').hidden = true; $('#end').hidden = true; $('#game').hidden = false; $('.home').hidden = true;
    fit(); ui(); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function fit() {
    const w = $('#wrap').clientWidth, h = $('#wrap').clientHeight; C = Math.floor(Math.min(w / PD.COLS, h / PD.ROWS));
    const dpr = window.devicePixelRatio || 1; cv.width = C * PD.COLS * dpr; cv.height = C * PD.ROWS * dpr; cv.style.width = C * PD.COLS + 'px'; cv.style.height = C * PD.ROWS + 'px'; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  addEventListener('resize', () => { if (G) fit() });

  cv.addEventListener('pointerdown', e => {
    if (!G || G.over) return; const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / C), y = Math.floor((e.clientY - r.top) / C);
    const t = PD.towerAt(G, x, y);
    if (t) { sel = sel === t ? null : t; ui(); return }
    if (G.road.has(x + ',' + y)) { sel = null; ui(); return }
    if (PD.build(G, pick, x, y)) { sel = null; beep(520); const nt = PD.towerAt(G, x, y), cs = PD.combosOf(G, nt); if (cs.length) toast('組合技！' + cs.map(c => c.n).join('、')); ui() }
    else if (G.gold < PD.TOWERS[pick].cost) toast('香油錢不夠');
  });

  const EN = PD.ENEMIES;
  function ui() {
    if (!G) return;
    $('#wv').textContent = G.wave; $('#lv').textContent = G.lives; $('#gd').textContent = G.gold;
    for (const b of document.querySelectorAll('.tw')) { b.classList.toggle('sel', !sel && b.dataset.k == pick); b.disabled = G.gold < PD.TOWERS[b.dataset.k].cost }
    const between = PD.between(G);
    $('#go').disabled = !between || G.wave >= PD.WAVES; $('#go').textContent = G.wave ? `第 ${G.wave + 1} 波` : '開始第 1 波';
    const pv = PD.wavePreview(G, G.wave + 1);
    $('#next').innerHTML = pv ? `<span>下一波：${Object.entries(pv.by).map(([k, n]) => EN[k].n + '×' + n).join(' ')}</span><span>${pv.lanes.map((n, i) => '路' + '甲乙丙'[i] + ' ' + n).join('・')}</span>` : '<span>最後一波了，撐住！</span>';
    if (sel) {
      const T = PD.TOWERS[sel.k], s = PD.stats(G, sel), cs = PD.combosOf(G, sel), uc = PD.upCost(sel);
      $('#info').innerHTML = `${T.e} <b>${T.n} Lv${sel.lv}</b> 傷害 ${Math.round(s.dmg)}・射程 ${s.range.toFixed(1)}${cs.length ? '・<b>' + cs.map(c => c.n + '（' + c.d + '）').join('、') + '</b>' : ''}`;
      $('#up').hidden = false; $('#up').textContent = uc ? `升級 $${uc}` : '已滿級'; $('#up').disabled = !uc;
      $('#sell').hidden = false; $('#sell').textContent = `收陣 +$${PD.sellVal(sel)}`;
    } else {
      const T = PD.TOWERS[pick]; $('#info').innerHTML = `${T.e} <b>${T.n}</b>：${T.d}。點路旁空地佈陣。`;
      $('#up').hidden = true; $('#sell').hidden = true;
    }
  }

  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (G && !G.over) {
      acc += dt * speed; let n = 0; const hp = G.lives;
      while (acc >= PD.DT && n++ < 20) { PD.step(G); acc -= PD.DT }
      if (G.lives < hp) { beep(140); if (window.PGJuice) PGJuice.shake($('#wrap')) }
      if (!paid && PD.between(G)) { paid = true; const g = PD.interest(G); toast(`第 ${G.wave} 波擋住！香油錢 +${g}`); if (window.PGJuice) { PGJuice.sfx('coin'); PGJuice.pop($('#hud .g')); PGJuice.float($('#hud .g'), '+' + g) } ui() }
      if (G.over) return end();
      if ((now | 0) % 6 == 0 || n) hud();
    }
    draw(); raf = requestAnimationFrame(loop);
  }
  let lh = '';
  function hud() { const k = G.gold + '|' + G.lives + '|' + PD.between(G); if (k != lh) { lh = k; ui() } }

  function draw() {
    const W = C * PD.COLS, H = C * PD.ROWS;
    cx.fillStyle = '#3a5a2a'; cx.fillRect(0, 0, W, H);
    for (let y = 0; y < PD.ROWS; y++) for (let x = 0; x < PD.COLS; x++) {
      if (G.road.has(x + ',' + y)) { cx.fillStyle = '#c8a878'; cx.fillRect(x * C, y * C, C, C); cx.fillStyle = 'rgba(120,80,40,.25)'; cx.fillRect(x * C + 2, y * C + 2, C - 4, C - 4) }
      else if ((x + y) % 2) { cx.fillStyle = 'rgba(255,255,255,.04)'; cx.fillRect(x * C, y * C, C, C) }
    }
    // 廟口與起點
    const ends = new Set(), starts = new Set();
    for (const p of G.map.paths) { starts.add(p[0].join()); ends.add(p[p.length - 1].join()) }
    cx.font = `${C * .7}px Cubic11,system-ui`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    const mark = (s, bg, t) => { const [x, y] = s.split(',').map(Number); cx.fillStyle = bg; cx.beginPath(); cx.roundRect(x * C + 2, y * C + 2, C - 4, C - 4, 6); cx.fill(); cx.fillStyle = '#ffe9a0'; cx.font = `900 ${C * .5}px Cubic11,system-ui`; cx.fillText(t, (x + .5) * C, (y + .5) * C + 1) };
    for (const s of ends) mark(s, '#b8281e', '廟'); for (const s of starts) mark(s, '#4a3a6a', '妖');
    // 路名
    G.map.paths.forEach((p, i) => { if (G.paths.length < 2) return; const others = new Set(G.map.paths.filter(o => o !== p).flatMap(o => PD.expand(o).map(c => c.join()))), q = PD.expand(p).filter(c => !others.has(c.join())); if (!q.length) return; const [x, y] = q[Math.floor(q.length / 2)]; cx.fillStyle = 'rgba(60,30,10,.6)'; cx.font = `bold ${C * .38}px Cubic11,system-ui`; cx.fillText('甲乙丙'[i], (x + .5) * C, (y + .5) * C) });
    // 陣頭
    for (const t of G.towers) {
      const X = t.x * C, Y = t.y * C;
      cx.fillStyle = TC[t.k]; cx.beginPath(); cx.roundRect(X + 3, Y + 3, C - 6, C - 6, C * .25); cx.fill();
      if (PD.combosOf(G, t).length) { cx.strokeStyle = '#ffe060'; cx.lineWidth = 2; cx.stroke() }
      cx.font = `${C * .55}px Cubic11,system-ui`; cx.fillText(PD.TOWERS[t.k].e, X + C / 2, Y + C / 2 + 1);
      cx.fillStyle = '#ffe060'; for (let i = 0; i < t.lv; i++) { cx.beginPath(); cx.arc(X + C * .25 + i * C * .25, Y + C - 5, 2.5, 0, 7); cx.fill() }
    }
    if (sel) { const s = PD.stats(G, sel); cx.strokeStyle = 'rgba(255,230,120,.8)'; cx.lineWidth = 2; cx.beginPath(); cx.arc((sel.x + .5) * C, (sel.y + .5) * C, s.range * C, 0, 7); cx.stroke(); cx.fillStyle = 'rgba(255,230,120,.1)'; cx.fill() }
    // 妖怪
    for (const f of G.foes) {
      const E = EN[f.k], r = (E.boss ? .42 : .26) * C, X = f.x * C, Y = f.y * C;
      cx.globalAlpha = E.hide && !f.seen ? .25 : 1;
      cx.fillStyle = E.c; cx.beginPath(); cx.arc(X, Y, r, 0, 7); cx.fill();
      cx.fillStyle = '#200'; cx.beginPath(); cx.arc(X - r * .35, Y - r * .1, r * .15, 0, 7); cx.arc(X + r * .35, Y - r * .1, r * .15, 0, 7); cx.fill();
      if (E.boss) { cx.fillStyle = '#ffd040'; cx.fillRect(X - r * .6, Y - r * 1.1, r * 1.2, r * .3) }
      if (f.slow > 0) { cx.strokeStyle = '#7ac0ff'; cx.lineWidth = 2; cx.stroke() }
      if (f.burnT > 0) { cx.fillStyle = '#ff7020'; cx.fillRect(X + r * .5, Y - r, 3, 3) }
      cx.globalAlpha = 1;
      cx.fillStyle = '#300'; cx.fillRect(X - r, Y - r - 6, r * 2, 3); cx.fillStyle = '#5f5'; cx.fillRect(X - r, Y - r - 6, r * 2 * Math.max(0, f.hp / f.max), 3);
    }
    for (const e of G.fx) {
      if (e.k == 'ring') { cx.strokeStyle = `rgba(255,120,80,${e.t * 2})`; cx.lineWidth = 3; cx.beginPath(); cx.arc(e.x * C, e.y * C, e.r * C * (1.1 - e.t * 2), 0, 7); cx.stroke() }
      else if (e.k == 'boom') { cx.fillStyle = `rgba(255,160,40,${e.t * 2})`; cx.beginPath(); cx.arc(e.x * C, e.y * C, e.r * C, 0, 7); cx.fill() }
      else if (e.k == 'shot') { cx.strokeStyle = TC[e.c]; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(e.x * C, e.y * C); cx.lineTo(e.x2 * C, e.y2 * C); cx.stroke() }
      else if (e.k == 'pop') { cx.fillStyle = `rgba(255,220,80,${e.t * 2.5})`; cx.font = `bold ${C * .35}px Cubic11,system-ui`; cx.fillText('+' + e.g, e.x * C, (e.y - (0.4 - e.t)) * C) }
    }
  }

  function end() {
    draw(); const sc = G.score, b = +ls.get('pd.best') || 0; if (sc > b) ls.set('pd.best', sc);
    $('#endt').textContent = G.won ? '遶境平安 🎉' : '廟口失守';
    $('#big').textContent = sc.toLocaleString();
    $('#ends').textContent = `擋到第 ${G.wave} 波・收妖 ${G.kills} 隻・剩 ${G.lives} 盞燈${sc > b ? '・新紀錄！' : ''}`;
    $('#game').hidden = true; $('#end').hidden = false;
    if (window.PGJuice) { PGJuice.sfx(G.won ? 'win' : 'bad'); PGJuice.pop($('#big')) }
    if (window.PGBoard) try { daily ? PGBoard.submitDaily('parade', PD.validScore(sc) ? sc : null, $('#board')) : PGBoard.submit('parade', PD.validScore(sc) ? sc : null, $('#board')) } catch (e) { }
  }
})();
