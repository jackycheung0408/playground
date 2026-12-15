// 寶石地城 冒險紀錄圖：1080×1350，職業、爬到第幾層、打倒的敵人、遺物、分數。只讀結算資料，不影響玩法。
(() => {
  const W = 1080, H = 1350, F = 'system-ui,-apple-system,"PingFang TC","Noto Sans TC",sans-serif', E = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",' + F;
  function draw(st, kills, score) {
    const G = window.GR, C = G.CLASSES[st.cls], c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    // 背景：地城石牆
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#2a2140'); bg.addColorStop(1, '#120e1c'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#ffffff0c'; g.lineWidth = 4;
    for (let y = 0, r = 0; y < H; y += 70, r++) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); for (let x = (r % 2) * 90; x < W; x += 180) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 70); g.stroke() } }
    const glow = g.createRadialGradient(W / 2, 330, 20, W / 2, 330, 420); glow.addColorStop(0, st.won ? '#f2b84b55' : '#a33c5544'); glow.addColorStop(1, '#0000'); g.fillStyle = glow; g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#a99fc2'; g.font = `800 44px ${F}`; g.fillText('寶石地城・冒險紀錄', W / 2, 80);
    // 主角
    g.font = `220px ${E}`; g.fillText(C.e, W / 2, 300);
    if (!st.won) { g.font = `110px ${E}`; g.fillText('💀', W / 2 + 130, 380) } else { g.font = `120px ${E}`; g.fillText('👑', W / 2, 160) }
    g.fillStyle = st.won ? '#f2b84b' : '#efeaf8'; g.font = `900 92px ${F}`; g.fillText(st.won ? '打倒深淵之王！' : `${C.n}倒在第 ${st.floor} 層`, W / 2, 490);
    if (!st.won) { g.fillStyle = '#ff8a8a'; g.font = `700 40px ${F}`; g.fillText(`兇手：${st.en.e} ${st.en.n}`, W / 2, 560) }
    // 12 層進度
    const n = G.FLOORS, cw = 70, gap = 8, x0 = (W - (n * cw + (n - 1) * gap)) / 2, y0 = 620;
    for (let i = 0; i < n; i++) {
      const f = i + 1, x = x0 + i * (cw + gap), clear = f < st.floor || st.won, here = f == st.floor && !st.won, boss = f % 4 == 0;
      g.fillStyle = clear ? (boss ? '#f2b84b' : '#6fae7c') : here ? '#a33c55' : '#ffffff14'; g.beginPath(); g.roundRect(x, y0, cw, 84, 14); g.fill();
      g.font = boss ? `40px ${E}` : `800 32px ${F}`; g.fillStyle = clear || here ? '#1a1626' : '#ffffff55'; g.fillText(boss ? (clear ? '👑' : '👹') : f, x + cw / 2, y0 + 44);
    }
    // 打倒的敵人
    g.fillStyle = '#a99fc2'; g.font = `700 36px ${F}`; g.fillText(kills.length ? `打倒 ${kills.length} 隻` : '一隻都沒打倒', W / 2, 770);
    g.font = `64px ${E}`; const per = Math.min(kills.length, 12), sx = W / 2 - (per - 1) * 41;
    kills.forEach((k, i) => g.fillText(k.e, sx + (i % 12) * 82, 845 + Math.floor(i / 12) * 76));
    // 數據卡
    g.fillStyle = '#262038'; g.beginPath(); g.roundRect(70, 920, W - 140, 300, 30); g.fill(); g.strokeStyle = '#3d3456'; g.lineWidth = 4; g.stroke();
    g.fillStyle = '#f2b84b'; g.font = `900 110px ${F}`; g.fillText(score.toLocaleString() + ' 分', W / 2, 1010);
    g.fillStyle = '#efeaf8'; g.font = `700 38px ${F}`; g.fillText(`${st.turns} 步・最長連鎖 ×${st.maxChain}・❤️ ${Math.max(0, st.hp)}/${st.max}`, W / 2, 1100);
    g.font = `52px ${E}`; g.fillText(st.relics.length ? st.relics.map(r => G.RELICS[r].e).join(' ') : '沒有遺物', W / 2, 1170);
    g.fillStyle = '#a99fc2'; g.font = `700 34px ${F}`; g.fillText('playgroundtw.com/gemrpg', W / 2, 1290);
    return c;
  }
  window.GRPic = { draw };
})();
