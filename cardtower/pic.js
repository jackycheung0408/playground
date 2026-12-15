// 小吃爬塔：結算成品圖（角色、爬到幾層、牌組、遺物、分數），PGBoard.pics.cardtower 用
(function (root) {
  'use strict';
  function draw(T, r, sc) {
    const deck = r.deck.slice().sort((a, b) => (T.C[a.id].t + a.id < T.C[b.id].t + b.id ? -1 : 1));
    const cols = 4, cw = 118, ch = 50, rows = Math.ceil(Math.min(deck.length, 32) / cols);
    const W = 540, H = 300 + rows * (ch + 8) + 120, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d'), F = 'system-ui,"PingFang TC","Noto Sans TC",sans-serif';
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5a2840'); g.addColorStop(1, '#2a1622'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    // 夜市燈串
    for (let i = 0; i < 12; i++) { x.fillStyle = ['#ffc94a', '#ff6a6a', '#7fd6ff'][i % 3]; x.beginPath(); x.arc(24 + i * 45, 18 + Math.sin(i) * 5, 6, 0, 7); x.fill() }
    const fl = (r.act - 1) * 12 + Math.min(12, r.row + 1);
    x.font = '64px ' + F; x.fillText(T.CH[r.ch].e, 28, 112);
    x.fillStyle = '#fff3e4'; x.font = '900 36px ' + F; x.fillText('小吃爬塔', 112, 78);
    x.font = '700 20px ' + F; x.fillStyle = '#f0c8d0'; x.fillText(T.CH[r.ch].n + (r.daily ? '・今日種子 ' + r.daily : ''), 112, 108);
    x.textAlign = 'right'; x.fillStyle = '#ffc94a'; x.font = '900 48px ' + F; x.fillText(sc + ' 分', W - 24, 86);
    x.textAlign = 'left';
    // 塔：36 格進度
    const ty = 140; x.font = '800 20px ' + F; x.fillStyle = r.won ? '#6fe08f' : '#ff8a7a';
    x.fillText(r.won ? '🏆 三幕 36 層全破！' : `💀 倒在第 ${fl} 層`, 28, ty);
    for (let i = 0; i < 36; i++) { const bx = 28 + i * 13.6; x.fillStyle = i < fl ? (i % 12 === 11 ? '#ff6a6a' : '#ffc94a') : 'rgba(255,255,255,.12)'; x.fillRect(bx, ty + 14, 11, 18) }
    x.fillStyle = '#e8cfd8'; x.font = '600 17px ' + F;
    x.fillText(`擊倒 ${r.kills}・菁英 ${r.elites}・魔王 ${r.bosses}・生命 ${Math.max(0, r.hp)}/${r.maxHp}`, 28, ty + 62);
    // 遺物
    x.font = '28px ' + F; x.fillText(r.relics.map(id => T.R[id].e).join(' ') || '（沒有遺物）', 28, ty + 104);
    // 牌組
    const dy = ty + 130; x.fillStyle = '#fff3e4'; x.font = '800 18px ' + F; x.fillText(`最終牌組 ${deck.length} 張`, 28, dy);
    const BG = { atk: '#f6cdbb', skl: '#c4dff4', pow: '#dfc8f4', junk: '#6a5a60' };
    deck.slice(0, 32).forEach((k, i) => {
      const cx = 28 + (i % cols) * (cw + 4), cy = dy + 14 + Math.floor(i / cols) * (ch + 8), d = T.C[k.id];
      x.fillStyle = BG[d.t] || '#eee'; x.beginPath(); x.roundRect ? x.roundRect(cx, cy, cw, ch, 8) : x.rect(cx, cy, cw, ch); x.fill();
      x.fillStyle = d.t === 'junk' ? '#ddd' : (k.up ? '#1f8a4c' : '#3a2230'); x.font = '800 16px ' + F;
      let n = d.n + (k.up ? '+' : ''); while (x.measureText(n).width > cw - 12 && n.length > 2) n = n.slice(0, -1);
      x.fillText(n, cx + 6, cy + 31);
    });
    if (deck.length > 32) { x.fillStyle = '#e8cfd8'; x.font = '600 15px ' + F; x.fillText(`…還有 ${deck.length - 32} 張`, 28, dy + 14 + rows * (ch + 8) + 14) }
    x.fillStyle = '#cfa9b8'; x.font = '600 15px ' + F; x.fillText('playgroundtw.com/cardtower', 28, H - 20);
    return cv;
  }
  root.CTPic = { draw };
})(typeof window !== 'undefined' ? window : globalThis);
