/* origami 像素圖：DOM 的 emoji／符號由 PGPix 換圖（共用庫已有的不重畫）。 */
(function () {
  const ART = {
    '👆': ['....tt...', '....tt...', '....tt...', '..t.tt.t.', '.tt.tttt.', '.tttttttt', '.tttttttt', '..ttttttt', '...tttttt', '....ttttt'],
    '🧩': ['..ggg....', '.ggggg...', '.ggggggg.', 'ggggggggg', '.ggggggg.', '...ggggg.', '....ggg..'],
    '⏱': ['...sss...', '.sssssss.', 'swwwkwwws', 'swwwkwwws', 'swwwkkwws', 'swwwwwwws', '.sssssss.'],
    '💡': ['..yyyyy..', '.yywwyyy.', 'yywyyyyyy', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '...sss...', '...sss...', '....s....'],
    '↶': ['..w.....', '.ww.....', 'wwwwwww.', '.ww....w', '..w....w', '.......w', '......w.', '.wwwww..'],
    '☆': ['....l....', '...lll...', 'lllllllll', '.lllllll.', '..lllll..', '.lll.lll.', '.ll...ll.'],
    '★': ['....y....', '...yyy...', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '.yyy.yyy.', '.yy...yy.']
  };
  window.OG_ART = ART;
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
