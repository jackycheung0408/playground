/* 一刀削蘋果像素圖：畫面沒有 emoji；水果、刀、臉都在 index.html 內以方塊像素繪製。保留此檔供之後補圖。 */
(function () {
  const ART = {};
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
