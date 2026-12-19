/* 搶紅包像素圖：玩法說明的小圖示。紅包、財神、泡泡在 app.js 內以低解析畫布放大成方塊像素。 */
(function () {
  const ART = {
    '👆': ['...tt....', '...tt....', '...tt....', '...tttt..', '.t.ttttt.', '.tttttttt', '.tttttttt', '..ttttttt', '...tttttt', '...ttttt.'],
    '💬': ['.wwwwwww.', 'wwwwwwwww', 'wkwkwkwww', 'wwwwwwwww', 'wwwwwwwww', '.wwwwwww.', '..wwww...', '...ww....'],
    '🫳': ['.t.t.t.t.', 'ttttttttt', 'ttttttttt', 'ttttttttt', '.ttttttt.', '..ttttt..', '...ttt...'],
    '⏱': ['...sss...', '.sssssss.', 'swwwkwwws', 'swwwkwwws', 'swwwkkwws', 'swwwwwwws', '.sssssss.', '..sssss..'],
  };
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
