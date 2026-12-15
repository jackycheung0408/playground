// 剉冰堆山 成品圖：把玩家那碗冰畫成 1080×1350，附奧客評論。只讀碗的資料，不影響玩法和分數。
(() => {
  const W = 1080, H = 1350, F = 'system-ui,-apple-system,"PingFang TC","Noto Sans TC",sans-serif', N = SI.N;
  const rnd = s => () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const C = { mango: '#ffb020', bean: '#8c2f2f', ball: '#2a1a14', taro: '#b79be0' };
  function draw(b) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const s = SI.stats(b), v = SI.verdict(b), sc = SI.score(b), r = rnd(s.mass * 31 + b.lost * 7 + 1);
    const bw = 720, bx = (W - bw) / 2, by = 850, cp = bw / N, gp = 11, dir = s.off < 0 ? -1 : 1;
    const lean = dir * Math.min(.34, Math.abs(s.off) * 1.6 + Math.min(b.falls, 3) * .05);   // 越歪、塌過越多次，圖上越斜
    // x、高度 → 畫面座標（越高推越多，看起來像快倒）
    const P = (i, h) => [bx + (i + .5) * cp + lean * h * gp * Math.min(1, h / 24 + .3), by - h * gp];
    const fit = (t, size, w, wt = 900) => { do { g.font = `${wt} ${size}px ${F}`; size -= 2 } while (g.measureText(t).width > w && size > 20) };
    // 背景：藍天＋木桌
    g.fillStyle = '#7fd3e8'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffffff30'; for (let a = 0; a < 12; a++) { g.beginPath(); g.moveTo(W / 2, by); g.arc(W / 2, by, 1200, a * Math.PI / 6, a * Math.PI / 6 + .26); g.fill() }
    g.fillStyle = '#e9c48a'; g.fillRect(0, by + 60, W, H); g.fillStyle = '#d9ae6c'; g.fillRect(0, by + 60, W, 10);
    // 掉出碗外的冰：散在桌上
    const n = Math.min(90, Math.round(b.lost / 5));
    for (let i = 0; i < n; i++) {
      const side = r() < .78 ? dir : -dir, far = r(), x = W / 2 + side * (bw * (.3 + far * .42)), y = by + 150 - far * 72 + r() * 22 - 8, z = 8 + r() * 16;
      g.fillStyle = '#b98f5440'; g.beginPath(); g.ellipse(x, y + z * .6, z * 1.2, z * .45, 0, 0, 7); g.fill();
      g.fillStyle = r() < .5 ? '#fff' : '#e6f6fd'; g.beginPath(); g.ellipse(x, y, z, z * .75, r(), 0, 7); g.fill();
    }
    // 冰山
    const path = () => { g.beginPath(); g.moveTo(bx, by); for (let i = 0; i < N; i++) g.lineTo(...P(i, b.h[i])); g.lineTo(bx + bw, by); g.closePath() };
    path(); g.fillStyle = '#f7fcff'; g.fill(); g.save(); path(); g.clip();
    g.fillStyle = '#d3ecf7'; for (let i = 0; i < 260; i++) { const k = r() * N | 0, h = r() * b.h[k], [x, y] = P(k, h); g.fillRect(x, y, 5 + r() * 9, 4) }
    g.restore(); path(); g.lineJoin = 'round'; g.strokeStyle = '#b5dcec'; g.lineWidth = 6; g.stroke();
    // 煉乳：沿著冰面，隨機往下流
    g.lineCap = 'round';
    for (let i = 0; i < N; i++) if (b.milk[i] && b.h[i] > 0) {
      const j = Math.min(N - 1, i + 1); g.strokeStyle = '#ffeeb0'; g.lineWidth = 18; g.beginPath(); g.moveTo(...P(i, b.h[i])); g.lineTo(...P(j, Math.max(1, b.h[j]))); g.stroke();
      if (i % 4 === 1 && b.h[i] > 5) { const d = Math.min(b.h[i] - 2, 2 + r() * 7); g.lineWidth = 13; g.beginPath(); g.moveTo(...P(i, b.h[i])); g.lineTo(...P(i, b.h[i] - d)); g.stroke() }
    }
    // 配料
    for (const t of b.tops) {
      const [x, y] = P(t.col, b.h[t.col]); g.save(); g.translate(x, y - 10); g.rotate((r() - .5) * .9); g.fillStyle = C[t.kind];
      g.beginPath(); if (t.kind === 'mango') g.roundRect(-25, -20, 50, 40, 8); else if (t.kind === 'taro') g.roundRect(-28, -15, 56, 30, 15); else g.ellipse(0, 0, t.kind === 'ball' ? 19 : 17, t.kind === 'ball' ? 19 : 12, 0, 0, 7); g.fill();
      g.fillStyle = '#ffffff70'; g.beginPath(); g.ellipse(-7, -7, 6, 4, -.5, 0, 7); g.fill(); g.restore();
    }
    // 表情：正的開心、歪的冒汗、塌過的暈
    if (s.H >= 8) {
      const z = Math.max(.6, Math.min(1.5, s.H / 26)), [fx, fy] = P(s.com - .5, Math.min(s.H * .36, 15)), mood = b.falls > 1 ? 2 : Math.abs(s.off) > .08 || b.falls ? 1 : 0;
      g.save(); g.translate(fx, fy); g.rotate(lean * .7); g.scale(z, z); g.strokeStyle = g.fillStyle = '#2b3a4a'; g.lineWidth = 8;
      for (const e of [-44, 44]) {
        if (mood === 2) { g.beginPath(); g.moveTo(e - 13, -13); g.lineTo(e + 13, 13); g.moveTo(e + 13, -13); g.lineTo(e - 13, 13); g.stroke() }
        else { g.beginPath(); g.ellipse(e, 0, 12, 15, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(e + 4, -5, 5, 0, 7); g.fill(); g.fillStyle = '#2b3a4a' }
      }
      g.beginPath(); if (mood === 0) g.arc(0, 12, 20, .25, Math.PI - .25); else if (mood === 1) { g.moveTo(-22, 34); g.quadraticCurveTo(-11, 22, 0, 34); g.quadraticCurveTo(11, 46, 22, 34) } else g.ellipse(0, 36, 13, 17, 0, 0, 7); g.stroke();
      if (mood === 1) { g.fillStyle = '#5bb8ea'; g.beginPath(); g.moveTo(84, -44); g.quadraticCurveTo(104, -10, 84, -8); g.quadraticCurveTo(64, -10, 84, -44); g.fill() }
      g.restore();
    }
    // 碗
    g.fillStyle = '#b98f5450'; g.beginPath(); g.ellipse(W / 2, by + 128, 300, 20, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(bx - 34, by - 4); g.lineTo(bx + bw + 34, by - 4); g.quadraticCurveTo(bx + bw - 30, by + 122, W / 2, by + 126); g.quadraticCurveTo(bx + 30, by + 122, bx - 34, by - 4); g.fill();
    g.strokeStyle = '#cfdfe8'; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#4aa3d8'; g.lineWidth = 12; g.beginPath(); g.moveTo(bx + 60, by + 48); g.quadraticCurveTo(W / 2, by + 92, bx + bw - 60, by + 48); g.stroke();
    // 標題與評論
    g.textAlign = 'center'; g.fillStyle = '#123'; const low = s.H < 34, ty = low ? 300 : 130; fit(v.name, low ? 170 : 96, 960); g.lineWidth = low ? 26 : 16; g.strokeStyle = '#fff'; g.strokeText(v.name, W / 2, ty); g.fillText(v.name, W / 2, ty);   // 矮冰上面空，字放大
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(60, 1020, W - 120, 210, 30); g.fill();
    g.textAlign = 'left'; g.font = `800 34px ${F}`; g.fillStyle = '#678'; g.fillText('客人評論', 100, 1082);
    g.font = `44px ${F}`; g.fillStyle = '#f5a800'; g.fillText('★'.repeat(v.star) + '☆'.repeat(5 - v.star), 250, 1085);
    g.fillStyle = '#123'; fit(v.say, 50, W - 200, 800); g.fillText(v.say, 100, 1178);
    g.fillStyle = '#4a3513'; g.font = `800 32px ${F}`; g.fillText(`剉冰堆山 ${sc.cm} cm・${sc.total} 分`, 64, 1298);
    g.textAlign = 'right'; g.fillText('playgroundtw.com/shaveice', W - 64, 1298);
    return c;
  }
  window.SIPic = { draw };
})();
