// 詞語接龍成品圖：把這局接過的詞排成一條龍（卡片蛇形排列），PGBoard.pics.wordchain 用
(function (G) {
  G.WCPic = function (s) {
    var W = 720, cols = 4, cw = 156, chh = 64, gx = 16, gy = 22;
    var log = s.log.slice(-40), rows = Math.max(1, Math.ceil(log.length / cols));
    var top = 170, H = top + rows * (chh + gy) + 90;
    var c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d');
    var g = x.createRadialGradient(W / 2, 80, 40, W / 2, 200, H); g.addColorStop(0, '#6a3a22'); g.addColorStop(1, '#3a1f14');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    var F = 'system-ui,"PingFang TC","Noto Sans TC",sans-serif';
    x.textAlign = 'center'; x.fillStyle = '#ffcf5a'; x.font = '900 44px ' + F; x.fillText('詞語接龍', W / 2, 64);
    x.fillStyle = '#fff'; x.font = '900 52px ' + F;
    x.fillText((s.sprint ? '3 分鐘接了 ' : s.daily ? '今日挑戰接了 ' : '連續接了 ') + s.n + ' 個', W / 2, 130);
    var x0 = (W - (cols * cw + (cols - 1) * gx)) / 2;
    function pos(i) { var r = Math.floor(i / cols), k = i % cols; if (r % 2) k = cols - 1 - k; return [x0 + k * (cw + gx), top + r * (chh + gy)] }
    x.strokeStyle = '#ffcf5a88'; x.lineWidth = 4; x.beginPath();
    log.forEach(function (e, i) { var p = pos(i); x[i ? 'lineTo' : 'moveTo'](p[0] + cw / 2, p[1] + chh / 2) }); x.stroke();
    log.forEach(function (e, i) {
      var p = pos(i);
      x.fillStyle = e.who == 'me' ? '#ffd98a' : '#f6ead2';
      x.beginPath(); if (x.roundRect) x.roundRect(p[0], p[1], cw, chh, 14); else x.rect(p[0], p[1], cw, chh); x.fill();
      var w = e.w, fs = w.length > 2 ? 30 : 36; x.font = '900 ' + fs + 'px ' + F;
      var tw = x.measureText(w).width, sx = p[0] + cw / 2 - tw / 2; x.textAlign = 'left';
      for (var j = 0; j < w.length; j++) {
        x.fillStyle = (j == 0 || j == w.length - 1) ? '#c8342a' : '#2a1a10';
        x.fillText(w[j], sx, p[1] + chh / 2 + fs * .36); sx += x.measureText(w[j]).width;
      }
      x.textAlign = 'center';
    });
    x.fillStyle = '#e8d2bc'; x.font = '700 24px ' + F; x.fillText('playgroundtw.com/wordchain', W / 2, H - 36);
    return c;
  };
})(typeof window != 'undefined' ? window : globalThis);
