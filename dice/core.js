// 廟口十八仔：純邏輯（瀏覽器與 node 共用）。純遊戲幣，沒有任何真錢／儲值。
(function (root) {
  'use strict';
  function RNG(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }

  // 判點：4 顆骰。四顆一樣＝一色（最大）；剛好一對＋兩顆不同＝那兩顆相加；兩對＝大的那對相加；
  // 其他（三條、全不同）＝無點，要重擲。12 點叫「十八」，3 點叫「逼機」。
  function evalDice(d) {
    const c = {}; for (const v of d) c[v] = (c[v] || 0) + 1;
    const ks = Object.keys(c).map(Number), n = ks.map(k => c[k]).sort((a, b) => b - a).join('');
    if (n === '4') return { ok: true, pts: 0, rank: 100 + ks[0], name: '一色' + '一二三四五六'[ks[0] - 1] };
    if (n === '22') { const hi = Math.max(...ks), p = hi * 2; return { ok: true, pts: p, rank: p, name: ptsName(p) } }
    if (n === '211') { const p = ks.filter(k => c[k] === 1).reduce((a, b) => a + b, 0); return { ok: true, pts: p, rank: p, name: ptsName(p) } }
    return { ok: false, pts: 0, rank: 0, name: '無點' };
  }
  const ptsName = p => p === 12 ? '十八' : p === 3 ? '逼機' : p + ' 點';
  const MAX_TRIES = 3; // 三次都無點＝爆，算最小（rank 0）
  const roll4 = r => [0, 0, 0, 0].map(() => 1 + Math.floor(r() * 6));
  // 福氣骰：保證有點（第二顆跟第一顆同點，另兩顆跟它不同）
  function luckyRoll(r) { const a = 1 + Math.floor(r() * 6); let d; do { d = [a, a, 1 + Math.floor(r() * 6), 1 + Math.floor(r() * 6)] } while (!evalDice(d).ok); return d }

  // 攤主：bank＝攤上本錢（贏光就過關）、thr＝自己點數 ≥thr 才會正經加碼、bluff＝虛張聲勢加碼機率
  const NPCS = [
    { id: 'sausage', name: '香腸伯', em: '👴', bank: 120, thr: 99, bluff: 0, say: '老實人，從不加碼。', tip: '他不加碼，安心練手感。' },
    { id: 'betel', name: '檳榔嫂', em: '👩', bank: 160, thr: 7, bluff: .35, say: '嗓門大，愛加碼嚇人。', tip: '加碼一半是唬你的。' },
    { id: 'teller', name: '算命仙', em: '🧙', bank: 220, thr: 9, bluff: 0, say: '算準了才出手。', tip: '他加碼＝真的大，該棄就棄。' },
    { id: 'kid', name: '夾娃娃阿弟', em: '🧢', bank: 280, thr: 8, bluff: .55, say: '年輕氣盛，常常亂喊。', tip: '加碼多半在唬，敢跟就賺。' },
    { id: 'keeper', name: '廟公', em: '🧓', bank: 300, thr: 8, bluff: .2, say: '同點不算你贏。', tip: '別攤同點算你贏，他這攤同點算和局。', tiePush: true },
    { id: 'granny', name: '骰王阿嬤', em: '👵', bank: 330, thr: 8, bluff: .3, say: '點數太小會偷偷重擲一次。', tip: '4 點以下她會重擲，小點很難贏她。', reroll: 5 }
  ];
  const ITEMS = {
    reroll: { name: '重擲符', em: '📜', price: 60, desc: '擲完不滿意，整組重擲一次。' },
    mirror: { name: '照妖鏡', em: '🪞', price: 80, desc: '偷看攤主碗裡的點數。' },
    lucky: { name: '福氣骰', em: '🍀', price: 100, desc: '下一擲保證有點，不會無點。' }
  };
  const START = 500, MIN_BET = 10, CLEAR_BONUS = 150;

  // 一局狀態機。app 與測試都照這個順序呼叫：
  // newRun → newRound(bet) → [npc 已擲、蓋碗] → npcRaise? → callRaise(true/false) → playerThrow(out) … → (useReroll) → settle()
  function newRun(seed) {
    return { seed, rn: RNG(seed), rp: RNG(seed ^ 0x9e3779b9), coins: START, stall: 0, bank: NPCS[0].bank, items: { reroll: 1, mirror: 1, lucky: 0 }, round: null, log: [], over: false, won: false, rounds: 0 };
  }
  const npc = run => NPCS[run.stall];
  const maxBet = run => Math.max(0, Math.min(run.coins, run.bank));
  function npcRoll(run) {
    const N = npc(run); let d, e, t = 0;
    do { d = roll4(run.rn); e = evalDice(d); t++ } while (!e.ok && t < MAX_TRIES);
    if (N.reroll && e.ok && e.rank < N.reroll) { const d2 = roll4(run.rn), e2 = evalDice(d2); if (e2.ok && e2.rank > e.rank) { d = d2; e = e2 } }
    return { d, e };
  }
  function newRound(run, bet) {
    bet = Math.min(Math.max(MIN_BET, Math.floor(bet)), maxBet(run));
    const N = npc(run), nr = npcRoll(run);
    const strong = nr.e.rank >= N.thr, raise = N.thr < 99 && (strong || run.rn() < N.bluff) && bet * 2 <= maxBet(run);
    run.round = { bet, npc: nr, raise, tries: 0, player: null, rerolled: false, lucky: false, peek: false, folded: false, done: false };
    run.rounds++;
    return run.round;
  }
  function callRaise(run, yes) { const R = run.round; if (!R.raise) return; if (yes) R.bet *= 2; else { R.folded = true } }
  function usePeek(run) { if (run.items.mirror > 0 && !run.round.peek) { run.items.mirror--; run.round.peek = true; return run.round.npc.e } return null }
  function useLucky(run) { if (run.items.lucky > 0 && !run.round.lucky) { run.items.lucky--; run.round.lucky = true; return true } return false }
  // 玩家擲一次。out＝骰子飛出碗（這擲算無點）。回傳 {d,e,final}
  function playerThrow(run, out) {
    const R = run.round; R.tries++;
    let d = R.lucky && !R.usedLucky ? (R.usedLucky = true, luckyRoll(run.rp)) : roll4(run.rp), e = evalDice(d);
    if (out) e = { ok: false, pts: 0, rank: 0, name: '出碗', out: true };
    const final = e.ok || R.tries >= MAX_TRIES;
    if (final) R.player = { d, e: e.ok ? e : { ok: false, pts: 0, rank: 0, name: e.out ? '出碗' : '爆了', bust: true } };
    return { d, e, final };
  }
  function canReroll(run) { const R = run.round; return R.player && !R.rerolled && run.items.reroll > 0 }
  function useReroll(run) { const R = run.round; if (!canReroll(run)) return false; run.items.reroll--; R.rerolled = true; R.player = null; R.tries = 0; return true }
  // 結算：回傳 {res:'win'|'lose'|'tie'|'fold', delta}
  function settle(run) {
    const R = run.round, N = npc(run); let res, delta;
    if (R.folded) { res = 'fold'; delta = -R.bet }
    else {
      const a = R.player.e.rank, b = R.npc.e.rank;
      res = a > b ? 'win' : a < b ? 'lose' : (a === 0 ? 'lose' : N.tiePush ? 'tie' : 'win');
      delta = res === 'win' ? R.bet : res === 'lose' ? -R.bet : 0;
    }
    run.coins += delta; run.bank -= delta; R.done = true; R.res = res; R.delta = delta;
    let cleared = false;
    if (run.bank <= 0) { cleared = true; run.coins += CLEAR_BONUS; run.stall++; if (run.stall >= NPCS.length) { run.over = run.won = true } else run.bank = NPCS[run.stall].bank }
    if (!run.over && run.coins < MIN_BET) run.over = true;
    return { res, delta, cleared };
  }
  function buy(run, k) { const it = ITEMS[k]; if (!it || run.coins - it.price < MIN_BET || run.items[k] >= 3) return false; run.coins -= it.price; run.items[k]++; return true }
  const score = run => Math.max(0, Math.min(MAX_SCORE, run.coins + run.stall * CLEAR_BONUS));
  const MAX_SCORE = 5000;
  const validScore = s => Number.isInteger(s) && s >= 0 && s <= MAX_SCORE;
  const twDate = (d = new Date()) => new Date(d.getTime() + 8 * 3600e3).toISOString().slice(0, 10);
  const dailySeed = date => hash('dice:' + date);

  const api = { RNG, evalDice, roll4, luckyRoll, NPCS, ITEMS, START, MIN_BET, MAX_TRIES, newRun, npc, maxBet, newRound, callRaise, usePeek, useLucky, playerThrow, canReroll, useReroll, settle, buy, score, MAX_SCORE, validScore, twDate, dailySeed };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DC = api;
})(this);
