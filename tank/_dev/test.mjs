// node tank/_dev/test.mjs：規則＋機器人坦克
import assert from 'assert'; import '../core.js'; const M = globalThis.TK, D = 1 / 60;
const run = (s, n, inp = {}) => { for (let i = 0; i < n; i++) M.step(s, D, inp) };
// 地圖：20 張、13×13、出生點和基地周圍
assert(M.MAPS.length >= 20); for (const m of M.MAPS) { assert.equal(m.length, 13); for (const r of m) assert.equal(r.length, 13) }
for (let n = 1; n <= 20; n++) { const r = M.roster(n); assert.equal(r.length, 20); const s = M.newGame({ stage: n }); assert.equal(M.tile(s, 1, 1), M.E); assert.equal(M.tile(s, 25, 1), M.E); assert.equal(M.tile(s, 22, 44), M.BR); assert(!M.blocked(s, s.me, s.me.x, s.me.y)) }
assert.deepEqual(M.roster(1).filter(k => k === 0).length, 18);           // 原作第 1 關：18 台普通車
// 轉彎對齊半格
{ const s = M.newGame({ seed: 1 }); run(s, 60); const me = s.me; me.x = 67; me.y = 150; s.map.fill(0); me.d = 1; M.turn(s, me, 0); assert.equal(me.x, 64); me.y = 141; M.turn(s, me, 1); assert.equal(me.y, 144) }
// 子彈數：0 星 1 發、2 星 2 發；打磚 4px、鋼牆三星才打得掉
{ const s = M.newGame({ seed: 1 }); run(s, 60); const me = s.me; me.cool = 0; assert(M.fire(s, me)); me.cool = 0; assert(!M.fire(s, me)); s.shots = []; s.star = 2; me.cool = 0; M.fire(s, me); me.cool = 0; assert(M.fire(s, me)) }
{ const s = M.newGame({ seed: 1 }); s.map.fill(0); s.foes = []; s.spawnT = 1e9; for (let x = 0; x < 52; x++) s.map[30 * 52 + x] = M.BR; run(s, 40); s.me.x = 96; s.me.y = 140; s.me.d = 0; s.me.cool = 0; M.fire(s, s.me); run(s, 30); assert.equal(s.map[30 * 52 + 26], 0); assert.equal(s.map[30 * 52 + 20], M.BR);
  for (let x = 0; x < 52; x++) s.map[20 * 52 + x] = M.ST; s.me.cool = 0; M.fire(s, s.me); run(s, 60); assert.equal(s.map[20 * 52 + 26], M.ST); s.star = 3; s.me.cool = 0; M.fire(s, s.me); run(s, 60); assert.equal(s.map[20 * 52 + 26], 0) }
// 場上最多 4 台；閃紅的第 4、11、18 台
{ const s = M.newGame({ seed: 2 }); s.me.shield = 1e9; for (let i = 0; i < 60 * 30; i++) { M.step(s, D); assert(s.foes.length <= 4) } }
// 基地被打到＝結束；道具
{ const s = M.newGame({ seed: 3 }); s.shots.push({ x: 100, y: 150, d: 2, sp: 200, from: {}, me: false }); s.map.fill(0); run(s, 60); assert(s.phase === 'lost' || s.phase === 'over') }
{ const s = M.newGame({ seed: 3 }); run(s, 60); s.item = { k: 'star', x: s.me.x, y: s.me.y, t: 9 }; run(s, 1); assert.equal(s.star, 1); assert.equal(s.score, 500); s.item = { k: 'shovel', x: s.me.x, y: s.me.y, t: 9 }; run(s, 1); assert.equal(M.tile(s, 22, 44), M.ST); run(s, 60 * 21); assert.equal(M.tile(s, 22, 44), M.BR) }
// 機器人：在下半場巡邏，對準同一行或同一列的敵車就開火；skill 越低反應越慢
function bot(seed, skill, twist = 'normal') { const s = M.newGame({ seed, twist }); let i = 0, plan = 1, wait = 0, lx = 0, ly = 0, stuck = 0, alt = 0, altT = 0; const R = (() => { let a = seed * 99 + 7; return () => (a = (a * 16807) % 2147483647) / 2147483647 })();
  while (s.phase !== 'over' && s.n < 40 && i++ < 60 * 60 * 30) { if (s.phase === 'tally') { M.next(s); continue } const me = s.me, inp = { dir: -1, fire: false };
    if (me && !me.born) { wait -= D; let tg = null, best = 1e9; for (const o of s.foes) { if (o.born) continue; const dx = o.x - me.x, dy = o.y - me.y, d = Math.abs(dx) + Math.abs(dy); if (d < best) { best = d; tg = o } }
      // 守旗台：待在下半場，橫向追著最近的敵車對齊同一列，對齊了就朝它開火
      if (tg && wait <= 0) { const dx = tg.x - me.x, dy = tg.y - me.y;
        if (Math.abs(dx) < 5) inp.dir = dy < 0 ? 0 : 2; else if (Math.abs(dy) < 5) inp.dir = dx < 0 ? 3 : 1; else if (Math.abs(dx) < Math.abs(dy)) inp.dir = dx < 0 ? 3 : 1; else inp.dir = dy < 0 ? 0 : 2;
        if (Math.abs(dx) < 5 || Math.abs(dy) < 5) { if (inp.dir < 0) { inp.dir = dy < 0 ? 0 : 2 } if (R() < skill) inp.fire = true } else if (R() < .05) inp.fire = true; if (R() > skill * 1.4) wait = .3 }
      else if (!tg) { inp.dir = me.y < 160 ? 2 : -1; inp.fire = R() < .05 } }
    if (me && !me.born) { if (Math.abs(me.x - lx) + Math.abs(me.y - ly) < .01 && inp.dir >= 0) stuck += D; else stuck = 0; lx = me.x; ly = me.y; if (stuck > .25) { inp.fire = true; if (stuck > .9) { alt = Math.floor(R() * 4); stuck = 0; altT = .6 } } if (altT > 0) { altT -= D; inp.dir = alt } }
    if (me && !me.born && R() < skill) for (const b of s.shots) { if (b.me) continue; const cx = me.x + 8, cy = me.y + 8, vx = M.DX[b.d], vy = M.DY[b.d], ax = cx - b.x, ay = cy - b.y, along = ax * vx + ay * vy, side = Math.abs(ax * vy - ay * vx); if (along > 0 && along < 95 && side < 14) { if (me.d === (b.d + 2) % 4 && side < 4) { inp.dir = me.d; inp.fire = true } else inp.dir = vx ? (me.y > 100 ? 0 : 2) : (me.x > 100 ? 3 : 1) } }
    if (me && inp.fire) { const d = inp.dir >= 0 ? inp.dir : me.d, bx = M.BASE.x, by = M.BASE.y; if ((d === 1 && me.y > by - 16 && me.x < bx) || (d === 3 && me.y > by - 16 && me.x > bx) || (d === 2 && Math.abs(me.x - bx) < 14)) inp.fire = false }
    M.step(s, D, inp) } return s }
