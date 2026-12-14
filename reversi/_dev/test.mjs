// node reversi/_dev/test.mjs（約 30 秒，含 AI 對戰）
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const R = createRequire(import.meta.url)('../core.js');
const dir = fileURLToPath(new URL('..', import.meta.url));
for (const f of ['app.js', 'worker.js', 'sw.js']) execFileSync(process.execPath, ['--check', dir + f]);

// 規則：perft（標準值 4,12,56,244,1396,8200,55092）
function perft(b, c, d, passed) { if (!d) return 1; const ms = R.legal(b, c); if (!ms.length) { if (passed) return 1; return perft(b, 3 - c, d - 1, true) } let n = 0; for (const m of ms) n += perft(R.play(b, m, c).b, 3 - c, d - 1, false); return n }
assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map(d => perft(R.initial(), 1, d)), [4, 12, 56, 244, 1396, 8200, 55092], 'perft');
// 翻面：多方向一起翻
{ const b = new Array(64).fill(0); b[0] = 1; b[9] = 2; b[2] = 1; b[10] = 2; b[20] = 1; b[19] = 2; b[27] = 1 // 18 下黑：左上、上、右、下右…
  const f = R.flipsOf(b, 18, 1).sort((a, c) => a - c); assert.deepEqual(f, [9, 10, 19], '多方向翻面'); assert.equal(R.play(b, 18, 1).b[9], 1) }
assert.equal(R.play(R.initial(), 0, 1), null, '不能下在夾不到的地方');
// 跳過與終局
{ const b = new Array(64).fill(1); b[63] = 0; b[62] = 2; // 白沒步、黑有步？黑下 63 夾不到（左邊白、再左黑）→ 黑可下
  assert.deepEqual(R.legal(b, 1), [63]); assert.deepEqual(R.legal(b, 2), []); assert.equal(R.nextSide(b, 2), 1, '白沒步換黑') }
{ const b = new Array(64).fill(0); b[0] = 1; b[1] = 1; b[63] = 2; assert.equal(R.nextSide(b, 1), 0, '雙方都沒步＝終局'); assert.equal(R.finalDiff(b, 1), 1 + 61, '空格歸贏家') }

// 殘局完全解 vs 暴力 minimax
function brute(b, c, passed) {
  const ms = R.legal(b, c);
  if (!ms.length) { if (passed || !R.legal(b, 3 - c).length) return R.finalDiff(b, c); return -brute(b, 3 - c, true) }
  let best = -99; for (const m of ms) best = Math.max(best, -brute(R.play(b, m, c).b, 3 - c, false)); return best;
}
const rng0 = R.mkRng(3);
for (let g = 0; g < 12; g++) {
  let b = R.initial(), c = 1, E = 6 + (g % 4);
  while (R.count(b).e > E) { const ms = R.legal(b, c); if (!ms.length) { c = 3 - c; if (!R.legal(b, c).length) break; continue } b = R.play(b, ms[Math.floor(rng0() * ms.length)], c).b; c = 3 - c }
  if (!R.legal(b, c).length) continue;
  assert.equal(R.solveVal(b, c), brute(b, c, false), '殘局解 #' + g);
  const all = R.solveAll(b, c); assert.equal(all[0].v, brute(b, c, false));
}

