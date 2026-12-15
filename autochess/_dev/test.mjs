// node autochess/_dev/test.mjs：規則＋機器人打整局
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const T = createRequire(import.meta.url)('../core.js');
const dir = fileURLToPath(new URL('..', import.meta.url));
for (const f of ['app.js', 'sw.js', 'core.js']) execFileSync(process.execPath, ['--check', dir + f]);

// 內容量：至少 15 角色、4–6 羈絆，每個羈絆至少 4 隻（湊得到第二階）
assert.ok(Object.keys(T.U).length >= 15);
const nt = Object.keys(T.TR).length; assert.ok(nt >= 4 && nt <= 6);
for (const k in T.TR) assert.ok(Object.values(T.U).filter(u => u.o === k || u.cl === k).length >= 4, k);
for (const id in T.U) for (const s of [1, 2, 3]) assert.ok(!/undefined|NaN/.test(T.skDesc(id, s)), id);
for (let c = 1; c <= 5; c++) assert.ok(T.BY[c].length >= 2, 'cost ' + c);
for (let l = 1; l <= 9; l++) assert.equal(T.ODDS[l].reduce((a, b) => a + b), 100);

// 合成：三隻一星→二星，三隻二星→三星
{ const r = T.newRun('m'); r.gold = 999; r.shop = ['chick', 'chick', 'chick', 'lion', 'lion'];
  T.buy(r, 0); T.buy(r, 1); T.buy(r, 2);
  const all = [...r.bench, ...r.board].filter(Boolean); assert.equal(all.length, 1); assert.equal(all[0].star, 2);
  for (let k = 0; k < 6; k++) { r.shop = ['chick']; T.buy(r, 0) }
  assert.ok([...r.bench, ...r.board].some(x => x && x.id === 'chick' && x.star === 3), '三星') }
// 板凳滿也能買到合成那隻
{ const r = T.newRun('f'); r.gold = 999; r.bench = r.bench.map((_, i) => ({ id: i < 2 ? 'fire' : 'haw', star: 1, u: 100 + i })); r.bench[5] = r.bench[6] = r.bench[7] = { id: 'drum', star: 2, u: 1 };
  r.bench[5] = { id: 'ice', star: 1, u: 201 }; r.bench[6] = { id: 'tofu', star: 1, u: 202 }; r.bench[7] = { id: 'ball', star: 1, u: 203 };
  r.shop = ['lion', 'fire']; assert.equal(T.buy(r, 0), false); assert.equal(T.buy(r, 1), true); assert.ok(r.bench.some(x => x && x.id === 'fire' && x.star === 2)) }
// 人口上限、經驗、利息
{ const r = T.newRun('p'); r.gold = 50; r.shop = ['chick', 'lion', 'fire', 'haw', 'ball']; for (let i = 0; i < 5; i++) T.buy(r, i);
  assert.ok(T.move(r, 'bench', 0, 'board', 2)); assert.equal(T.move(r, 'bench', 1, 'board', 3), false, '人口 1');
  assert.ok(T.buyXp(r)); assert.ok(r.lvl >= 2); assert.ok(T.move(r, 'bench', 1, 'board', 3));
  const g = r.gold; const b = T.battle(r); T.simulate(b); T.finish(r, b); assert.ok(r.gold >= g + 5 + Math.min(5, Math.floor(g / 10)) - 0) }
// 確定性
{ const a = T.newRun('same'), b = T.newRun('same'); assert.deepEqual(a.shop, b.shop); assert.deepEqual(T.aiBoard('x', 7), T.aiBoard('x', 7)) }
// AI 隨回合變強
{ const pw = rd => { let s = 0; for (let k = 0; k < 30; k++) { const a = T.aiBoard('s' + k, rd); s += a.board.filter(Boolean).reduce((t, x) => t + T.U[x.id].c * Math.pow(3, x.star - 1), 0) * a.mult } return s };
  let prev = 0; for (const rd of [1, 5, 10, 15, 20, 30]) { const p = pw(rd); assert.ok(p > prev, 'AI round ' + rd); prev = p } }

// 機器人：買同羈絆、湊三、存利息、升級
function bot(seed, smart) {
  const r = T.newRun(seed); let g = 0;
  while (!r.over && g++ < 300) {
    const want = T.traits([...r.board, ...r.bench]).cnt;
    for (let pass = 0; pass < 3; pass++) {
      // 想買：已有的、或羈絆合的
      r.shop.forEach((id, i) => { if (!id) return; const u = T.U[id]; const have = [...r.board, ...r.bench].some(x => x && x.id === id);
        const keep = smart ? 10 : 0; if (r.gold - u.c < Math.min(keep, 50) && !have && r.round > 3) return;
        if (have || (want[u.o] || 0) + (want[u.cl] || 0) >= 1 || T.onBoard(r) + r.bench.filter(Boolean).length < T.pop(r) + 1) T.buy(r, i) });
      if (smart && r.gold >= 14 && r.lvl < 9 && (r.round > 2)) T.buyXp(r);
      if (r.gold >= 52 && smart) T.refresh(r);
    }
    // 換上強的：板凳比棋盤最弱的強就換
    T.autofill(r);
    for (let k = 0; k < 8; k++) { const bi = r.bench.findIndex(x => x); if (bi < 0) break; const v = x => T.U[x.id].c * Math.pow(3, x.star - 1);
      const wi = r.board.reduce((b, x, i) => x && (b < 0 || v(x) < v(r.board[b])) ? i : b, -1); if (wi >= 0 && v(r.bench[bi]) > v(r.board[wi])) T.move(r, 'bench', bi, 'board', wi); else break }
    // 板凳滿就賣最便宜
    while (r.bench.filter(Boolean).length > 6) { const i = r.bench.reduce((b, x, i) => x && (b < 0 || T.U[x.id].c < T.U[r.bench[b].id].c) ? i : b, -1); T.sell(r, 'bench', i) }
    const b = T.battle(r); T.simulate(b); assert.ok(b.t <= 900); T.finish(r, b);
    assert.ok(r.gold >= 0 && r.hp >= 0 && T.onBoard(r) <= T.pop(r));
    const c = JSON.parse(JSON.stringify(r)); assert.deepEqual(c, r);
  }
  assert.ok(r.over, '無盡也要結束 ' + seed);
  return r;
}
const st = {};
for (const smart of [false, true]) { let s = 0, mx = 0, mn = 1e9; const N = 40; for (let k = 0; k < N; k++) { const r = bot((smart ? 'S' : 'D') + k, smart); const rd = Math.floor(T.score(r) / 100); s += rd; mx = Math.max(mx, rd); mn = Math.min(mn, rd); assert.ok(T.score(r) <= 99999) }
  st[smart ? 'smart' : 'dumb'] = { avg: +(s / N).toFixed(1), min: mn, max: mx } }
console.log('機器人撐到回合', JSON.stringify(st));
assert.ok(st.smart.avg > st.dumb.avg, '會經營的要撐比較久');
assert.ok(st.smart.avg >= 12, '太難');
assert.ok(st.smart.max < 80, '太簡單');
console.log('autochess ok');
