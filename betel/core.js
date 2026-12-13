// 檳榔攤包葉：純邏輯（瀏覽器 window.BT、node require 共用）
(function (root) {
  'use strict';
  const GAME_SEC = 180, NB = 3;
  const KIND = { leaf: '包葉', nut: '菁仔' }, LIME = { red: '紅灰', white: '白灰', none: '不加灰' };
  const NS = [4, 6, 8, 10];
  // 動作花的時間：固定準備 + 每顆；同一步一次做好幾格比較省
  const COST = { take: [0.5, 0.04], red: [0.8, 0.06], white: [0.8, 0.06], wrap: [0.8, 0.1] };
  function cost(step, boards) { const c = COST[step]; return c[0] + c[1] * boards.reduce((s, b) => s + (b.n || 0), 0) }

  function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296 }
  function hashStr(t) { let h = 2166136261; for (const ch of t) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0 }
  function twDate(ms) { return new Date((ms == null ? Date.now() : ms) + 8 * 3600e3).toISOString().slice(0, 10) }

  const WHO = ['砂石車大哥', '工地師傅', '計程車司機', '夜班保全', '漁港阿伯', '貨運小哥', '廟口阿叔', '代駕先生', '早班清潔員'];
  const REG = ['阿忠', '黑狗兄', '阿土伯', '小黃', '肥龍', '阿娟姐', '鐵牛', '老蔡'];
  const SAY = ['趕時間喔', '今天輪大夜', '頭家快一點', '幫我包漂亮一點', '我只是幫朋友買', '醫生叫我戒，這是最後一包（第三次說）'];
  function mkOrder(r, hard) {
    const kind = r() < 0.72 ? 'leaf' : 'nut';
    const lime = kind === 'nut' ? 'none' : (r() < 0.55 ? 'red' : r() < 0.8 ? 'white' : 'none');
    const n = NS[Math.min(3, Math.floor(r() * (2 + hard * 2)))];
    return { kind, lime, n };
  }
  // 一晚的客人：越後面來越密、單越雜、熟客越多只講暗號
  function makeNight(seedStr) {
    const r = rng(hashStr('betel' + (seedStr || 'free')));
    const regs = REG.slice().sort(() => r() - 0.5).slice(0, 4).map(name => ({ name, o: mkOrder(r, 1), seen: false }));
    const out = []; let t = 1.5;
    while (t < GAME_SEC - 4) {
      const p = t / GAME_SEC;
      let c;
      if (p > 0.12 && r() < 0.2 + p * 0.35) {
        const g = regs[Math.floor(r() * regs.length)];
        c = { who: g.name, reg: g.name, ...g.o, code: g.seen };
        g.seen = true;
      } else c = { who: WHO[Math.floor(r() * WHO.length)], reg: null, ...mkOrder(r, p), code: false };
      c.at = Math.round(t * 10) / 10; c.patience = 30 + c.n * 1.5 - p * 6;
      c.say = SAY[Math.floor(r() * SAY.length)];
      out.push(c);
      t += 7.5 - p * 4 + r() * 2.5;
    }
    return out;
  }

  function newGame(day) {
    return { day, t: 0, busy: 0, cust: makeNight(day), ci: 0, line: [], boards: Array.from({ length: NB }, () => null),
      score: 0, served: 0, wrong: 0, gone: 0, codes: 0, pieces: 0, log: [] };
  }
  function say(S, m) { S.log.push(m) }
  // 推進時間：客人來、耐心掉、超時走人
  function tick(S, dt) {
    S.t += dt; S.busy = Math.max(0, S.busy - dt);
    while (S.ci < S.cust.length && S.cust[S.ci].at <= S.t) { const c = { ...S.cust[S.ci++], left: 0 }; c.left = c.patience; S.line.push(c) }
    const all = S.line.concat(S.boards.filter(Boolean).map(b => b.c));
    for (const c of all) c.left -= dt;
    S.line = S.line.filter(c => { if (c.left <= 0) { S.gone++; S.score -= 30; say(S, c.who + ' 等不下去走了 −30'); return false } return true });
    S.boards.forEach((b, i) => { if (b && b.c.left <= 0) { S.gone++; S.score -= 30; say(S, b.c.who + ' 等不下去走了 −30'); S.boards[i] = null } });
    return S.t >= GAME_SEC;
  }
  // 客人排到空的砧板
  function seat(S, li) {
    const i = S.boards.indexOf(null); if (i < 0 || !S.line[li]) return -1;
    S.boards[i] = { c: S.line.splice(li, 1)[0], n: 0, lime: null, wrap: false }; return i;
  }
  // 對選取的砧板做一步；回傳錯誤字串或 null
  function act(S, step, idx, n) {
    if (S.busy > 0) return '手還在忙';
    const bs = idx.map(i => S.boards[i]).filter(Boolean);
    if (!bs.length) return '先選砧板';
    if (step === 'take') { for (const b of bs) if (b.n) return '已經拿過料了'; bs.forEach(b => b.n = n) }
    else {
      for (const b of bs) if (!b.n) return '先拿檳榔';
      if (step === 'wrap') { for (const b of bs) if (b.wrap) return '已經包過了'; bs.forEach(b => b.wrap = true) }
      else { for (const b of bs) { if (b.wrap) return '包好了不能再抹灰'; if (b.lime) return '已經抹過灰了' } bs.forEach(b => b.lime = step) }
    }
    S.busy = cost(step, bs); return null;
  }
  function check(b) {
    const c = b.c, lime = b.lime || 'none', kind = b.wrap ? 'leaf' : 'nut';
    const bad = [];
    if (b.n !== c.n) bad.push(`要 ${c.n} 顆`);
    if (kind !== c.kind) bad.push(`要${KIND[c.kind]}`);
    if (lime !== c.lime) bad.push(`要${LIME[c.lime]}`);
    return bad;
  }
  function serve(S, i) {
    const b = S.boards[i]; if (!b) return null;
    if (S.busy > 0) return { err: '手還在忙' };
    if (!b.n) return { err: '還沒拿料' };
    const bad = check(b); S.boards[i] = null; S.busy = 0.4;
    if (bad.length) { S.wrong++; S.score -= 40; say(S, b.c.who + '：不對啦！' + bad.join('、') + ' −40'); return { ok: false, bad } }
    const tip = Math.round(30 * Math.max(0, b.c.left / b.c.patience));
    const pts = b.n * 15 + 30 + tip + (b.c.code ? 50 : 0);
    S.served++; S.pieces += b.n; if (b.c.code) S.codes++; S.score += pts;
    return { ok: true, pts };
  }
  function desc(o) { return `${KIND[o.kind]}${o.kind === 'leaf' ? '・' + LIME[o.lime] : ''}・${o.n} 顆` }
  const validScore = s => Number.isInteger(s) && s >= 0 && s <= 30000;
  const api = { GAME_SEC, NB, KIND, LIME, NS, COST, cost, rng, hashStr, twDate, makeNight, newGame, tick, seat, act, serve, check, desc, validScore };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BT = api;
})(this);
