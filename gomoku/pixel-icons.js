/* 五子棋像素圖：DOM 的 emoji／符號由 PGPix 換圖（⚫🏆 共用庫已有）。 */
(function () {
  const ART = {
    '⚪': ['..www..', '.wwwww.', 'wwwwwww', 'wwwwwww', 'wwwwwww', '.wwwww.', '..www..'],
    '↶': ['..w.....', '.ww.....', 'wwwwwww.', '.ww....w', '..w....w', '.......w', '......w.', '.wwwww..']
  };
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
