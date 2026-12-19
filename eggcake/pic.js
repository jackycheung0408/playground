// 跳房子雞蛋糕 成品圖：把這一爐接到的雞蛋糕裝進紙袋，畫成 1080×1350。只讀 lastRun，不影響玩法和分數。
(() => {
  const W = 1080, H = 1350, F = '"Cubic11","Noto Sans TC",system-ui,-apple-system,"PingFang TC",sans-serif';
  function egg(g, x, y, r, col) {
    g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    const s = {c:null,addColorStop(o,c){if(!this.c)this.c=c},toString(){return this.c}}; s.addColorStop(0, '#0000'); s.addColorStop(1, '#6e320a60'); g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.fillStyle = '#ffffff55'; g.beginPath(); g.ellipse(x - r * .35, y - r * .4, r * .3, r * .17, -.5, 0, 7); g.fill();
    if (col === '#6a3a1c') for (let k = 0; k < 5; k++) { const a = k * 1.26 + .4; g.fillStyle = ['#ff8ac8', '#8be0ff', '#fff08a'][k % 3]; g.fillRect(x + Math.cos(a) * r * .55 - 4, y + Math.sin(a) * r * .55 - 2, 9, 4) }
  }
  function verdict(r) {
    if (!r.cakes) return '老闆，袋子是空的欸';
    if (r.cakes >= 30 && r.miss <= 2) return '夜市傳說級手速';
    if (r.golden >= r.cakes * .7) return '顆顆金黃，排隊名店';
    if (r.miss > r.cakes) return '焦的比賣的多……';
    if (r.best >= 15) return '連發不停手！';
    return '香噴噴一袋，趁熱吃';
  }
  function draw() {
    const r = typeof lastRun !== 'undefined' && lastRun; if (!r) return null;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const bg = {c:null,addColorStop(o,c){if(!this.c)this.c=c},toString(){return this.c}}; bg.addColorStop(0, '#1a0d0a'); bg.addColorStop(1, '#4a2616'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 12; i++) { g.fillStyle = `hsla(${30 + i * 30},90%,65%,.75)`; g.beginPath(); g.arc((i + .5) * W / 12, 70 + Math.sin(i * 1.3) * 14, 12, 0, 7); g.fill() }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffc94a'; g.font = `900 76px ${F}`; g.fillText('跳房子雞蛋糕', W / 2, 150);
    g.fillStyle = '#d6bba6'; g.font = `700 38px ${F}`; g.fillText(r.mode === 'daily' ? `今日挑戰 ${r.day}` : '自由烤 60 秒', W / 2, 215);
    // 一袋雞蛋糕：從袋口往上堆
    const bx = W / 2, by = 880, bw = 560, bh = 380, cr = 42, list = r.bag.slice(-40);
    let row = 0, k = 0;
    while (k < list.length) { const n = Math.max(1, 7 - row), w = n * cr * 1.9;
      for (let j = 0; j < n && k < list.length; j++, k++) egg(g, bx - w / 2 + cr * .95 + j * cr * 1.9 + (row % 2) * 8, by - bh / 2 + 10 - row * cr * 1.55, cr, list[k]);
      row++; if (row > 4) break }
    g.fillStyle = '#c99a5b'; g.beginPath(); g.moveTo(bx - bw / 2, by - bh / 2); g.lineTo(bx + bw / 2, by - bh / 2); g.lineTo(bx + bw * .42, by + bh / 2); g.lineTo(bx - bw * .42, by + bh / 2); g.closePath(); g.fill();
    g.fillStyle = '#b0834a'; g.fillRect(bx - bw / 2, by - bh / 2, bw, 26);
    g.fillStyle = '#6b3d17'; g.font = `900 92px ${F}`; g.fillText('雞蛋糕', bx, by - 40);
    g.font = `900 64px ${F}`; g.fillText(`${r.cakes} 顆`, bx, by + 60);
    g.fillStyle = '#ffc94a'; g.font = `900 120px ${F}`; g.fillText(r.score.toLocaleString() + ' 分', W / 2, 1170);
    g.fillStyle = '#fff8ee'; g.font = `700 40px ${F}`; g.fillText(`金黃 ${r.golden}　完美接 ${r.perfect}　最長連續 ${r.best}`, W / 2, 1250);
    g.fillStyle = '#ffb0e0'; g.font = `900 44px ${F}`; g.fillText('「' + verdict(r) + '」', W / 2, 285);
    g.fillStyle = '#d6bba6'; g.font = `700 30px ${F}`; g.fillText('playgroundtw.com/eggcake', W / 2, 1310);
    return c;
  }
  const set = () => { if (window.PGBoard) PGBoard.pics.eggcake = draw };
  set(); addEventListener('load', set);
})();
