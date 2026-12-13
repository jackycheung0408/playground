// node tiltmaze/_dev/test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const T = createRequire(import.meta.url)('../core.js');
assert.equal(T.LEVELS.length, 12);
// 每關可解、可重現、機關有放到
for (let i = 0; i < 12; i++) {
  const L = T.level(i), L2 = T.level(i);
  assert.deepEqual(L.g, L2.g); assert(T.solve(L).goal, '第 ' + (i + 1) + ' 關不可解');
  const o = T.LEVELS[i], n = c => T.findAll(L, c).length;
  assert.equal(n('O'), o.holes || 0, 'holes ' + i); assert.equal(n('J'), o.springs || 0); assert.equal(n('M'), o.magnets || 0);
  assert.equal(n('D'), o.doors || 0, 'doors ' + i); assert.equal(n('K'), o.doors || 0); assert.equal(L.plats.length, o.plats || 0, 'plats ' + i);
  if (o.doors) { // 門關著時走不到終點
    const sw = L.sw; L.sw = {}; assert(!T.solve(L).goal, '門沒擋路 ' + i); L.sw = sw;
  }
}
for (let d = 1; d <= 40; d++) { const day = '2027-01-' + String(d % 28 + 1).padStart(2, '0'); assert(T.solve(T.daily(day)).goal, day) }
assert.notDeepEqual(T.daily('2026-12-13').g, T.daily('2026-12-14').g);
// 物理：撞牆停住、洞掉回起點、開關開門
{ const L = T.level(0), S = T.newState(L); for (let i = 0; i < 600; i++) T.step(S, -1, -1, 1 / 120); assert(S.x > 1.29 && S.y > 1.29 && S.x < 1.5, '牆'); }
{ const L = { g: ['#####', '#S.O#', '#####'].map(r => [...r]), W: 5, H: 3, sx: 1, sy: 1, plats: [], door: {}, sw: {} };
  const S = T.newState(L); let f = 0; for (let i = 0; i < 240; i++) { T.step(S, 1, 0, 1 / 120); if (S.ev.includes('fall')) f++ } assert(f >= 1 && S.falls >= 1, '洞') }
{ const L = { g: ['#######', '#SKD.G#', '#######'].map(r => [...r]), W: 7, H: 3, sx: 1, sy: 1, plats: [], door: { '3,1': 0 }, sw: { '2,1': 0 } };
  const S = T.newState(L); for (let i = 0; i < 600 && !S.done; i++) T.step(S, 1, 0, 1 / 120); assert(S.done, '開關門') }
// 機器人沿最短路滾，每關都要能過（含等平台）
function bot(L, maxT = 240) {
  const S = T.newState(L), dt = 1 / 120;
  const pathFor = () => { const save = L.door; const p = T.bfsPath(L); return p };
  // 路線：門的關卡先去踩開關
  let route = [];
  const toTile = (from, goal) => { const sx = L.sx, sy = L.sy; L.sx = from[0]; L.sy = from[1]; const gg = L.g[goal[1]][goal[0]]; const old = T.findAll(L, 'G')[0]; L.g[old[1]][old[0]] = '.'; const keep = L.g[goal[1]][goal[0]]; L.g[goal[1]][goal[0]] = 'G'; const p = T.bfsPath(L); L.g[goal[1]][goal[0]] = keep; L.g[old[1]][old[0]] = 'G'; L.sx = sx; L.sy = sy; return p };
  let at = [L.sx, L.sy];
  const sws = Object.entries(L.sw).sort((a, b) => a[1] - b[1]).map(([k]) => k.split(',').map(Number));
  for (const s of sws) { const p = toTile(at, s); route.push(...p.slice(route.length ? 1 : 0)); at = s }
  const gp = toTile(at, [L.gx, L.gy]); route.push(...gp.slice(route.length ? 1 : 0));
  let i = 1;
  while (S.t < maxT && !S.done) {
    if (S.ev.includes('fall')) i = 1;
    const tx = Math.floor(S.x), ty = Math.floor(S.y);
    // 前進到下一點
    while (i < route.length - 1 && route[i][0] === tx && route[i][1] === ty && Math.hypot(S.x - tx - .5, S.y - ty - .5) < .35) i++;
    let [gx, gy] = route[i]; gx += .5; gy += .5;
    const c = L.g[route[i][1]][route[i][0]], here = L.g[ty][tx];
    let ax, ay;
    const plat = c === '~' || here === '~' ? L.plats.find(p => p.tr.some(([x, y]) => (x === route[i][0] && y === route[i][1]) || (x === tx && y === ty))) : null;
    if (plat) {
      const q = T.platPos(plat, S.t);
      if (here !== '~') { // 等平台靠過來
        if (Math.hypot(q.x - gx, q.y - gy) > .15) { gx = tx + .5; gy = ty + .5 }
      } else if (c === '~') { // 在平台上：跟著平台，平台到下一格才走
        if (Math.hypot(q.x - gx, q.y - gy) > .15) { gx = q.x; gy = q.y }
      } else if (Math.hypot(q.x - S.x, q.y - S.y) > .1 && Math.hypot(q.x - gx, q.y - gy) > 1.05) { gx = q.x; gy = q.y }
    }
    ax = Math.max(-1, Math.min(1, (gx - S.x) * 2.2 - S.vx * .5)); ay = Math.max(-1, Math.min(1, (gy - S.y) * 2.2 - S.vy * .5));
    T.step(S, ax, ay, dt);
  }
  return S;
}
for (let i = 0; i < 12; i++) { const S = bot(T.level(i)); assert(S.done, `機器人過不了第 ${i + 1} 關 t=${S.t.toFixed(1)} falls=${S.falls}`); console.log('lv', i + 1, S.t.toFixed(1) + 's', 'falls', S.falls) }
{ const S = bot(T.daily('2026-12-13')); assert(S.done, 'daily'); console.log('daily', S.t.toFixed(1)) }
assert(T.validScore(2000) && T.validScore(900000) && !T.validScore(1999) && !T.validScore(12.5));
assert.equal(T.twDate(Date.UTC(2026, 11, 13, 17)), '2026-12-14');
console.log('tiltmaze OK');
