// node drawline/_dev/test.mjs：每關＋每日關用存好的解實際模擬要過、0 筆不能過、解合法（畫線規則、墨水、筆數＝par）
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url), D = req('../core.js');
const sol = JSON.parse(fs.readFileSync(new URL('./solutions.json', import.meta.url)));
assert.equal(D.D.levels.length, 20); assert(D.D.daily.length >= 30);
function check(L, ss, tag) {
  assert(!D.run(L, []).win, tag + ' 0 筆就過');
  const built = []; for (const s of ss) { s.forEach((p, k) => { assert(D.canDraw(L, p[0], p[1], built), tag + ' 解壓到不能畫的地方'); if (k) assert(Math.abs(Math.hypot(p[0] - s[k - 1][0], p[1] - s[k - 1][1]) - D.SP) < 1e-6) }); built.push(s) }
  assert(D.inkOf(built) <= L.ink, tag + ' 墨水不夠'); assert.equal(built.length, L.par, tag + ' par');
  const S = D.run(L, built); assert(S.win, tag + ' 解沒過：' + S.why);
}
D.D.levels.forEach((_, i) => check(D.level(i), sol.levels[i], '第' + (i + 1) + '關'));
D.D.daily.forEach((o, i) => check(D.expand(o), sol.daily[i], '每日' + i));
// 可重現
assert.equal(D.run(D.level(3), sol.levels[3]).t, D.run(D.level(3), sol.levels[3]).t);
// 畫線規則
const L = D.level(0); assert(!D.canDraw(L, L.b[0][0], L.b[0][1], []), '球上不能畫');
if (L.w[0]) assert(!D.canDraw(L, L.w[0][0], L.w[0][1], []), '牆上不能畫');
assert.equal(D.stars(L, L.par), 3); assert.equal(D.stars(L, L.par + 2), 1);
assert(D.validScore(D.score(2, 300))); assert(!D.validScore(D.score(0, 0)));
assert.notEqual(JSON.stringify(D.daily('2026-12-13')), JSON.stringify(D.daily('2026-12-14')));
// 物理：球掉在平台上會停、尖刺會判輸
{ const S = D.run(D.expand({ b: [[180, 100]], w: [[100, 200, 260, 200]], c: [[10, 560, 70, 48]], ink: 100, par: 1 }), [], 3); assert(Math.abs(S.balls[0].y - 185) < 3, '平台') }
{ const S = D.run(D.expand({ b: [[180, 100]], w: [], h: [[100, 300, 260, 300]], c: [[10, 560, 70, 48]], ink: 100, par: 1 }), []); assert.equal(S.why, '碰到尖刺') }
console.log('drawline ok');
