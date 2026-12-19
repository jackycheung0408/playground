// 補習班抄筆記：結算的筆記本成品圖（漏抄紅字刪除線、老師評語蓋章），可分享
(function (root) {
  'use strict';
  function draw(log, score, gr, best, day) {
    const W = 540, lines = log.slice(0, 14), H = 230 + lines.length * 44 + 40, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d'), F = '"Cubic11","Kaiti TC","STKaiti",serif';
    x.fillStyle = '#fffdf4'; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#b9d3ee'; x.lineWidth = 1.5; for (let y = 120; y < H; y += 44) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke() }
    x.strokeStyle = '#e87a7a'; x.lineWidth = 3; x.beginPath(); x.moveTo(56, 0); x.lineTo(56, H); x.stroke();
    x.fillStyle = '#1d3a8a'; x.font = '900 34px ' + F; x.fillText('補習班筆記', 72, 58);
    x.font = '600 18px ' + F; x.fillStyle = '#5a6a8a'; x.fillText((day ? '今日這堂課 ' + day : '隨堂練習') + '・最長連抄 ' + best, 72, 94);
    lines.forEach((l, i) => {
      const y = 152 + i * 44; x.font = '700 24px ' + F; x.fillStyle = l.ok ? '#1d3a8a' : '#c0392b'; x.fillText((i + 1) + '. ' + l.text, 72, y);
      if (!l.ok) { const w = x.measureText((i + 1) + '. ' + l.text).width; x.strokeStyle = '#c0392b'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(70, y - 8); x.lineTo(76 + w, y - 8); x.stroke() }
      else { x.fillStyle = '#e74c3c'; x.font = '900 22px "Cubic11",system-ui'; x.fillText('✓', W - 44, y) }
    });
    if (log.length > lines.length) { x.fillStyle = '#5a6a8a'; x.font = '600 18px ' + F; x.fillText('…還有 ' + (log.length - lines.length) + ' 句', 72, 152 + lines.length * 44) }
    const by = H - 70; x.save(); x.translate(W - 110, 70); x.rotate(-0.25);
    x.strokeStyle = '#d0312d'; x.lineWidth = 6; x.strokeRect(-48, -48, 96, 96);
    x.fillStyle = '#d0312d'; x.textAlign = 'center'; x.font = '900 40px ' + F; x.fillText(gr.m, 0, 4); x.font = '800 15px ' + F; x.fillText(gr.t, 0, 30); x.restore();
    x.fillStyle = '#d0312d'; x.font = '800 20px ' + F; x.fillText('老師：' + gr.c, 72, by + 30);
    x.textAlign = 'right'; x.fillStyle = '#1d3a8a'; x.font = '900 30px "Cubic11",system-ui'; x.fillText(score + ' 分', W - 20, by + 32);
    x.textAlign = 'left'; x.fillStyle = '#8a97b0'; x.font = '600 14px "Cubic11",system-ui'; x.fillText('playgroundtw.com/notes', 72, H - 10);
    return cv;
  }
  function share(cv, score) {
    cv.toBlob(b => {
      const f = new File([b], 'notes.png', { type: 'image/png' }), text = '我的補習班筆記 ' + score + ' 分 https://playgroundtw.com/notes/';
      if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], text }).catch(() => { });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'notes.png'; a.click() }
    });
  }
  root.NTPic = { draw, share };
})(this);
