// 套圈圈格的規則測試：node estate/_dev/ring.test.mjs
import assert from 'node:assert';
await import('../ring.js');
const R = globalThis.ESRing;
for (let seed = 0; seed < 500; seed++) {
  const ps = R.layout(seed);
  assert.deepStrictEqual(ps, R.layout(seed));
  ps.forEach((p, i) => {
    // 每個獎品都丟得到
    const at = R.land((p.x - 50) / 150, (p.y - 122) / 230);
    assert.strictEqual(R.hit(ps, at), i, `seed ${seed} 獎品 ${i} 套不到`);
  });
}
const ps = R.layout(1);
ps[0].got = true;
assert.notStrictEqual(R.hit(ps, ps[0]), 0);
// 接進棋盤：玩家踩到夜市格會被問，回答的點數入帳、上限 40；電腦直接結算
await import('../core.js');
const E = globalThis.ES, g = E.TILES.findIndex(t => t[0] === 'game');
assert.ok(g > 0);
const walk = s => { s.gods = []; s.q = { k: 'pre' }; s.pl[s.cur].pos = g - 2; s.pl[s.cur].fix = 2; E.answer(s, null); while (s.ph === 'move') E.tick(s) };
const s = E.newGame({ seed: 5, size: 100 });
walk(s); assert.strictEqual(s.q.k, 'ring');
const b = E.load(E.save(s)); assert.strictEqual(b.q.seed, s.q.seed);
E.answer(s, 999); assert.strictEqual(s.pl[0].pts, 90); assert.strictEqual(s.q, null);
let sum = 0;
for (let k = 0; k < 2000; k++) { const t = E.newGame({ seed: k, me: "smart", size: 100 }); walk(t); assert.strictEqual(t.q, null); const n = t.pl[0].pts - 50; assert.ok(n >= 0 && n <= 40); sum += n }
console.log('套圈圈格 OK，電腦平均', (sum / 2000).toFixed(1), '點');
