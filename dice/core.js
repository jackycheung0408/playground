// 擲骰子：純邏輯（瀏覽器與 node 共用）
(function (root) {
  'use strict';
  const roll = (n, r = Math.random) => Array.from({ length: n }, () => 1 + Math.floor(r() * 6));
  // 十八仔判點（4 顆）：四顆一樣＝一色；一對＋兩顆不同＝那兩顆相加；兩對＝大的那對相加；三條或全不同＝無點。
  function eighteen(d) {
    if (d.length !== 4) return '';
    const c = {}; for (const v of d) c[v] = (c[v] || 0) + 1;
    const ks = Object.keys(c).map(Number), n = ks.map(k => c[k]).sort((a, b) => b - a).join('');
    if (n === '4') return '一色';
    let p;
    if (n === '22') p = Math.max(...ks) * 2; else if (n === '211') p = ks.filter(k => c[k] === 1).reduce((a, b) => a + b, 0); else return '無點';
    return p === 12 ? '十八' : p === 3 ? '逼機' : p + ' 點';
  }
  const api = { roll, eighteen };
  if (typeof module !== 'undefined') module.exports = api; else root.Dice = api;
})(this);
