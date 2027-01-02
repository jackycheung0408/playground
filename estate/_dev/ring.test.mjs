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
let a = 7, sum = 0;
const r = () => (a = (a * 48271) % 2147483647) / 2147483647;
for (let i = 0; i < 20000; i++) { const s = R.auto(r); assert.ok(s >= 0 && s <= 60); sum += s }
console.log('套圈圈格 OK，電腦平均', (sum / 20000).toFixed(1), '點');
