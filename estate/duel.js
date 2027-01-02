/* 寶島地產王：玩家之間的挑戰。每天自己回合擲骰前可以找一個人玩一次。
 * 猜拳類比運氣，贏家從效果裡抽一個；社交類（請客、惡作劇）不比輸贏。規則在這裡，core.js 提供付錢等工具。 */
(function (root) {
  'use strict';
  const HAND_N = ['剪刀', '石頭', '布'], DIR = ['上', '下', '左', '右'], FIST = ['出 0 喊 0', '出 0 喊 5', '出 5 喊 5', '出 5 喊 10'];
  // 代號: 名稱、一句說明、選項
  const GAMES = {
    rps: ['剪刀石頭布', '贏了抽一個效果', HAND_N],
    look: ['黑白切', '先猜拳再比方向，指中為止，效果加倍', HAND_N],
    fist: ['台灣酒拳', '喊中兩人手指總數的贏', FIST],
    dice: ['骰子比大小', '各擲兩顆，點數大的贏', ['擲骰！']],
    treat: ['請喝珍奶', '花 500 請客，交個朋友拿點數', ['請了！']],
    prank: ['惡作劇', '對方猜中方向就抓包你', ['從左邊', '從右邊']]
  };
  // 被挑戰的人的選項（電腦或想太久＝隨機；請客是收下）
  const REPLY = { rps: HAND_N, look: HAND_N, fist: FIST, dice: ['換我擲！'], treat: ['收下', '不用了'], prank: ['提防左邊', '提防右邊'] };
  const money = n => Math.round(n).toLocaleString() + ' 元';
  // T＝core 給的工具：R 亂數、ri、pick、pay、possess、HAND
  function play(T, s, p, q, game, pick, reply) {
    const P = s.pl[p], Q = s.pl[q], G = GAMES[game]; if (!G || !Q || p === q || !Q.alive) return null;
    const ri = n => T.ri(s, n); pick = Math.max(0, Math.min(G[2].length - 1, pick | 0));
    const theirs = reply == null ? null : Math.max(0, Math.min(REPLY[game].length - 1, reply | 0));
    const out = (w, how, k = 1) => { if (w == null) return { text: `${how}，平手，沒事發生` }; const win = w ? p : q, lose = w ? q : p; return { win, text: `${how}，${s.pl[win].n}贏！${effect(T, s, win, lose, k)}` } };
    if (game === 'rps') { const o = theirs == null ? ri(3) : theirs, d = (pick - o + 3) % 3; return Object.assign(out(d === 0 ? null : d === 1, `${P.n}出${HAND_N[pick]}、${Q.n}出${HAND_N[o]}`), { show: { a: pick, b: o } }) }
    if (game === 'look') { const o = theirs == null ? ri(4) : theirs; const show = { a: pick, b: o }; if (o === pick) return Object.assign(out(true, `${Q.n}往${DIR[o]}轉，被${P.n}猜中`, 2), { show }); const a = Math.min(P.cash + P.bank, Math.round(300 * s.idx)); if (a) T.fee(s, p, q, a); return { show, win: q, text: `${Q.n}往${DIR[o]}轉，沒猜中，${P.n}賠 ${money(a)}` } }
    if (game === 'fist') { const mine = pick < 2 ? 0 : 5, call = [0, 5, 5, 10][pick], his = theirs == null ? ri(2) * 5 : theirs < 2 ? 0 : 5, c = theirs == null ? [his, his + 5][ri(2)] : [0, 5, 5, 10][theirs], sum = mine + his, how = `${P.n}喊${call}、${Q.n}喊${c}，兩人一共 ${sum}`; return Object.assign(out(call === sum && c !== sum ? true : c === sum && call !== sum ? false : null, how), { show: { a: mine, b: his, ca: call, cb: c } }) }
    if (game === 'dice') { const a = [1 + ri(6), 1 + ri(6)], b = [1 + ri(6), 1 + ri(6)], x = a[0] + a[1], y = b[0] + b[1]; return Object.assign(out(x === y ? null : x > y, `${P.n}擲 ${x} 點、${Q.n}擲 ${y} 點`), { show: { a, b } }) }
    if (game === 'treat') { const a = Math.round(500 * s.idx); if (theirs === 1) return { text: `${Q.n}婉拒了${P.n}的請客` }; if (P.cash < a) return { text: `${P.n}想請客但現金不夠，超尷尬` }; T.pay(s, p, q, a); P.pts += 30; Q.pts += 10; let extra = ''; if (T.R(s) < .3 && Q.items.length && P.items.length < T.HAND) { P.items.push(Q.items.splice(ri(Q.items.length), 1)[0]); extra = `，${Q.n}回送一張卡片` } return { win: p, text: `${P.n}請${Q.n}喝珍奶（${money(a)}），點數 +30${extra}` } }
    if ((theirs == null ? ri(2) : theirs) !== pick) return { win: p, text: `${P.n}惡作劇成功！${effect(T, s, p, q, 1)}` };
    const a = Math.min(P.cash + P.bank, Math.round(1500 * s.idx)); if (a) T.fee(s, p, q, a); return { win: q, text: `${P.n}惡作劇被${Q.n}抓包，賠 ${money(a)}` };
  }
  // 贏家抽一個效果
  function effect(T, s, w, l, k) {
    const W = s.pl[w], L = s.pl[l], list = [
      () => { const a = Math.min(L.cash + L.bank, Math.round(1500 * k * s.idx)); if (!a) return null; T.fee(s, l, w, a); return `拿走${L.n} ${money(a)}` },
      () => { if (!L.items.length || W.items.length >= T.HAND) return null; W.items.push(L.items.splice(T.ri(s, L.items.length), 1)[0]); return `抽走${L.n}一張卡片` },
      () => { if (L.skip) return null; L.skip = k; return `${L.n}嚇到腿軟，休息 ${k} 天` },
      () => { const a = W.pos; if (a === L.pos) return null; W.pos = L.pos; L.pos = a; s.ev.push({ k: 'warp' }); return `兩人位置大交換` },
      () => { W.pts += 30 * k; return `獲得點數 ${30 * k}` },
      () => { const g = W.god; if (!g || T.GODS[g][1]) return null; L.god = g; L.gd = W.gd; W.god = null; return `把${T.GODS[g][0]}甩給${L.n}` },
      () => { const g = L.god; if (!g || !T.GODS[g][1]) return null; W.god = g; W.gd = L.gd; L.god = null; return `搶走${L.n}的${T.GODS[g][0]}` }
    ];
    for (let n = 0; n < 20; n++) { const t = T.pick(s, list)(); if (t) return t }
    return '';
  }
  root.ESDuel = { GAMES, REPLY, HAND_N, DIR, effect, play };
})(typeof window === 'undefined' ? globalThis : window);
