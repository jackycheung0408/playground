/* 屋頂跑酷像素圖：DOM 的 emoji 由 PGPix 換圖；同一份圖也給 canvas 道具用（window.PK_ART）。 */
(function () {
  const ART = {
    '🛡': ['bbbbbbbbb', 'bwbbbbbbB', 'bwbbbbbbB', 'bbbbbbbbB', 'bbbbbbbbB', '.bbbbbbB.', '..bbbbB..', '...bbB...', '....B....'],
    '🪶': ['......ww.', '.....www.', '....wwwl.', '...wwwl..', '..wwwl...', '.wwwl....', 'wwwl.....', 'nl.......'],
    '🧲': ['rrr...rrr', 'rrr...rrr', 'rrr...rrr', 'rrr...rrr', 'rrrr.rrrr', '.rrrrrrr.', '..rrrrr..', 'www...www'],
    '⏳': ['nnnnnnnnn', '.wwwwwww.', '..wppPw..', '...wpw...', '....w....', '...wpw...', '..wpppw..', '.wppppPw.', 'nnnnnnnnn']
  };
  window.PK_ART = ART;
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
