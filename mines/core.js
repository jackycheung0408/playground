/* 踩地雷：規則（不碰畫面）。node 與瀏覽器共用，掛在 globalThis.MW。
 * 格子狀態 st：0 未翻、1 已翻、2 旗子、3 問號。mine[i]=1 是雷，cnt[i]＝周圍雷數。 */
(function () {
  'use strict';
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
  // 原作三級（Windows 3.1～XP）
  const LV = { b: { w: 9, h: 9, n: 10, name: '初級' }, i: { w: 16, h: 16, n: 40, name: '中級' }, e: { w: 30, h: 16, n: 99, name: '高級' } };
  function make(w, h, n, seed, zero) { const N = w * h; return { zero: !!zero, w, h, n: Math.min(n, N - 1), mine: new Uint8Array(N), st: new Uint8Array(N), cnt: new Uint8Array(N), opened: 0, flags: 0, state: 'ready', boom: -1, t: 0, seed: seed >>> 0 } }
  function nb(b, i) { const x = i % b.w, y = (i / b.w) | 0, r = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < b.w && Y < b.h) r.push(Y * b.w + X) } return r }
  // 第一下才埋雷：點的那格一定不是雷（原作也保證第一下安全）；zero＝連周圍 8 格都沒雷（自由模式用，第一下一定展開一片）
  function plant(b, first) { const R = rng(b.seed || 1), N = b.w * b.h, ids = []; const ban = b.zero ? [first, ...nb(b, first)] : [first]; for (let i = 0; i < N; i++) if (!ban.includes(i)) ids.push(i); for (let k = 0; k < b.n; k++) { const j = k + Math.floor(R() * (ids.length - k));[ids[k], ids[j]] = [ids[j], ids[k]]; b.mine[ids[k]] = 1 } for (let i = 0; i < N; i++) { let c = 0; for (const j of nb(b, i)) c += b.mine[j]; b.cnt[i] = c } b.state = 'play' }
  function lose(b, i) { b.state = 'lose'; b.boom = i }
  function winCheck(b) { if (b.state === 'play' && b.opened === b.w * b.h - b.n) { b.state = 'win'; for (let i = 0; i < b.st.length; i++) if (b.mine[i] && b.st[i] !== 2) { b.st[i] = 2; b.flags++ } } }
  // 翻開一格；空白（0）會一路展開。回傳翻開幾格，踩雷回傳 -1
  function open(b, i) {
    if (b.state === 'ready') plant(b, i); if (b.state !== 'play' || b.st[i] === 1 || b.st[i] === 2) return 0;
    if (b.mine[i]) { b.st[i] = 1; lose(b, i); return -1 }
    let k = 0; const q = [i]; if (b.st[i] === 3) b.st[i] = 0;
    while (q.length) { const c = q.pop(); if (b.st[c] === 1 || b.st[c] === 2) continue; b.st[c] = 1; b.opened++; k++; if (!b.cnt[c]) for (const j of nb(b, c)) if (b.st[j] !== 1 && b.st[j] !== 2) q.push(j) }
    winCheck(b); return k
  }
  // 右鍵：未翻 → 旗 → 問號 → 未翻（q=false 時只在旗子和空白之間切）
  function mark(b, i, q = true) { if (b.state !== 'play' && b.state !== 'ready') return; const s = b.st[i]; if (s === 1) return; if (s === 0) { b.st[i] = 2; b.flags++ } else if (s === 2) { b.flags--; b.st[i] = q ? 3 : 0 } else b.st[i] = 0 }
  // 左右鍵同時（或點數字）：周圍旗數等於數字就翻開其餘
  function chord(b, i) { if (b.state !== 'play' || b.st[i] !== 1 || !b.cnt[i]) return 0; const ns = nb(b, i); if (ns.filter(j => b.st[j] === 2).length !== b.cnt[i]) return 0; let k = 0; for (const j of ns) { if (b.st[j] === 0 || b.st[j] === 3) { const r = open(b, j); if (r < 0) return -1; k += r } } return k }
  // 計時：第一下後開始，原作顯示上限 999
  function tick(b, dt) { if (b.state === 'play') b.t = Math.min(999.9, b.t + dt) }
  const shown = b => b.state === 'ready' ? 0 : Math.min(999, Math.floor(b.t) + 1);
  // 自由模式：一盤接一盤，盤面、密度慢慢變大
  function stage(k) { const w = Math.min(30, 8 + 2 * k), h = Math.min(16, 8 + k), d = Math.min(.17, .1 + .007 * k); return { w, h, n: Math.round(w * h * d) } }
  // 這盤的分：雷數×10，乘上速度倍率（標準時間＝每個安全格 0.4 秒，越快最多 ×3）
  function boardScore(b) { const par = (b.w * b.h - b.n) * .4, m = Math.max(1, Math.min(3, par / Math.max(1, b.t))); return Math.round(b.n * 10 * m) }
  // 機器人：基本推理（數字＝未翻數→全是雷；數字＝旗數→其餘安全），推不出來就猜機率最低的
  function botMove(b, R) {
    if (b.state === 'ready') return { a: 'open', i: ((b.h >> 1) * b.w + (b.w >> 1)) };
    for (let i = 0; i < b.st.length; i++) { if (b.st[i] !== 1 || !b.cnt[i]) continue; const ns = nb(b, i), hid = ns.filter(j => b.st[j] === 0 || b.st[j] === 3), fl = ns.filter(j => b.st[j] === 2).length; if (!hid.length) continue; if (fl === b.cnt[i]) return { a: 'chord', i }; if (fl + hid.length === b.cnt[i]) return { a: 'flag', i: hid[0] } }
    // 兩格比較（子集合規則）
    for (let i = 0; i < b.st.length; i++) { if (b.st[i] !== 1 || !b.cnt[i]) continue; const A = nb(b, i), ha = A.filter(j => b.st[j] === 0), ra = b.cnt[i] - A.filter(j => b.st[j] === 2).length; if (!ha.length) continue;
      for (const k of A.flatMap(j => nb(b, j))) { if (k === i || b.st[k] !== 1 || !b.cnt[k]) continue; const B = nb(b, k), hb = B.filter(j => b.st[j] === 0), rb = b.cnt[k] - B.filter(j => b.st[j] === 2).length; if (!ha.every(j => hb.includes(j)) || hb.length === ha.length) continue; const rest = hb.filter(j => !ha.includes(j)); if (rb === ra) return { a: 'open', i: rest[0] }; if (rb - ra === rest.length) return { a: 'flag', i: rest[0] } } }
    let best = -1, bp = 2; const left = b.n - b.flags, hidAll = []; for (let i = 0; i < b.st.length; i++) if (b.st[i] === 0) hidAll.push(i); const base = left / Math.max(1, hidAll.length);
    for (const i of hidAll) { let p = base; for (const j of nb(b, i)) if (b.st[j] === 1 && b.cnt[j]) { const ns = nb(b, j); p = Math.max(p, (b.cnt[j] - ns.filter(x => b.st[x] === 2).length) / ns.filter(x => b.st[x] === 0).length) } p += R() * 1e-3; if (p < bp) { bp = p; best = i } }
    return { a: 'open', i: best }
  }
  function botStep(b, R) { const m = botMove(b, R); if (m.a === 'open') return open(b, m.i); if (m.a === 'chord') return chord(b, m.i); mark(b, m.i, false); return 0 }
  globalThis.MW = { LV, rng, make, nb, open, mark, chord, tick, shown, stage, boardScore, botMove, botStep };
})();
