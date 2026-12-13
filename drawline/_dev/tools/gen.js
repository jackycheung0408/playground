// 產生關卡＋自動找解：node drawline/_dev/tools/gen.js  → 寫 drawline/levels.js 與 _dev/solutions.json
// 每關：0 筆不能過、亂數搜尋找到 ≤3 筆的解；par＝找到的最少筆數，墨水＝解的 1.6 倍＋80。
const fs = require('fs'), path = require('path');
const D = require('../../core.js');
const R = (r, a, b) => a + (b - a) * r();
function gen(seed, tier) {
  const r = D.rng(seed), o = { w: [], p: [], h: [], nd: [], b: [], c: [] };
  const cw = R(r, 62, 84), cx = R(r, 24, 336 - cw), cy = R(r, 530, 570); o.c.push([cx, cy, cw, 48].map(Math.round));
  const nb = tier >= 3 && r() < 0.5 ? 2 : 1;
  for (let i = 0; i < nb; i++) {
    let bx; do bx = R(r, 40, 320); while (Math.abs(bx - (cx + cw / 2)) < 90 || o.b.some(b => Math.abs(b[0] - bx) < 50));
    const by = R(r, 60, 150); o.b.push([Math.round(bx), Math.round(by)]);
    if (r() < 0.6) { const dir = r() < 0.5 ? -1 : 1; o.w.push([bx - 40, by + 16 - dir * 10, bx + 40, by + 16 + dir * 10].map(Math.round)) }
  }
  const np = 1 + Math.floor(r() * (2 + tier));
  for (let i = 0; i < np; i++) o.p.push([R(r, 40, 320), R(r, 190, 480), R(r, 6, 9)].map(Math.round));
  const nw = Math.floor(r() * (1 + tier * 0.7));
  for (let i = 0; i < nw; i++) { const x = R(r, 30, 330), y = R(r, 200, 500), a = R(r, -0.6, 0.6) + (r() < 0.3 ? Math.PI / 2 : 0), l = R(r, 40, 110);
    o.w.push([x, y, x + Math.cos(a) * l, y + Math.sin(a) * l].map(Math.round)) }
  if (tier >= 1 && r() < 0.6) { const x = R(r, 10, 200); o.h.push([x, 625, Math.min(350, x + R(r, 80, 200)), 625].map(Math.round)) }
  if (tier >= 2 && r() < 0.6) { const x = R(r, 40, 300), y = R(r, 200, 460), l = R(r, 40, 90), a = R(r, -0.5, 0.5); o.h.push([x, y, x + Math.cos(a) * l, y + Math.sin(a) * l].map(Math.round)) }
  const nn = tier >= 1 ? Math.floor(r() * Math.min(3, tier + 1)) : 0;
  for (let i = 0; i < nn; i++) o.nd.push([R(r, 10, 260), R(r, 180, 460), R(r, 60, 130), R(r, 50, 110)].map(Math.round));
  o.ink = 900; o.par = 3; o.seed = seed; o.tier = tier;
  return o;
}
function cand(L, r, strokes) {
  const b = L.b[Math.floor(r() * L.b.length)], g = L.g[0], gx = g[0] + g[2] / 2;
  let x1, y1, x2, y2, t = r();
  if (t < 0.45) { // 球下方的斜坡，往籃框方向
    x1 = b[0] + R(r, -50, 40); y1 = b[1] + R(r, 40, 260); const dir = gx > x1 ? 1 : -1, l = R(r, 70, 230), a = R(r, 0.12, 0.7);
    x2 = x1 + dir * Math.cos(a) * l; y2 = y1 + Math.sin(a) * l;
  } else if (t < 0.75 && L.p.length) { // 架在釘子上
    const p = L.p[Math.floor(r() * L.p.length)]; x1 = p[0] + R(r, -30, 30); y1 = p[1] - p[2] - 8 - R(r, 0, 6); const l = R(r, 60, 220), a = R(r, -0.9, 0.9) + (r() < 0.5 ? Math.PI : 0);
    x2 = x1 + Math.cos(a) * l; y2 = y1 + Math.sin(a) * l;
  } else { x1 = R(r, 15, 345); y1 = R(r, 120, 600); const l = R(r, 50, 240), a = R(r, 0, Math.PI * 2); x2 = x1 + Math.cos(a) * l; y2 = y1 + Math.sin(a) * l }
  const poly = r() < 0.25 ? [[x1, y1], [(x1 + x2) / 2 + R(r, -30, 30), (y1 + y2) / 2 + R(r, 0, 40)], [x2, y2]] : [[x1, y1], [x2, y2]];
  return D.buildStroke(L, poly.map(p => p.map(Math.round)), strokes);
}
// 解要穩：整條線隨機平移 ±6px，12 次至少過 7 次（玩家手畫才重現得了）
function robust(L, ss, r) {
  let ok = 0;
  for (let t = 0; t < 12; t++) {
    const out = [];
    for (const s of ss) { const dx = (r() - .5) * 12, dy = (r() - .5) * 12, q = D.buildStroke(L, s.map(p => [p[0] + dx, p[1] + dy]), out); if (D.strokeOK(q)) out.push(q) }
    if (D.run(L, out).win) ok++; if (ok >= 7) return true; if (t - ok > 5) return false;
  }
  return false;
}
function search(L, seed, tries) {
  const r = D.rng(seed ^ 0x9e37);
  for (let n = 1; n <= 3; n++) for (let i = 0; i < tries[n - 1]; i++) {
    const ss = []; for (let k = 0; k < n; k++) { const s = cand(L, r, ss); if (D.strokeOK(s)) ss.push(s) }
    if (ss.length !== n) continue;
    if (D.run(L, ss).win && robust(L, ss, r)) return ss;
  }
  return null;
}
function make(seed, tier) {
  const o = gen(seed, tier), L = D.expand(o);
  if (D.run(L, []).win) return null;
  const sol = search(L, seed, [500, 700, 500]); if (!sol || sol.length < (tier >= 2 ? 2 : 1)) return null;
  o.par = sol.length; o.ink = Math.min(900, Math.round(D.inkOf(sol) * 1.6 / 10) * 10 + 80);
  L.ink = o.ink; if (!D.run(L, sol).win) return null;
  return { o, sol: sol.map(s => [s[0], s[s.length - 1]].map(p => p.map(v => +v.toFixed(2)))), raw: sol };
}
// 主關：照 tier 漸進；每日：tier 2~4
const tiers = [0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4], levels = [], daily = [], sols = { levels: [], daily: [] };
let seed = +(process.argv[2] || 1000);
const want = +(process.argv[3] || 40);
for (const t of tiers) { let m; while (!(m = make(seed++, t))); levels.push(m.o); sols.levels.push(m.raw); process.stderr.write('L' + levels.length + ' par' + m.o.par + ' ') }
while (daily.length < want) { const m = make(seed++, 2 + daily.length % 3); if (m) { daily.push(m.o); sols.daily.push(m.raw); process.stderr.write('d' + daily.length + ' ') } }
const dir = path.join(__dirname, '../..');
fs.writeFileSync(dir + '/levels.js', '// 由 _dev/tools/gen.js 產生\n(function(r){const D=' + JSON.stringify({ levels, daily }) + ';if(typeof module!=="undefined")module.exports=D;else r.DL_DATA=D})(typeof self!=="undefined"?self:this);\n');
fs.writeFileSync(dir + '/_dev/solutions.json', JSON.stringify(sols));
console.log('\nok', levels.map(l => l.par).join(''));
