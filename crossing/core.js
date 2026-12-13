// 紅綠燈過馬路：規則（純邏輯，不碰畫面、存檔、亂數函式）。座標單位公尺：
// y＝沿斑馬線往上（0＝下方人行道邊、L＝上方人行道邊）；x＝沿車道（0＝斑馬線中線，右邊是路口）。
const LANE = 3.2, ISL = 2.4, WALK = 2.4, VIEW = 13, HEARTS = 3, CW = 1.7, STOP = 3.4, ALLRED = 1.3, CARYEL = 2.2, CYCLE = 7, INV = 2;
function hashStr(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) } return h >>> 0 }
function R(...k) { let a = hashStr(k.join('|')) || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const dayKeyAt = ms => new Date(ms + 8 * 3600e3).toISOString().slice(0, 10);
const dailySeed = dk => 'crossing-' + dk;
const STREETS = ['中正', '中山', '民生', '復興', '建國', '光復', '和平', '忠孝', '仁愛', '信義', '成功', '自由', '文化', '公園', '中華', '三民', '民權', '民族', '大同', '博愛', '長春', '南京', '光明', '育英'];
const KIND = {
  car: { len: 4.3, w: 1.9, v: [8, 10.5] }, bus: { len: 9, w: 2.5, v: [6.5, 7.5] }, moto: { len: 2, w: .8, v: [9, 11.5] },
  turn: { len: 4.3, w: 1.9, v: [5, 6] }, yellow: { len: 2, w: .8, v: [12, 13] }, deliv: { len: 2.1, w: .9, v: [12, 13.5] }
};
const HAZ = { turn: '左轉車', yellow: '搶黃燈機車', deliv: '外送員', uncle: '推車阿伯' };

function makeX(seed, idx) {
  const r = R(seed, 'x', idx);
  const n = Math.min(6, 2 + Math.floor((idx + Math.floor(r() * 2)) / 2)), near = Math.ceil(n / 2), isl = n >= 4 && r() < .8;
  const lanes = []; let y = 0, island = null;
  for (let i = 0; i < n; i++) {
    if (i === near && isl) { island = [y, y + ISL]; y += ISL }
    lanes.push({ i, y0: y, y1: y + LANE, c: y + LANE / 2, dir: i < near ? 1 : -1, gap: 1.4 + r() * 1.6, nt: r() * 1.5 }); y += LANE;
  }
  const L = +y.toFixed(1), slack = Math.max(1.5, 6.5 - idx * .32), green = Math.round((L / WALK + slack) * 2) / 2;
  const a = STREETS[Math.floor(r() * STREETS.length)]; let b = a; while (b === a) b = STREETS[Math.floor(r() * STREETS.length)];
  return { idx, n, lanes, island, L, green, wait: 1.5 + r() * 2.5, name: `${a}路${b}街口`, hr: R(seed, 'h', idx), tr: R(seed, 't', idx), uncle: 0 };
}
function newGame(seed, mode) {
  const G = { seed, mode, hearts: HEARTS, dist: 0, crossed: 0, prog: 0, t: 0, over: false, veh: [], uncle: null, ev: [], hits: 0 };
  enterX(G, 0); return G;
}
function enterX(G, idx) {
  const X = G.X = makeX(G.seed, idx);
  for (const l of X.lanes) l.nt = G.t + l.nt;
  G.veh = []; G.uncle = null; G.light = 'R'; G.lt = X.wait; G.el = ALLRED + 1; G.cyc = 0; G.prog = 0;
  G.ped = { y: 0, sy: 0, inv: 0, stun: 0, walk: false };
}
const safeAt = (X, y) => y <= 0 || y >= X.L || (X.island && y >= X.island[0] && y <= X.island[1]);
const laneAt = (X, y) => X.lanes.find(l => y >= l.y0 && y < l.y1) || null;
const carGo = G => G.light === 'R' && G.el > ALLRED && G.lt > CARYEL;
const score = G => Math.floor(G.dist + G.prog);

function spawn(G, l, kind, r, extra) {
  const k = KIND[kind], v = k.v[0] + r() * (k.v[1] - k.v[0]);
  const o = { kind, lane: l.i, dir: l.dir, len: k.len, w: k.w, v, vmax: v, u: -(VIEW + 4 + k.len / 2), off: kind === 'moto' || kind === 'yellow' || kind === 'deliv' ? (r() - .5) * 1.2 : 0, hold: 0, col: Math.floor(r() * 6), ...extra };
  G.veh.push(o); return o;
}
function startGreen(G) {
  const X = G.X, r = X.hr, lvl = X.idx; G.light = 'G'; G.lt = X.green; G.el = 0;
  const far = X.lanes.filter(l => l.dir < 0), nearL = X.lanes.filter(l => l.dir > 0);
  const cnt = lvl === 0 ? 1 : 1 + Math.floor(Math.min(3.5, lvl * .4) + r() * 1.4);
  const kinds = ['turn']; if (lvl >= 1) kinds.push('yellow'); if (lvl >= 2 && !X.uncle) kinds.push('uncle'); if (lvl >= 3) kinds.push('deliv', 'turn');
  G.sched = [];
  for (let k = 0; k < cnt; k++) {
    let t = kinds[Math.floor(r() * kinds.length)];
    if (t === 'uncle') { if (X.uncle) t = 'turn'; else X.uncle = 1 }
    const pool = t === 'turn' ? far : t === 'yellow' ? nearL : X.lanes, lane = pool[Math.floor(r() * pool.length)];
    const at = t === 'yellow' ? r() * .8 : t === 'uncle' ? .5 + r() * 2 : .8 + r() * Math.max(.5, X.green - 3);
    G.sched.push({ t, at, lane: lane.i });
  }
  G.sched.sort((a, b) => a.at - b.at); G.ev.push({ t: 'green' });
}
function step(G, dt, hold) {
  if (G.over) return; const X = G.X, P = G.ped; G.t += dt; G.el += dt; G.lt -= dt;
  if (G.lt <= 0) { if (G.light === 'R') startGreen(G); else { G.light = 'R'; G.lt = CYCLE; G.el = 0; G.cyc++; G.ev.push({ t: 'red' }) } }
  // 危險源出場
  if (G.light === 'G') while (G.sched.length && G.sched[0].at <= G.el) {
    const s = G.sched.shift(), l = X.lanes[s.lane], r = X.hr;
    if (s.t === 'uncle') { G.uncle = { y: X.L + .6, hold: 1, v: .9 }; G.ev.push({ t: 'haz', k: 'uncle' }); continue }
    const o = spawn(G, l, s.t, r, { hold: s.t === 'turn' ? 1.1 : .9 });
    if (s.t === 'turn') o.u = -7.5; else o.u = -(VIEW + 1 + o.len / 2);
    G.ev.push({ t: 'haz', k: s.t, lane: l.i });
  }
  // 一般車流
  for (const l of X.lanes) if (G.t >= l.nt) {
    const r = X.tr; l.nt = G.t + l.gap * (.6 + r() * .9);
    if (l.dir < 0 && !(carGo(G) && G.lt > 3)) continue;
    const back = G.veh.filter(o => o.lane === l.i && o.thru).reduce((m, o) => Math.min(m, o.u - o.len / 2), 99);
    const q = r(), kind = q < .08 && X.n >= 3 ? 'bus' : q < .3 ? 'moto' : 'car', k = KIND[kind];
    if (back < -(VIEW + 4) + k.len + 1.2) continue;
    spawn(G, l, kind, r, { thru: true });
  }
  const go = carGo(G);
  for (const o of G.veh) {
    if (o.hold > 0) { o.hold -= dt; continue }
    if (o.thru) {
      let lim = 1e9;
      if (o.dir > 0) {
        const line = -STOP - o.len / 2;
        if (go) o.stop = false;
        else if (o.u <= line + .05 && (o.stop || line - o.u >= o.v * o.v / 24 - .2)) { o.stop = true; lim = line }
      }
      for (const p of G.veh) if (p !== o && p.thru && p.lane === o.lane && p.u > o.u) lim = Math.min(lim, p.u - p.len / 2 - 1.2 - o.len / 2);
      const room = Math.max(0, lim - o.u); o.v = Math.min(o.vmax, Math.sqrt(24 * room), o.v + 6 * dt); o.u += Math.min(o.v * dt, room);
    } else o.u += o.v * dt;
  }
  G.veh = G.veh.filter(o => o.u < VIEW + 14);
  // 行人
  P.walk = hold && P.stun <= 0;
  if (P.stun > 0) P.stun -= dt;
  if (P.inv > 0) P.inv -= dt;
  if (P.walk) P.y += WALK * dt;
  const U = G.uncle;
  if (U) {
    if (U.hold > 0) U.hold -= dt; else U.y -= U.v * dt;
    if (!U.passed && U.hold <= 0 && P.y > U.y - 1.3 && P.y < U.y + .3) { U.passed = true; P.stun = .9; P.y = Math.max(0, U.y - 1.3); G.ev.push({ t: 'bump' }) }
    if (U.passed && P.stun <= 0 && P.y < U.y + .4) P.y = U.y + .4;
    if (U.y < -1.5) G.uncle = null;
  }
  if (safeAt(X, P.y)) P.sy = Math.min(P.y, X.L);
  if (P.y < X.L) G.prog = Math.max(G.prog, Math.min(P.y, X.L));
  // 被撞
  if (P.inv <= 0 && !safeAt(X, P.y)) for (const o of G.veh) {
    if (o.hold > 0) continue; const l = X.lanes[o.lane], cy = l.c + o.off;
    if (Math.abs(o.u) < o.len / 2 + .35 && Math.abs(P.y - cy) < o.w / 2 + .35) {
      G.hearts--; G.hits++; P.inv = INV; P.y = P.sy; G.ev.push({ t: 'hit', k: o.kind });
      if (G.hearts <= 0) { G.over = true; G.ev.push({ t: 'over' }) } break;
    }
  }
  if (P.y >= X.L) { G.dist += X.L; G.crossed++; G.ev.push({ t: 'cross', L: X.L, left: G.light === 'G' ? G.lt : 0 }); enterX(G, X.idx + 1) }
}
