/* 拆快遞箱像素圖：畫面沒有 emoji；箱子／泡泡紙在 canvas 以方塊像素繪製，30 種小物由 SVG 縮 40×40 取樣放大。保留此檔供之後補圖。 */
(function () {
  const ART = {};
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
