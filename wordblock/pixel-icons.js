/* wordblock 像素圖：DOM 的 emoji／符號由 PGPix 換圖（共用庫已有的不重畫）。 */
(function () {
  const ART = {
    '💡': ['..yyyyy..', '.yywwyyy.', 'yywyyyyyy', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '...sss...', '...sss...', '....s....']
  };
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
