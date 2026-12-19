/* 夜市套圈圈像素圖：👆 提示手（canvas 用 RingPix.hand 畫，DOM 的 emoji 交給 PGPix）。 */
(function () {
  const HAND = ['...kk....', '..kwwk...', '..kwwk...', '..kwwk...', '.kkwwkkk.', 'kwkwwkwwk', 'kwwwwwwwk', '.kwwwwwwk', '.kwwwwwwk', '..kwwwwk.', '...kkkk..'];
  const C = { k: '#2a2320', w: '#ffe0b0' };
  const ART = { '👆': HAND.map(r => r.replace(/w/g, 't').replace(/k/g, 'k')) };
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
  window.RingPix = {
    hand(c, x, y, s) { HAND.forEach((r, j) => [...r].forEach((ch, i) => { if (C[ch]) { c.fillStyle = C[ch]; c.fillRect(Math.round(x + (i - 4) * s), Math.round(y + j * s), s, s) } })) }
  };
})();
