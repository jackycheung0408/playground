/* 物理拆樓像素圖：爆炸、鎖、怒氣 */
(function () {
  const ART = {
    '💥': ['....y....', '.y..yy.y.', '..yyoyy..', 'yyooooyyy', '.yoorooy.', 'yyooooyyy', '..yyoyy..', '.y..yy.y.', '....y....'],
    '🔒': ['..sssss..', '.s.....s.', '.s.....s.', 'yyyyyyyyy', 'yoooooooy', 'yooookooy', 'yooookooy', 'yyyyyyyyy'],
    '💢': ['r.......r', '.r.....r.', '..r...r..', '....r....', '..r...r..', '.r.....r.', 'r.......r']
  };
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
