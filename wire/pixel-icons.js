/* 解耳機線像素圖：畫面沒有 emoji；線、插頭、孔都在 index.html 內以低解析畫布放大成方塊像素。保留此檔供之後補圖。 */
(function () {
  const ART = {};
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
