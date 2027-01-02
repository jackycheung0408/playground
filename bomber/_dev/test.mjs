// node bomber/_dev/test.mjs：地圖、爆風（木箱擋、穿箱、連鎖）、道具、踢彈、鍋蓋盾、縮圈、AI 強度
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
const BM = createRequire(import.meta.url)('../core.js');
const { W, H, U, E, WALL, BRICK, idx, mid } = BM;

// 空白場地（只有柱子），自訂玩家位置
function blank(n = 2) {
  const S = BM.newRound({ seed: 1, n });
  for (let i = 0; i < W * H; i++) { if (S.g[i] === BRICK) S.g[i] = E; S.item[i] = 0 }
  return S;
}
const put = (p, x, y) => { p.x = mid(x); p.y = mid(y) };
const run = (S, n, inp) => { for (let k = 0; k < n && !S.over; k++) BM.step(S, inp ? inp(S) : []) };

// 地圖：出生點附近空、柱子在 (奇,奇)、木箱夠多
for (let s = 1; s <= 30; s++) {
  const S = BM.newRound({ seed: s, n: 4 });
  for (const [x, y] of BM.SPAWN) {
    for (const [dx, dy] of [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]]) assert.equal(S.g[idx(x ? x - dx : dx, y ? y - dy : dy)], E, '出生點要空');
  }
  assert.equal(S.g[idx(1, 1)], WALL); assert.equal(S.g[idx(9, 11)], WALL);
  const bricks = [...S.g].filter(v => v === BRICK).length;
  assert(bricks > 50 && bricks < 90, '木箱數 ' + bricks);
  for (let i = 0; i < W * H; i++) if (S.item[i]) assert.equal(S.g[i], BRICK, '道具藏在木箱裡');
}
// 同一個 seed 同一張圖
assert.deepEqual(BM.newRound({ seed: 9 }).g, BM.newRound({ seed: 9 }).g);

// 走路：不能穿柱子；轉角輔助
{
  const S = blank(); const p = S.players[0]; put(p, 0, 0);
  run(S, 60, () => [{ d: 3 }]); assert.equal(BM.cellOf(p.y), 3, '往下走 3 格');
  put(S.players[1], 10, 12);
  const S2 = blank(); const q = S2.players[0]; put(q, 0, 0);
  run(S2, 60, () => [{ d: 2 }]); assert.equal(BM.cellOf(q.y), 0); assert(q.x > mid(2));
  // 在 (2,0) 偏上一點往下：會被拉回格子中線
  const S3 = blank(); const r = S3.players[0]; r.x = mid(2) + 30; r.y = mid(0);
  run(S3, 40, () => [{ d: 3 }]); assert.equal(r.x, mid(2), '往下走時對齊欄'); assert(BM.cellOf(r.y) >= 1);
  // 往下撞柱子 (1,1)：位置偏右時滑進 (2,*)
  const S4 = blank(); const t = S4.players[0]; t.x = mid(1) + 40; t.y = mid(0);
  run(S4, 30, () => [{ d: 3 }]); assert(BM.cellOf(t.y) >= 1 && BM.cellOf(t.x) === 2, '轉角輔助');
}

// 爆風：十字、柱子擋、木箱擋（而且炸掉）、穿箱可以穿
{
  const S = blank(); const p = S.players[0]; put(p, 0, 0); put(S.players[1], 10, 12);
  S.g[idx(4, 0)] = BRICK; S.g[idx(5, 0)] = BRICK; p.pow = 6;
  BM.placeBomb(S, p); assert.equal(S.bombs.length, 1);
  assert(!BM.placeBomb(S, p), '只能放 1 顆');
  run(S, 20, () => [{ d: 3 }]); // 往下躲
  run(S, 20, () => [{ d: 3 }]);
  run(S, BM.FUSE, () => [{}]);
  assert.equal(S.bombs.length, 0);
  assert.equal(S.g[idx(4, 0)], E, '第一個木箱炸掉'); assert.equal(S.g[idx(5, 0)], BRICK, '第二個擋住');
  const cells = BM.blastCells(S, 2, 2, 3, false);
  assert(!cells.includes(idx(1, 2)) || S.g[idx(1, 2)] === E);
  assert(BM.blastCells(S, 0, 1, 5, false).every(i => S.g[i] !== WALL), '柱子不會被燒');
  const S2 = blank(); S2.g[idx(0, 2)] = BRICK; S2.g[idx(0, 4)] = BRICK;
  assert.deepEqual(BM.blastCells(S2, 0, 0, 5, true).filter(i => i % W === 0).length, 6, '穿箱一路穿到底');
  assert.equal(BM.blastCells(S2, 0, 0, 5, false).filter(i => i % W === 0).length, 3);
}

