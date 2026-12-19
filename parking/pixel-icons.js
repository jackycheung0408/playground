/* 騎樓停機車像素圖：機車、碼表、提示燈泡。棋盤上的車／柱／地磚在 app.js 內以低解析畫布放大成方塊像素。 */
(function () {
  const ART = {
    '🛵': ['.....kkk.', '....kwwk.', '...kk.kk.', '..kr.rk..', 'rrrrrrrr.', 'rrrrrrrrr', '.kkk.kkk.', 'kwwwkkwwk', '.kkk..kkk'],
    '⏱': ['...sss...', '.sssssss.', 'swwwkwwws', 'swwwkwwws', 'swwwkkwws', 'swwwwwwws', '.sssssss.', '..sssss..'],
    '💡': ['..yyyyy..', '.ywyyyyy.', 'yywyyyyyy', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '...sss...', '...lll...', '....s....'],
  };
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
