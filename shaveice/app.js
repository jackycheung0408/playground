// 剉冰堆山 畫面與操作
(() => {
  const cv = document.getElementById('cv'), g = cv.getContext('2d'), $ = id => document.getElementById(id), N = SI.N;
  let W, H, dpr, bw, bx, by, cp, gp; // 碗寬、碗左、碗底 y、每欄 px、每粒高 px
  function size() {
    dpr = devicePixelRatio || 1; W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    bw = Math.min(W * .74, 420); bx = (W - bw) / 2; by = H * .74; cp = bw / N; gp = Math.min(cp * .95, (by - H * .26) / 60);
  }
  addEventListener('resize', size); size();
  let b, st = 'idle', t = 0, nz = .5, target = .5, emit = 0, parts = [], shake = 0, tool = 'milk', msg = '', msgT = 0, last = 0, done = false;
  const RATE = 36, colOf = x => (x - bx) / cp - .5;
  function start() { b = SI.newBowl(); st = 'ice'; t = SI.ICE_SEC; nz = target = .5; parts = []; done = false; $('start').hidden = $('end').hidden = true; $('tools').hidden = true; say('左右滑，把冰堆高堆正！'); }
  function say(s) { msg = s; msgT = 2.2; $('tip').textContent = s; }
  function toTops() { st = 'top'; t = SI.TOP_SEC; parts = []; $('tools').hidden = false; say('淋煉乳、點冰山放配料'); }
  function finish() {
    if (done) return; done = true; st = 'end'; $('tools').hidden = true;
    const s = SI.score(b), best = +localStorage['si.best'] || 0;
    $('tb').innerHTML = [['冰山高度 ' + s.cm + ' cm', s.height], ['堆得正', s.shape], ['配料', s.tops], ['煉乳', s.milk], ...(s.fall ? [['塌掉 ×' + b.falls, -s.fall]] : [])].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
    $('tot').textContent = s.total + ' 分';
    $('nb').textContent = s.total > best ? '★ 新紀錄！' : '最佳 ' + best + ' 分';
    if (s.total > best) localStorage['si.best'] = s.total;
    const pic = SIPic.draw(b), v = SI.verdict(b); $('pic').src = pic.toDataURL('image/jpeg', .85); $('pic').alt = `${v.name}：${v.say}`;
    $('end').hidden = false; $('endcard').scrollTop = 0;
    if (window.PGBoard && PGBoard.pics) PGBoard.pics.shaveice = () => pic;   // 「曬成品圖」按鈕用這張
    if (window.PGBoard) PGBoard.submit('shaveice', s.total, $('again'));
  }
  // 操作
  let down = false;
  function pt(e) {
    const x = e.clientX, col = colOf(x);
    if (st === 'ice') target = Math.max(-.1, Math.min(1.1, (x - bx) / bw));
    else if (st === 'top' && down) {
      if (tool === 'milk') SI.pourMilk(b, col);
      else if (e.type === 'pointerdown') { if (!SI.addTop(b, tool, col)) say(b.tops.length >= 16 ? '放滿了！' : '要放在冰上'); }
    }
  }
  cv.addEventListener('pointerdown', e => { down = true; pt(e); });
  cv.addEventListener('pointermove', e => { if (down || e.pointerType === 'mouse') pt(e); });
  addEventListener('pointerup', () => down = false);
  $('tools').addEventListener('click', e => { const k = e.target.closest('button')?.dataset.k; if (k) { tool = k; for (const x of $('tools').children) x.classList.toggle('on', x.dataset.k === k); } });
  $('done').onclick = finish; $('go').onclick = start; $('again').onclick = start;
  const best = +localStorage['si.best'] || 0; if (best) $('best').textContent = '最佳 ' + best + ' 分';
  // 迴圈
  function step(dt) {
    if (msgT > 0 && (msgT -= dt) <= 0) $('tip').textContent = '';
    if (st === 'ice' || st === 'top') { t -= dt; if (t <= 0) { if (st === 'ice') toTops(); else finish(); } }
    if (st === 'ice') {
      nz += (target - nz) * Math.min(1, dt * 5);
      emit += RATE * dt;
      while (emit >= 1) { emit--; parts.push({ x: bx + nz * bw + (Math.random() - .5) * cp * 3, y: H * .2, v: 120 + Math.random() * 60 }); }
    }
    for (const p of parts) {
      p.v += 900 * dt; p.y += p.v * dt;
      const c = Math.round(colOf(p.x)), surf = c >= 0 && c < N ? by - b.h[c] * gp : H + 50;
      if (p.y >= surf) { p.dead = true; if (st === 'ice') { SI.drop(b, colOf(p.x)); const s = SI.stats(b); if (s.risk >= 1) { SI.collapse(b); shake = .6; say('塌了！' + (s.H > 48 ? '太高' : '太歪') + '啦'); } else if (s.risk > .7 && msgT <= 0) say('！快歪了，往另一邊補！'); } }
    }
    parts = parts.filter(p => !p.dead);
    if (shake > 0) shake -= dt;
  }
  // 像素畫法：所有東西對齊 P 格的方塊
  const P = 4, sn = v => Math.round(v / P) * P;
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(sn(x), sn(y), Math.max(P, sn(w)), Math.max(P, sn(h))) };
  const INK = '#2a2320';
  function draw() {
    const s = b ? SI.stats(b) : null;
    R(0, 0, W, H, '#7fd3e8');
    for (const [fx, fy] of [[.08, .16], [.7, .3], [.14, .44]]) { R(W * fx, H * fy, 48, 12, '#fff'); R(W * fx + 12, H * fy - 8, 24, 8, '#fff'); }
    R(0, by + 32, W, H, '#c98d4e'); R(0, by + 32, W, 4, INK); R(0, by + 36, W, 8, '#e9c48a'); // 桌子
    for (let y = by + 80; y < H; y += 40) R(0, y, W, 4, '#a8713c');
    g.save();
    if (shake > 0) g.translate(sn((Math.random() - .5) * 12 * shake), 0);
    else if (s && s.risk > .6 && st === 'ice') g.translate(sn(Math.sin(performance.now() / 50) * (s.risk - .6) * 8), 0);
    // 碗：階梯狀
    [[-16, 0], [-12, 8], [-4, 16], [12, 24], [36, 32]].forEach(([in_, y]) => { R(bx + in_ - 4, by + y, bw - in_ * 2 + 8, 12, INK); });
    [[-16, 0], [-12, 8], [-4, 16], [12, 24], [36, 32]].forEach(([in_, y]) => { R(bx + in_, by + y, bw - in_ * 2, 8, '#fff'); });
    R(bx + bw * .2, by + 16, bw * .6, 8, '#4aa3d8');
    if (b) {
      // 冰山：每 P 寬一根柱子
      for (let x = sn(bx); x < bx + bw; x += P) {
        const i = Math.max(0, Math.min(N - 1, Math.floor((x + P / 2 - bx) / cp))), h = sn(b.h[i] * gp);
        if (h <= 0) continue;
        R(x, by - h, P, h, (x / P) % 5 ? '#f4fbff' : '#dff2fb'); R(x, by - h, P, P, '#a9d8ee');
        if (b.milk[i]) R(x, by - h, P, P * 2, '#fff3c8');
      }
      for (const tp of b.tops) PX.draw(g, tp.kind, sn(bx + (tp.col + .5) * cp), sn(by - b.h[tp.col] * gp - 4), 2);
    }
    g.restore();
    // 刨冰機
    if (st === 'ice' || st === 'idle') {
      const x = sn(bx + nz * bw), y = sn(H * .2), a = Math.floor(performance.now() / 120) % 4;
      R(x - 28, y - 92, 56, 24, INK); R(x - 24, y - 88, 48, 20, '#cfefff');
      R(x - 40, y - 72, 80, 56, INK); R(x - 36, y - 68, 72, 48, '#e2453c'); R(x - 32, y - 64, 8, 40, '#ff8a80');
      R(x - 16, y - 20, 32, 20, INK); R(x - 12, y - 20, 24, 16, '#b5342d');
      const [dx, dy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][a];
      R(x + 40, y - 48, 12, 8, INK);
      for (let k = 0; k <= 4; k++) R(x + 52 + dx * k * 4, y - 48 + dy * k * 4, 4, 4, INK);
      R(x + 48 + dx * 20, y - 52 + dy * 20, 12, 12, '#ffd34a');
    }
    for (const p of parts) R(p.x - 2, p.y - 2, P, P, '#fff');
    // 穩定度條
    if (s && st !== 'idle') {
      const r = Math.min(1, s.risk), w = 128, x = sn(W / 2 - w / 2), y = sn(by + 60);
      R(x - 4, y - 4, w + 8, 20, INK); R(x, y, w, 12, '#fffaf3');
      if (r > 0) R(x, y, w * r, 12, r > .7 ? '#e2453c' : r > .4 ? '#ffb020' : '#33bb88');
      g.fillStyle = INK; g.font = '14px Cubic11, sans-serif'; g.textAlign = 'center'; g.fillText('搖晃度', W / 2, y + 36);
      $('h').textContent = (s.H * .5).toFixed(1) + ' cm';
    }
    $('t').textContent = Math.max(0, Math.ceil(t));
  }
  function loop(now) { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; step(dt); draw(); requestAnimationFrame(loop); }
  requestAnimationFrame(loop);
  window.__si = { get b() { return b }, get st() { return st }, start, toTops, finish, setT: v => t = v, aim: v => target = v };
})();
