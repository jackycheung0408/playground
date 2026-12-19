/* 手搖大亨像素圖：DOM 的 emoji 由 PGPix 換圖；canvas 用 BobaPix.draw(g,key,cx,cy,size)。 */
(function () {
  const face = (eyes, mouth, extra) => {
    const b = ['..yyyyy..', '.yyyyyyy.', 'yyyyyyyyy', 'yyyyyyyyy', 'yyyyyyyyy', 'yyyyyyyyy', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..'].map(r => r.split(''));
    for (const [x, y, c] of eyes.concat(mouth, extra || [])) b[y][x] = c;
    return b.map(r => r.join(''));
  };
  const E2 = [[2, 3, 'k'], [6, 3, 'k']];
  const ART = {
    '😊': face([[2, 3, 'k'], [3, 3, 'k'], [5, 3, 'k'], [6, 3, 'k']], [[2, 5, 'k'], [3, 6, 'k'], [4, 6, 'k'], [5, 6, 'k'], [6, 5, 'k']], [[1, 5, 'm'], [7, 5, 'm']]),
    '😅': face([[2, 3, 'k'], [6, 3, 'k']], [[2, 5, 'k'], [3, 6, 'k'], [4, 6, 'k'], [5, 6, 'k'], [6, 5, 'k']], [[8, 2, 'c'], [8, 3, 'c']]),
    '🤔': face([[2, 3, 'k'], [6, 3, 'k'], [2, 2, 'k'], [3, 2, 'k']], [[3, 6, 'k'], [4, 6, 'k'], [5, 6, 'k']]),
    '😩': face([[1, 2, 'k'], [2, 3, 'k'], [7, 2, 'k'], [6, 3, 'k']], [[3, 5, 'k'], [4, 5, 'k'], [5, 5, 'k'], [3, 6, 'k'], [5, 6, 'k']]),
    '🤢': face([[2, 3, 'k'], [6, 3, 'k']], [[2, 6, 'k'], [3, 5, 'k'], [4, 6, 'k'], [5, 5, 'k'], [6, 6, 'k']], [[0, 4, 'g'], [1, 4, 'g'], [0, 5, 'g'], [1, 5, 'g'], [2, 4, 'g'], [6, 4, 'g'], [7, 4, 'g'], [8, 4, 'g'], [7, 5, 'g'], [8, 5, 'g']]),
    '🤮': face([[2, 3, 'k'], [6, 3, 'k']], [[3, 5, 'k'], [4, 5, 'k'], [5, 5, 'k'], [3, 6, 'g'], [4, 6, 'g'], [5, 6, 'g'], [4, 7, 'g']]),
    '😐': face(E2, [[2, 6, 'k'], [3, 6, 'k'], [4, 6, 'k'], [5, 6, 'k'], [6, 6, 'k']]),
    '😴': face([[2, 3, 'k'], [3, 3, 'k'], [5, 3, 'k'], [6, 3, 'k']], [[4, 6, 'k'], [5, 6, 'k']], [[8, 0, 'b'], [7, 1, 'b']]),
    '🥶': face([[2, 3, 'k'], [6, 3, 'k']], [[2, 6, 'k'], [3, 5, 'k'], [4, 6, 'k'], [5, 5, 'k'], [6, 6, 'k']]).map(r => r.replace(/y/g, 'c')),
    '🤩': face([[1, 2, 'o'], [2, 2, 'o'], [3, 2, 'o'], [2, 3, 'o'], [2, 1, 'o'], [5, 2, 'o'], [6, 2, 'o'], [7, 2, 'o'], [6, 3, 'o'], [6, 1, 'o']], [[2, 5, 'k'], [3, 6, 'k'], [4, 6, 'k'], [5, 6, 'k'], [6, 5, 'k']]),
    '💢': ['r..r..r..', '.r.r.r...', '..rrr....', 'rrr.rrr..', '..rrr....', '.r.r.r...', 'r..r..r..'],
    '💤': ['bbbbb....', '...b.....', '..b..bbb.', '.bbbb..b.', '.....b...', '....bbb..'],
    '💬': ['wwwwwwww.', 'wkwkwkww.', 'wwwwwwww.', 'wwwwwwww.', '.wwwwww..', '..ww.....', '.w.......'],
    '✨': ['....y....', '....y....', '..yyyyy..', 'yyyyyyyyy', '..yyyyy..', '....y....', '....y.y..', '.......y.'],
    '🎉': ['.....y.o.', '......y..', '..r..yb..', '.rrr.....', 'rrrrr.g..', 'rrrrrg...', 'rrrr.....', 'rr.......'],
    '🎊': ['..y...r..', '.....b...', '.g.oooo..', '...oooo..', 'p.......y', '..r..g...', '.b...o...'],
    '🌸': ['..mm.mm..', '.mmmmmmm.', '.mmmymmm.', '.mmmmmmm.', '..mm.mm..', '....G....', '...GG....'],
    '♥': ['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'],
    '❥': ['.rr.rr..', 'rrrrrrr.', 'rrrrrrr.', '.rrrrr..', '..rrr...', '...r.rr.', '.....r..'],
    '✔': ['......gg', '.....ggg', 'gg..ggg.', 'ggggggg.', '.ggggg..', '..ggg...'],
    '✘': ['rr...rr', 'rrr.rrr', '.rrrrr.', '..rrr..', '.rrrrr.', 'rrr.rrr', 'rr...rr'],
    '🔒': ['.sssss.', 'ss...ss', 's.....s', 'yyyyyyy', 'yyykyyy', 'yyykyyy', 'yyyyyyy'],
    '❓': ['.bbbbb.', 'bb...bb', '.....bb', '...bbb.', '..bb...', '..bb...', '.......', '..bb...'],
    '🥤': ['rrrrrrrr.', '.wwwwww.r', '.rwrwrw.r', '..wwwww..', '..wcccw..', '..wcccw..', '..wcccw..', '...www...'],
    '🧋': ['....nn...', '....nn...', '.wwwwww..', '.wttttw..', '.wttttw..', '.wttttw..', '..wnnw...', '..wnnw...', '...ww....'],
    '🥛': ['wwwwwww', 'wllllllw'.slice(0, 7), 'wwwwwww', '.wwwww.', '.wwwww.', '.wwwww.', '.wwwww.', '..www..'],
    '🫖': ['...nn....', '..yyyy...', '.yyyyyy..', 'yyyyyyyyy', 'yyyyyyyyy', 'yyyyyyyy.', '.yyyyyy..', '..yyyy...'].map(r => r.replace(/y/g, 'g')),
    '🧪': ['..sss...', '..lwl...', '..lwl...', '.lwwwl..', 'lgggggl.', 'lgggggl.', '.lllll..'],
    '📦': ['nnnnnnnnn', 'ntttnttnn'.slice(0, 9), 'ntttttttn', 'nnnnynnnn', 'ntttyttnn'.slice(0, 9), 'ntttyttnn'.slice(0, 9), 'nnnnnnnnn'],
    '🧾': ['wwwwwww', 'wkkkkkw', 'wwwwwww', 'wkkkkww', 'wwwwwww', 'wkkkkkw', 'w.w.w.w'],
    '📄': ['wwwwww.', 'wkkkkw.', 'wwwwww.', 'wkkkkw.', 'wwwwww.', 'wkkkww.', 'wwwwww.'],
    '📰': ['wwwwwwwww', 'wkkkwrrrw', 'wwwwwrrrw', 'wkkkwwwww', 'wwwwwkkkw', 'wkkkwwwww', 'wwwwwwwww'],
    '📘': ['bbbbbbb', 'bwwwwwb', 'bwbbbwb', 'bwwwwwb', 'bbbbbbb', 'BBBBBBB'],
    '📚': ['rrrrrrr', 'rwwwwwr', 'bbbbbbbb', 'bwwwwwwb'.slice(0, 8), 'gggggg..', 'gwwwwg..'],
    '🎓': ['...kk....', '..kkkk...', '.kkkkkk..', 'kkkkkkkkk', '.kkkkkk.y', '.kk..kk.y', '........y'],
    '🎤': ['..sss...', '.slllls..', '.slllls..', '..sss....', '...n.....', '....n....', '.....n...'],
    '📺': ['.k...k...', '..k.k....', 'ssssssss.', 'sccccsrs.', 'sccccsss.', 'sccccsss.', 'ssssssss.', '.s....s..'],
    '🔧': ['.ss.ss...', 'sss.sss..', 'ssssss...', '..ss.....', '...ss....', '....ss...', '.....ss..', '......ss.'],
    '🧯': ['..ss.....', '.ssss.s..', '..rr..s..', '.rrrr.s..', '.rwwr....', '.rwwr....', '.rrrr....', '.rrrr....'],
    '🧹': ['......n..', '.....n...', '....n....', '...n.....', '..yyyy...', '.yyyyyy..', 'yyyyyyy..', 'y.y.y.y..'],
    '🧠': ['.mmm.mmm.', 'mmMmmmMmm'.replace(/M/g, 'm'), 'mmmmmmmmm', 'mmmmmmmmm', 'mmmmmmmmm', '.mmmmmmm.', '..mm.mm..'],
    '🦾': ['..ss.....', '.ssss....', 'ssllss...', 'sslsss...', '.ssss.ss.', '..ssssss.', '...ssss..'],
    '🦸': ['bbbbbbbbb', 'bbbtttbbb', 'bbtkttkbb'.replace(/kt/, 'kt'), 'bbtttttbb', 'rrrtttrrr', 'rrrrrrrrr', '.rrrrrrr.', '.rr...rr.'],
    '🦹': ['ppppppppp', 'pppkkkppp', 'ppkwkwkpp', 'ppkkkkkpp', 'PPPtttPPP', 'PPPPPPPPP', '.PPPPPPP.', '.PP...PP.'],
    '👮': ['..bbbbb..', '.bbbbbbb.', 'BBBBBBBBB', '.ttttttt.', '.tktttkt.', '.ttttttt.', '.bbbbbbb.', '.bbybbbb.'],
    '🙅': ['.k.ttt.k.', '.kttttttk.'.slice(0, 9), '.ttktktt..', '.tttttt..', 'ttttttttt'].map(r => r.slice(0, 9)),
    '👋': ['.....t.t.', '....tttt.', '.t.tttt..', 'tttttttt.', 'tttttttt.', '.ttttttt.', '..tttttt.', '...tttt..'],
    '🚶': ['..ttt....', '..ttt....', '...bb....', '..bbbb...', '.t.bb.t..', '...bb....', '..b..b...', '.nn..nn..'],
    '🏋': ['kk.....kk', 'kk.....kk', 'kkssssskk', 'kk.....kk', 'kk.ttt.kk', '...ttt...', '...bbb...', '..b...b..'],
    '👕': ['..bbbbb..', 'bbbbbbbbb', 'bbbbbbbbb', 'bbbbbbbbb', '.bbbbbbb.', '.bbbbbbb.', '.bbbbbbb.'],
    '💄': ['..rr.....', '..rr.....', '..ss.....', '..ss.....', '.eeee....', '.eeee....', '.eeee....'],
    '💈': ['.sssss.', 'wwrrbbw'.slice(0, 7), 'wrrwbbw'.slice(0, 7), 'rrwwbbb', 'rwwbbww', 'wwbbrrw', '.sssss.'],
    '💸': ['gggggggg.', 'gwgggwgg.', 'ggwwwggg.', 'gwgggwgg.', 'gggggggg.', '..w..w...', '.w..w....'],
    '🍬': ['m.....m..', 'mm.rrr.mm', 'mmrwrrrmm', 'mm.rrr.mm', 'm.....m..'],
    '🍭': ['..rrrr...', '.rwwwrr..', 'rwrrrwrr.', 'rrwwwrrr.', '.rrrrrr..', '...w.....', '...w.....', '...w.....'],
    '🍯': ['.nnnnn.', 'ooooooo', 'oyyyyyo', 'oyyyyyo', 'oyyyyyo', 'ooooooo', '.ooooo.'],
    '🏭': ['.s...s...', '.s...s...', '.s.s.s...', 'ssssssss.', 'sywysywys'.slice(0, 9), 'sywysywys'.slice(0, 9), 'sssssssss'],
    '🏢': ['..sssss..', '.swswsws.', '.sssssss.', '.swswsws.', '.sssssss.', '.swswsws.', '.sssssss.', '.sssrsss.'],
    '🏫': ['....r....', '...rrr...', 'yyyyyyyyy', 'ywywywywy', 'yyyyyyyyy', 'ywywnwywy', 'yyyyyyyyy'],
    '🏘': ['...r.....', '..rrr..r.', '.rrrrrrrr', '.tttrrttt', '.ttttttt.', '.twtttwt.', '.ttttttt.'],
    '🚌': ['yyyyyyyyy', 'ywywywywy', 'yyyyyyyyy', 'yyyyyyyyy', 'yyyyyyyyy', 'yyyyyyyyy', '.ee...ee.'],
    '☀': ['....y....', '.y..y..y.', '..yyyyy..', 'yyyyyyyyy', '..yyyyy..', '.y..y..y.', '....y....'],
    '☁': ['.........', '...www...', '..wwwww..', '.wwwwwwww', 'wwwwwwwww', '.wwwwwww.'],
    '⛅': ['.y.y.....', '..yyy.www', '.yyyywwww', '..yywwwww', '...wwwww.'],
    '🌧': ['..sss....', '.sssssss.', 'sssssssss', '.sssssss.', '..b..b...', '.b..b..b.', '..b..b...'],
    '⛈': ['..eee....', '.eeeeeee.', 'eeeeeeeee', '.eeeeeee.', '...yy....', '..yy.....', '...yy....'],
    '🌀': ['.bbbbbbb.', 'b.......b', 'b.bbbbb.b', 'b.b...b.b', 'b.b.B.b.b', 'b.b.....b', 'b.bbbbbb.', 'b........', '.bbbbbbb.']
  };
  delete ART['🌀'];
  const EX = {
    '❤': ['.rr...rr.', 'rwrr.rrrr', 'rwrrrrrrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', '...rrr...', '....r....'],
    '🔮': ['..ppppp..', '.pwwpppp.', 'pwpppppPp', 'pppppppPp', 'pppppppPp', '.ppppPPp.', '..PPPPP..', '..nnnnn..', '.nnnnnnn.'],
    '👑': ['y...y...y', 'yy.yyy.yy', 'yyyyyyyyy', 'yoyyryyoy', 'yyyyyyyyy', 'ooooooooo']
  };
  const have = () => window.PGPix;
  if (window.PGPix) PGPix.add(ART); else addEventListener('DOMContentLoaded', () => window.PGPix && PGPix.add(ART));
  const C = { k: '#2a2320', w: '#ffffff', r: '#e2453c', R: '#9b2a24', o: '#ff9f1c', y: '#ffd34a', g: '#4cc36b', G: '#2f8a4a', b: '#4aa3d8', B: '#2f6fa8', c: '#9fe8f0', p: '#b07be0', P: '#6f3fa8', n: '#8b5a2b', t: '#e9c48a', s: '#9aa3ad', l: '#d6dbe0', m: '#ff8fb0', e: '#4a4a55' };
  const cache = {};
  function build(key) {
    const a = ART[key] || EX[key]; if (!a) return null;
    const w = Math.max(...a.map(r => r.length)) + 2, h = a.length + 2, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
    const on = (x, y) => y >= 0 && x >= 0 && y < a.length && x < a[y].length && a[y][x] !== '.';
    for (let y = -1; y <= a.length; y++) for (let x = -1; x <= w - 2; x++) {
      if (on(x, y)) { g.fillStyle = C[a[y][x]] || '#000'; g.fillRect(x + 1, y + 1, 1, 1) }
      else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) { g.fillStyle = C.k; g.fillRect(x + 1, y + 1, 1, 1) }
    }
    return cache[key] = cv;
  }
  window.BobaPix = { has: k => { k = k.replace(/\uFE0F/g, ''); return !!(ART[k] || EX[k]) }, draw(g, key, cx, cy, size) {
    key = key.replace(/️/g, '');
    const c = cache[key] || build(key); if (!c) return false;
    const k = Math.max(1, Math.round(size / c.height)), sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
    g.drawImage(c, Math.round(cx - c.width * k / 2), Math.round(cy - c.height * k / 2), c.width * k, c.height * k); g.imageSmoothingEnabled = sm; return true;
  } };
})();