// 被炸死、連鎖、殺手記錄
{
  const S = blank(); const [a, b] = S.players; put(a, 0, 0); put(b, 4, 0);
  a.max = 2; BM.placeBomb(S, a);
  put(a, 2, 0); BM.placeBomb(S, a); put(a, 0, 4);
  run(S, 1, () => []);
  S.bombs[0].t = 2; // 第一顆先爆，第二顆連鎖
  run(S, 3, () => []);
  assert.equal(S.bombs.length, 0, '連鎖');
  assert(!b.alive, '在 (4,0) 被第二顆炸到'); assert.equal(b.killer, 0);
  assert(a.alive);
  run(S, 100, () => []);
  assert(S.over); assert.equal(S.winner, 0);
}

// 鍋蓋盾擋一次
{
  const S = blank(); const [a, b] = S.players; put(a, 0, 0); put(b, 2, 0); b.shield = true;
  BM.placeBomb(S, a); put(a, 0, 4);
  run(S, BM.FUSE + 2, () => []);
  assert(b.alive && !b.shield && b.inv > 0, '盾擋掉');
}

// 道具
{
  const S = blank(); const p = S.players[0]; put(p, 0, 0); put(S.players[1], 10, 12);
  S.item[idx(0, 1)] = 1; S.item[idx(0, 2)] = 2; S.item[idx(0, 3)] = 3; S.item[idx(0, 4)] = 4; S.item[idx(0, 5)] = 5; S.item[idx(0, 6)] = 6;
  run(S, 120, () => [{ d: 3 }]);
  assert.deepEqual([p.pow, p.max, p.spd, p.kick, p.pierce, p.shield], [3, 2, 1, true, true, true]);
  // 爆風會燒掉露在外面的道具，不會燒掉剛炸出來的
  const S2 = blank(); put(S2.players[0], 0, 0); put(S2.players[1], 10, 12);
  S2.item[idx(2, 0)] = 1; S2.g[idx(0, 2)] = BRICK; S2.item[idx(0, 2)] = 2;
  BM.placeBomb(S2, S2.players[0]); put(S2.players[0], 4, 4);
  run(S2, BM.FUSE + 1, () => []);
  assert.equal(S2.item[idx(2, 0)], 0, '露在外面的燒掉'); assert.equal(S2.item[idx(0, 2)], 2, '木箱裡的掉出來');
}

// 放了彈可以走開，但走不回去；有踢就能踢走
{
  const S = blank(); const p = S.players[0]; put(p, 0, 0); put(S.players[1], 10, 12);
  BM.placeBomb(S, p); run(S, 15, () => [{ d: 2 }]);
  assert.equal(BM.cellOf(p.x), 1); const x0 = p.x;
  run(S, 20, () => [{ d: 4 }]); assert.equal(p.x, x0, '走不回炸彈格');
  p.kick = true; S.players[0].used = 1;
  run(S, 3, () => [{ d: 4 }]); // 往左踢 → 撞牆停
  const S2 = blank(); const q = S2.players[0]; put(q, 0, 0); put(S2.players[1], 10, 12); q.kick = true;
  BM.placeBomb(S2, q, 2, 0);
  run(S2, 40, () => [{ d: 2 }]);
  assert(S2.bombs.length === 0 || S2.bombs[0].x > 2, '踢出去');
}

// 縮圈：時間到外圈封起來、站在外圈的出局
{
  const S = blank(); const [a, b] = S.players; put(a, 0, 0); put(b, 5, 6);
  S.t = BM.SHRINK_AT - 1; run(S, 2, () => []);
  assert.equal(S.g[idx(0, 0)], WALL); assert(!a.alive && a.killer === -1);
  run(S, 200, () => []); assert(S.over && S.winner === 1);
  const S2 = blank(); put(S2.players[0], 5, 6); put(S2.players[1], 5, 7);
  run(S2, BM.END_AT + 5, () => []);
  assert(S2.over && S2.winner === -1, '中間撐到最後算平手');
  assert(S2.players.every(p => p.alive));
}