// AI：有角可拿的局面也要回合法步
{ let b = R.initial(), c = 1; const rng = R.mkRng(17); let found = 0;
  for (let g = 0; g < 400 && found < 5; g++) {
    const ms = R.legal(b, c); if (!ms.length) { c = 3 - c; if (!R.legal(b, c).length) { b = R.initial(); c = 1 } continue }
    const corners = ms.filter(s => [0, 7, 56, 63].includes(s));
    if (corners.length && R.count(b).e > 20) { for (const lv of [2, 3]) { const r = R.think(b, c, { level: lv, time: 200 }); assert.ok(R.flipsOf(b, r.move, c).length, '合法步'); if (lv == 3) found++ } }
    b = R.play(b, ms[Math.floor(rng() * ms.length)], c).b; c = 3 - c;
  }
}
// 大師在 14 空內要完全讀，且一手時間合理
{ const rng = R.mkRng(9); let b = R.initial(), c = 1;
  while (R.count(b).e > 14) { const ms = R.legal(b, c); if (!ms.length) { c = 3 - c; continue } b = R.play(b, ms[Math.floor(rng() * ms.length)], c).b; c = 3 - c }
  if (!R.legal(b, c).length) c = 3 - c;
  const t = Date.now(), r = R.think(b, c, { level: 3 }); console.log('大師 14 空', r.info, Date.now() - t, 'ms');
  assert.ok(r.exact != null, '大師 14 空完全讀'); assert.equal(r.exact, R.solveVal(b, c)); assert.ok(Date.now() - t < 3000) }
{ let b = R.initial(), c = 1; const rng = R.mkRng(4); for (let i = 0; i < 16; i++) { const ms = R.legal(b, c); b = R.play(b, ms[Math.floor(rng() * ms.length)], c).b; c = 3 - c }
  const t = Date.now(), r = R.think(b, c, { level: 3 }); const dt = Date.now() - t; console.log('大師中盤', r.info, dt, 'ms'); assert.ok(dt < 2200 && r.depth >= 6, '大師中盤夠深') }

// 每日殘局：固定、有解、條件成立
for (const d of ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2027-01-01', '2027-02-10']) {
  const p = R.genDaily(d), q = R.genDaily(d); assert.ok(p, '出得了題 ' + d); assert.deepEqual(p, q, '同一天同一題');
  assert.equal(R.count(p.b).e, p.empties); assert.ok(R.legal(p.b, p.side).length >= 3);
  const all = R.solveAll(p.b, p.side);
  assert.equal(all[0].v, p.best); assert.ok(p.best > 0);
  if (p.type == 'win') { const w = all.filter(x => x.v > 0).map(x => x.s); assert.deepEqual(w, p.ans); assert.ok(w.length <= 2) }
  else { assert.ok(all[1].v < p.best, '最佳解唯一'); assert.deepEqual(p.ans, [all[0].s]) }
  // 照答案下、對手用 puzzleReply，最後要達到 best
  let b = p.b, c = p.side, mine = 0;
  while (c) { const s = c == p.side ? R.solveAll(b, c)[0].s : R.puzzleReply(b, c); if (c == p.side) mine++; const r = R.play(b, s, c); b = r.b; c = R.nextSide(b, c) }
  assert.equal(R.finalDiff(b, p.side), p.best, '照最佳下會得到 best'); assert.equal(mine, p.n, 'N 手');
  console.log(d, p.type, '空', p.empties, '最佳', p.best, 'N', p.n);
}

// 對戰：普通 > 簡單、困難 > 普通、大師 ≥ 困難
const rng = R.mkRng(11);
function match(A, B, aColor) {
  let b = R.initial(), c = 1;
  for (let i = 0; i < 4; i++) { const ms = R.legal(b, c); b = R.play(b, ms[Math.floor(rng() * ms.length)], c).b; c = 3 - c }
  while (c) { const r = R.think(b, c, Object.assign({ rng }, c == aColor ? A : B)); assert.ok(R.flipsOf(b, r.move, c).length, '合法步'); b = R.play(b, r.move, c).b; c = R.nextSide(b, c) }
  return R.finalDiff(b, aColor);
}
const res = {};
for (const [k, A, B, n] of [['1v0', { level: 1 }, { level: 0 }, 6], ['2v1', { level: 2, time: 120 }, { level: 1 }, 6], ['3v2', { level: 3, time: 250 }, { level: 2, time: 120 }, 6]]) {
  let w = 0; for (let g = 0; g < n; g++) w += match(A, B, g % 2 ? 2 : 1) > 0; res[k] = w;
}
console.log('對戰（6 盤）', res);
assert.ok(res['1v0'] >= 5, '普通要贏簡單'); assert.ok(res['2v1'] >= 5, '困難要贏普通'); assert.ok(res['3v2'] >= 3, '大師不輸困難');
console.log('reversi ok');
