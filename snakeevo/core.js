// 蛇的進化：純邏輯（瀏覽器 window.SE、node require）
(function (root) {
  'use strict';
  const W = 15, H = 21, DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const COLORS = ['r', 'g', 'b', 'y'];
  const MUTS = {
    wrap: { n: '穿牆', c: 'b', max: 3, d: ['外框不會撞，從另一邊出來', '每層可穿過 1 塊石頭', '每層可穿過 2 塊石頭'] },
    twin: { n: '分身', c: 'b', max: 2, d: ['左右鏡像的影子蛇，碰到食物也算你的', '影子也有磁吸範圍＋影子撞到敵蛇會咬斷'] },
    magnet: { n: '磁吸', c: 'g', max: 3, d: ['附近 2 格的食物會被吸過來', '範圍 3 格', '範圍 4 格'] },
    glutton: { n: '大胃', c: 'g', max: 2, d: ['每顆食物算 2 顆進度（開門更快）', '同色連吃 2 顆就有連擊'] },
    tailwall: { n: '尾巴變牆', c: 'r', max: 3, d: ['尾巴每 9 步留下一塊暫時的牆', '每 7 步', '每 5 步'] },
    venom: { n: '毒鱗', c: 'r', max: 2, d: ['敵蛇撞你身體／你留的牆會死，變成食物', '敵蛇死掉多掉一倍食物'] },
    speed: { n: '加速', c: 'y', max: 3, d: ['走更快，分數 ×1.25', '再快，×1.5', '極速，×1.75'] },
    armor: { n: '硬頭', c: 'y', max: 3, d: ['每層可擋 1 次撞擊', '每層 2 次', '每層 3 次'] }
  };
  function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296 }
  function hashStr(t) { let h = 2166136261; for (const ch of String(t)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0 }
  function twDate(ms) { return new Date((ms == null ? Date.now() : ms) + 8 * 3600e3).toISOString().slice(0, 10) }
  const key = (x, y) => y * W + x, inB = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const lv = (S, m) => S.muts[m] || 0;

  function newRun(seed) {
    const S = { seed, rnd: rng(hashStr(seed)), floor: 0, score: 0, len: 4, muts: {}, eatenC: { r: 0, g: 0, b: 0, y: 0 }, kills: 0, dead: false, choice: null, log: [] };
    nextFloor(S); return S;
  }
  function nextFloor(S) {
    S.floor++; const R = S.rnd, f = S.floor;
    S.walls = new Set(); S.tmp = new Map(); S.foods = []; S.enemies = []; S.exit = null; S.eaten = 0; S.need = 5 + f; S.steps = 0; S.last = null; S.combo = 0;
    S.shield = lv(S, 'armor'); S.phase = Math.max(0, lv(S, 'wrap') - 1) * 1;
    if (lv(S, 'wrap') >= 3) S.phase = 2;
    const sx = 7, sy = 15;
    const nb = 7 + f * 2;
    for (let i = 0; i < nb; i++) {
      const L = 1 + Math.floor(R() * 4), hz = R() < .5; let x = 1 + Math.floor(R() * (W - 2)), y = 1 + Math.floor(R() * (H - 2));
      for (let j = 0; j < L; j++) { const cx = x + (hz ? j : 0), cy = y + (hz ? 0 : j); if (inB(cx, cy) && Math.abs(cx - sx) + Math.abs(cy - sy) > 3) S.walls.add(key(cx, cy)) }
    }
    // 打不到的格子填成牆
    const seen = new Set([key(sx, sy)]), q = [[sx, sy]];
    while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy, k = key(nx, ny); if (inB(nx, ny) && !S.walls.has(k) && !seen.has(k)) { seen.add(k); q.push([nx, ny]) } } }
    for (let k = 0; k < W * H; k++) if (!seen.has(k)) S.walls.add(k);
    S.snake = Array.from({ length: S.len }, () => ({ x: sx, y: sy })); S.dir = 0; S.queue = [];
    S.ghost = lv(S, 'twin') ? Array.from({ length: 3 }, () => ({ x: W - 1 - sx, y: sy })) : null;
    const ne = Math.min(4, Math.floor((f + 1) / 2));
    for (let i = 0; i < ne; i++) spawnEnemy(S, false);
    if (f % 5 === 0) spawnEnemy(S, true);
    for (let i = 0; i < 3; i++) spawnFood(S);
  }
  function occupied(S, k, ignoreTail) {
    if (S.walls.has(k) || S.tmp.has(k)) return true;
    const sn = S.snake; for (let i = 0; i < sn.length - (ignoreTail ? 1 : 0); i++) if (key(sn[i].x, sn[i].y) === k) return true;
    for (const e of S.enemies) for (const p of e.body) if (key(p.x, p.y) === k) return true;
    return false;
  }
  function freeCell(S, far) {
    const h = S.snake[0];
    for (let t = 0; t < 400; t++) {
      const x = Math.floor(S.rnd() * W), y = Math.floor(S.rnd() * H), k = key(x, y);
      if (occupied(S, k) || S.foods.some(o => o.x === x && o.y === y) || (S.exit && S.exit.x === x && S.exit.y === y)) continue;
      if (far && Math.abs(x - h.x) + Math.abs(y - h.y) < far) continue;
      return { x, y };
    }
    return null;
  }
  function spawnFood(S, at, c) {
    const p = at || freeCell(S, 2); if (!p) return;
    S.foods.push({ x: p.x, y: p.y, c: c || COLORS[Math.floor(S.rnd() * 4)] });
  }
  function spawnEnemy(S, boss) {
    const p = freeCell(S, 8); if (!p) return;
    const n = boss ? 9 + S.floor : 3 + Math.floor(S.floor / 3);
    S.enemies.push({ body: Array.from({ length: n }, () => ({ x: p.x, y: p.y })), dir: Math.floor(S.rnd() * 4), boss, grow: 0 });
  }
  function turn(S, d) { const last = S.queue.length ? S.queue[S.queue.length - 1] : S.dir; if (d !== last && (d + 2) % 4 !== last && S.queue.length < 3) S.queue.push(d) }
  function wrapPos(S, x, y) { if (lv(S, 'wrap')) return { x: (x + W) % W, y: (y + H) % H }; return { x, y } }
  function addScore(S, p) { S.score += Math.round(p * (1 + .25 * lv(S, 'speed'))) }
  function killEnemy(S, e, why) {
    S.enemies = S.enemies.filter(z => z !== e); S.kills++; addScore(S, e.boss ? 300 : 50);
    const drop = why === 'venom' || why === 'tmp' ? (lv(S, 'venom') >= 2 ? 2 : 1) : 0;
    if (drop) { const seen = new Set(); e.body.forEach((p, i) => { const k = key(p.x, p.y); if (i % (drop === 2 ? 1 : 2) === 0 && !seen.has(k) && !S.walls.has(k) && !S.tmp.has(k)) { seen.add(k); spawnFood(S, p) } }) }
    S.log.push(e.boss ? 'boss' : 'kill');
  }
  function eatAt(S, x, y) {
    const i = S.foods.findIndex(o => o.x === x && o.y === y); if (i < 0) return false;
    const fd = S.foods.splice(i, 1)[0]; S.eatenC[fd.c]++;
    S.combo = fd.c === S.last ? S.combo + 1 : 1; S.last = fd.c;
    addScore(S, 10); const cn = lv(S, 'glutton') >= 2 ? 2 : 3;
    if (S.combo >= cn && S.combo % cn === 0) { addScore(S, 30); S.log.push('combo') }
    S.eaten += lv(S, 'glutton') ? 2 : 1; S.grow = (S.grow || 0) + 1; S.log.push('eat');
    if (S.foods.length < 3) spawnFood(S);
    return true;
  }
  function hit(S) { if (S.shield > 0) { S.shield--; S.queue = []; S.log.push('shield'); return false } S.dead = true; S.log.push('dead'); return true }

  function step(S) {
    if (S.dead || S.choice) return;
    S.steps++;
    if (S.queue.length) S.dir = S.queue.shift();
    const h = S.snake[0], [dx, dy] = DIRS[S.dir];
    let { x, y } = wrapPos(S, h.x + dx, h.y + dy);
    if (!inB(x, y)) { hit(S); return }
    const k = key(x, y);
    if (S.walls.has(k) || S.tmp.has(k)) {
      if (S.phase > 0 && S.walls.has(k)) { S.phase--; S.log.push('phase') } else { hit(S); return }
    }
    for (let i = 0; i < S.snake.length - 1; i++) if (key(S.snake[i].x, S.snake[i].y) === k && i > 0) { hit(S); return }
    for (const e of S.enemies) {
      const t = e.body[e.body.length - 1];
      for (let i = 0; i < e.body.length; i++) if (key(e.body[i].x, e.body[i].y) === k) {
        if (i === e.body.length - 1 || (t.x === x && t.y === y)) { // 咬尾巴
          e.body.splice(-3); addScore(S, 20); S.log.push('bite'); if (e.body.length < 3) killEnemy(S, e, 'venom'); break;
        }
        hit(S); return;
      }
      if (S.dead) return;
    }
    S.snake.unshift({ x, y });
    if (!eatAt(S, x, y)) { if (S.grow > 0) S.grow--; else S.snake.pop() } else if (S.grow > 0) S.grow--;
    // 進出口
    if (S.exit && S.exit.x === x && S.exit.y === y) { clearFloor(S); return }
    // 尾巴變牆
    const tw = lv(S, 'tailwall');
    if (tw && S.steps % (11 - 2 * tw) === 0) { const t = S.snake[S.snake.length - 1]; const tk = key(t.x, t.y); if (tk !== k) S.tmp.set(tk, 28) }
    for (const [tk, v] of S.tmp) { if (v <= 1) S.tmp.delete(tk); else S.tmp.set(tk, v - 1) }
    // 分身
    if (S.ghost) {
      const g = { x: W - 1 - x, y }; S.ghost.unshift(g); S.ghost.pop(); eatAt(S, g.x, g.y);
      if (lv(S, 'twin') >= 2) for (const e of S.enemies.slice()) for (let i = 1; i < e.body.length; i++) if (e.body[i].x === g.x && e.body[i].y === g.y) { e.body.splice(i); addScore(S, 20); if (e.body.length < 3) killEnemy(S, e, 'venom'); break }
    }
    // 磁吸
    const mg = lv(S, 'magnet');
    if (mg && S.steps % 2 === 0) {
      const heads = [S.snake[0]]; if (S.ghost && lv(S, 'twin') >= 2) heads.push(S.ghost[0]);
      for (const fd of S.foods) for (const hh of heads) {
        const d = Math.abs(fd.x - hh.x) + Math.abs(fd.y - hh.y); if (d > mg + 1 || d === 0) continue;
        const nx = fd.x + Math.sign(hh.x - fd.x) * (fd.x !== hh.x ? 1 : 0), ny = fd.y + (fd.x === hh.x ? Math.sign(hh.y - fd.y) : 0);
        if (!S.walls.has(key(nx, ny)) && !S.tmp.has(key(nx, ny)) && !S.foods.some(o => o.x === nx && o.y === ny)) { fd.x = nx; fd.y = ny }
        break;
      }
      eatAt(S, x, y);
    }
    // 敵蛇
    const ev = S.floor >= 4 ? 1 : 2;
    for (const e of S.enemies.slice()) if (e.boss ? S.steps % 3 !== 0 : S.steps % ev === 0) moveEnemy(S, e);
    if (S.dead) return;
    if (!S.exit && S.eaten >= S.need && !S.enemies.some(e => e.boss)) { S.exit = freeCell(S, 5); S.log.push('exit') }
  }
  function moveEnemy(S, e) {
    const h = e.body[0], ph = S.snake[0];
    let tgt = null, bd = 1e9;
    if (e.boss) tgt = { x: ph.x + DIRS[S.dir][0] * 2, y: ph.y + DIRS[S.dir][1] * 2 };
    else for (const fd of S.foods) { const d = Math.abs(fd.x - h.x) + Math.abs(fd.y - h.y); if (d < bd) { bd = d; tgt = fd } }
    const careless = !e.boss && S.rnd() < .08;
    let best = null, bs = 1e9;
    for (const d of [e.dir, (e.dir + 1) % 4, (e.dir + 3) % 4]) {
      const nx = h.x + DIRS[d][0], ny = h.y + DIRS[d][1], k = key(nx, ny);
      let bad = !inB(nx, ny) || S.walls.has(k) || S.tmp.has(k);
      if (!bad) for (const z of S.enemies) for (let i = 0; i < z.body.length - 1; i++) if (key(z.body[i].x, z.body[i].y) === k) bad = true;
      if (!bad && !careless) for (const p of S.snake) if (key(p.x, p.y) === k) bad = true;
      const sc = (bad ? 1000 : 0) + (tgt ? Math.abs(tgt.x - nx) + Math.abs(tgt.y - ny) : 0) + S.rnd() * .9;
      if (sc < bs) { bs = sc; best = d }
    }
    e.dir = best; const nx = h.x + DIRS[best][0], ny = h.y + DIRS[best][1], k = key(nx, ny);
    if (!inB(nx, ny) || S.walls.has(k)) { killEnemy(S, e, 'crash'); return }
    if (S.tmp.has(k)) { killEnemy(S, e, 'tmp'); return }
    for (const z of S.enemies) if (z !== e) for (const p of z.body) if (p.x === nx && p.y === ny) { killEnemy(S, e, 'crash'); return }
    for (let i = 0; i < S.snake.length; i++) if (S.snake[i].x === nx && S.snake[i].y === ny) {
      if (i === 0) { if (!hit(S)) killEnemy(S, e, 'venom'); return }
      if (lv(S, 'venom')) { killEnemy(S, e, 'venom'); return }
      S.snake.splice(i); S.log.push('cut'); killEnemy(S, e, 'crash'); return;
    }
    e.body.unshift({ x: nx, y: ny });
    const fi = S.foods.findIndex(o => o.x === nx && o.y === ny);
    if (fi >= 0) { S.foods.splice(fi, 1); e.grow++; if (S.foods.length < 3) spawnFood(S) }
    if (e.grow > 0) e.grow--; else e.body.pop();
  }
  function clearFloor(S) {
    addScore(S, 100 * S.floor); S.len = Math.min(12, S.snake.length); S.log.push('floor');
    // 三選一：吃越多的顏色越容易出
    const pool = Object.keys(MUTS).filter(m => lv(S, m) < MUTS[m].max), pick = [];
    while (pick.length < 3 && pool.length) {
      const ws = pool.map(m => 1 + S.eatenC[MUTS[m].c] * .5), tot = ws.reduce((a, b) => a + b, 0);
      let r = S.rnd() * tot, i = 0; while (r > ws[i]) r -= ws[i++];
      pick.push(pool.splice(Math.min(i, pool.length - 1), 1)[0]);
    }
    S.choice = pick.length ? pick : null; if (!S.choice) nextFloor(S);
  }
  function choose(S, m) { if (!S.choice || !S.choice.includes(m)) return false; S.muts[m] = lv(S, m) + 1; S.choice = null; nextFloor(S); return true }
  function tickMs(S) { return Math.max(90, 235 - 18 * lv(S, 'speed') - 5 * S.floor) }
  const total = S => S.floor * 100000 + Math.min(99999, S.score);
  const validScore = s => Number.isInteger(s) && s >= 100000 && s <= 9999999;
  const api = { W, H, DIRS, MUTS, COLORS, rng, hashStr, twDate, key, newRun, nextFloor, step, turn, choose, tickMs, total, validScore, spawnFood, occupied, moveEnemy };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SE = api;
})(this);
