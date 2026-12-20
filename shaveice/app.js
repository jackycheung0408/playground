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
  function draw() {
    const s = b ? SI.stats(b) : null;
    g.fillStyle = '#7fd3e8'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#e9c48a'; g.fillRect(0, by + 30, W, H); // 桌子
    g.save();
    if (shake > 0) g.translate((Math.random() - .5) * 10 * shake, 0);
    else if (s && s.risk > .6 && st === 'ice') g.translate(Math.sin(performance.now() / 50) * (s.risk - .6) * 6, 0);
    // 碗
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(bx - 14, by); g.lineTo(bx + bw + 14, by); g.quadraticCurveTo(bx + bw, by + 40, bx + bw / 2, by + 42); g.quadraticCurveTo(bx, by + 40, bx - 14, by); g.fill();
    g.fillStyle = '#4aa3d8'; g.fillRect(bx + bw * .2, by + 14, bw * .6, 5);
    if (b) {
      // 冰山
      g.fillStyle = '#f4fbff'; g.beginPath(); g.moveTo(bx, by);
      for (let i = 0; i < N; i++) g.lineTo(bx + (i + .5) * cp, by - b.h[i] * gp);
      g.lineTo(bx + bw, by); g.fill();
      g.strokeStyle = '#cfe9f5'; g.lineWidth = 2; g.stroke();
      // 煉乳
      g.strokeStyle = '#fff3c8'; g.lineWidth = 5; g.lineCap = 'round';
      for (let i = 0; i < N; i++) if (b.milk[i] && b.h[i] > 0) { g.beginPath(); g.moveTo(bx + i * cp, by - b.h[i] * gp + 1); g.lineTo(bx + (i + 1) * cp, by - b.h[Math.min(N - 1, i + 1)] * gp + 1); g.stroke(); }
      // 配料
      const C = { mango: '#ffb020', bean: '#7a2a2a', ball: '#2a1a14', taro: '#b79be0' };
      for (const tp of b.tops) { g.fillStyle = C[tp.kind]; const x = bx + (tp.col + .5) * cp, y = by - b.h[tp.col] * gp - 4;
        if (tp.kind === 'mango') g.fillRect(x - 6, y - 6, 12, 10); else if (tp.kind === 'taro') g.fillRect(x - 7, y - 3, 14, 7); else { g.beginPath(); g.arc(x, y, tp.kind === 'ball' ? 5 : 3.5, 0, 7); g.fill(); } }
    }
    g.restore();
    // 刨冰機
    if (st === 'ice' || st === 'idle') {
      const x = bx + nz * bw, y = H * .2, a = performance.now() / 120;
      g.fillStyle = '#e2453c'; g.fillRect(x - 34, y - 70, 68, 52); g.fillStyle = '#c33'; g.fillRect(x - 10, y - 20, 20, 18);
      g.strokeStyle = '#555'; g.lineWidth = 4; g.beginPath(); g.arc(x + 44, y - 44, 12, 0, 7); g.stroke();
      g.beginPath(); g.moveTo(x + 44, y - 44); g.lineTo(x + 44 + Math.cos(a) * 18, y - 44 + Math.sin(a) * 18); g.stroke();
      g.fillStyle = '#cfefff'; g.fillRect(x - 22, y - 86, 44, 18);
    }
    g.fillStyle = '#fff'; for (const p of parts) g.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    // 穩定度條
    if (s && st !== 'idle') {
      const r = Math.min(1, s.risk), w = 120, x = W / 2 - w / 2, y = by + 56;
      g.fillStyle = '#0003'; g.fillRect(x, y, w, 8); g.fillStyle = r > .7 ? '#e2453c' : r > .4 ? '#ffb020' : '#3c9'; g.fillRect(x, y, w * r, 8);
      g.fillStyle = '#123'; g.font = '700 12px Cubic11,system-ui'; g.textAlign = 'center'; g.fillText('搖晃度', W / 2, y + 22);
      $('h').textContent = (s.H * .5).toFixed(1) + ' cm';
    }
    $('t').textContent = Math.max(0, Math.ceil(t));
  }
  function loop(now) { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; step(dt); draw(); requestAnimationFrame(loop); }
  requestAnimationFrame(loop);
  window.__si = { get b() { return b }, get st() { return st }, start, toTops, finish, setT: v => t = v, aim: v => target = v };
})();
