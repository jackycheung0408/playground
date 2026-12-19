/* siege 像素圖：DOM 的 emoji／符號由 PGPix 換圖（共用庫已有的不重畫）。 */
(function () {
  const ART = {
    '🎉': ['.....y.o.', '..y...y..', '.....r...', '.o..r.r.b', '..o.r.r..', '...orrrb..', '..oorr.b..', '.ooro.....', 'oorr......']
    ,
    '💥': ['....y....', '.y..y..y.', '..yyoyy..', '.yoorooy.', 'yyorrroyy', '.yoorooy.', '..yyoyy..', '.y..y..y.', '....y....'],
    '✕': ['ww.....ww', '.ww...ww.', '..ww.ww..', '...www...', '..ww.ww..', '.ww...ww.', 'ww.....ww'],
    '🧑': ['..wwwww..', '.wwwwwww.', '.wwwwwww.', '..wwwww..', '.ttttttt.', '.tktttkt.', '.ttttttt.', '..tkkkt..', '..bbbbb..', '.bbwwwbb.'],
    '👀': ['.www.www.', 'wwwwwwwww', 'wkkwwkkww', 'wkkwwkkww', 'wwwwwwwww', '.www.www.']
  };
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
