// 鹽酥雞炸鍋：純邏輯（瀏覽器與 node 共用）
(function (root) {
  'use strict';
  // cook：炸到金黃要幾秒；raw：生的顏色
  const FOODS = [
    { id: 'chk', n: '鹽酥雞', cook: 6, raw: '#f3dcc4' },
    { id: 'tbl', n: '甜不辣', cook: 4, raw: '#f1e6c8' },
    { id: 'bean', n: '四季豆', cook: 3, raw: '#7fc46a' },
    { id: 'blood', n: '米血', cook: 5, raw: '#6b4a52' },
    { id: 'mush', n: '杏鮑菇', cook: 4.5, raw: '#efe8d8' },
    { id: 'skin', n: '雞皮', cook: 7, raw: '#f6d9c9' }
  ];
  const FOOD = Object.fromEntries(FOODS.map(f => [f.id, f]));
  const SEASON = ['none', 'salt', 'spicy', 'both'];
  const SEASON_N = { none: '不要粉', salt: '胡椒鹽', spicy: '辣粉', both: '胡椒鹽＋辣粉' };
  const GAME_SEC = 90, DRAIN_SEC = 1.2;

  // 熟度 d＝炸的秒數÷該食材秒數
  function grade(d) {
    if (d < 0.75) return 'raw';
    if (d < 0.9) return 'under';
    if (d <= 1.18) return 'gold';
    if (d <= 1.4) return 'over';
    return 'burnt';
  }
  const GRADE_N = { raw: '生的', under: '偏生', gold: '金黃', over: '偏老', burnt: '焦了' };
  const GRADE_PT = { raw: -30, under: 50, gold: 100, over: 50, burnt: -30 };

  function hex(c) { return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) }
  function mix(a, b, t) { const A = hex(a), B = hex(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')' }
  // 顏色：生→金黃(1)→深褐(1.35)→焦黑(1.7)
  function color(food, d) {
    const raw = FOOD[food].raw;
    if (d <= 1) return mix(raw, '#e2a43a', Math.max(0, d));
    if (d <= 1.35) return mix('#e2a43a', '#8a4a18', (d - 1) / 0.35);
    return mix('#8a4a18', '#2b1d14', Math.min(1, (d - 1.35) / 0.35));
  }

  function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296 }
  function hashStr(t) { let h = 2166136261; for (const ch of t) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0 }
  function twDate(ms) { return new Date((ms == null ? Date.now() : ms) + 8 * 3600e3).toISOString().slice(0, 10) }

  const NAMES = ['下班阿伯', '補習班妹妹', '外送小哥', '夜跑大哥', '加班工程師', '情侶', '大學生', '計程車司機', '阿嬤', '球隊學弟', '追劇姐姐', '值班護理師'];
  // 產生一天的客人：前面簡單、後面點比較多
  function makeOrders(seedStr, n) {
    const r = rng(hashStr(seedStr || 'free'));
    const out = [];
    for (let i = 0; i < (n || 40); i++) {
      const cnt = Math.min(4, 1 + Math.floor(r() * 2) + (i >= 3 ? 1 : 0) + (i >= 10 && r() < 0.5 ? 1 : 0));
      const items = [];
      for (let k = 0; k < cnt; k++) items.push(FOODS[Math.floor(r() * FOODS.length)].id);
      items.sort();
      out.push({ who: NAMES[Math.floor(r() * NAMES.length)], items, season: SEASON[Math.floor(r() * 4)], patience: 18 + cnt * 6 });
    }
    return out;
  }

  // 盤上的炸物能不能湊齊這張單（每種挑熟度最好的）
  function pick(order, tray) {
    const used = new Set(), got = [];
    for (const id of order.items) {
      let best = -1, bs = -1e9;
      tray.forEach((t, i) => { if (!used.has(i) && t.food === id) { const s = GRADE_PT[grade(t.d)]; if (s > bs) { bs = s; best = i } } });
      if (best < 0) return null;
      used.add(best); got.push(best);
    }
    return got;
  }

  // 裝袋算分：items＝[{food,d,drained}]，season＝玩家撒的，left＝剩餘耐心比例(0~1)，combo＝連續全金黃次數
  function scoreBag(order, items, season, left, combo) {
    let pts = 0, gold = 0, oily = 0;
    const lines = [];
    for (const it of items) { const g = grade(it.d); pts += GRADE_PT[g]; if (g === 'gold') gold++; if (!it.drained) { pts -= 20; oily++ } }
    const seasonOk = season === order.season;
    pts += seasonOk ? 40 : -40;
    const tip = Math.round(Math.max(0, Math.min(1, left)) * 60);
    pts += tip;
    const perfect = gold === items.length && oily === 0 && seasonOk;
    const bonus = perfect ? 30 * Math.min(combo + 1, 5) : 0;
    pts += bonus;
    return { pts: Math.round(pts), gold, oily, seasonOk, tip, perfect, bonus };
  }
  const validScore = s => Number.isInteger(s) && s >= 0 && s <= 30000;

  const API = { FOODS, FOOD, SEASON, SEASON_N, GAME_SEC, DRAIN_SEC, grade, GRADE_N, GRADE_PT, color, rng, hashStr, twDate, makeOrders, pick, scoreBag, validScore };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.FR = API;
})(this);
