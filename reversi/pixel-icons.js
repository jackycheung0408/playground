/* 黑白棋像素圖：DOM 的 emoji／符號由 PGPix 換圖（⚫🏆 共用庫已有）。 */
(function () {
  const ART = {
    '⚪': ['..www..', '.wwwww.', 'wwwwwww', 'wwwwwww', 'wwwwwww', '.wwwww.', '..www..'],
    '★': ['....y....', '...yyy...', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '.yyy.yyy.', '.yy...yy.'],
    '☆': ['....l....', '...lll...', 'lllllllll', '.lllllll.', '..lllll..', '.lll.lll.', '.ll...ll.'],
    '↶': ['..w.....', '.ww.....', 'wwwwwww.', '.ww....w', '..w....w', '.......w', '......w.', '.wwwww..'],
    '📅': ['rrrrrrrrr', 'rrrrrrrrr', 'wwwwwwwww', 'wkwkwkwkw', 'wwwwwwwww', 'wkwkwkwkw', 'wwwwwwwww', 'wkwkwrwkw', 'wwwwwwwww']
  };
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
