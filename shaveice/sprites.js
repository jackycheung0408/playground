// 像素圖示：一格一個字元，畫面按鈕（SVG）和 canvas 共用
const PX = (() => {
  const C = { k: '#2a2320', w: '#ffffff', b: '#cfefff', d: '#4aa3d8', r: '#e2453c', o: '#ffb020', y: '#fff3c8', m: '#7a2a2a', n: '#4a3228', p: '#b79be0' };
  const S = {
    ice:   ['....kkkk....', '...kwwwwk...', '..kwwrrwwk..', '..kwrrrrwk..', '.kwwwrrwwwk.', '.kwbwwwwbwk.', 'kkkkkkkkkkkk', 'kdddddddddk.', '.kdwddddddk.', '..kddddddk..', '...kkkkkk...', '............'],
    milk:  ['...kkkk...', '...krrk...', '..kkkkkk..', '..kwwwwk..', '..kyyyyk..', '..kyyyyk..', '..kwwwwk..', '..kwwwwk..', '..kkkkkk..', '..........'],
    mango: ['..........', '...kkkk...', '..koooyk..', '.koooooyk.', '.kooooook.', '.kooooook.', '..kooook..', '...kkkk...', '..........', '..........'],
    bean:  ['..........', '..kk......', '.kmmk.kk..', '.kmmkkmmk.', '..kk.kmmk.', '....kk.kk.', '...kmmk...', '...kmmk...', '....kk....', '..........'],
    ball:  ['..........', '...kkkk...', '..knnnnk..', '.knwnnnnk.', '.knnnnnnk.', '.knnnnnnk.', '..knnnnk..', '...kkkk...', '..........', '..........'],
    taro:  ['..........', '..........', '.kkkkkkkk.', '.kpwppppk.', '.kppppppk.', '.kppppppk.', '.kkkkkkkk.', '..........', '..........', '..........']
  };
  function svg(n) {
    const m = S[n]; let r = '';
    m.forEach((row, y) => [...row].forEach((c, x) => { if (C[c]) r += `<rect x="${x}" y="${y}" width="1" height="1" fill="${C[c]}"/>` }));
    return `<svg viewBox="0 0 ${m[0].length} ${m.length}" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
  }
  function draw(g, n, cx, cy, u) {
    const m = S[n], x0 = cx - m[0].length * u / 2, y0 = cy - m.length * u / 2;
    m.forEach((row, y) => [...row].forEach((c, x) => { if (C[c]) { g.fillStyle = C[c]; g.fillRect(Math.round(x0 + x * u), Math.round(y0 + y * u), u, u) } }));
  }
  document.querySelectorAll('[data-px]').forEach(e => e.outerHTML = svg(e.dataset.px));
  return { draw };
})();
