/* 數獨變體像素圖：相機、黑心、悔棋、鉛筆 */
(function () {
  const ART = {
    '📷': ['..kkkk...', 'ssssssssss', 'sllllllls.', 'slkkkklls.', 'slkwwklls.', 'slkkkklls.', 'sllllllls.', 'ssssssssss'.slice(0, 9)],
    '🖤': ['.kk...kk.', 'kekk.kkkk', 'kekkkkkkk', 'kkkkkkkkk', '.kkkkkkk.', '..kkkkk..', '...kkk...', '....k....'],
    '↶': ['..bb.....', '.bbbbbbb.', 'bbbbbbbbb', '.bb....bb', '.......bb', '.......bb', '......bb.', '.bbbbbb..'],
    '✎': ['......yy.', '.....yyry', '....yyyry', '...yyyy..', '..yyyy...', '.tyyy....', '.tty.....', 'kk.......']
  };
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
