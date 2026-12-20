// 便利商店補貨：打烊貨架成品圖（canvas），給結算畫面和「曬成品圖」用
(function (root) {
  'use strict';
  function draw(g, md) {
    const R = root.RS, W = 540, H = 720, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'), v = R.verdict(g);
    x.fillStyle = '#e9f3ef'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#1f6f5c'; x.fillRect(0, 0, W, 86);
    x.fillStyle = '#fff'; x.font = '900 30px Cubic11,sans-serif'; x.textAlign = 'center'; x.fillText('好鄰角落商店・打烊貨架', W / 2, 42);
    x.font = '18px Cubic11,sans-serif'; x.fillText(md(0) + '　' + g.score + ' 分　上架 ' + g.stats.ok + ' 件', W / 2, 72);
    const top = 104, lh = 76;
    R.P.forEach((p, i) => {
      const y = top + i * (lh + 8);
      x.fillStyle = p.cat === '牛奶' ? '#e6f4fd' : p.cat === '便當' ? '#fff1dc' : '#fff'; x.fillRect(16, y, W - 32, lh);
      x.fillStyle = '#b9c7c1'; x.fillRect(16, y + lh - 5, W - 32, 5);
      x.fillStyle = '#fff8d6'; x.fillRect(16, y, 100, lh - 5);
      x.fillStyle = '#1d2b27'; x.font = '14px Cubic11,sans-serif'; x.fillText(p.name, 66, y + 28);
      x.fillStyle = '#c0392b'; x.font = '900 22px Cubic11,sans-serif'; x.fillText('$' + p.price, 66, y + 56);
      const L = g.lanes[i];
      if (!L.length) { x.fillStyle = '#c0392b'; x.font = '900 22px Cubic11,sans-serif'; x.fillText('缺貨中…', 300, y + 46) }
      L.forEach((it, k) => {
        const bx = 128 + k * 96; x.fillStyle = p.col; x.beginPath(); x.roundRect ? x.roundRect(bx, y + 6, 88, lh - 16, 8) : x.rect(bx, y + 6, 88, lh - 16); x.fill();
        x.font = '30px Cubic11,sans-serif'; x.fillText(p.emo, bx + 44, y + 40);
        x.fillStyle = it.d <= 1 ? '#ffb347' : '#fff'; x.fillRect(bx + 18, y + 47, 52, 18);
        x.fillStyle = '#1d2b27'; x.font = '700 14px Cubic11,sans-serif'; x.fillText(md(it.d), bx + 44, y + 61);
      });
    });
    const by = top + 6 * (lh + 8) + 4;
    x.fillStyle = '#fff'; x.fillRect(16, by, W - 32, H - by - 14);
    x.fillStyle = '#1f6f5c'; x.font = '900 26px Cubic11,sans-serif'; x.fillText('店長評語：' + v.name, W / 2, by + 34);
    x.fillStyle = '#1d2b27'; x.font = '18px Cubic11,sans-serif'; x.fillText(v.say, W / 2, by + 62);
    x.fillStyle = '#7a8a84'; x.font = '14px Cubic11,sans-serif'; x.fillText('playgroundtw.com/restock', W / 2, by + 84);
    return c;
  }
  root.RSPic = { draw };
})(this);
