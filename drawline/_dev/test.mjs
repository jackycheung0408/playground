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
// 限時連解：題庫每題（原版＋左右鏡像）都用參考解實際跑過；生成器涵蓋各難度帶；送分
{
  const solOf = (k, i) => k === 'l' ? sol.levels[i] : sol.daily[i];
  for (const [k, i, o] of D.rushPool()) {
    check(D.expand(D.mirror(o)), solOf(k, i).map(s => s.map(p => [D.W - p[0], p[1]])), '鏡像 ' + k + i);
  }
  const seen = new Set(); let maxT = 0;
  for (let n = 0; n < 40; n++) {
    const L = D.rush(n, n * 7919 + 1, seen), [, k, i, m] = L.key.match(/^([ld])(\d+)(m?)$/);
    const ss = solOf(k, +i).map(s => s.map(p => m ? [D.W - p[0], p[1]] : p));
    check(L, ss, '連解第' + n + '題'); maxT = Math.max(maxT, L.tier || 0);
  }
  assert.equal(maxT, 4, '要出到最高難度');
  assert(D.validRush(1) && D.validRush(200) && !D.validRush(0));
  const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert(/PGBoard\.submit\('drawline', DL\.validRush\(n\)/.test(app), '連解要送主榜');
  assert(/PGBoard\.submitDaily\('drawline', DL\.validScore/.test(app), '每日要送 submitDaily');
  assert(!/PGBoard\.submit\('drawline', DL\.validScore/.test(app));
  console.log('drawline rush ok');
}
