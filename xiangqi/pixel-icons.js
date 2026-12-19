/* 象棋像素圖示：補共用圖示庫沒有的 emoji（字母調色盤見 pg-pixel-icons.js）。 */
(function () {
  const ART = {
    '🤖': ['....r....', '....k....', '.sssssss.', 'swbswbsss', 'sskssksss', '.sssssss.', '.skskskl.', '..s...s..'],
    '👥': ['.tt...tt.', 'tttt.tttt', '.tt...tt.', 'bbbb.rrrr', 'bbbbbrrrr', 'bbbb.rrrr'],
    '🧩': ['..ggg....', '.ggggg...', '.ggggggg.', 'ggggggggg', '.ggggggg.', '...ggggg.', '....ggg..'],
    '✅': ['.ggggggg.', 'ggggggwGg', 'gggggwGgg', 'wgggwGggg', 'GwgwGgggg', 'gGwGggggg', '.ggGgggg.'],
    '💡': ['..yyyyy..', '.yywwyyy.', 'yywyyyyyy', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '...sss...', '...sss...', '....s....'],
    '🔄': ['..bbbbb..', '.bb...bbb', 'bb.....bb', 'b......bb', '.......b.', '.b.......', 'bb......b', 'bb.....bb', 'bbb...bb.', '..bbbbb..'],
    '↩': ['...w.....', '..ww.....', '.wwwwwww.', 'wwwwwwwww', '.wwww...ww', '..ww....ww', '...w..wwww', '.......ww.'],
    '☰': ['wwwwwwwww', '.........', 'wwwwwwwww', '.........', 'wwwwwwwww']
  };
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