const lv = (sk, n = 9) => Array.from({ length: n }, (_, i) => bot(i + 1, sk).n).sort((a, b) => a - b);
const lo = lv(.5), hi = lv(1);
console.log(`tank：新手機器人到第 ${lo.join(',')} 關；熟手 ${hi.join(',')} 關`);
assert(lo[4] >= 2, '新手要過得了前幾關'); assert(hi[4] >= 4 && hi[4] > lo[4] && hi[8] < 40, '熟手也會輸'); 
// 隨機：同種子相同、10 個種子至少 8 種開局、每張產生的圖都走得到旗台、不連續同一張、不連續同一個狀況
{ const a = M.newGame({ seed: 42 }), b = M.newGame({ seed: 42 }); assert.equal(a.grid.join(), b.grid.join()); assert.equal(a.twist.id, b.twist.id); assert.deepEqual(a.q, b.q);
  const open = new Set(); for (let k = 1; k <= 10; k++) { const s = M.newGame({ seed: k * 7919 }); open.add(s.grid.join() + s.twist.id) } assert(open.size >= 8, '開局要不同');
  for (let k = 1; k <= 30; k++) { const s = M.newGame({ seed: k, last: 'fog' }); assert.notEqual(s.twist.id, 'fog'); assert(s.maps[0] === 0 || s.maps[0] === 1 || s.maps[0] === 7); for (let n = 1; n < 25; n++) { assert(M.reach(s.grid.map(r => [...r])), '封死了'); assert(!M.blocked(s, s.me, s.me.x, s.me.y)); M.next(s); assert.notEqual(s.maps.at(-1), s.maps.at(-2)) } } }
// 公平：每種狀況各跑新手、熟手 20 局，分數中位數在平常日的 0.75～1.3 倍；第 1 關過關率不比平常日差太多
const NF = +process.env.NF || 40, md = a => a.sort((x, y) => x - y)[a.length >> 1], rows = [];
let base; for (const t of M.TWISTS) { const L = [], H = []; let pass = 0; for (let k = 1; k <= NF; k++) { const l = bot(k, .5, t.id); L.push(l.score); pass += l.n > 1; H.push(bot(k, 1, t.id).score) } const r = { id: t.n, lo: md(L), hi: md(H), pass }; if (!base) base = r; rows.push(r) }
console.log(rows.map(r => `${r.id} 新手 ${r.lo}（${(r.lo / base.lo).toFixed(2)}）熟手 ${r.hi}（${(r.hi / base.hi).toFixed(2)}）第1關過 ${r.pass}/${NF}`).join('\n'));
if (!process.env.NOFAIR) for (const r of rows) { assert(r.lo / base.lo >= .75 && r.lo / base.lo <= 1.3, r.id + ' 新手'); assert(r.hi / base.hi >= .75 && r.hi / base.hi <= 1.3, r.id + ' 熟手') }
console.log('tank ok');
