// 迷你圍棋：吃子題結算成品圖（3 題終局小棋盤＋總秒數），給 PGBoard.pics.go9
(function (root) {
  'use strict';
  const LVN = { e: '入門', m: '中等', h: '進階' };
  function mini(x, b, ox, oy, s) {
    const c = s / 9.6, m = c * .8;
    x.fillStyle = '#e3b868'; x.fillRect(ox, oy, s, s); x.strokeStyle = '#2a2320'; x.lineWidth = 1;
    for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(ox + m, oy + m + i * c); x.lineTo(ox + m + 8 * c, oy + m + i * c); x.moveTo(ox + m + i * c, oy + m); x.lineTo(ox + m + i * c, oy + m + 8 * c); x.stroke() }
    for (let p = 0; p < 81; p++) if (b[p]) { const X = ox + m + (p % 9) * c, Y = oy + m + ((p / 9) | 0) * c, d = Math.round(c * .8); x.fillStyle = '#2a2320'; x.fillRect(Math.round(X - d / 2) - 1, Math.round(Y - d / 2) - 1, d + 2, d + 2); x.fillStyle = b[p] === 1 ? '#1a1a1a' : '#fffaf3'; x.fillRect(Math.round(X - d / 2) + 1, Math.round(Y - d / 2) + 1, d - 2, d - 2) }
  }
  function draw(ends, qs, sec, pen, day, best) {
    const W = 540, H = 400, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    x.fillStyle = '#fffaf3'; x.fillRect(0, 0, W, H); x.strokeStyle = '#2a2320'; x.lineWidth = 6; x.strokeRect(3, 3, W - 6, H - 6);
    x.fillStyle = '#2a2320'; x.font = '900 34px Cubic11,system-ui,"PingFang TC",sans-serif'; x.fillText('迷你圍棋・吃子題', 24, 52);
    x.fillStyle = '#6e5638'; x.font = '600 18px Cubic11,system-ui,"PingFang TC",sans-serif'; x.fillText(day ? '今日 3 題 ' + day : '隨機 3 題', 24, 84);
    const s = 156; ends.slice(0, 3).forEach((b, i) => { const ox = 24 + i * (s + 15); mini(x, b, ox, 112, s); x.fillStyle = '#2a8a3a'; x.font = '800 18px Cubic11,system-ui,"PingFang TC",sans-serif'; x.textAlign = 'center'; x.fillText('✓ ' + (LVN[qs[i] && qs[i].lv] || ''), ox + s / 2, 112 + s + 26); x.textAlign = 'left' });
    x.fillStyle = '#2a2320'; x.font = '900 52px Cubic11,system-ui'; x.fillText(sec.toFixed(1) + ' 秒', 24, 356);
    x.fillStyle = '#6e5638'; x.font = '600 18px Cubic11,system-ui,"PingFang TC",sans-serif'; x.fillText((pen ? '含罰秒 ' + pen : '零失誤') + (best ? '・個人最佳' : ''), 300, 340);
    x.fillStyle = '#6e5638'; x.font = '600 15px Cubic11,system-ui'; x.fillText('playgroundtw.com/go9', 300, 366);
    return cv;
  }
  root.G9Pic = { draw };
})(typeof window !== 'undefined' ? window : globalThis);
