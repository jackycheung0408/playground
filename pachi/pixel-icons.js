/* 夜市彈珠台像素圖：獎品 🎁（若共用圖示庫沒有就補）。台面、珠、釘在 index.html 內以低解析畫布放大成方塊像素。 */
(function () {
  const ART = {};
  if (!(window.PGPix && PGPix.has('🎁'))) ART['🎁'] = ['..rr.rr..', '.r.rrr.r.', 'yyyyryyyy', 'yyyyryyyy', 'rrrrrrrrr', 'yyyyryyyy', 'yyyyryyyy', 'yyyyryyyy'];
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
