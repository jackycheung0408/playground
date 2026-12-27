/* 姓名學：筆劃、五格、三才、分數。純計算，不碰 DOM。 */
(function (root) {
  'use strict';
  const D = () => root.XM_DATA;
  // 數字照數值算（姓名學慣例）
  const NUM = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
  const ELEMENTS = ['木', '火', '土', '金', '水'];

  function strokes(ch) {
    if (NUM[ch]) return NUM[ch];
    const c = ch.codePointAt(0), d = D();
    const s = c >= 0x3400 && c <= 0x4DBF ? d.a[c - 0x3400] : c >= 0x4E00 && c <= 0x9FFF ? d.u[c - 0x4E00] : null;
    return s ? s.charCodeAt(0) - 33 || null : null;
  }
  const isSimplified = ch => D().simp.includes(ch);
  // 只留漢字（相容字會先正規化）
  const chars = s => [...String(s || '').normalize('NFC')].filter(c => /\p{Script=Han}/u.test(c));
  const clean = s => String(s || '').normalize('NFC').replace(/[\s·・‧]/g, '');

  function check(sur, given) {
    for (const [v, label] of [[clean(sur), '姓'], [clean(given), '名']]) {
      if (!v) return '請填' + label;
      if ([...v].length !== chars(v).length) return label + '只能填中文字';
      if ([...v].length > 2) return label + '最多 2 個字';
    }
    return '';
  }

  const element = n => ELEMENTS[Math.floor(((n % 10) + 9) % 10 / 2)]; // 1、2 木…9、0 水
  const num81 = n => n > 81 ? ((n - 1) % 80) + 1 : n;
  // 五行相生：木→火→土→金→水→木；相剋隔一位
  function relation(a, b) { // a 對 b
    const d = (ELEMENTS.indexOf(b) - ELEMENTS.indexOf(a) + 5) % 5;
    return ['same', 'gives', 'controls', 'controlled', 'fed'][d];
  }
  const REL_SCORE = { same: 82, fed: 92, gives: 80, controls: 62, controlled: 55 };

  /* s＝姓的筆劃陣列（1–2）、g＝名的筆劃陣列（1–2） */
  function grids(s, g) {
    const sum = a => a.reduce((x, y) => x + y, 0);
    const tian = s.length > 1 ? sum(s) : s[0] + 1;
    const ren = s[s.length - 1] + g[0];
    const di = g.length > 1 ? sum(g) : g[0] + 1;
    const zong = sum(s) + sum(g);
    const wai = s.length > 1 ? s[0] + (g.length > 1 ? g[1] : 1) : (g.length > 1 ? g[1] + 1 : 2);
    return { tian, ren, di, wai, zong };
  }

  const LEVEL_SCORE = [95, 85, 68, 52]; // 大吉、吉、半吉、需留意
  const WEIGHT = { ren: .3, zong: .25, di: .2, wai: .1 };

  function analyze(s, g, levelOf) {
    const five = grids(s, g);
    const san = [element(five.tian), element(five.ren), element(five.di)];
    const up = relation(san[0], san[1]), down = relation(san[2], san[1]); // 天→人、地→人
    const sanScore = Math.round((REL_SCORE[up] + REL_SCORE[down]) / 2);
    let score = sanScore * .15;
    for (const k in WEIGHT) score += LEVEL_SCORE[levelOf(num81(five[k]))] * WEIGHT[k];
    return { five, san, up, down, sanScore, score: Math.round(score) };
  }

  root.XM = { strokes, isSimplified, chars, clean, check, element, num81, relation, grids, analyze, ELEMENTS };
})(typeof window !== 'undefined' ? window : globalThis);
