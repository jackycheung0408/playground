(function () {
  const P = window.PG_PIGEON, $ = id => document.getElementById(id), cv = $('cv'), cx = cv.getContext('2d');
  const today = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
  const ls = { get: k => { try { return localStorage.getItem(k) } catch (e) { return null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch (e) { } } };
  const J = window.PGJuice || { sfx() { }, tone() { }, buzz() { }, pop() { }, shake() { }, float() { } }; let fx = [], cheer = 0;
  let sp = null, g, mode, lvN = 0, pos, hun, hist, used, anim = null, msg = null, cell, ox, oy, over = false;
  const cleared = () => +(ls.get('pigeon.lv') || 0);
  function buildMenu() {
    const el = $('lv'); el.innerHTML = '';
    P.LEVELS.forEach((_, i) => { const b = document.createElement('button'); b.textContent = i + 1; if (i < cleared()) b.className = 'ok'; b.disabled = i > cleared(); b.onclick = () => play('lv', i); el.appendChild(b); });
    const sb = ls.get('pigeon.sprint'); $('sbest').textContent = sb ? '連解最佳：' + sb + ' 題' : '';
    const db = ls.get('pigeon.d.' + today); $('dbest').innerHTML = db ? '<p>今日最佳：' + db + ' 份飼料</p>' : '';
  }
  function play(m, n) {
    mode = m; lvN = n; g = m === 'daily' ? P.daily(today) : m === 'sprint' ? P.sprint(sp.n, sp.seed + sp.k * 7) : P.level(n);
    $('tm').hidden = $('skip').hidden = m !== 'sprint'; $('menu').textContent = m === 'sprint' ? '結束' : '選關';
    fx = []; cheer = 0; pos = g.start.slice(); hun = g.hun.slice(); hist = []; used = 0; over = false; anim = null; msg = null;
    $('nm').textContent = (m === 'daily' ? '今日 · ' : m === 'sprint' ? '第 ' + (sp.n + 1) + ' 題 · ' : '第 ' + (n + 1) + ' 關 · ') + g.name;
    $('start').hidden = true; $('end').hidden = true; tip('排成虛線的' + g.name + '（參考 ' + g.sol.length + ' 份）'); hud();
  }
  const hud = () => $('fd').textContent = (g.limit - used) + ' / ' + g.limit;
  const tip = t => $('tip').textContent = t;
  function resize() {
    const dpr = devicePixelRatio || 1; cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cell = Math.floor(Math.min((innerWidth - 16) / P.W, (innerHeight - 150) / P.H));
    ox = (innerWidth - cell * P.W) / 2; oy = 70 + (innerHeight - 140 - cell * P.H) / 2;
  }
  addEventListener('resize', resize); resize();
  cv.addEventListener('pointerdown', e => {
    if (!g || anim || over) return;
    const x = Math.floor((e.clientX - ox) / cell), y = Math.floor((e.clientY - oy) / cell);
    if (x < 0 || y < 0 || x >= P.W || y >= P.H) return;
    drop(P.idx(x, y));
  });
  function drop(c) {
    const snap = { pos: pos.slice(), hun: hun.slice(), used };
    const r = P.feed(pos, hun, c);
    if (!r.ok) return;
    hist.push(snap); used++; hud(); J.sfx('tap');
    const cxy = [ox + (P.X(c) + .5) * cell, oy + (P.Y(c) + .5) * cell];
    if (r.kind === 'none') { msg = { c, t: '沒鴿子看到…', at: performance.now() }; tip('4 格內沒有餓鴿子，飼料浪費了'); J.sfx('bad'); J.shake($('fd')); }
    else if (r.kind === 'fight') { msg = { c, t: '打架！', who: r.who, at: performance.now() }; tip('兩隻一樣近，打起來誰都沒吃到'); coo(); J.buzz([30, 30, 30]); J.shake($('fd')); for (let i = 0; i < 10; i++) fx.push({ x: cxy[0], y: cxy[1] - cell * .3, vx: (Math.random() - .5) * 3, vy: -Math.random() * 2.5, r: Math.random() * 6, at: performance.now() }); }
    else { anim = { p: r.p, path: path(r.from, r.to), at: performance.now() }; tip(''); }
    if (!anim) check();
  }
  function coo() { [0, .13, .26].forEach(t => J.tone(260 + Math.random() * 60, .1, 'sine', .12, t, 180)); }
  function path(a, b) { const out = [a]; let x = P.X(a), y = P.Y(a); while (x !== P.X(b)) { x += Math.sign(P.X(b) - x); out.push(P.idx(x, y)); } while (y !== P.Y(b)) { y += Math.sign(P.Y(b) - y); out.push(P.idx(x, y)); } return out; }
  function check() {
    if (mode === 'sprint') {
      if (P.solved(pos, g.tgt)) { sp.n++; sp.k++; sp.got.push({ tgt: g.tgt, name: g.name }); cheer = performance.now(); J.sfx('good'); J.pop($('nm'));
        if (used <= g.sol.length) { sp.end += P.SPRINT_BONUS * 1000; sp.fr++; tip('省料！+' + P.SPRINT_BONUS + ' 秒'); setTimeout(() => J.sfx('coin'), 150); J.float($('tm'), '省料 +' + P.SPRINT_BONUS + 's'); } else tip('排好了！下一題'); over = true; setTimeout(() => sp && !sp.done && play('sprint', 0), 800); }
      else if (used >= g.limit) tip('飼料用完了：按上一步、重來，或跳過');
      return;
    }
    if (P.solved(pos, g.tgt)) { cheer = performance.now(); J.sfx('win'); return setTimeout(() => win(), 900); }
    if (used >= g.limit) { over = true; J.sfx('bad'); setTimeout(() => end(false), 400); }
  }
  function win() { over = true; end(true); }
  function end(ok) {
    $('end').hidden = false; $('nb').innerHTML = ''; $('pic').hidden = true;
    $('eh').textContent = ok ? '排好了！' : '飼料用完了';
    $('ep').textContent = ok ? '用了 ' + used + ' 份飼料（參考解 ' + g.sol.length + ' 份）' : '鴿子還沒排好，按「上一步」或重來試試';
    $('next').hidden = !(ok && mode === 'lv' && lvN < P.LEVELS.length - 1);
    $('next').textContent = '下一關';
    if (ok && mode === 'lv' && lvN + 1 > cleared()) ls.set('pigeon.lv', lvN + 1);
    if (mode === 'daily') {
      if (ok) { const b = +(ls.get('pigeon.d.' + today) || 99); if (used < b) ls.set('pigeon.d.' + today, used); }
      if (window.PGBoard) PGBoard.submitDaily('pigeon', ok ? used : null, $('nb'));
    }
  }
  function sprintStart() { sp = { n: 0, k: 0, seed: (Math.random() * 4294967296) >>> 0, got: [], fr: 0, end: performance.now() + P.SPRINT_TIME * 1000, done: false }; play('sprint', 0); }
  function sprintEnd() {
    if (!sp || sp.done) return; sp.done = true; over = true;
    $('end').hidden = false; $('nb').innerHTML = ''; $('next').hidden = true;
    $('eh').textContent = '時間到！'; $('ep').textContent = '5 分鐘排好 ' + sp.n + ' 個圖形' + (sp.fr ? '，省料 ' + sp.fr + ' 次' : ''); J.sfx('win');
    if (window.PigeonPic) { const pic = PigeonPic.draw(sp, P); $('pic').src = pic.toDataURL('image/jpeg', .88); $('pic').hidden = false; if (window.PGBoard && PGBoard.pics) PGBoard.pics.pigeon = () => pic; }
    if (sp.n > +(ls.get('pigeon.sprint') || 0)) ls.set('pigeon.sprint', sp.n);
    if (window.PGBoard) PGBoard.submit('pigeon', sp.n > 0 ? sp.n : null, $('nb'));
  }
  setInterval(() => {
    if (mode !== 'sprint' || !sp || sp.done) return;
    const left = Math.max(0, sp.end - performance.now()) / 1000;
    $('tm').textContent = '⏱ ' + Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0');
    if (left <= 0) sprintEnd();
  }, 200);
  $('skip').onclick = () => { if (mode !== 'sprint' || !sp || sp.done || anim) return; sp.end -= P.SPRINT_SKIP * 1000; J.sfx('bad'); J.float($('tm'), '-' + P.SPRINT_SKIP + 's', '#e55'); sp.k++; play('sprint', 0); tip('跳過了，扣 ' + P.SPRINT_SKIP + ' 秒'); };
  $('goSprint').onclick = sprintStart;
  $('goRank').onclick = () => window.PGBoard && PGBoard.open('pigeon');
  $('next').onclick = () => play('lv', lvN + 1);
  $('retry').onclick = () => mode === 'sprint' ? sprintStart() : play(mode, lvN);
  $('reset').onclick = () => g && !(mode === 'sprint' && sp.done) && play(mode, lvN);
  $('undo').onclick = () => { if (!g || anim || !hist.length) return; if (mode === 'sprint' && (sp.done || P.solved(pos, g.tgt))) return; const s = hist.pop(); pos = s.pos; hun = s.hun; used = s.used; over = false; $('end').hidden = true; hud(); tip(''); };
  $('menu').onclick = () => { if (mode === 'sprint' && sp && !sp.done) return sprintEnd(); buildMenu(); $('start').hidden = false; };
  $('goDaily').onclick = () => play('daily', 0);
  if (window.PGJuice) $('hud').lastElementChild.prepend(PGJuice.muteButton());
  buildMenu();
  // 繪圖
  const BIRD = ['.....kkk....', '....kdddk...', '...kddwrdkk.', '...kddddkook', '.kkkdttdkkk.', 'kgggkttkgk..', 'kggggggggk..', 'kgggggggfk..', '.kgggggggk..', '..kkgggkk...', '....o.o.....'];
  const WING = ['..ff', '.fff', 'fff.'];
  function px(rows, x0, y0, u, pal) { for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const c = pal[rows[j][i]]; if (!c) continue; cx.fillStyle = c; const X = Math.round(x0 + i * u), Y = Math.round(y0 + j * u); cx.fillRect(X, Y, Math.round(x0 + (i + 1) * u) - X, Math.round(y0 + (j + 1) * u) - Y) } }
  function bird(x, y, h, t, fight, hop, flap) {
    const s = cell * .36, bob = fight ? Math.sin(t / 40) * 3 : 0, u = s * 2.3 / 12, X = Math.round(x + bob), Y = Math.round(y - (hop || 0));
    const awake = h > 0, pal = { k: '#2a2320', d: awake ? '#6a7287' : '#9aa0b0', g: awake ? '#8b93a6' : '#b7bcc8', f: '#b9c0d0', t: '#4fa58a', w: '#fff', r: '#c33', o: '#e8a13a' };
    cx.fillStyle = '#00000033'; cx.fillRect(Math.round(X - s * 1.0), Math.round(Y + s * 1.05), Math.round(s * 2), Math.max(2, Math.round(u)));
    px(BIRD, X - 6 * u, Y - 5.5 * u, u, pal);
    if (flap) { const w = Math.sin(t / 45) > 0 ? -3 : 0; px(WING, X - 4 * u, Y - 5.5 * u + w * u, u, { f: '#d6dbe8' }) }
    cx.font = 'bold ' + Math.round(cell * .32) + 'px Cubic11,system-ui'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    const bx = Math.round(x - s * .7), by = Math.round(y - s * .8), r = Math.round(cell * .2);
    if (h > 0) { cx.fillStyle = '#2a2320'; cx.fillRect(bx - r - 2, by - r - 2, 2 * r + 4, 2 * r + 4); cx.fillStyle = '#e8a13a'; cx.fillRect(bx - r, by - r, 2 * r, 2 * r); cx.fillStyle = '#fff'; cx.fillText(h, bx, by + 1); }
    else { cx.fillStyle = '#5a4d38'; cx.fillText('z', bx, by); }
  }
  function frame(t) {
    requestAnimationFrame(frame);
    cx.fillStyle = '#d9cbb0'; cx.fillRect(0, 0, innerWidth, innerHeight);
    if (!g) return;
    cx.fillStyle = '#2a2320'; cx.fillRect(ox - 11, oy - 11, cell * P.W + 22, cell * P.H + 22); cx.fillStyle = '#a5553a'; cx.fillRect(ox - 8, oy - 8, cell * P.W + 16, cell * P.H + 16); cx.strokeStyle = '#7d3d28'; cx.lineWidth = 1; for (let i = 0; i < (cell * P.W + 16) / 16; i++) { cx.beginPath(); cx.moveTo(ox - 8 + i * 16, oy - 8); cx.lineTo(ox - 8 + i * 16, oy); cx.moveTo(ox - 8 + i * 16 + 8, oy + cell * P.H); cx.lineTo(ox - 8 + i * 16 + 8, oy + cell * P.H + 8); cx.stroke(); }
    for (let y = 0; y < P.H; y++) for (let x = 0; x < P.W; x++) { cx.fillStyle = (x + y) % 2 ? '#e7dcc4' : '#eee5d0'; cx.fillRect(ox + x * cell, oy + y * cell, cell, cell); cx.strokeStyle = '#cdbd9c'; cx.lineWidth = 1; cx.strokeRect(ox + x * cell + .5, oy + y * cell + .5, cell - 1, cell - 1); }
    const done = new Set(g.tgt.filter(c => pos.includes(c)));
    cx.lineWidth = 2.5; cx.setLineDash([5, 4]);
    for (const c of g.tgt) { cx.strokeStyle = done.has(c) ? '#3f9a4a' : '#b5651d'; cx.fillStyle = done.has(c) ? '#3f9a4a22' : '#b5651d1a'; const x = ox + P.X(c) * cell + 3, y = oy + P.Y(c) * cell + 3; cx.fillRect(x, y, cell - 6, cell - 6); cx.strokeRect(x, y, cell - 6, cell - 6); }
    cx.setLineDash([]);
    let ap = -1, axy = null, ate = false;
    if (anim) {
      const k = (t - anim.at) / 90, i = Math.min(anim.path.length - 1, Math.floor(k)), f = Math.min(1, k - i), a = anim.path[i], b = anim.path[Math.min(anim.path.length - 1, i + 1)];
      ap = anim.p; const arrived = k >= anim.path.length - 1; axy = [ox + (P.X(a) + (P.X(b) - P.X(a)) * f + .5) * cell, oy + (P.Y(a) + (P.Y(b) - P.Y(a)) * f + .5) * cell + (arrived ? Math.abs(Math.sin((k - anim.path.length + 1) * 20)) * cell * .08 : 0), arrived ? 0 : Math.sin(f * Math.PI) * cell * .18];
      if (arrived && !anim.ate) { anim.ate = 1; J.sfx('put'); } ate = !!anim.ate;
      const to = anim.path[anim.path.length - 1]; cx.fillStyle = '#c9a24a'; for (let j = 0; j < 5; j++) cx.fillRect(Math.round(ox + (P.X(to) + .5) * cell + Math.cos(j * 1.3) * cell * .15), Math.round(oy + (P.Y(to) + .5) * cell + Math.sin(j * 2.1) * cell * .15), 3, 3);
      if (k >= anim.path.length - 1 + 1.2) { anim = null; check(); }
    }
    const fighting = msg && msg.who && t - msg.at < 900 ? msg.who : [];
    const ch = cheer && t - cheer < 900 ? t - cheer : 0;
    pos.forEach((c, i) => { const [x, y, hp] = i === ap ? axy : [ox + (P.X(c) + .5) * cell, oy + (P.Y(c) + .5) * cell, ch ? Math.abs(Math.sin(ch / 120 + i)) * cell * .2 : 0]; bird(x, y + cell * .05, i === ap && !ate ? hun[i] + 1 : hun[i], t, fighting.includes(i), hp, !!ch || (i === ap && hp > 1)); });
    fx = fx.filter(p => t - p.at < 900); for (const p of fx) { const d = (t - p.at) / 16; cx.save(); cx.globalAlpha = 1 - (t - p.at) / 900; cx.translate(p.x + p.vx * d, p.y + p.vy * d + .03 * d * d); cx.rotate(p.r + d * .1); cx.fillStyle = '#eef0f4'; cx.fillRect(-cell * .1, -2, cell * .2, 4); cx.restore(); }
    if (msg && t - msg.at < 1100) { const x = ox + (P.X(msg.c) + .5) * cell, y = oy + (P.Y(msg.c) + .5) * cell; { const q = Math.round(cell * .22); cx.fillStyle = '#2a2320'; cx.fillRect(Math.round(x - q / 2) - 2, Math.round(y - q / 2) - 2, q + 4, q + 4); cx.fillStyle = '#c9a24a'; cx.fillRect(Math.round(x - q / 2), Math.round(y - q / 2), q, q); } cx.fillStyle = '#2b2418'; cx.font = 'bold 14px Cubic11,system-ui'; cx.fillText(msg.t, x, y - cell * .5); }
  }
  requestAnimationFrame(frame);
  window.__pigeon = { get g() { return g }, get pos() { return pos }, get used() { return used }, play, drop, get anim() { return anim }, get sp() { return sp }, sprintStart, sprintEnd };
  // 切到背景的時間不算（回來時把計時起點往後挪）
  let awayAt = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { awayAt = Date.now(); return } if (!awayAt) return; const d = Date.now() - awayAt; awayAt = 0; if (sp && !sp.done) sp.end += d });
})();