// AI：對不動的木頭人要能炸死、而且幾乎不自殺
for (const [L, need] of [[1, 28], [6, 38]]) {
  let win = 0, self = 0;
  for (let r = 0; r < 40; r++) {
    const S = BM.newRound({ seed: 500 + r, n: 2 }), m = {};
    while (!S.over) { BM.step(S, [{}, BM.aiThink(S, 1, m, L)]); for (const e of S.events) if (e.k === 'die' && e.id === 1) self++ }
    if (S.winner === 1) win++;
  }
  console.log(`AI 等級 ${L} 打木頭人：${win}/40 勝、自殺 ${self}`);
  assert(win >= need, `等級 ${L} 至少贏 ${need}`);
  if (L === 6) assert(self <= 1);
}
// 4 個 AI 混戰：每回合都會結束
{
  let secs = 0;
  for (let r = 0; r < 20; r++) {
    const S = BM.newRound({ seed: 900 + r, n: 4 }), m = [{}, {}, {}, {}];
    while (!S.over) BM.step(S, S.players.map((p, i) => BM.aiThink(S, i, m[i], 3)));
    assert(S.t <= BM.END_AT + 100); secs += S.t / 60;
  }
  console.log(`4 個 AI 混戰平均 ${(secs / 20).toFixed(0)} 秒一回合`);
}
// 單挑：等級 6 明顯強過等級 1
{
  const w = [0, 0];
  for (let r = 0; r < 40; r++) {
    const S = BM.newRound({ seed: 3000 + r, n: 2 }), m = [{}, {}], lv = r % 2 ? [6, 1] : [1, 6], hi = r % 2 ? 0 : 1;
    while (!S.over) BM.step(S, S.players.map((p, i) => BM.aiThink(S, i, m[i], lv[i])));
    if (S.winner >= 0) w[S.winner === hi ? 0 : 1]++;
  }
  console.log(`單挑 等級 6 對 等級 1：${w[0]}-${w[1]}`);
  assert(w[0] >= 28, '高等級要明顯比較強');
}
// 網頁：腳本能編譯、有接排行榜
{
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const js = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  new vm.Script(js);
  assert(html.includes("PGBoard.submit('bomber'"));
  assert(fs.readFileSync(new URL('../../pg-board.js', import.meta.url), 'utf8').includes("bomber: {"));
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const f of ['index.html', 'core.js', 'icon-192.png']) assert(sw.includes(f));
}
console.log('bomber OK');
// 闖關 12 關：地圖與電腦加成照關卡設定，每關都會結束
{
  assert.equal(BM.STAGES.length, 30);
  for (const s of BM.STAGES) assert(s.s[1] < s.s[0], '三星秒數要比二星短');
  for (const s of BM.STAGES) {
    const S = BM.newRound({ ...s, seed: 3, n: s.ai + 1 }), m = S.players.map(() => ({}));
    if (s.items === false) assert(S.item.every(v => !v), '沒道具的關不能有道具');
    assert.equal(S.players[0].pow, 2, '加成不能給玩家');
    if (s.foe) for (const k in s.foe) assert.equal(S.players[1][k], s.foe[k]);
    while (!S.over) BM.step(S, S.players.map((p, i) => BM.aiThink(S, i, m[i], s.lv)));
  }
  console.log('闖關 30 關都跑得完');
}
// 共用關卡地圖：解鎖、星星只升不降、舊進度轉換
{
  const mem = { 'bm.st': '3' };
  globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v) } };
  const st = createRequire(import.meta.url)('../../pg-stages.js')('bm', 30);
  assert.equal(st.cleared(), 3); assert.equal(st.stars(0), 1);
  st.win(3, 2); st.win(3, 1); assert.equal(st.stars(3), 2); assert.equal(st.cleared(), 4);
  st.win(0, 9); assert.equal(st.stars(0), 3);
  console.log('關卡地圖存檔正常');
}
