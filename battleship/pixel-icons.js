/* 戰艦對決像素圖：📡 雷達（文字內 emoji 自動換）＋棋盤格的火／叉用 CSS 變數（--i-fire、--i-x）。 */
(function () {
  const C = { k: '#2a2320', r: '#e2453c', o: '#ff9f1c', y: '#ffd34a', w: '#ffffff', c: '#7fe0ff', s: '#9aa3ad', e: '#ff7a6a', d: '#5a2620' };
  const ART = {
    '📡': ['..cc.....', '.c..c....', 'c..c.c...', '...sss...', '..sssss..', '.ss.s.ss.', '....s....', '..sssss..']
  };
  const FIRE = ['....r....', '...rr..r.', '..rrr.rr.', '.rroorrr.', '.roooorrr', 'rooyyoorr', 'rooyyyoor', '.roooooor', '..rrrrrr.'];
  const X = ['ee.....ee', '.ee...ee.', '..ee.ee..', '...eee...', '....e....', '...eee...', '..ee.ee..', '.ee...ee.', 'ee.....ee'];
  const uri = (rows, pal) => { let s = ''; rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) s += `<rect x='${x}' y='${y}' width='1' height='1' fill='${pal[ch]}'/>` })); return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${rows[0].length} ${rows.length}' shape-rendering='crispEdges'>${s}</svg>`)}")` };
  const r = document.documentElement.style;
  r.setProperty('--i-fire', uri(FIRE, C)); r.setProperty('--i-x', uri(X, C)); r.setProperty('--i-radar', uri(ART['📡'], C));
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
})();
