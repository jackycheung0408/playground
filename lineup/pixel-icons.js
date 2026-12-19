/* 五大聯賽排陣容像素圖：音效鈕的 emoji 由 PGPix 換圖。 */
(function () {
  const ART = {
    '🔊': ['...s.....', '..ss..w..', 'sss....w.', 'sss..w.w.', 'sss..w.w.', 'sss....w.', '..ss..w..', '...s.....'],
    '🔇': ['...s.....', '..ss.r.r.', 'sss...r..', 'sss..r.r.', 'sss......', 'sss......', '..ss.....', '...s.....']
  };
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
