/* 陣頭護遶境像素圖：鼓、令旗、香油錢 */
(function () {
  const ART = {
    '🥁': ['.nn...nn.', '..n...n..', 'rrrrrrrrr', 'rwwwwwwwr', 'RrrRrrRrr', 'rrRrrRrrr', 'RrrrrrrrR', 'rrrrrrrrr'],
    '🚩': ['nr.......', 'nrrrr....', 'nrrrrrr..', 'nrrrrrrr.', 'nrrrrrr..', 'nrrrr....', 'nr.......', 'n........', 'n........'],
    '💰': ['..ttttt..', '...ttt...', '..ttttt..', '.ttyyyyt.', 'ttyyyoyyt', 'ttyyoyyyt', 'ttyyyoyyt', '.ttyyyyt.', '..ttttt..']
  };
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
