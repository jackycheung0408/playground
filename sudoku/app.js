(function () {
  'use strict';
  const S = window.SudokuCore, $ = id => document.getElementById(id);
  const VN = { classic: '一般', killer: '殺手', arrow: '箭頭' }, DN = ['易', '中', '難'];
  const RULE = { classic: '每行、每列、每宮 1–9 各一次', killer: '籠內相加＝角落數字，籠內不重複', arrow: '圓圈＝箭身相加' };
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} } };
  const today = () => { const d = new Date(Date.now() + 8 * 3600e3); return d.toISOString().slice(0, 10) };   // 台灣日期
  const dailyVariant = day => ['classic', 'killer', 'arrow'][Math.floor(Date.parse(day) / 864e5) % 3];
  const J = window.PGJuice || { sfx() {}, pop() {}, shake() {}, float() {}, buzz() {} };
  let strikeOn = ls.get('sdk.strike', false), errOn = ls.get('sdk.err', true), P = null, st = null, sel = -1, noteMode = false, tick = null;
  const fmt = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

  // ---- 選單 ----
  document.querySelectorAll('[data-v]').forEach(row => DN.forEach((n, d) => { const b = document.createElement('button'); b.className = 'b'; b.textContent = n; b.onclick = () => start(row.dataset.v, d, 'r' + Date.now()); row.appendChild(b) }));
  const dv = dailyVariant(today()); $('dailyName').textContent = '· ' + VN[dv] + '數獨（中）';
  $('dailyBtn').onclick = () => { const sv = ls.get('sdk.save'); if (sv && sv.daily == today() && !sv.done) return resume(sv); start(dv, 1, 'day-' + today(), today()) };
  // 限時連解：10 分鐘，題數＝分數（主榜 sudoku）
  const RUN_SEC = 600, SKIP_SEC = 60, FAST_SEC = 90, FAST_BONUS = 15;   // 90 秒內解完 +15 秒
  $('runBtn').onclick = () => { const run = { k: 0, left: RUN_SEC, seed: 'run' + Date.now(), skips: 0 }; nextRun(run) };
  function nextRun(run) { $('busy').hidden = false;
    setTimeout(() => { P = S.generateRun(run.k, run.seed + 's' + run.skips); $('busy').hidden = true;
      st = { v: P.variant, d: P.diff, seed: run.seed, daily: null, run, val: P.givens.slice(), notes: new Array(81).fill(0), hist: [], t: 0, mist: 0, done: false };
      enter() }, 30) }
  $('skipBtn').onclick = () => { if (!st || !st.run || st.done) return; st.run.left -= SKIP_SEC; st.run.skips++; if (st.run.left <= 0) return endRun(); nextRun(st.run) };
  function endRun() { const run = st.run; st.done = true; clearInterval(tick); run.left = Math.max(0, run.left);
    const best = ls.get('sdk.runBest', 0), nb = run.k > best; if (nb) ls.set('sdk.runBest', run.k);
    $('winTitle').textContent = '時間到！';
    $('winInfo').innerHTML = `限時連解 10 分鐘・解出<b>${run.k} 題</b>${nb ? '新紀錄！' : '最佳 ' + best + ' 題'}・跳過 ${run.skips} 題`;
    $('winBoard').innerHTML = ''; showWin({ title: '限時連解', big: run.k + ' 題', sub: `10 分鐘・跳過 ${run.skips} 題${nb ? '・新紀錄' : ''}` }); J.sfx(run.k ? 'win' : 'bad');
    if (window.PGBoard) PGBoard.submit('sudoku', run.k > 0 ? run.k : null, $('winBoard')) }
  $('contBtn').onclick = () => resume(ls.get('sdk.save'));
  const setStrike = () => { $('strikeTog').textContent = strikeOn ? '開' : '關' };
  $('strikeTog').onclick = () => { strikeOn = !strikeOn; ls.set('sdk.strike', strikeOn); setStrike() };
  const setErr = () => { $('errTog').textContent = errOn ? '開' : '關'; $('errBtn').classList.toggle('on', errOn) };
  $('errTog').onclick = $('errBtn').onclick = () => { errOn = !errOn; ls.set('sdk.err', errOn); setErr(); if (P) draw() };
  function menu() {
    clearInterval(tick); $('game').hidden = true; $('runInfo').textContent = ls.get('sdk.runBest', 0) ? '最佳：' + ls.get('sdk.runBest', 0) + ' 題（越解越難，跳過扣 60 秒）' : '時間內解出幾題＝分數，越解越難；跳過扣 60 秒'; $('menu').hidden = false; P = null;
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
    $('gname').textContent = (st.run ? '連解 · ' : st.daily ? '今日 · ' : '') + VN[st.v] + ' · ' + DN[st.d];
    $('runBar').hidden = !st.run; if (st.run) $('runCnt').textContent = '已解 ' + st.run.k + ' 題'; $('rule').textContent = RULE[st.v];
    build(); draw(); clearInterval(tick);
    const shown = () => st.run ? fmt(Math.max(0, st.run.left)) : fmt(st.t);
    tick = setInterval(() => { if (document.hidden || st.done) return; st.t++; if (st.run) { st.run.left--; $('timer').textContent = shown(); $('timer').classList.toggle('hurry', st.run.left <= 60); if (st.run.left <= 10 && st.run.left > 0) J.sfx('tick'); if (st.run.left <= 0) endRun(); return }
      $('timer').textContent = shown(); if (st.t % 5 == 0) save() }, 1000);
    $('timer').textContent = shown(); $('timer').classList.toggle('hurry', !!st.run && st.run.left <= 60); lives();
  }
  const save = () => { if (!st.run) ls.set('sdk.save', st) };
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
      ov.innerHTML = `<g stroke="currentColor" stroke-width=".05" stroke-dasharray=".12 .08" fill="none" style="color:var(--ink);opacity:.85">${s}</g>`;
    } else if (st.v == 'arrow') {
      P.cons.forEach(a => { const ctr = i => [S.C(i) + .5, S.R(i) + .5], [cx, cy] = ctr(a.circle), pts = a.path.map(ctr);
        const [fx, fy] = pts[0], dx = fx - cx, dy = fy - cy, dl = Math.hypot(dx, dy), sx = cx + dx / dl * .4, sy = cy + dy / dl * .4;
        const all = [[sx, sy], ...pts], [ex, ey] = all[all.length - 1], [px, py] = all[all.length - 2], ux = ex - px, uy = ey - py, ul = Math.hypot(ux, uy), nx = ux / ul, ny = uy / ul;
        s += `<rect x="${cx-.4}" y="${cy-.4}" width=".8" height=".8"/><polyline points="${all.map(p => p.join(',')).join(' ')}"/><polyline points="${ex - nx * .25 - ny * .18},${ey - ny * .25 + nx * .18} ${ex},${ey} ${ex - nx * .25 + ny * .18},${ey - ny * .25 - nx * .18}"/>` });
      ov.innerHTML = `<g stroke="currentColor" stroke-width=".08" fill="none" stroke-linejoin="miter" stroke-linecap="square" style="color:var(--ink);opacity:.5">${s}</g>`;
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
    else { if (st.val[sel] == d) st.val[sel] = 0; else { st.val[sel] = d; const wrong = d != P.solution[sel]; if (wrong) st.mist++;
        for (const j of S.PEERS[sel]) st.notes[j] &= ~(1 << d)
        draw(); if (wrong) { J.sfx('bad'); J.shake(cells[sel]); lives(); if (strikeLive() && st.mist >= 3) return lose() } else { J.pop(cells[sel]); const u = units(sel); if (u.length) { J.sfx('good'); u.forEach(g => g.forEach((x, k) => setTimeout(() => flash(x), k * 25))) } else J.sfx('put') } } }   // 填入時自動清掉同行列宮的筆記
    if (noteMode) J.sfx('tap'); draw(); save(); check();
  }
  function units(i) { const ok = g => g.every(x => st.val[x] == P.solution[x]), out = [];
    const r = S.R(i), c = S.C(i), b = S.B(i), all = [...Array(81).keys()];
    [all.filter(x => S.R(x) == r), all.filter(x => S.C(x) == c), all.filter(x => S.B(x) == b)].forEach(g => ok(g) && out.push(g)); return out }
  function flash(x) { const c = cells[x]; c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash') }
  function flashAll() { for (let i = 0; i < 81; i++) setTimeout(() => flash(i), (S.R(i) + S.C(i)) * 30) }
  const strikeLive = () => strikeOn && !st.run && !st.daily;
  function lives() { $('lives').textContent = strikeLive() ? '❤️'.repeat(Math.max(0, 3 - st.mist)) + '🖤'.repeat(Math.min(3, st.mist)) : '' }
  function lose() { st.done = true; clearInterval(tick); ls.set('sdk.save', null); J.shake($('board'));
    $('winTitle').textContent = '錯 3 次，挑戰失敗'; $('winInfo').innerHTML = `${VN[st.v]} · ${DN[st.d]}　撐了 ${fmt(st.t)}<br>關掉「錯 3 次就輸」可以慢慢解`;
    $('winBoard').innerHTML = ''; $('winPic').hidden = $('picBtn').hidden = true; $('win').hidden = false }
  // 成績圖：解完的盤面＋成績
  function showWin(o) { $('win').hidden = false; const cv = $('winPic'), x = cv.getContext('2d'), W = 600;
    x.imageSmoothingEnabled = false; x.fillStyle = '#f6f1e7'; x.fillRect(0, 0, W, 760); x.fillStyle = '#24303f'; x.textAlign = 'center';
    x.font = '800 34px system-ui,sans-serif'; x.fillText('數獨變體・' + o.title, W / 2, 56);
    x.font = '900 64px system-ui,sans-serif'; x.fillStyle = '#3a6ed8'; x.fillText(o.big, W / 2, 128);
    x.font = '600 24px system-ui,sans-serif'; x.fillStyle = '#24303f'; x.fillText(o.sub, W / 2, 166);
    const B = 486, ox = (W - B) / 2, oy = 196, z = B / 9; x.fillStyle = '#fffdf8'; x.fillRect(ox, oy, B, B);
    x.textBaseline = 'middle'; x.font = '700 32px system-ui,sans-serif';
    for (let i = 0; i < 81; i++) { const v = st.val[i]; if (!v) continue; x.fillStyle = P.givens[i] ? '#24303f' : '#2f5fc4'; x.fillText(v, ox + (S.C(i) + .5) * z, oy + (S.R(i) + .55) * z) }
    for (let k = 0; k <= 9; k++) { x.strokeStyle = k % 3 ? '#8f8776' : '#2a2320'; x.lineWidth = k % 3 ? 1 : 4; x.beginPath(); x.moveTo(ox + k * z, oy); x.lineTo(ox + k * z, oy + B); x.moveTo(ox, oy + k * z); x.lineTo(ox + B, oy + k * z); x.stroke() }
    x.textBaseline = 'alphabetic'; x.font = '600 22px system-ui,sans-serif'; x.fillStyle = '#24303f'; x.globalAlpha = .6; x.fillText('playgroundtw.com/sudoku', W / 2, 730); x.globalAlpha = 1;
    cv.hidden = false; $('picBtn').hidden = false; J.pop($('winTitle')) }
  $('picBtn').onclick = () => $('winPic').toBlob(async b => { const f = new File([b], 'sudoku.png', { type: 'image/png' });
    try { if (navigator.canShare && navigator.canShare({ files: [f] })) return await navigator.share({ files: [f], title: '數獨變體', url: 'https://playgroundtw.com/sudoku/' }) } catch (e) { return }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'sudoku.png'; a.click() });
  $('auto').onclick = () => { if (!P || st.done) return; push(); let n = 0;
    for (let i = 0; i < 81; i++) { if (st.val[i]) continue; let m = 0; for (let d = 1; d <= 9; d++) if (!S.PEERS[i].some(j => st.val[j] == d)) m |= 1 << d; if (m != st.notes[i]) n++; st.notes[i] = m }
    J.sfx('coin'); J.pop($('auto')); draw(); save() };
  $('erase').onclick = () => { if (sel < 0 || P.givens[sel] || st.done) return; push(); st.val[sel] = 0; st.notes[sel] = 0; draw(); save() };
  $('undo').onclick = () => { const h = st.hist.pop(); if (!h) return; st.val = h[0]; st.notes = h[1]; draw(); save() };
  $('note').onclick = () => { noteMode = !noteMode; $('note').classList.toggle('on', noteMode) };
  $('back').onclick = () => { if (st && st.run && !st.done) { if (confirm('結束這局限時連解？（會以目前題數結算）')) endRun(); return } save(); menu() };
  addEventListener('keydown', e => { if (!P || $('game').hidden) return; const k = e.key;
    if (k >= '1' && k <= '9') input(+k); else if (k == 'Backspace' || k == '0') $('erase').onclick(); else if (k == 'n') $('note').onclick();
    else if (k.startsWith('Arrow') && sel >= 0) { const r = S.R(sel), c = S.C(sel); sel = k == 'ArrowUp' ? Math.max(0, r - 1) * 9 + c : k == 'ArrowDown' ? Math.min(8, r + 1) * 9 + c : k == 'ArrowLeft' ? r * 9 + Math.max(0, c - 1) : r * 9 + Math.min(8, c + 1); draw() } });
  function check() {
    for (let i = 0; i < 81; i++) if (st.val[i] != P.solution[i]) return;
    if (st.run) { st.run.k++; J.sfx('win'); flashAll(); if (st.t <= FAST_SEC) { st.run.left += FAST_BONUS; J.float($('timer'), '+' + FAST_BONUS + 's', '#2fbf71') } if (st.run.left <= 0) return endRun(); st.done = true; return setTimeout(() => nextRun(st.run), 550) }
    st.done = true; clearInterval(tick); save();
    $('winTitle').textContent = '完成！';
    const key = st.v + '-' + st.d, best = ls.get('sdk.best', {}); let nb = false; if (!best[key] || st.t < best[key]) { best[key] = st.t; nb = true; ls.set('sdk.best', best) }
    $('winInfo').innerHTML = `${VN[st.v]} · ${DN[st.d]}・用時<b>${fmt(st.t)}</b>${nb ? '新紀錄！・' : ''}填錯 ${st.mist} 次`;
    $('winBoard').innerHTML = ''; J.sfx('win'); flashAll(); showWin({ title: (st.daily ? '今日一題・' : '') + VN[st.v] + DN[st.d], big: fmt(st.t), sub: `填錯 ${st.mist} 次${nb ? '・新紀錄' : ''}` });
    if (st.daily) { const dd = ls.get('sdk.daily', {}); const first = !dd[st.daily];
      if (first) { dd[st.daily] = st.t; ls.set('sdk.daily', dd) }
      if (window.PGBoard) PGBoard.submitDaily('sudoku', first && st.daily == today() ? st.t : null, $('winBoard')) }
  }
  $('winBtn').onclick = () => { $('win').hidden = true; $('winPic').hidden = $('picBtn').hidden = true; menu() };
  // 測試掛鉤
  window.__sdk = { get P() { return P }, get st() { return st }, input, select: i => { sel = i; draw() }, start, endRun, nextRun };
  setErr(); setStrike(); if (window.PGJuice) $('muteSlot').appendChild(PGJuice.muteButton()); menu();
})();
