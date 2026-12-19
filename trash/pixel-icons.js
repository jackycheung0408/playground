/* 追垃圾車像素圖：畫面沒有 emoji；垃圾車、桶、袋子、阿姨都在 index.html 內以方塊像素繪製。保留此檔供之後補圖。 */
(function () {
  const ART = {};
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
