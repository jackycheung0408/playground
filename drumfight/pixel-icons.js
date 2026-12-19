/* 鑼鼓打妖像素圖：DOM 的 emoji 由 PGPix 換圖；canvas 用 DFPX.draw 畫方塊（snap 到整數格） */
(function () {
  const C = { k: '#2a2320', w: '#ffffff', r: '#e2453c', R: '#9b2a24', o: '#ff9f1c', y: '#ffd34a', g: '#4cc36b', G: '#2f8a4a', b: '#4aa3d8', p: '#b07be0', P: '#6f3fa8', n: '#8b5a2b', t: '#e9c48a', s: '#9aa3ad', l: '#d6dbe0', e: '#4a4a55' };
  const S = {
    imp: ['...kkkkk...', '..kwwwwwk..', '.kwwwwwwwk.', '.kwkwwwkwk.', '.kwwwwwwwk.', '.kwwkkkwwk.', '.kwwwwwwwk.', '.kwwwwwwwk.', '.kwkwwwkwk.', '..k.kwk.k..'],
    lantern: ['....kkk....', '..kkyyykk..', '.krrrrrrrk.', 'krrorrrorrk', 'krorrrrrork', 'krorrrrrork', 'krrorrrorrk', '.krrrrrrrk.', '..kkyyykk..', '....kkk....', '....r.r....'],
    broom: ['.......nn..', '......nn...', '.....nn....', '....nn.....', '...nn......', '..kkkk.....', '.ktttttk...', 'kttktktk...', 'ktkttktk...', 'kttktktk...', '.kkkkkk....'],
    mat: ['..kkkkkkk..', '.kttttttkk.', 'ktkkkkkttkk', 'kttkkktkttk', 'kttkwkkktk.', 'kttkkkttk..', 'ktttkktttk.', '.kttttttk..', '..kkkkkk...'],
    lion: ['k.kkkkkkk.k', 'kykyyyyykyk', '.kyyyyyyyk.', 'kyywyyywyyk', 'kykkyyykkyk', 'kyyyyokyyyk', 'kyywwwwwyyk', '.kyykkkyyk.', '..kkkkkkk..'],
    gong: ['r.........r', 'rr.rrrrr.rr', '.rrrrrrrrr.', 'rrwwrrrwwrr', 'rrkwrrrwkrr', 'rrrrrRrrrrr', 'rrwwwwwwwrr', 'rrwkwkwkwrr', '.rrrrrrrrr.'],
    boss: ['y.........y', 'yy.RRRRR.yy', '.RRRRRRRRR.', 'RyywRRRwyyR', 'RRwkRRRkwRR', 'RRRRRRRRRRR', 'RwwwwwwwwwR', 'RwkwkwkwkwR', 'RRwwwwwwwRR', '.RRRRRRRRR.'],
    drum: ['kkkkkkkkkk', 'kRRRRRRRRk', 'krrrrrrrrk', 'kttttttttk', 'ktkktkkttk', 'kttttttttk', 'ktkktkkttk', 'kttttttttk', 'kkkkkkkkkk', '.n......n.'],
    turtle: ['..kkkkk..', '.kGGGGGk.', 'kGgGGgGGk', 'kGGgGGgGk', '.kGGGGGk.', '.kg.k.gk.', '..k...k..'],
    heart: ['.rr...rr.', 'rwrr.rrrr', 'rwrrrrrrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', '...rrr...', '....r....'],
    charm: ['.rrrrrrr.', 'rrrrrrrrr', 'rryyyyyrr', 'rrykkkyrr', 'rryykkyrr', 'rrykkkyrr', 'rryyyyyrr', 'rrrrrrrrr', '.rrrrrrr.'],
    cup: ['...w.w...', '..w.w....', 'kkkkkkkk.', 'kwwwwwwkk', 'kwggggwk.k', 'kwggggwk.k', '.kwwwwk.k.', '..kkkk.k..'],
    swords: ['s.......s', 'ls.....sl', '.ls...sl.', '..ls.sl..', '...lsl...', '...kkk...', '..nk.kn..', '.nn...nn.'],
    skull: ['..wwwww..', '.wwwwwww.', 'wkkwwwkkw', 'wkkwwwkkw', 'wwwwkwwww', '.wwwwwww.', '..wkwkw..', '..wwwww..']
  };
  const DOM = { '🐲': 'boss', '🥁': 'drum', '🐢': 'turtle', '👆': ['..tt.....', '..tt.....', '..tt.....', '..tttt...', '.ttttttt.', 'tttttttt.', 'tttttttt.', '.ttttttt.', '..ttttt..'], '👉': ['.........', '..tt.....', '.tttttttt', 'ttttttttt', 'tttttttt.', '.tttttt..', '..tttt...'], '✊': ['.........', '.tttttt..', 'tttttttt.', 'tttttttt.', 'tttttttt.', '.tttttt..', '..tttt...'], '✕': ['k.....k', '.k...k.', '..k.k..', '...k...', '..k.k..', '.k...k.', 'k.....k'] };
  window.DFPX = {
    S, C,
    // 畫在 canvas：cx,cy 中心、u 每格像素；座標取整數，不抗鋸齒、帶 1 格深色描邊
    draw(g, key, cx, cy, u, alpha) {
      const m = S[key]; if (!m) return; u = Math.max(1, Math.round(u)); const w = Math.max(...m.map(r => r.length)), h = m.length;
      const x0 = Math.round(cx - w * u / 2), y0 = Math.round(cy - h * u / 2), on = (x, y) => y >= 0 && y < h && x >= 0 && x < m[y].length && m[y][x] !== '.';
      if (alpha != null) g.globalAlpha = alpha;
      for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
        if (on(x, y)) { g.fillStyle = C[m[y][x]] || '#000'; g.fillRect(x0 + x * u, y0 + y * u, u, u) }
        else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) { g.fillStyle = C.k; g.fillRect(x0 + x * u, y0 + y * u, u, u) }
      }
      if (alpha != null) g.globalAlpha = 1;
    }
  };
  const add = {}; for (const k in DOM) add[k] = typeof DOM[k] === 'string' ? S[DOM[k]] : DOM[k];
  const reg = () => window.PGPix && PGPix.add(add);
  if (window.PGPix) reg(); else addEventListener('DOMContentLoaded', reg);
})();
