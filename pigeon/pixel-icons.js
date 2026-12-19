/* 鴿子餵食廣場像素圖：DOM 的 emoji／符號由 PGPix 換圖（🐦🏆 共用庫已有）。 */
(function () {
  const ART = {
    '🌾': ['..y..y...', '.yy.yy.y.', '..yyy.yy.', '.yy.yyy..', '..yyy.y..', '...nn.n..', '...n.n...', '...nn....'],
    '↶': ['..w.....', '.ww.....', 'wwwwwww.', '.ww....w', '..w....w', '.......w', '......w.', '.wwwww..']
  };
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
