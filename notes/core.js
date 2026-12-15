// 補習班抄筆記：純邏輯（瀏覽器 window.NT、node require）
(function (root) {
  'use strict';
  // 自創板書：每句用「/」切成字卡
  const BOARD = [
    '三角形/內角和/是/一百八十度', '水/在/一大氣壓/沸點/一百度', '光合作用/需要/陽光/和/水',
    '形容詞/用來/修飾/名詞', '平行線/永遠/不會/相交', '地球/自轉/一圈/約/一天',
    '分數/相加/要先/通分', '植物/的根/吸收/水分', '過去式/動詞/多半/加/ed',
    '面積/等於/長/乘以/寬', '月亮/本身/不會/發光', '聲音/在/真空中/無法/傳播',
    '質數/只有/一和/自己/兩個因數', '火山/噴發/帶出/地底/岩漿', '主詞/第三人稱/單數/動詞/加s',
    '圓周率/約/等於/三點一四', '蒸發/會/帶走/熱量', '赤道/附近/全年/氣溫/較高',
    '負負/得正/是/乘法/規則', '細胞/是/生物/的/基本單位', '比例尺/越大/地圖/越詳細',
    '冰/融化/成水/是/物理變化', '逗號/表示/句子/還沒/結束', '速度/等於/距離/除以/時間',
    '老師說/這題/考試/一定/會考', '重點/畫線/回家/再/複習一遍', '鐵/生鏽/是/氧化/反應',
    '直角/是/九十度/的角', '颱風/中心/叫做/颱風眼', '名詞/前面/可以/加/冠詞',
    '單位/換算/一公里/等於/一千公尺', '影子/長短/跟/太陽/高度有關', '奇數/加/奇數/等於/偶數',
    '血液/由/心臟/送往/全身', '段落/開頭/要/空/兩格'
  ];
  const DECOY = ['下課', '便當', '手機', '睡覺', '漫畫', '零食', '放學', '打球', '補考', '飲料', '橡皮擦', '點名'];
  const chunks = s => s.split('/');
  function rng(seed) { let s = (seed >>> 0) || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296 }
  function hash(str) { let h = 2166136261; for (const c of str) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) } return h >>> 0 }
  function shuffle(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
  // 一堂課的板書順序（每日同題用日期 seed）
  function lesson(seed) { return shuffle(BOARD.map((_, i) => i), rng(seed)) }
  // 第 k 句的字卡：正解＋誘餌（越後面誘餌越多）
  function cards(idx, k, r) {
    const c = chunks(BOARD[idx]), nd = Math.min(3, 1 + Math.floor(k / 3));
    const d = shuffle(DECOY.filter(x => !c.includes(x)), r).slice(0, nd);
    return shuffle(c.concat(d), r);
  }
  // 板書停留秒數：越後面越短，跟字數成正比
  function stay(idx, k) { const n = chunks(BOARD[idx]).length; return Math.max(2.2, (1.25 - Math.min(k, 14) * 0.055) * n + 1.2) }
  const LEN = 60, WRONG = -15;
  // 每張對的卡 +5（app 算）；抄完一句再加：每卡 5 分＋剩餘時間獎勵
  function lineScore(n, done, left, stayT) { return done ? n * 5 + Math.round(20 * Math.max(0, left) / stayT) : 0 }
  // 連抄：連續抄完不漏不錯，句子獎勵加乘（最多 ×2）
  const mult = combo => 1 + 0.25 * Math.min(Math.max(0, combo), 4);
  // 老師評語 5 級：看抄完率與點錯
  const GRADES = [
    { t: '模範生', c: '筆記工整，借你的去影印', m: '甲上' },
    { t: '認真聽講', c: '抄得不錯，回家再複習', m: '甲' },
    { t: '還算有在抄', c: '有些漏掉，跟同學借來補', m: '乙' },
    { t: '心不在焉', c: '眼睛在黑板，心在便當', m: '丙' },
    { t: '上課在睡覺', c: '下課來辦公室一趟', m: '丁' }
  ];
  function grade(done, miss, wrong) {
    const n = done + miss, rate = n ? done / n : 0, pen = rate - wrong * 0.03;
    return GRADES[pen >= .9 ? 0 : pen >= .72 ? 1 : pen >= .5 ? 2 : pen >= .28 ? 3 : 4];
  }
  function twDate(t) { return new Date(t + 8 * 3600e3).toISOString().slice(0, 10) }
  const validScore = s => Number.isInteger(s) && s >= 0 && s <= 5000;
  const NT = { BOARD, DECOY, chunks, rng, hash, shuffle, lesson, cards, stay, LEN, WRONG, lineScore, mult, GRADES, grade, twDate, validScore };
  if (typeof module !== 'undefined') module.exports = NT; else root.NT = NT;
})(this);
