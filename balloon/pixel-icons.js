/* 夜市射氣球像素圖：畫面沒有 emoji；氣球／槍／娃娃都在 index.html 內以方塊像素繪製（娃娃由 SVG 縮 32×32 取樣）。保留此檔供之後補圖。 */
(function () {
  const ART = {};
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
