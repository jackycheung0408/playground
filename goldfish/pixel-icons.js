/* 夜市撈撈樂像素圖：DOM 的 emoji 由 PGPix 換圖；魚／烏龜精靈給 canvas 用（GFPix）。 */
(function () {
  const ART = {
    '🐠': ['F.....bbbb..', 'FF..bbbbbbb.', '.FFbbbbbbbbb', '.FFbbbbbwkbb', '.FFbbbbbbbbb', 'FF..bbbbbbb.', 'F.....bbbb..']
  };
  const C = { b: '#ff7a3a', F: '#ffb27a', w: '#ffffff', k: '#2a2320' };
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
  void C;
})();
