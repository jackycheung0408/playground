// 節奏舞王 成品圖：大螢幕跳出的「評分畫面」1080×1350＋包廂好友評語。只讀結算資料，不影響分數。
(() => {
  const W = 1080, H = 1350, F = '"Cubic11","Noto Sans TC",system-ui,-apple-system,"PingFang TC",sans-serif';
  const SAY = [
    [98, '舞王降臨', ['整間舞廳停下來看你', '地板說它快撐不住了', '有人想拜你為師']],
    [90, '舞池焦點', ['大家自動讓出中間', '有人偷偷錄影傳群組', '轉圈那下太帥了']],
    [75, '節奏很穩', ['腳步跟得很緊', '再一首就是舞王', '旁邊的人開始學你']],
    [55, '還算可以', ['有幾拍跑掉了', '手很忙，腳很自由', '氣勢有到']],
    [30, '勇氣可嘉', ['你跳的是自創舞步', '節拍在左邊，你在右邊', '朋友默默往後退一步']],
    [0, '請再接再厲', ['舞者跌倒了好幾次', '先記得按「拍」', '暖身完了，下一首才算']]
  ];
  function verdict(pct, seed) { const v = SAY.find(s => pct >= s[0]); return { title: v[1], say: v[2][seed % v[2].length] } }
  function draw(d) {   // d: { song, color, daily, pct, score, rank, perfect, great, good, miss, maxCombo }
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), v = verdict(d.pct, d.score);
    const bg = g.createRadialGradient(W / 2, 260, 50, W / 2, 600, 1100); bg.addColorStop(0, '#4a1a6e'); bg.addColorStop(1, '#12061f'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    ['#ff4fa3', '#3fd0ff', '#ffd23f', '#9b6bff'].forEach((col, i) => { const x = 140 + i * 270; g.fillStyle = col + '26'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (i % 2 ? 260 : -260) - 70, H); g.lineTo(x + (i % 2 ? 260 : -260) + 70, H); g.fill() });
    g.globalCompositeOperation = 'source-over';
    // 電視
    g.fillStyle = '#05020a'; g.strokeStyle = d.color; g.lineWidth = 14; g.beginPath(); g.roundRect(70, 120, W - 140, 760, 40); g.fill(); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#d7b8f0'; g.font = `700 40px ${F}`; g.fillText('♪ ' + d.song + (d.daily ? '・今日挑戰' : ''), W / 2, 200);
    g.fillStyle = '#ffffff'; g.font = `900 46px ${F}`; g.fillText('本次舞蹈評分', W / 2, 290);
    g.font = `900 300px ${F}`; g.lineWidth = 16; g.strokeStyle = '#8a1450'; g.strokeText(d.pct, W / 2, 500);
    const gr = g.createLinearGradient(0, 360, 0, 640); gr.addColorStop(0, '#fff3a0'); gr.addColorStop(1, '#ff8a00'); g.fillStyle = gr; g.fillText(d.pct, W / 2, 500);
    g.font = `900 70px ${F}`; g.fillStyle = '#ff7ac0'; g.fillText(v.title, W / 2, 700);
    g.font = `700 36px ${F}`; g.fillStyle = '#d7b8f0'; g.fillText(d.score.toLocaleString() + ' 分・等級 ' + d.rank, W / 2, 800);
    // 評語泡泡
    g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(110, 930, W - 220, 150, 36); g.fill(); g.beginPath(); g.moveTo(220, 1080); g.lineTo(200, 1130); g.lineTo(270, 1080); g.fill();
    g.fillStyle = '#2a1040'; g.font = `900 44px ${F}`; g.fillText('「' + v.say + '」', W / 2, 1005);
    g.font = '64px Cubic11,sans-serif'; g.textAlign = 'left'; g.fillText('💃', 140, 1170); g.textAlign = 'center';
    // 數據
    const st = [['完美', d.perfect], ['很棒', d.great], ['不錯', d.good], ['失誤', d.miss], ['最高連擊', d.maxCombo]];
    st.forEach(([k, n], i) => { const x = 330 + i * 150; g.fillStyle = '#ffd23f'; g.font = `900 44px ${F}`; g.fillText(n, x, 1165); g.fillStyle = '#cdb6e6'; g.font = `700 24px ${F}`; g.fillText(k, x, 1210) });
    g.fillStyle = '#ffe0f0'; g.font = `900 38px ${F}`; g.fillText('節奏舞王・playgroundtw.com', W / 2, 1295);
    return { canvas: c, verdict: v };
  }
  window.KTVPic = { draw, verdict };
})();
