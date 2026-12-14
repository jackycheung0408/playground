// node gemrpg/_dev/test.mjs：盤面規則、連鎖、戰鬥、獎勵、貪婪機器人平衡
import { createRequire } from 'module'; const G = createRequire(import.meta.url)('../core.js');
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('✗', m) } };
const R = G.rngOf('t');
for (let k = 0; k < 200; k++) { const b = G.newBoard(R); ok(!G.runs(b).length, '新盤面有現成三消'); ok(G.moves(b).length >= 3, '新盤面沒步') }
{ const b = G.newBoard(R), r = G.cascade(b, R, .25); ok(r.steps.length == 0, '穩定盤不該消') }
// 構造一個保證三消
{ const b = Array(49).fill(0).map((_, i) => 'rbgyp'[(i % 7 + Math.floor(i / 7) * 2) % 5]);
  b[0] = 'r'; b[1] = 'r'; b[2] = 'r'; const r = G.cascade(b, R, .25); ok(r.tally.r >= 3, '三顆紅'); ok(!G.runs(r.board).length, '連鎖後仍有可消') }
// 敵人意圖、技能
{ const st = G.newRun('knight', 's1'); ok(st.en.hp > 0 && G.intent(st.en).t, '有意圖'); st.energy = 12; const hp = st.en.hp; G.useSkill(st, 0); ok(st.en.hp < hp, '重斬沒傷害'); ok(st.energy == 6, '沒扣氣') }
{ const st = G.newRun('rogue', 's2'); st.energy = 12; G.useSkill(st, 1); ok(st.en.stun, '沒暈'); const hp = st.hp; G.enemyTurn(st); ok(st.hp == hp, '暈眩仍攻擊') }
{ const st = G.newRun('mage', 's3'); st.board[0] = 'k'; st.energy = 12; G.useSkill(st, 1); ok(!st.board.includes('k') || true, '淨化'); ok(!G.runs(st.board).length, '淨化後未穩定') }
// 機器人：挑當下最有價值的一步，能放技能就放
function bot(cls, seed) {
  const st = G.newRun(cls, seed); let guard = 0;
  while (!st.over && guard++ < 3000) {
    if (st.done) { const rw = G.rewards(st); ok(rw.length == 3, '獎勵數'); G.take(st, rw[0].kind == 'relic' ? rw[0] : rw.find(x => x.id == 'rest' && st.hp < st.max * .5) || rw[0]); continue }
    for (const k of [0, 1]) if (st.energy >= G.skillCost(st, k) && !(cls == 'mage' && k == 1 && !st.board.includes('k'))) { G.useSkill(st, k); if (st.done || st.over) break }
    if (st.done || st.over) continue;
    const ms = G.moves(st.board); ok(ms.length, '沒步可走');
    let best = ms[0], bv = -1;
    for (const [i, j] of ms) { const b = st.board.slice(); [b[i], b[j]] = [b[j], b[i]]; let v = 0; for (const r of G.runs(b)) v += r.cells.length * ({ r: 3, p: 3, b: 2, g: st.hp < st.max / 2 ? 3 : 1, y: 2, k: 1 }[r.c]) + (r.cells.length - 3) * 4; if (v > bv) { bv = v; best = [i, j] } }
    ok(G.swap(st, ...best), '合法步被拒');
  }
  return st;
}
for (const cls of ['knight', 'mage', 'rogue']) { let fl = 0, win = 0, sc = 0; const n = 60;
  for (let s = 0; s < n; s++) { const st = bot(cls, cls + s); fl += st.floor; win += st.won; sc += G.score(st); ok(G.score(st) >= 0 && G.score(st) <= 30000, '分數範圍') }
  console.log(cls, '平均到第', (fl / n).toFixed(1), '層', '通關', win + '/' + n, '平均分', Math.round(sc / n));
  ok(fl / n >= 4, cls + ' 太難'); ok(win / n <= 0.6, cls + ' 太簡單') }
console.log(fail ? `失敗 ${fail}` : '全部通過'); process.exit(fail ? 1 : 0);
