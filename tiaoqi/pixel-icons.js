/* tiaoqi 像素圖：DOM 的 emoji／符號由 PGPix 換圖（共用庫已有的不重畫）。 */
(function () {
  const ART = {
    '🎉': ['.....y.o.', '..y...y..', '.....r...', '.o..r.r.b', '..o.r.r..', '...orrrb..', '..oorr.b..', '.ooro.....', 'oorr......'],
    '💡': ['..yyyyy..', '.yywwyyy.', 'yywyyyyyy', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '...sss...', '...sss...', '....s....'],
    '↶': ['..w.....', '.ww.....', 'wwwwwww.', '.ww....w', '..w....w', '.......w', '......w.', '.wwwww..']
  };
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
