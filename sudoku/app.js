(function () {
  'use strict';
  const S = window.SudokuCore, $ = id => document.getElementById(id);
  const VN = { classic: '一般', killer: '殺手', arrow: '箭頭' }, DN = ['易', '中', '難'];
  const RULE = { classic: '每行、每列、每宮 1–9 各一次', killer: '籠內相加＝角落數字，籠內不重複', arrow: '圓圈＝箭身相加' };
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} } };
  const today = () => { const d = new Date(Date.now() + 8 * 3600e3); return d.toISOString().slice(0, 10) };   // 台灣日期
  const dailyVariant = day => ['classic', 'killer', 'arrow'][Math.floor(Date.parse(day) / 864e5) % 3];
  let errOn = ls.get('sdk.err', true), P = null, st = null, sel = -1, noteMode = false, tick = null;
  const fmt = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

  // ---- 選單 ----
  document.querySelectorAll('[data-v]').forEach(row => DN.forEach((n, d) => { const b = document.createElement('button'); b.className = 'b'; b.textContent = n; b.onclick = () => start(row.dataset.v, d, 'r' + Date.now()); row.appendChild(b) }));
  const dv = dailyVariant(today()); $('dailyName').textContent = '· ' + VN[dv] + '數獨（中）';
  $('dailyBtn').onclick = () => { const sv = ls.get('sdk.save'); if (sv && sv.daily == today() && !sv.done) return resume(sv); start(dv, 1, 'day-' + today(), today()) };
  $('contBtn').onclick = () => resume(ls.get('sdk.save'));
  const setErr = () => { $('errTog').textContent = errOn ? '開' : '關'; $('errBtn').classList.toggle('on', errOn) };
  $('errTog').onclick = $('errBtn').onclick = () => { errOn = !errOn; ls.set('sdk.err', errOn); setErr(); if (P) draw() };
  function menu() {
    clearInterval(tick); $('game').hidden = true; $('menu').hidden = false; P = null;
    const sv = ls.get('sdk.save'); $('contCard').hidden = !(sv && !sv.done && !sv.daily);
    const dd = ls.get('sdk.daily', {}); $('dailyInfo').textContent = dd[today()] ? '今天已完成：' + fmt(dd[today()]) + '（可重玩，只算第一次）' : '全球比秒數，每天換一種變體';
    const b = ls.get('sdk.best', {}); $('best').textContent = Object.keys(b).length ? '最快：' + Object.entries(b).map(([k, v]) => VN[k.split('-')[0]] + DN[k.split('-')[1]] + ' ' + fmt(v)).join('、') : '';
  }
  // ---- 開局 ----
  function start(v, d, seed, daily) {
    $('busy').hidden = false;
    setTimeout(() => { P = S.generate(v, d, seed); $('busy').hidden = true;
      st = { v, d, seed, daily: daily || null, val: P.givens.slice(), notes: new Array(81).fill(0), hist: [], t: 0, mist: 0, done: false };
      enter() }, 30);
  }
  function resume(sv) { if (!sv) return; $('busy').hidden = false; setTimeout(() => { P = S.generate(sv.v, sv.d, sv.seed); st = sv; $('busy').hidden = true; enter() }, 30) }
  function enter() {
    $('menu').hidden = true; $('game').hidden = false; sel = -1; noteMode = false; $('note').classList.remove('on');
    $('gname').textContent = (st.daily ? '今日 · ' : '') + VN[st.v] + ' · ' + DN[st.d]; $('rule').textContent = RULE[st.v];
    build(); draw(); clearInterval(tick);
    tick = setInterval(() => { if (document.hidden || st.done) return; st.t++; $('timer').textContent = fmt(st.t); if (st.t % 5 == 0) save() }, 1000);
    $('timer').textContent = fmt(st.t);
  }
  const save = () => ls.set('sdk.save', st);
  // ---- 盤面 ----
  const cells = [];
  function build() {
    const g = $('grid'); g.innerHTML = ''; cells.length = 0;
    for (let i = 0; i < 81; i++) { const c = document.createElement('div'); c.className = 'c' + (S.C(i) % 3 == 2 && S.C(i) < 8 ? ' br' : '') + (S.R(i) % 3 == 2 && S.R(i) < 8 ? ' bb' : '');
      c.onpointerdown = e => { e.preventDefault(); sel = i; draw() }; g.appendChild(c); cells.push(c) }
    const ov = $('ov'); let s = '';
    if (st.v == 'killer') { const own = new Array(81).fill(-1); P.cons.forEach((c, k) => c.cells.forEach(x => own[x] = k)); const m = .1;
      P.cons.forEach((c, k) => { c.cells.forEach(x => { const r = S.R(x), q = S.C(x), x0 = q + m, x1 = q + 1 - m, y0 = r + m, y1 = r + 1 - m;
        const same = (rr, cc) => rr >= 0 && rr < 9 && cc >= 0 && cc < 9 && own[rr * 9 + cc] == k;
        const L = (a, b, c2, d2) => s += `<line x1="${a}" y1="${b}" x2="${c2}" y2="${d2}"/>`;
        if (!same(r - 1, q)) L(same(r, q - 1) ? q : x0, y0, same(r, q + 1) ? q + 1 : x1, y0);
        if (!same(r + 1, q)) L(same(r, q - 1) ? q : x0, y1, same(r, q + 1) ? q + 1 : x1, y1);
        if (!same(r, q - 1)) L(x0, same(r - 1, q) ? r : y0, x0, same(r + 1, q) ? r + 1 : y1);
        if (!same(r, q + 1)) L(x1, same(r - 1, q) ? r : y0, x1, same(r + 1, q) ? r + 1 : y1);
        // 內角補線
        });
        const sp = document.createElement('span'); sp.className = 'sum'; sp.textContent = c.sum; cells[c.cells[0]].appendChild(sp) });
      ov.innerHTML = `<g stroke="currentColor" stroke-width=".035" stroke-dasharray=".12 .08" fill="none" style="color:var(--ink);opacity:.75">${s}</g>`;
    } else if (st.v == 'arrow') {
      P.cons.forEach(a => { const ctr = i => [S.C(i) + .5, S.R(i) + .5], [cx, cy] = ctr(a.circle), pts = a.path.map(ctr);
        const [fx, fy] = pts[0], dx = fx - cx, dy = fy - cy, dl = Math.hypot(dx, dy), sx = cx + dx / dl * .4, sy = cy + dy / dl * .4;
        const all = [[sx, sy], ...pts], [ex, ey] = all[all.length - 1], [px, py] = all[all.length - 2], ux = ex - px, uy = ey - py, ul = Math.hypot(ux, uy), nx = ux / ul, ny = uy / ul;
        s += `<circle cx="${cx}" cy="${cy}" r=".4"/><polyline points="${all.map(p => p.join(',')).join(' ')}"/><polyline points="${ex - nx * .25 - ny * .18},${ey - ny * .25 + nx * .18} ${ex},${ey} ${ex - nx * .25 + ny * .18},${ey - ny * .25 - nx * .18}"/>` });
      ov.innerHTML = `<g stroke="currentColor" stroke-width=".07" fill="none" stroke-linejoin="round" stroke-linecap="round" style="color:var(--ink);opacity:.35">${s}</g>`;
    } else ov.innerHTML = '';
    const pad = $('pad'); pad.innerHTML = '';
    for (let d = 1; d <= 9; d++) { const b = document.createElement('button'); b.innerHTML = d + '<small></small>'; b.onclick = () => input(d); pad.appendChild(b) }
  }
  function draw() {
    const sv = sel >= 0 ? st.val[sel] : 0, cnt = new Array(10).fill(0);
    for (let i = 0; i < 81; i++) { const c = cells[i], v = st.val[i], given = P.givens[i] > 0; cnt[v]++;
      c.classList.toggle('g', given);
      c.classList.toggle('sel', i == sel);
      c.classList.toggle('same', i != sel && sv > 0 && v == sv);
      c.classList.toggle('hl', sel >= 0 && i != sel && (S.R(i) == S.R(sel) || S.C(i) == S.C(sel) || S.B(i) == S.B(sel)));
      c.classList.toggle('bad', errOn && v > 0 && v != P.solution[i]);
      const sum = c.querySelector('.sum'); c.textContent = ''; if (sum) c.appendChild(sum);
      if (v) c.appendChild(document.createTextNode(v));
      else if (st.notes[i]) { const n = document.createElement('div'); n.className = 'n';
        for (let d = 1; d <= 9; d++) { const s = document.createElement('span'); if (st.notes[i] & 1 << d) { s.textContent = d; if (d == sv) s.className = 'm' } n.appendChild(s) } c.appendChild(n) } }
    [...$('pad').children].forEach((b, k) => { b.querySelector('small').textContent = 9 - cnt[k + 1] > 0 ? 9 - cnt[k + 1] : ''; b.classList.toggle('done', cnt[k + 1] >= 9) });
  }
  function push() { st.hist.push([st.val.slice(), st.notes.slice()]); if (st.hist.length > 200) st.hist.shift() }
  function input(d) {
    if (sel < 0 || P.givens[sel] || st.done) return;
    push();
    if (noteMode) { if (st.val[sel]) { st.hist.pop(); return } st.notes[sel] ^= 1 << d }
    else { if (st.val[sel] == d) st.val[sel] = 0; else { st.val[sel] = d; if (d != P.solution[sel]) st.mist++;
        for (const j of S.PEERS[sel]) st.notes[j] &= ~(1 << d) } }   // 填入時自動清掉同行列宮的筆記
    draw(); save(); check();
  }
  $('erase').onclick = () => { if (sel < 0 || P.givens[sel] || st.done) return; push(); st.val[sel] = 0; st.notes[sel] = 0; draw(); save() };
  $('undo').onclick = () => { const h = st.hist.pop(); if (!h) return; st.val = h[0]; st.notes = h[1]; draw(); save() };
  $('note').onclick = () => { noteMode = !noteMode; $('note').classList.toggle('on', noteMode) };
  $('back').onclick = () => { save(); menu() };
  addEventListener('keydown', e => { if (!P || $('game').hidden) return; const k = e.key;
    if (k >= '1' && k <= '9') input(+k); else if (k == 'Backspace' || k == '0') $('erase').onclick(); else if (k == 'n') $('note').onclick();
    else if (k.startsWith('Arrow') && sel >= 0) { const r = S.R(sel), c = S.C(sel); sel = k == 'ArrowUp' ? Math.max(0, r - 1) * 9 + c : k == 'ArrowDown' ? Math.min(8, r + 1) * 9 + c : k == 'ArrowLeft' ? r * 9 + Math.max(0, c - 1) : r * 9 + Math.min(8, c + 1); draw() } });
  function check() {
    for (let i = 0; i < 81; i++) if (st.val[i] != P.solution[i]) return;
    st.done = true; clearInterval(tick); save();
    const key = st.v + '-' + st.d, best = ls.get('sdk.best', {}); let nb = false; if (!best[key] || st.t < best[key]) { best[key] = st.t; nb = true; ls.set('sdk.best', best) }
    $('winInfo').innerHTML = `${VN[st.v]} · ${DN[st.d]}　用時 <b>${fmt(st.t)}</b>${nb ? '（新紀錄）' : ''}<br>填錯 ${st.mist} 次`;
    $('winBoard').innerHTML = ''; $('win').hidden = false;
    if (st.daily) { const dd = ls.get('sdk.daily', {}); const first = !dd[st.daily];
      if (first) { dd[st.daily] = st.t; ls.set('sdk.daily', dd) }
      if (window.PGBoard) PGBoard.submit('sudoku', first && st.daily == today() ? st.t : null, $('winBoard')) }
  }
  $('winBtn').onclick = () => { $('win').hidden = true; menu() };
  // 測試掛鉤
  window.__sdk = { get P() { return P }, get st() { return st }, input, select: i => { sel = i; draw() }, start };
  setErr(); menu();
})();
