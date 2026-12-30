/* 全站像素圖示：把畫面上的 emoji 自動換成自己畫的像素圖（含黑色描邊），沒畫過的 emoji 維持原樣。
 * 用法：<script src="../pg-pixel-icons.js" defer></script>；程式用 textContent／innerHTML 放 emoji 都會被換。
 * 加圖：共用的放這裡的 S；只有某款遊戲用到的，寫在 <遊戲>/pixel-icons.js 用 PGPix.add（兩個 script 都要 defer，圖示庫在前）。
 * 字母見 C，'.' 透明；描邊會自動加。canvas 和 SVG 的 <text> 不處理（SVG 放不了 <img>，要像素圖就用 PGPix.url(emoji) 畫 <image>）。 */
(function () {
  if (window.PGPix) return;
  const C = { k: '#2a2320', w: '#ffffff', r: '#e2453c', R: '#9b2a24', o: '#ff9f1c', y: '#ffd34a', g: '#4cc36b', G: '#2f8a4a', b: '#4aa3d8', B: '#2f6fa8', c: '#9fe8f0', p: '#b07be0', P: '#6f3fa8', n: '#8b5a2b', t: '#e9c48a', s: '#9aa3ad', l: '#d6dbe0', m: '#ff8fb0', e: '#4a4a55' };
  const S = {
    '🗡': ['........ss', '.......sls', '......sls.', '.....sls..', '.k..sls...', '..ksls....', '...kk.....', '..nk.k....', '.nn.......', 'n.........'],
    '⚔': ['s.......s', 'ls.....sl', '.ls...sl.', '..ls.sl..', '...lsl...', '...kkk...', '..nk.kn..', '.nn...nn.', 'n.......n'],
    '🛡': ['bbbbbbbbb', 'bwbbbbbbB', 'bwbbbbbbB', 'bbbbbbbbB', 'bbbbbbbbB', '.bbbbbbB.', '..bbbbB..', '...bbB...', '....B....'],
    '🍀': ['..gg.gg..', '.gggggggg', '.gggggggg', '..ggGgg..', '.gggGgggg', '.gggggggg', '..gg.gg..', '....G....', '....G....'],
    '⭐': ['....y....', '....y....', '...yyy...', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '..yyyyy..', '.yyy.yyy.', '.yy...yy.'],
    '🔮': ['..ppppp..', '.pwwpppp.', 'pwpppppPp', 'pppppppPp', 'pppppppPp', '.ppppPPp.', '..PPPPP..', '..nnnnn..', '.nnnnnnn.'],
    '💀': ['..wwwww..', '.wwwwwww.', 'wwwwwwwww', 'wkkwwwkkw', 'wkkwwwkkw', 'wwwwkwwww', '.wwwwwww.', '..wkwkw..', '..wwwww..'],
    '☠': ['..wwwww..', '.wwwwwww.', 'wkkwwwkkw', 'wkkwkwkkw', '.wwwwwww.', 's.wkwkw.s', '.s.www.s.', 's.s...s.s'],
    '🏆': ['yyyyyyyyy', 'ywyyyyyyy', 'y.ywyyy.y', 'y.yyyyy.y', '.yyyyyyy.', '..yyyyo..', '...yyo...', '...yo....', '..ooooo..', '..ooooo..'],
    '❤': ['.rr...rr.', 'rwrr.rrrr', 'rwrrrrrrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', '...rrr...', '....r....'],
    '💚': ['.gg...gg.', 'gwgg.gggg', 'gwgggggGg', 'ggggggggg', '.ggggggg.', '..ggggg..', '...ggg...', '....g....'],
    '💪': ['...ttt...', '..ttttt..', '.ttttttt.', 'tttt.tttt', 'ttt...ttt', 'tttttttt.', '.tttttt..', '..tttt...'],
    '🧿': ['..bbbbb..', '.bwwwwwb.', 'bwbbbbbwb', 'bwbkkkbwb', 'bwbkkkbwb', 'bwbbbbbwb', '.bwwwwwb.', '..bbbbb..'],
    '💫': ['....c....', '...ccc...', 'c..ccc..c', '.ccccccc.', 'ccc.w.ccc', '.ccccccc.', 'c..ccc..c', '...ccc...', '....c....'],
    '🌀': ['.bbbbbbb.', 'b.......b', 'b.bbbbb.b', 'b.b...b.b', 'b.b.B.b.b', 'b.b.....b', 'b.bbbbbb.', 'b........', '.bbbbbbb.'],
    '👑': ['y...y...y', 'yy.yyy.yy', 'yyyyyyyyy', 'yoyyryyoy', 'yyyyyyyyy', 'ooooooooo'],
    '👺': ['r.......r', 'rr.rrr.rr', 'rrrrrrrrr', 'rwwrrrwwr', 'rkwrrrwkr', 'rrrrRrrrr', 'rwwwwwwwr', 'rwkwkwkwr', '.rrrrrrr.'],
    '👹': ['y.......y', 'yy.RRR.yy', '.RRRRRRR.', 'RywwRwwyR', 'RwkRRRkwR', 'RRRRRRRRR', 'RwwwwwwwR', 'RwkwkwkwR', '.RRRRRRR.'],
    '😈': ['p.......p', 'pp.ppp.pp', '.ppppppp.', 'ppyppppyp', 'ppkpppkpp', 'pppppppPp', 'pkpppppkp', '.pkkkkkp.', '..ppppp..'],
    '🧛': ['.kkkkkkk.', 'kkkkkkkkk', 'kwwwwwwwk', 'kwrwwwrwk', 'kwwwwwwwk', 'kwwrrrwwk', 'kwwwwwwwk', 'kkwwwwwkk', '.kkkkkkk.'],
    '🤺': ['.sssssss.', 'skskskssk', 'sksksksks', 'skskskskk', 'sksksksks', 'skskskskk', '.sssssss.', '..ttttt..'],
    '🧙': ['....P....', '...PPP...', '..PPPPP..', '.PPPyPPP.', 'PPPPPPPPP', '..ttttt..', '.tktkttt.', '.wwwwwww.', '..wwwww..', '...www...'],
    '🗿': ['..sssss..', '.sllllls.', 'sllllllls', 'skkslskks', 'sllsslls.', 'sllssslls', 'sllkkkls.', '.sssssss.'],
    '🐉': ['.gg...gg.', 'gggggggg.', 'gwkggwkgg', 'gggggggGg', 'gggwwwgGg', '.ggggggg.', '..GGGGG..'],
    '🦇': ['e.......e', 'ee.e.e.ee', 'eeeeeeeee', 'eewkeekwe', 'eeeeeeeee', '.ee.e.ee.', '..e...e..'],
    '🕷': ['k.k...k.k', '.k.kkk.k.', 'k.kkkkk.k', '..krkrk..', 'k.kkkkk.k', '.k.kkk.k.', 'k.k...k.k'],
    '🦷': ['wwwwwww', 'wwwwwww', 'wwwwwww', 'wwwwwww', '.ww.ww.', '.ww.ww.', '.w...w.'],
    '🧥': ['bbbb.bbbb', 'bbbb.bbbb', 'bwbb.bbwb', 'bbbb.bbbb', 'bbbb.bbbb', 'bbbb.bbbb', 'bbbb.bbbb'],
    '💍': ['...cc....', '..c..c...', '...cc....', '..yyyy...', '.y....y..', '.y....y..', '.y....y..', '..yyyy...'],
    '🔔': ['....y....', '...yyy...', '..yyyyy..', '..yyyyy..', '.yyyyyyy.', '.yyyyyyy.', 'yyyyyyyyy', '....o....', '...ooo...'],
    '🌵': ['....g....', '..g.g.g..', '..g.g.g..', '..ggggg..', '....g....', '....g....', '....g....', '...nnn...'],
    '📖': ['nnnnnnnnn', 'nwwwnwwwn', 'nwkwnwkwn', 'nwwwnwwwn', 'nwkwnwkwn', 'nwwwnwwwn', 'nnnnnnnnn'],
    '🌱': ['.gg...gg.', 'gggg.gggg', '.gggGggg.', '...gGg...', '....G....', '....G....', '..nnnnn..'],
    '🌿': ['....g....', '..g.g.g..', '.gg.G.gg.', '.ggg.ggg.', '..ggGgg..', '....G....', '....G....'],
    '🧤': ['..t.t.t..', 'tt.t.t.tt', '.ttttttt.', '.ttttttt.', '..ttttt..', '..ttttt..', '..bbbbb..'],
    '🟢': ['.ggggg.', 'gwgggGg', 'ggggggG', 'ggggggG', 'gggggGG', '.gGGGG.'],
    '📜': ['wwwwwww.', 'wnwnwnw.', 'wwwwwwww', '.wnwnwnw', '.wwwwwww', '.wnwnwww', '..wwwww.'],
    '⚡': ['....yy', '...yy.', '..yy..', '.yyyyy', '...yy.', '..yy..', '.yy...', 'y.....'],
    '🍳': ['.eeeeee..', 'eewwwwee.', 'ewwyywwe.', 'ewwyywwen', 'eewwwwee.', '.eeeeeenn'],
    '💳': ['bbbbbbbbb', 'bbbbbbbbb', 'yyybbbbbb', 'yyybbbbbb', 'bbbbbbbbb', 'bwwbwwbbb', 'bbbbbbbbb'],
    '🌶': ['......g..', '.....gg..', '....rrr..', '...rrrr..', '..rrrr...', '.rrrR....', 'rrrR.....', 'rR......'],
    '🧂': ['..sss..', '..lll..', '.lwlwl.', '.lwwwl.', '.lwwwl.', '.lwwwl.', '.lllll.'],
    '🍽': ['..lllll..', '.lwwwwwl.', 'lwwwwwwwl', 'lwwwwwwwl', 'lwwwwwwwl', '.lwwwwwl.', '..lllll..'],
    '🥢': ['......nn.', '.....nn..', '....nn..n', '...nn..nn', '..nn..nn.', '.nn..nn..', 'nn..nn...', 'n..nn....'],
    '🐱': ['t.....t', 'tt...tt', 'ttttttt', 'tgtttgt', 'ttttttt', 'ttmmmtt', 'tttwttt'],
    '🐈': ['t.....t', 'tt...tt', 'ttttttt', 'tgtttgt', 'ttttttt', 'ttmmmtt', 'tttwttt'],
    '🧧': ['rrrrrrr', 'rRRyRRr', 'rrryrrr', 'rryyyrr', 'rrryrrr', 'rrrrrrr', 'rrrrrrr'],
    '🥣': ['ttttttt..', '.wwwwwww.', '.wbwbwbw.', '..wwwww..', '...www...'],
    '🧊': ['ccccccc.', 'cwwcccBB', 'cwccccBB', 'cccccccB', 'cccccccB', '.BBBBBBB'],
    '🏮': ['...nn...', '..rrrr..', '.rrrrrr.', 'rryyyyrr', 'rryyyyrr', '.rrrrrr.', '..rrrr..', '...yy...'],
    '🔖': ['rrrrr', 'rrrrr', 'rrrrr', 'rrrrr', 'rrrrr', 'rr.rr', 'r...r'],
    '🧣': ['.rrrrr...', 'rrrrrrr..', 'rr...rrr.', 'rrr..rrr.', '.....rrr.', '....wrrr.', '....rrrr.'],
    '🪙': ['.yyyy.', 'yyyyoy', 'yyoyoy', 'yyoyoy', 'yyyyoy', '.oooo.'],
    '🍵': ['..s..s...', '...s..s..', 'wwwwwww..', 'wgggggwww', 'wgggggw.w', 'wgggggwww', '.wwwww...', '..www....'],
    '🛍': ['..wwww..', '.w....w.', 'rrrrrrrrr', 'rrryyrrrr', 'rrrrrrrrr', 'rrrrrrrrr', 'rrrrrrrrr'],
    '🍚': ['.wwwwwww.', 'wwwwwwwww', 'wwwwwwwww', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..'],
    '🛒': ['s.......', 'ss.....s.', '.ssssssss', '.s.s.s.s.', '.ssssss..', '..s...s..', '.ee..ee.'],
    '🪧': ['nnnnnnn', 'nwwwwwn', 'nwkwkwn', 'nwwwwwn', 'nnnnnnn', '...n...', '...n...'],
    '📣': ['....rr..', '..rrrrw.', 'rrrrrrr.', 'rrrrrrw.', '..rrrrw.', '....rr..'],
    '🪳': ['n.n...n.n', '.n.nnn.n.', 'n.nnnnn.n', '.nnnnnnn.', 'nnnnnnnnn', '.nnnnnnn.', '..nn.nn..'],
    '🐀': ['.ss......', 'sssss....', 'skssssss.', 'ssssssssss', 'mssssss..', '..s.s....', '...s.s...'],
    '🗑': ['..sss....', 'ssssssss.', 'slslslsl.', '.sslsls..', '.slslsl..', '.sslsls..', '..sssss..'],
    '🐦': ['..bbb....', '.bbbbb...', 'bbwkbb...', 'bbbbboo..', 'bbbbbb...', '.bbbb....', '..y.y....'],
    '🐍': ['..gggg...', '.gwkgg...', '.gggg....', '.ggg.....', '..gggg...', '...gggg..', '.....ggg.', '...rggg..'],
    '🐷': ['m.....m', 'mm...mm', 'mmmmmmm', 'mkmmmkm', 'mmpppmm', 'mmpkpmm', 'mmpppmm'],
    '🐕': ['n.....n', 'nn...nn', 'ntttttn', 'tkttktt', 'tttkttt', 'tttkttt', '.ttrtt.'],
    '🪣': ['.s...s.', '.sssss.', 'sllllls', 'sllllls', '.slllls.', '..ssss..'],
    '🟫': ['nnnnnn', 'nnnnnn', 'nnnnnn', 'nnnnnn', 'nnnnnn', 'nnnnnn'],
    '🍡': ['.mmm.', 'mmmmm', '.mmm.', 'wwwww', 'wwwww', '.www.', 'ggggg', 'ggggg', '.ggg.'],
    '🐙': ['.ppppp.', 'ppppppp', 'pwkpwkp', 'ppppppp', 'p.p.p.p', 'p.p.p.p'],
    '🍢': ['..n.....', '..nrr...', '..nrr...', '..nww...', '..nww...', '..ntt...', '..ntt...', '..n.....'],
    '🦝': ['e.....e', 'eeeeeee', 'ekkeekk', 'ewkwwkw', 'ewwkwww', 'eewwwee'],
    '🦍': ['..eee..', '.eeeee.', 'eeeeeee', 'ewkeekw', 'eeeeeee', 'ellllle', '.eeeee.'],
    '👯': ['.tt..tt.', 'tttttttt', 'tktttktt', 'tttttttt', 'm..mm..m'],
    '😠': ['..yyyyy..', '.yyyyyyy.', 'ykkyyykky', 'yykyyykyy', 'yyyyyyyyy', 'yykkkkkyy', '.yyyyyyy.', '..yyyyy..'],
    '🧨': ['...rr.y..', '...rr...', '..rrrr..', '..rwwr..', '..rrrr..', '..rwwr..', '..rrrr..'],
    '🦁': ['ooooooo', 'oyyyyyo', 'oykyykyo', 'oyyyyyyo', 'oyyknyyo', 'oyyyyyyo', 'ooooooo'],
    '👻': ['.wwwww.', 'wwwwwww', 'wkkwkkw', 'wkkwkkw', 'wwwwwww', 'wwwwwww', 'w.w.w.w'],
    '👨': ['.kkkkk.', 'kkkkkkk', 'ktttttk', 'tktttkt', 'ttttttt', 'tttrttt', '.ttttt.'],
    '👴': ['.lllll.', 'lllllll', 'ltttttl', 'tkttktt', 'ttttttt', 'lllllll', '.lllll.'],
    '🧋': ['...n....', '...n....', '.wwwwww.', 'wttttttw', '.tttttt.', '.tttttt.', '..tkkt..', '.tkkkkt.', '..tttt..'],
    '❓': ['.ppppp.', 'pp...pp', '....pp.', '...pp..', '..pp...', '..pp...', '.......', '..pp...'],
    '🎁': ['..rr.rr..', '.r..rr..r', 'ggggrgggg', 'ggggrgggg', 'rrrrrrrrr', 'ggggrgggg', 'ggggrgggg'],
    '🥟': ['.....w...', '..wwwwww.', '.wwwwwwww', 'wwwwwwwww', 'wlwlwlwlw', '.wwwwwww.'],
    '👛': ['..yy.yy..', '.y..y..y.', 'rrrrrrrrr', 'rrrrrrrrr', 'rwrrrrrrr', 'rrrrrrrrr', '.rrrrrrr.'],
    '🎰': ['rrrrrrrrr', 'rwwwwwwwr', 'rwrwywbwr', 'rwwwwwwwr', 'rrrrrrrrr', 'rrrrrrrrr', 'rkkkkkkkr'],
    '⛩': ['rrrrrrrrr', '.rrrrrrr.', '..r...r..', 'rrrrrrrrr', '..r...r..', '..r...r..', '..r...r..'],
    '🧹': ['......n..', '.....n...', '....n....', '...n.....', '..yyy....', '.yyyyy...', 'yyyyyyy..'],
    '⬆': ['....y....', '...yyy...', '..yyyyy..', '.yyyyyyy.', '...yyy...', '...yyy...', '...yyy...'],
    '⬇': ['...yyy...', '...yyy...', '...yyy...', '.yyyyyyy.', '..yyyyy..', '...yyy...', '....y....'],
    '⚫': ['.eeee.', 'eeeeee', 'eeeeee', 'eeeeee', 'eeeeee', '.eeee.'],
    '⚠': ['....y....', '...yyy...', '...yky...', '..yykyy..', '..yykyy..', '.yyyyyyy.', '.yyykyyy.', 'yyyyyyyyy'],
    '🗺': ['tttttttt', 'tgtbtttt', 'tggbtbbt', 'tbtgggtt', 'ttrttttt', 'tttttttt'],
    '💾': ['bbbbbbbb.', 'bwwwwwwbb', 'bwwwwwwbb', 'bbbbbbbbb', 'bllllllbb', 'bllllllbb', 'bllkllbb'],
    '🂠': ['bbbbbbb', 'bwbwbwb', 'bbwbwbb', 'bwbwbwb', 'bbwbwbb', 'bwbwbwb', 'bbbbbbb'],
    '🔊': ['...w.....', '..ww..w..', 'wwww...w.', 'wwww.w.w.', 'wwww.w.w.', 'wwww...w.', '..ww..w..', '...w.....'],
    '🔇': ['...w.....', '..ww.....', 'wwww.r.r.', 'wwww..r..', 'wwww.r.r.', 'wwww.....', '..ww.....', '...w.....'],
    '🔥': ['....r....', '...rr..r.', '..rrr.rr.', '.rroorrr.', '.roooorrr', 'rooyyoorr', 'rooyyyoor', '.roooooor', '..rrrrrr.']
  };
  let re;
  const rebuild = () => { re = new RegExp('(' + Object.keys(S).join('|') + ')\\uFE0F?', 'g') };
  rebuild();
  const cache = {};
  function url(k) {
    if (cache[k]) return cache[k];
    const m = S[k], h = m.length, w = Math.max(...m.map(r => r.length)), on = (x, y) => x >= 0 && y >= 0 && y < h && x < m[y].length && m[y][x] !== '.';
    let r = '';
    for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
      if (on(x, y)) r += `<rect x="${x + 1}" y="${y + 1}" width="1" height="1" fill="${C[m[y][x]] || '#000'}"/>`;
      else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) r += `<rect x="${x + 1}" y="${y + 1}" width="1" height="1" fill="${C.k}"/>`;
    }
    return cache[k] = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w + 2} ${h + 2}" shape-rendering="crispEdges">${r}</svg>`);
  }
  const st = document.createElement('style');
  st.textContent = 'img.pxi{display:inline-block;width:1.25em;height:1.25em;object-fit:contain;vertical-align:-.25em;image-rendering:pixelated;margin:0 .05em;pointer-events:none}';
  document.head.append(st);
  const SKIP = /^(SCRIPT|STYLE|CANVAS|TEXTAREA|INPUT|SELECT|OPTION|TITLE|NOSCRIPT)$/;
  function fix(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentNode && !n.parentNode.ownerSVGElement && !SKIP.test(n.parentNode.nodeName) && re.test(n.nodeValue) && !(re.lastIndex = 0) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
    const list = []; for (let n; (n = w.nextNode());) list.push(n);
    for (const n of list) {
      const f = document.createDocumentFragment(); let i = 0, s = n.nodeValue; re.lastIndex = 0;
      for (let m; (m = re.exec(s));) {
        if (m.index > i) f.append(s.slice(i, m.index));
        const im = document.createElement('img'); im.className = 'pxi'; im.src = url(m[1]); im.alt = m[0]; f.append(im); i = m.index + m[0].length;
      }
      if (i < s.length) f.append(s.slice(i)); n.replaceWith(f);
    }
  }
  let q = 0;
  const run = () => { q = 0; ob.disconnect(); try { fix(document.body) } finally { ob.observe(document.body, { childList: true, subtree: true, characterData: true }) } };
  const ob = new MutationObserver(() => { if (!q) q = requestAnimationFrame(run) });
  const go = () => { run() };
  if (document.body) go(); else addEventListener('DOMContentLoaded', go);
  // 每款遊戲可以用 PGPix.add({ '🍗': ['列…'] }) 補自己的圖（見 <遊戲>/pixel-icons.js），不用改這個檔
  window.PGPix = { fix, has: k => !!S[k], url: k => { k = k.replace('\uFE0F', ''); return S[k] ? url(k) : '' }, add(m) { Object.assign(S, m); for (const k in m) delete cache[k]; rebuild(); if (document.body) run() } };
})();
