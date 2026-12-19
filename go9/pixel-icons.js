/* 迷你圍棋像素圖：DOM 的 emoji 由 PGPix 換圖（字母調色盤見 pg-pixel-icons.js）。 */
(function () {
  const ART = {
    '🎲': ['wwwwwwwww', 'wkwwwwwkw', 'wwwwwwwww', 'wwwwkwwww', 'wwwwwwwww', 'wkwwwwwkw', 'wwwwwwwww'],
    '⛔': ['..rrrrr..', '.rrrrrrr.', 'rrwwwwwrr', 'rrwwwwwrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..'],
    '❌': ['rr.....rr', '.rr...rr.', '..rr.rr..', '...rrr...', '..rr.rr..', '.rr...rr.', 'rr.....rr'],
    '🎉': ['.....y.o.', '..y...y..', '.....r...', '.o..r.r.b', '..o.r.r..', '...orrrb..', '..oorr.b..', '.ooro.....', 'oorr......'],
    '👍': ['....tt...', '....tt...', '...ttt...', 'bbtttttt.', 'bbtttttttt', 'bbtttttttt', 'bbtttttt.', 'bb.ttttt.'],
    '👆': ['...tt....', '...tt....', '...tt.tt.', '.t.tt.tt.', '.t.tttttt', '.tttttttt', '.tttttttt', '..ttttttt', '...tttttt'],
    '👉': ['.........', '...tt....', '.ttttt.tt', 'tttttttt.', 'tttttttt.', '.ttttt...', '..tttt...']
  };
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
