/* 騎樓停機車：連解結算成品圖（一整排騎樓停滿你停好的機車＋路人評語） */
(function (root) {
  const COL = ['#4a90d9', '#f2c94c', '#5fb36a', '#b57edc', '#f08aa8', '#e8e8e8', '#ff8a3d'];
  function scooter(c, x, y, s, col, perfect) {
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(0, s * .05, s * .3, s * .5, 0, 0, 7); c.fill();
    c.fillStyle = '#222'; c.beginPath(); c.roundRect(-s * .1, -s * .5, s * .2, s * .2, 4); c.roundRect(-s * .1, s * .3, s * .2, s * .2, 4); c.fill();
    c.fillStyle = col; c.beginPath(); c.roundRect(-s * .22, -s * .42, s * .44, s * .84, s * .18); c.fill();
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.roundRect(-s * .13, -s * .05, s * .26, s * .3, 6); c.fill();
    c.strokeStyle = '#333'; c.lineWidth = 3; c.beginPath(); c.moveTo(-s * .28, -s * .3); c.lineTo(s * .28, -s * .3); c.stroke();
    if (perfect) { c.fillStyle = '#ffd84a'; c.font = `${s * .28}px Cubic11,sans-serif`; c.textAlign = 'center'; c.fillText('★', 0, -s * .55) }
    c.restore();
  }
  function draw(n, perfect, best, list) {
    const S = 720, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'), [name, say] = PK.verdict(n);
    c.fillStyle = '#3a2f28'; c.fillRect(0, 0, S, S);
    // 招牌
    c.fillStyle = '#6b4a35'; c.fillRect(0, 0, S, 120); c.fillStyle = '#ffcf6b'; c.fillRect(0, 112, S, 8);
    c.fillStyle = '#ffd9a8'; c.font = 'bold 40px Cubic11,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🏪 阿嬤雜貨店　騎樓', S / 2, 60);
    // 地磚
    const top = 130, bot = 560, ts = 48; for (let j = 0, y = top; y < bot; y += ts, j++) for (let i = 0, x = 0; x < S; x += ts, i++) { c.fillStyle = (i + j) % 2 ? '#d8c4a8' : '#cdb898'; c.fillRect(x, y, ts, ts) }
    // 停好的車：最多 4 排 × 8 台
    const per = 8, rows = Math.max(1, Math.min(4, Math.ceil(n / per))), show = Math.min(n, per * 4), cw = S / per, rh = (bot - top) / 4, s = Math.min(cw * 1.1, rh * .95);
    for (let i = 0; i < show; i++) { const r = Math.floor(i / per), k = i % per; scooter(c, cw * (k + .5), top + rh * (r + .5) + (4 - rows) * rh / 2, s, (list[i] || {}).c || COL[i % COL.length], (list[i] || {}).p) }
    if (!n) { c.fillStyle = '#7a6a5a'; c.font = 'bold 34px Cubic11,sans-serif'; c.fillText('（空蕩蕩）', S / 2, (top + bot) / 2) }
    if (n > show) { c.fillStyle = '#3a2f28'; c.font = 'bold 26px Cubic11,sans-serif'; c.fillText(`…還有 ${n - show} 台`, S - 110, bot - 20) }
    // 文字
    c.fillStyle = '#fff6ea'; c.font = 'bold 50px Cubic11,sans-serif'; c.fillText(`今天騎樓停了 ${n} 台`, S / 2, 608);
    c.fillStyle = '#ffcf6b'; c.font = 'bold 30px Cubic11,sans-serif'; c.fillText(`${name}・完美 ${perfect} 台・最高連擊 ${best}`, S / 2, 658);
    c.fillStyle = '#e8d9c6'; c.font = '26px Cubic11,sans-serif'; c.fillText(`「${say}」　playgroundtw.com`, S / 2, 700);
    return cv;
  }
  root.PKPic = { draw };
})(this);
