// 搶紅包 成品圖：「今年紅包戰績」1080×1350。只讀結算資料，不影響玩法。
window.RPPic = (G, nb) => {
  const W = 1080, H = 1350, F = '"Cubic11","PingFang TC","Noto Sans TC",sans-serif';
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#8a1218'; g.fillRect(0, 0, W, H); g.fillStyle = '#7a0f14'; for (let y = 0; y < H; y += 90) g.fillRect(0, y, W, 6);
  g.fillStyle = 'rgba(255,210,90,.09)'; g.font = `900 700px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('福', W / 2, H / 2 + 40);
  // 一疊紅包：搶越多疊越高（最多 14 包）
  const n = Math.min(14, Math.max(1, Math.round(G.grabbed / 6)));
  for (let i = 0; i < n; i++) { g.save(); g.translate(W / 2 + Math.sin(i * 2.3) * 40, 760 - i * 24); g.rotate(Math.sin(i * 1.7) * .18);
    g.fillStyle = '#2a2320'; g.fillRect(-156, -66, 312, 132); g.fillStyle = i % 4 == 3 ? '#f4b400' : '#e0262f'; g.fillRect(-150, -60, 300, 120); g.fillStyle = '#ffd25a'; g.fillRect(-150, -60, 300, 8); g.fillRect(-150, 52, 300, 8); g.restore() }
  g.fillStyle = '#ffd25a'; g.fillRect(W / 2 + Math.sin((n - 1) * 2.3) * 40 - 24, 760 - (n - 1) * 24 - 24, 48, 48);
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#ffe9de'; g.font = `800 56px ${F}`; g.fillText('今年紅包戰績', W / 2, 130);
  g.fillStyle = '#ffd25a'; g.font = `900 150px ${F}`; g.fillText('$' + G.money.toLocaleString(), W / 2, 300);
  if (nb) { g.fillStyle = '#fff2b0'; g.font = `800 44px ${F}`; g.fillText('★ 個人新紀錄', W / 2, 370) }
  const rows = [['搶到', G.grabbed + ' 包'], ['最大一包', '$' + G.biggest.toLocaleString()], ['最高連搶', G.best + ' 連'], ['財神爺', G.rains ? G.rains + ' 次紅包雨' : '沒遇到'], ['媽幫你收著', G.momTaken ? '-$' + G.momTaken.toLocaleString() : '一毛沒被收']];
  g.font = `700 44px ${F}`; rows.forEach(([k, v], i) => { const y = 900 + i * 62; g.textAlign = 'left'; g.fillStyle = '#ffd9c9'; g.fillText(k, 200, y); g.textAlign = 'right'; g.fillStyle = '#fff'; g.fillText(v, 880, y) });
  const t = typeof topAsk === 'function' && topAsk(G); g.textAlign = 'center';
  g.fillStyle = '#2a2320'; g.fillRect(W / 2 - 426, 1176, 852, 124); g.fillStyle = '#f4f1ea'; g.fillRect(W / 2 - 420, 1182, 840, 112); g.fillStyle = '#333'; g.font = `700 40px ${F}`;
  g.fillText(t ? `「${t.text}」×${t.n}` : '今年長輩都沒問到你！', W / 2, 1252);
  g.fillStyle = '#ffd9c9'; g.font = `600 32px ${F}`; g.fillText('playgroundtw.com/redpacket', W / 2, 1330);
  return c;
};
