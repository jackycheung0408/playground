/* 重力迷宮像素圖：說明文字裡的 emoji 由 PGPix 換圖（🌀🟫 共用庫已有）。 */
(function () {
  const ART = {
    '🕳': ['..nnnnn..', '.nnkkknn.', 'nnkkkkknn', 'nkkkkkkkn', 'nnkkkkknn', '.nnkkknn.', '..nnnnn..'],
    '🧲': ['rrr...rrr', 'rrr...rrr', 'rrr...rrr', 'rrr...rrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', 'www...www', 'www...www'],
    '🔘': ['..sssss..', '.sllllls.', 'slllwllls', 'sllwllls.', 'sllllllls', 'sllllllls', '.sllllls.', '..sssss..']
  };
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
