/* 紅綠燈過馬路像素圖：愛心（空／碎）、號誌、音效／震動開關。場景與角色在 app.js 內以低解析畫布放大成方塊像素。 */
(function () {
  const ART = {
    '🤍': ['.ll...ll.', 'lwll.llll', 'lwlllllll', 'lllllllll', '.lllllll.', '..lllll..', '...lll...', '....l....'],
    '💔': ['.rr...rr.', 'rwrr.rrrr', 'rwrrr.rrr', 'rrrr.rrrr', '.rrrr.rr.', '..rrr.r..', '...rr....', '....r....'],
    '🚦': ['.eeeee.', '.erree.', '.erree.', '.eyyee.', '.eyyee.', '.eggee.', '.eggee.', '.eeeee.', '...e...'],
    '🔈': ['...w.....', '..ww.....', 'wwww.....', 'wwww.....', 'wwww.....', 'wwww.....', '..ww.....', '...w.....'],
    '📳': ['s.eeee.s', 'ss.ee.ss', 's.ewwe.s', 's.ewwe.s', 's.ewwe.s', 's.eeee.s', 'ss.ee.ss', 's.eeee.s'],
    '📴': ['..eeee..', '..ewwe..', '..ewwe..', '..ewwe..', '..ewwe..', '..eeee..', 'r.....r.', '.r...r..', '..r.r...', '...r....'],
  };
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
