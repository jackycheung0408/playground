/* 黏地板除膠像素圖：DOM 的符號由 PGPix 換圖。 */
(function () {
  const ART = {
    '★': ['....y....', '....y....', '...yyy...', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '..yyyyy..', '.yyy.yyy.', '.yy...yy.'],
    '☆': ['....s....', '....s....', '...sss...', 'sssssssss', '.sssssss.', '..sssss..', '..sssss..', '.sss.sss.', '.ss...ss.'],
    '❚❚': ['kkkk.kkkk', 'kkkk.kkkk', 'kkkk.kkkk', 'kkkk.kkkk', 'kkkk.kkkk', 'kkkk.kkkk', 'kkkk.kkkk'],
    '✓': ['.......gg', '......ggg', 'gg...ggg.', 'ggg.ggg..', '.ggggg...', '..ggg....', '...g.....']
  };
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
