/* 捷運擠車廂像素圖：DOM 的 emoji 由 PGPix 換圖。 */
(function () {
  const ART = {
    '👆': ['...w.....', '..www....', '..www....', '..www....', '.wwwwwww.', 'wwwwwwwww', 'wwwwwwwww', '.wwwwwww.', '..wwwww..'],
    '📈': ['.......gg', '......ggg', '.g...g.g.', '.gg.gg...', '..ggg....', '.........', 'sssssssss', 'sssssssss'],
    '🚪': ['.nnnnnnn.', 'nttttttnn', 'ntttttttn', 'ntttttttn', 'ntttttyyn', 'ntttttttn', 'ntttttttn', 'ntttttttn', 'nnnnnnnnn'],
    '👍': ['....w....', '...ww....', '..www....', 'wwwwwwww.', 'wwwwwwww.', 'wwwwwwww.', 'wwwwwwww.', '.wwwwww..'],
    '🔊': ['...s.....', '..ss..w..', 'sss....w.', 'sss..w.w.', 'sss..w.w.', 'sss....w.', '..ss..w..', '...s.....'],
    '🔇': ['...s.....', '..ss.r.r.', 'sss...r..', 'sss..r.r.', 'sss......', 'sss......', '..ss.....', '...s.....']
  };
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
