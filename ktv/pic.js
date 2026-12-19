// KTV 點歌王 成品圖：包廂電視跳出的「評分畫面」1080×1350＋包廂好友評語。只讀結算資料，不影響分數。
(() => {
  const W = 1080, H = 1350, F = '"Cubic11","Noto Sans TC",system-ui,-apple-system,"PingFang TC",sans-serif';
  const SAY = [
    [98, '歌神降臨', ['隔壁包廂來敲門要簽名', '服務生送果盤時愣住了', '麥克風說它這輩子值了']],
    [90, '包廂天后', ['大家放下滷味開始拍手', '有人偷偷錄影傳群組', '店長問你要不要駐唱']],
    [75, '氣氛擔當', ['副歌那段全場跟著搖鈴', '雖然破音但很有感情', '下一首還是讓你點']],
    [55, '還算可以', ['有幾句跑去別的包廂了', '大家邊吃邊點頭，很有禮貌', '鈴鼓比你還認真']],
    [30, '勇氣可嘉', ['朋友默默把音量調小', '服務生進來又退出去', '這首歌好像不是這樣唱']],
    [0, '請再接再厲', ['點歌機以為你在講電話', '大家開始搶下一支麥克風', '連導唱都聽不下去了']]
  ];
  function verdict(pct, seed) { const v = SAY.find(s => pct >= s[0]); return { title: v[1], say: v[2][seed % v[2].length] } }
  function draw(d) {   // d: { song, color, daily, pct, score, rank, perfect, good, miss, maxCombo, bells, hype }
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), v = verdict(d.pct, d.score);
    g.fillStyle = '#1a0b2e'; g.fillRect(0, 0, W, H);
    ['#ff4fa3', '#3fd0ff', '#ffd23f', '#9b6bff'].forEach((col, i) => { const x = 140 + i * 270; g.fillStyle = ['#3a1a5a', '#1e3a52', '#4a4220', '#2e2458'][i]; for (let y = 0; y < H; y += 30) { const k = y / H, cx = Math.round((x + (i % 2 ? 260 : -260) * k) / 30) * 30, hw = 30 + k * 60; g.fillRect(cx - hw, y, hw * 2, 30) } });
    // 電視
    g.fillStyle = '#05020a'; g.strokeStyle = d.color; g.lineWidth = 14; g.fillRect(70, 120, W - 140, 760); g.strokeRect(70, 120, W - 140, 760);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#d7b8f0'; g.font = `700 40px ${F}`; g.fillText('♪ ' + d.song + (d.daily ? '・今日點播' : ''), W / 2, 200);
    g.fillStyle = '#ffffff'; g.font = `900 46px ${F}`; g.fillText('本次演唱評分', W / 2, 290);
    g.font = `900 300px ${F}`; g.lineWidth = 16; g.strokeStyle = '#8a1450'; g.strokeText(d.pct, W / 2, 500);
    g.fillStyle = '#ffd23f'; g.fillText(d.pct, W / 2, 500);
    g.font = `900 70px ${F}`; g.fillStyle = '#ff7ac0'; g.fillText(v.title, W / 2, 700);
    g.font = `700 36px ${F}`; g.fillStyle = '#d7b8f0'; g.fillText(d.score.toLocaleString() + ' 分・等級 ' + d.rank, W / 2, 800);
    // 評語泡泡
    g.fillStyle = '#2a2320'; g.fillRect(122, 942, W - 220, 150); g.fillStyle = '#ffffff'; g.fillRect(110, 930, W - 220, 150); g.strokeStyle = '#2a2320'; g.lineWidth = 6; g.strokeRect(110, 930, W - 220, 150); g.fillStyle = '#ffffff'; g.fillRect(200, 1080, 50, 20); g.fillRect(190, 1100, 30, 20);
    g.fillStyle = '#2a1040'; g.font = `900 44px ${F}`; g.fillText('「' + v.say + '」', W / 2, 1005);
    { const MIC = ['..sss..', '.sbbbs.', '.sbbbs.', '.sbbbs.', '..sss..', '...k...', '...k...', '...k...']; const MP = { s: '#9a8ab0', b: '#5a4a70', k: '#d7b8f0' }; MIC.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') { g.fillStyle = MP[c]; g.fillRect(124 + i * 10, 1130 + j * 10, 10, 10) } })) }
    // 數據
    const st = [['完美', d.perfect], ['不錯', d.good], ['漏拍', d.miss], ['最高連擊', d.maxCombo], ['搖鈴', d.bells + '/16']];
    st.forEach(([k, n], i) => { const x = 330 + i * 150; g.fillStyle = '#ffd23f'; g.font = `900 44px ${F}`; g.fillText(n, x, 1165); g.fillStyle = '#cdb6e6'; g.font = `700 24px ${F}`; g.fillText(k, x, 1210) });
    g.fillStyle = '#ffe0f0'; g.font = `900 38px ${F}`; g.fillText('KTV 點歌王・playgroundtw.com', W / 2, 1295);
    return { canvas: c, verdict: v };
  }
  window.KTVPic = { draw, verdict };
})();
