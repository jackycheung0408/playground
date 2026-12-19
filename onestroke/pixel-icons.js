/* 一筆畫台灣像素圖：補共用庫沒有的 💡 ✨（⭐🗺 用共用庫；地圖上的星星在 index.html 以方塊畫） */
(function () {
  const ART = {
    '💡': ['..yyyyy..', '.yywwyyy.', '.ywyyyyy.', '.yyyyyyy.', '..yyyyy..', '..sssss..', '...sls...', '...sss...'],
    '✨': ['....y....', '....y....', '..yyyyy..', 'yyyyyyyyy', '..yyyyy..', '....y....', '....y.y..', '.......y.', '......yyy']
  };
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
