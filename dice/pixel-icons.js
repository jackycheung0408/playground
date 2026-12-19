/* 廟口十八仔像素圖：DOM 的 emoji 由 PGPix 換圖；canvas 用 DicePix.draw（攤主頭像）。 */
(function () {
  const ART = {
    '👴': ['..lllll..', '.lllllll.', '.ltttttl.', '.tktttkt.', '.ttttttt.', '.tlllllt.', '..lllll..'],
    '👩': ['..eeeee..', '.eeeeeee.', 'eettttte.', 'ettkttkte', 'e.ttttte.', 'e.ttrrtt.', 'e..ttttt.'],
    '🧢': ['..bbbbb..', '.bbbbbbb.', 'BBBBBBBBB', '.ttttttt.', '.tktttkt.', '.ttttttt.', '.tttrttt.', '..ttttt..'],
    '🧓': ['..ttttt..', '.ttttttt.', 'lttttttl.', '.tktttkt.', '.ttttttt.', '.lllllll.', '..rrrrr..', '.rrrrrrr.'],
    '👵': ['...ppp...', '..ppppp..', '.ppppppp.', '.ptttttp.', '.tktttkt.', '.ttttttt.', '..ttrtt..', '..wwwww..'],
    '📜': ['.wwwwwww.', 'nwwwwwwwn', 'nwkkkkkwn', 'nwwwwwwwn', 'nwkkkkkwn', 'nwwwwwwwn', '.wwwwwww.'],
    '🪞': ['..sssss..', '.scccccs.', 'scwccccls', 'scwccccls', 'sccccccls', '.scccccs.', '..sssss..', '...nnn...', '...nnn...'],
    '🪙': ['..yyyy..', '.yyoooyy.', 'yyoyyyoyy', 'yyoyyyoyy', 'yyoyyyoyy', '.yyoooyy.', '..yyyy..']
  };
  const C = { k: '#2a2320', w: '#ffffff', r: '#e2453c', R: '#9b2a24', o: '#ff9f1c', y: '#ffd34a', b: '#4aa3d8', B: '#2f6fa8', c: '#9fe8f0', p: '#b07be0', n: '#8b5a2b', t: '#e9c48a', s: '#9aa3ad', l: '#d6dbe0', e: '#4a4a55' };
  if (window.PGPix) PGPix.add(ART);
  else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
  const cache = {};
  function build(key) {
    const a = ART[key]; if (!a) return null;
    const w = Math.max(...a.map(r => r.length)) + 2, h = a.length + 2, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
    const on = (x, y) => y >= 0 && x >= 0 && y < a.length && x < a[y].length && a[y][x] !== '.' && a[y][x] !== undefined;
    for (let y = -1; y <= a.length; y++) for (let x = -1; x <= w - 2; x++) {
      if (on(x, y)) { g.fillStyle = C[a[y][x]] || '#000'; g.fillRect(x + 1, y + 1, 1, 1) }
      else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) { g.fillStyle = C.k; g.fillRect(x + 1, y + 1, 1, 1) }
    }
    return cache[key] = cv;
  }
  // 以 cx,cy 為中心畫出，size＝高度（像素）
  window.DicePix = { draw(g, key, cx, cy, size) {
    const c = cache[key] || build(key); if (!c) return;
    const k = Math.max(1, Math.round(size / c.height)), sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
    g.drawImage(c, Math.round(cx - c.width * k / 2), Math.round(cy - c.height * k / 2), c.width * k, c.height * k); g.imageSmoothingEnabled = sm;
  } };
})();
