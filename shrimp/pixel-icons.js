/* 剝蝦達人像素圖：DOM 的符號由 PGPix 換圖。 */
(function () {
  const ART = { '❚❚': ['wwww.wwww', 'wwww.wwww', 'wwww.wwww', 'wwww.wwww', 'wwww.wwww', 'wwww.wwww', 'wwww.wwww'] };
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
