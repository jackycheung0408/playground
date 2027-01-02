/* 爆米花大亂鬥：規則與 AI（瀏覽器 window.BM／node 共用）
 * 11×13 格，(奇,奇) 是柱子。座標單位：一格 U=120，60 步／秒。
 * 格子 g：0 空地、1 柱／牆、2 木箱。item：0 無、1 辣椒(火力) 2 爆米花袋(炸彈數) 3 拖鞋(速度) 4 踢 5 穿箱 6 鍋蓋盾 */
(function (root) {
  'use strict';
  const W = 11, H = 13, U = 120, TPS = 60;
  const FUSE = 150, FLAME = 36, SHRINK_AT = 120 * TPS, SHRINK_EVERY = 20, GRACE = 75, AFTER = 25 * TPS;
  const E = 0, WALL = 1, BRICK = 2;
  const ITEMS = ['', '火力', '炸彈', '速度', '踢', '穿箱', '盾'];
  const DX = [0, 0, 1, 0, -1], DY = [0, -1, 0, 1, 0];   // 1 上 2 右 3 下 4 左
  const SPAWN = [[0, 0], [W - 1, H - 1], [W - 1, 0], [0, H - 1]];
  const idx = (x, y) => y * W + x, inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const cellOf = v => Math.floor(v / U), mid = c => c * U + U / 2;

  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

  // 縮圈順序：外圈往內，順時針，留中間 3×5
  const SPIRAL = (() => {
    const out = [];
    for (let r = 0; r < 4; r++) {
      const x0 = r, y0 = r, x1 = W - 1 - r, y1 = H - 1 - r;
      for (let x = x0; x <= x1; x++) out.push(idx(x, y0));
      for (let y = y0 + 1; y <= y1; y++) out.push(idx(x1, y));
      for (let x = x1 - 1; x >= x0; x--) out.push(idx(x, y1));
      for (let y = y1 - 1; y > y0; y--) out.push(idx(x0, y));
    }
    return out;
  })();
  const END_AT = SHRINK_AT + SPIRAL.length * SHRINK_EVERY + AFTER;

  function newRound(opt) {
    const R = rng(opt.seed || 1), n = opt.n || 4;
    const g = new Uint8Array(W * H), item = new Uint8Array(W * H);
    const safe = new Set();
    for (const [sx, sy] of SPAWN) for (const [dx, dy] of [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]]) {
      const x = sx ? sx - dx : dx, y = sy ? sy - dy : dy; safe.add(idx(x, y));
    }
    const bag = [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 4, 5, 6];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = idx(x, y);
      if (x % 2 === 1 && y % 2 === 1) g[i] = WALL;
      else if (!safe.has(i) && R() < (opt.brick || 0.74)) { g[i] = BRICK; if (R() < 0.42 && opt.items !== false) item[i] = bag[Math.floor(R() * bag.length)] }
    }
    const players = [];
    for (let i = 0; i < n; i++) {
      const [sx, sy] = SPAWN[i];
      players.push({ id: i, x: mid(sx), y: mid(sy), alive: true, pow: 2, max: 1, spd: 0, kick: false, pierce: false, shield: false, inv: 0, used: 0, dir: 0, face: 3, walk: 0, remote: false, killer: -2, diedAt: -1 });
      if (i && opt.foe) Object.assign(players[i], opt.foe);   // 闖關：電腦開場加成
    }
    return { t: 0, g, item, fl: new Uint8Array(W * H), flOwner: new Int8Array(W * H).fill(-1), players, bombs: [], bid: 0, shrink: 0, endT: -1, over: false, winner: -1, events: [] };
  }

  // 闖關 30 關（3 章）：ai 電腦數、lv 電腦等級、brick 木箱密度、items 有沒有道具、foe 電腦開場加成
  // s:[二星秒數, 三星秒數]。關卡由機器人量過關率後排成有起伏的曲線（_dev/tools/gen_stages.cjs）
  const STAGES = [
    { n: '開張第一天', ai: 1, lv: 0, s: [85, 56] },
    { n: '試吃攤', ai: 1, lv: 1, s: [77, 53] },
    { n: '兩個一起上', ai: 2, lv: 0, s: [64, 42] },
    { n: '隔壁攤', ai: 1, lv: 2, s: [69, 53] },
    { n: '三面包圍', ai: 3, lv: 1, s: [109, 75] },
    { n: '倉庫清貨', ai: 1, lv: 2, brick: 0.95, foe: { pow: 4 }, t: '木箱超多、電腦火力大', s: [83, 40] },
    { n: '空曠廣場', ai: 2, lv: 0, brick: 0.3, t: '木箱很少', s: [72, 47] },
    { n: '空地混戰', ai: 3, lv: 0, brick: 0.3, t: '木箱很少', s: [81, 44] },
    { n: '塞爆的巷子', ai: 2, lv: 1, brick: 0.95, foe: { spd: 1 }, t: '木箱超多、電腦走得快', s: [87, 58] },
    { n: '街口惡霸', ai: 2, lv: 3, s: [66, 49] },
    { n: '熱身一下', ai: 1, lv: 1, brick: 0.3, foe: { spd: 1 }, t: '木箱很少、電腦走得快', s: [47, 29] },
    { n: '散場空地', ai: 2, lv: 1, brick: 0.3, t: '木箱很少', s: [77, 31] },
    { n: '什麼都沒有', ai: 1, lv: 2, items: false, t: '沒有道具', s: [98, 53] },
    { n: '滿地紙箱', ai: 3, lv: 1, brick: 0.95, t: '木箱超多', s: [103, 59] },
    { n: '空手對決', ai: 1, lv: 5, items: false, foe: { spd: 1 }, t: '沒有道具、電腦走得快', s: [122, 52] },
    { n: '辣椒進貨', ai: 2, lv: 1, foe: { pow: 4 }, t: '電腦火力大', s: [72, 47] },
    { n: '鍋蓋出現', ai: 2, lv: 1, foe: { shield: true }, t: '電腦有鍋蓋盾', s: [124, 75] },
    { n: '嗆辣三人組', ai: 3, lv: 3, foe: { pow: 4 }, t: '電腦火力大', s: [77, 48] },
    { n: '老手上場', ai: 1, lv: 4, foe: { pow: 4 }, t: '電腦火力大', s: [74, 57] },
    { n: '總舖師', ai: 2, lv: 3, brick: 0.95, foe: { shield: true }, t: '木箱超多、電腦有鍋蓋盾', s: [93, 58] },
    { n: '紙箱大軍', ai: 3, lv: 1, brick: 0.95, foe: { pow: 4 }, t: '木箱超多、電腦火力大', s: [78, 59] },
    { n: '鍋蓋軍團', ai: 3, lv: 0, foe: { shield: true }, t: '電腦有鍋蓋盾', s: [104, 83] },
    { n: '宵夜場', ai: 3, lv: 2, s: [108, 79] },
    { n: '快腿攤主', ai: 1, lv: 4, foe: { spd: 1 }, t: '電腦走得快', s: [74, 52] },
    { n: '空地追逐', ai: 2, lv: 3, brick: 0.3, foe: { spd: 1 }, t: '木箱很少、電腦走得快', s: [50, 37] },
    { n: '辣翻全場', ai: 2, lv: 3, brick: 0.3, foe: { pow: 4 }, t: '木箱很少、電腦火力大', s: [65, 41] },
    { n: '赤手空拳', ai: 2, lv: 5, items: false, t: '沒有道具', s: [104, 44] },
    { n: '高手過招', ai: 2, lv: 5, brick: 0.3, t: '木箱很少', s: [62, 25] },
    { n: '鐵鍋防線', ai: 2, lv: 3, foe: { shield: true }, t: '電腦有鍋蓋盾', s: [93, 78] },
    { n: '夜市霸王', ai: 1, lv: 6, foe: { shield: true }, t: '電腦有鍋蓋盾', s: [96, 86] },
  ];

  const bombAt = (S, x, y) => S.bombs.find(b => b.x === x && b.y === y);
  function passable(S, x, y, p) {
    if (!inb(x, y) || S.g[idx(x, y)] !== E) return false;
    const b = bombAt(S, x, y);
    return !b || (p && (b.pass & (1 << p.id)) !== 0);
  }
  const speedOf = p => 6 + p.spd;   // 單位／步

  // 走一步（含轉角輔助、踢炸彈）。回傳擋住的炸彈（若有）
  function moveP(S, p, d, s) {
    const ax = (d === 2 || d === 4) ? 0 : 1, b = 1 - ax, sg = (d === 2 || d === 3) ? 1 : -1;
    const pos = [p.x, p.y], c = [cellOf(p.x), cellOf(p.y)];
    const off = [pos[0] - mid(c[0]), pos[1] - mid(c[1])];
    const at = (da, db) => { const q = [c[0], c[1]]; q[ax] += da; q[b] += db; return q };
    const free = q => passable(S, q[0], q[1], p);
    const n = at(sg, 0);
    let hit = null;
    if (free(n)) {
      if (off[b] !== 0) { const a = Math.min(s, Math.abs(off[b])); pos[b] -= Math.sign(off[b]) * a; s -= a }
      if (s > 0) {
        pos[ax] += sg * s;
        if (!free(at(2 * sg, 0))) { const lim = mid(n[ax]); if ((pos[ax] - lim) * sg > 0) pos[ax] = lim }
      }
    } else if (off[ax] * sg < 0) {
      pos[ax] += sg * Math.min(s, -off[ax] * sg);
    } else {
      const sb = Math.sign(off[b]);
      if (sb !== 0 && Math.abs(off[b]) > U * 0.1 && free(at(sg, sb)) && free(at(0, sb))) pos[b] += sb * s;
      else if (inb(n[0], n[1])) hit = bombAt(S, n[0], n[1]) || null;
    }
    p.x = pos[0]; p.y = pos[1];
    if (hit && p.kick && !hit.slide) { hit.slide = d; S.events.push({ k: 'kick', id: p.id }) }
    return hit;
  }
  // 遠端玩家（位置由對方回報）：方向推著炸彈也要能踢
  function tryKick(S, p) {
    if (!p.kick || !p.dir) return;
    const cx = cellOf(p.x), cy = cellOf(p.y), ox = p.x - mid(cx), oy = p.y - mid(cy);
    const d = p.dir, ax = DX[d] !== 0;
    if (Math.abs(ax ? oy : ox) > U * 0.2 || (ax ? ox * DX[d] : oy * DY[d]) < -U * 0.2) return;
    const bb = bombAt(S, cx + DX[d], cy + DY[d]);
    if (bb && !bb.slide) { bb.slide = d; S.events.push({ k: 'kick', id: p.id }) }
  }

  function placeBomb(S, p, x, y) {
    if (!p.alive || p.used >= p.max) return false;
    if (x == null) { x = cellOf(p.x); y = cellOf(p.y) }
    if (!inb(x, y) || S.g[idx(x, y)] !== E || bombAt(S, x, y)) return false;
    let pass = 0;
    for (const q of S.players) if (q.alive && cellOf(q.x) === x && cellOf(q.y) === y) pass |= 1 << q.id;
    S.bombs.push({ id: ++S.bid, x, y, px: mid(x), py: mid(y), t: FUSE, pow: p.pow, pierce: p.pierce, owner: p.id, pass, slide: 0 });
    p.used++; S.events.push({ k: 'drop', id: p.id, x, y });
    return true;
  }

  // 一顆炸彈會燒到的格子（不改狀態）
  function blastCells(S, x, y, pow, pierce) {
    const out = [idx(x, y)];
    for (let d = 1; d <= 4; d++) for (let k = 1; k <= pow; k++) {
      const qx = x + DX[d] * k, qy = y + DY[d] * k;
      if (!inb(qx, qy)) break;
      const c = S.g[idx(qx, qy)];
      if (c === WALL) break;
      out.push(idx(qx, qy));
      if (c === BRICK && !pierce) break;
    }
    return out;
  }

  function explodeAll(S, first) {
    const q = [first], broke = [];
    first.t = 0;
    while (q.length) {
      const b = q.shift();
      const k = S.bombs.indexOf(b); if (k < 0) continue;
      S.bombs.splice(k, 1);
      const ow = S.players[b.owner]; if (ow) ow.used = Math.max(0, ow.used - 1);
      S.events.push({ k: 'boom', x: b.x, y: b.y, owner: b.owner });
      for (const i of blastCells(S, b.x, b.y, b.pow, b.pierce)) {
        const x = i % W, y = (i - x) / W;
        if (S.g[i] === BRICK) { broke.push(i); }
        else if (S.item[i]) { S.item[i] = 0; S.events.push({ k: 'burn', i }) }
        S.fl[i] = FLAME; S.flOwner[i] = b.owner;
        const o = bombAt(S, x, y);
        if (o && !q.includes(o)) { o.t = 0; q.push(o) }
      }
    }
    for (const i of broke) if (S.g[i] === BRICK) { S.g[i] = E; S.events.push({ k: 'brick', i }) }
  }

  function kill(S, p, killer) {
    p.alive = false; p.killer = killer; p.diedAt = S.t; p.dir = 0;
    S.events.push({ k: 'die', id: p.id, by: killer });
  }

  // 推進一步。inp[i] = {d, b}（b=這步按了炸彈）。p.remote 的玩家不在這裡移動（位置外部給）
  function step(S, inp) {
    if (S.over) return;
    S.t++; S.events = [];
    for (let i = 0; i < S.fl.length; i++) if (S.fl[i]) S.fl[i]--;
    S.players.forEach((p, i) => {
      if (!p.alive) return;
      if (p.inv) p.inv--;
      const v = (inp && inp[i]) || {};
      if (!p.remote) {
        p.dir = v.d || 0;
        if (p.dir) { p.face = p.dir; const x0 = p.x, y0 = p.y; moveP(S, p, p.dir, speedOf(p)); p.walk += Math.abs(p.x - x0) + Math.abs(p.y - y0) }
      } else tryKick(S, p);
      if (v.b) placeBomb(S, p, v.bx, v.by);
    });
    // 離開炸彈格就不能再穿回去
    for (const b of S.bombs) if (b.pass) for (const p of S.players)
      if ((b.pass & (1 << p.id)) && (!p.alive || cellOf(p.x) !== b.x || cellOf(p.y) !== b.y)) b.pass &= ~(1 << p.id);
    // 滑行中的炸彈
    for (const b of S.bombs) if (b.slide) {
      const d = b.slide, ax = DX[d] ? 'px' : 'py', sg = DX[d] || DY[d];
      if (b.to == null) {
        const nx = b.x + DX[d], ny = b.y + DY[d];
        const blocked = !inb(nx, ny) || S.g[idx(nx, ny)] !== E || S.item[idx(nx, ny)] || bombAt(S, nx, ny) ||
          S.players.some(p => p.alive && cellOf(p.x) === nx && cellOf(p.y) === ny);
        if (blocked) { b.slide = 0; continue }
        b.to = (DX[d] ? b.x : b.y) + sg;
      }
      const tgt = mid(b.to);
      let v = b[ax] + sg * 14; if ((v - tgt) * sg >= 0) { v = tgt; b.to = null } b[ax] = v;
      b.x = cellOf(b.px); b.y = cellOf(b.py);
      if (S.fl[idx(b.x, b.y)]) b.t = 1;
    }
    for (const b of S.bombs) if (!b.slide && S.fl[idx(b.x, b.y)] && b.t > 1) b.t = 1;
    for (const b of S.bombs.slice()) if (S.bombs.includes(b) && --b.t <= 0) explodeAll(S, b);
    // 縮圈
    if (S.t >= SHRINK_AT && S.shrink < SPIRAL.length && (S.t - SHRINK_AT) % SHRINK_EVERY === 0) {
      const i = SPIRAL[S.shrink++], x = i % W, y = (i - x) / W;
      S.g[i] = WALL; S.item[i] = 0; S.fl[i] = 0;
      const b = bombAt(S, x, y); if (b) { S.bombs.splice(S.bombs.indexOf(b), 1); const o = S.players[b.owner]; if (o) o.used = Math.max(0, o.used - 1) }
      S.events.push({ k: 'wall', i });
      for (const p of S.players) if (p.alive && cellOf(p.x) === x && cellOf(p.y) === y) kill(S, p, -1);
    }
    for (const p of S.players) {
      if (!p.alive) continue;
      const i = idx(cellOf(p.x), cellOf(p.y));
      if (S.fl[i] && !p.inv) {
        if (p.shield) { p.shield = false; p.inv = 60; S.events.push({ k: 'shield', id: p.id }) }
        else kill(S, p, S.flOwner[i]);
      }
    }
    for (const p of S.players) {
      if (!p.alive) continue;
      const i = idx(cellOf(p.x), cellOf(p.y)), it = S.item[i];
      if (!it || S.g[i] !== E) continue;
      S.item[i] = 0; pickup(p, it); S.events.push({ k: 'pick', id: p.id, it });
    }
    const alive = S.players.filter(p => p.alive);
    if (S.endT < 0 && (alive.length <= 1 || S.t >= END_AT)) S.endT = S.t + (alive.length <= 1 ? GRACE : 0);
    if (S.endT >= 0 && S.t >= S.endT) {
      S.over = true;
      const a = S.players.filter(p => p.alive);
      S.winner = a.length === 1 ? a[0].id : -1;
      S.events.push({ k: 'end', winner: S.winner });
    }
  }
  function pickup(p, it) {
    if (it === 1) p.pow = Math.min(8, p.pow + 1);
    else if (it === 2) p.max = Math.min(8, p.max + 1);
    else if (it === 3) p.spd = Math.min(5, p.spd + 1);
    else if (it === 4) p.kick = true;
    else if (it === 5) p.pierce = true;
    else if (it === 6) p.shield = true;
  }

  // ---------------- AI ----------------
  const INF = 1e9;
  // 每格「什麼時候開始燒、燒到什麼時候」（以現在為 0，含連鎖）
  function dangerMap(S, extra) {
    const n = W * H, ds = new Int32Array(n).fill(INF), de = new Int32Array(n).fill(-1);
    for (let i = 0; i < n; i++) if (S.fl[i]) { ds[i] = 0; de[i] = S.fl[i] }
    const bs = S.bombs.map(b => ({ x: b.x, y: b.y, t: b.t, pow: b.pow, pierce: b.pierce }));
    if (extra) bs.push(extra);
    for (const b of bs) b.cells = blastCells(S, b.x, b.y, b.pow, b.pierce);
    let ch = true;
    while (ch) {
      ch = false;
      for (const a of bs) for (const b of bs) if (a !== b && b.t > a.t && a.cells.includes(idx(b.x, b.y))) { b.t = a.t; ch = true }
    }
    for (const b of bs) for (const c of b.cells) { ds[c] = Math.min(ds[c], b.t); de[c] = Math.max(de[c], b.t + FLAME) }
    if (S.t + 400 >= SHRINK_AT) {   // 快要封起來的格子
      for (let k = S.shrink; k < SPIRAL.length; k++) {
        const tt = SHRINK_AT + k * SHRINK_EVERY - S.t; if (tt > 400) break;
        const c = SPIRAL[k]; ds[c] = Math.min(ds[c], Math.max(0, tt)); de[c] = INF;
      }
    }
    return { ds, de };
  }
  // 從 p 出發的 BFS：每格抵達時間要避開燃燒時段
  function bfs(S, p, dm, margin) {
    const n = W * H, dist = new Int32Array(n).fill(-1), par = new Int32Array(n).fill(-1), arr = new Float64Array(n);
    const tpc = U / speedOf(p), sx = cellOf(p.x), sy = cellOf(p.y), s = idx(sx, sy);
    const off = (Math.abs(p.x - mid(sx)) + Math.abs(p.y - mid(sy))) / speedOf(p);
    dist[s] = 0; arr[s] = 0;
    const q = [s];
    while (q.length) {
      const c = q.shift(), cx = c % W, cy = (c - cx) / W;
      for (let d = 1; d <= 4; d++) {
        const nx = cx + DX[d], ny = cy + DY[d];
        if (!passable(S, nx, ny, null)) continue;
        const ni = idx(nx, ny); if (dist[ni] >= 0) continue;
        const t = arr[c] + tpc + (c === s ? off : 0);
        // 經過這格的時段 [t - tpc/2, t + tpc/2]，不能碰到燃燒
        if (dm.ds[ni] < INF && t + tpc * 0.6 + margin > dm.ds[ni] && t - tpc * 0.6 - margin < dm.de[ni]) continue;
        dist[ni] = dist[c] + 1; par[ni] = c; arr[ni] = t; q.push(ni);
      }
    }
    return { dist, par, arr, s };
  }
  function firstStep(B, target) {
    let c = target; if (c === B.s) return 0;
    while (B.par[c] !== B.s && B.par[c] >= 0) c = B.par[c];
    const sx = B.s % W, sy = (B.s - sx) / W, cx = c % W, cy = (c - cx) / W;
    for (let d = 1; d <= 4; d++) if (sx + DX[d] === cx && sy + DY[d] === cy) return d;
    return 0;
  }
  const calm = (dm, c) => dm.ds[c] >= INF;
  function nearestCalm(S, p, dm, margin) {
    const B = bfs(S, p, dm, margin);
    let best = -1, bd = INF;
    for (let i = 0; i < W * H; i++) if (B.dist[i] >= 0 && calm(dm, i) && B.dist[i] < bd) { bd = B.dist[i]; best = i }
    return { B, best };
  }
  // 等級 0..6：反應、攻擊性、謹慎度
  function aiParams(L) {
    L = Math.max(0, Math.min(6, L | 0));
    return { think: [7, 6, 5, 4, 3, 2, 1][L], aggro: [0.45, 0.6, 0.75, 0.9, 1, 1.1, 1.2][L], margin: [2, 3, 4, 5, 6, 6, 6][L], itemW: [0.7, 0.8, 0.9, 1, 1, 1.1, 1.1][L], slip: [0.02, 0.012, 0.006, 0.003, 0, 0, 0][L], trap: L >= 2 };
  }
  function aiThink(S, i, mem, L) {
    const p = S.players[i], P = aiParams(L);
    if (!p.alive) return { d: 0 };
    const cx = cellOf(p.x), cy = cellOf(p.y), here = idx(cx, cy);
    const centered = Math.abs(p.x - mid(cx)) < speedOf(p) && Math.abs(p.y - mid(cy)) < speedOf(p);
    if (!centered && mem.d) {   // 走到格中央再想；前面被擋住（新炸彈）就馬上重想
      const ox = p.x - mid(cx), oy = p.y - mid(cy), d = mem.d;
      const past = DX[d] ? ox * DX[d] > 0 : oy * DY[d] > 0;
      if (!past || passable(S, cx + DX[d], cy + DY[d], p)) return { d };
      mem.wait = 0;
    }
    if (mem.wait > 0) { mem.wait--; return { d: 0 } }
    mem.wait = P.think - 1;
    const dm = dangerMap(S);
    const R = mem.rnd || (mem.rnd = rng(1234 + i * 77 + (S.t & 1023)));
    // 1. 腳下會燒 → 逃
    if (!calm(dm, here)) {
      const { B, best } = nearestCalm(S, p, dm, P.margin);
      let d = best >= 0 ? firstStep(B, best) : 0;
      if (best < 0) {   // 沒完全安全的地方：去最晚燒的
        let bt = -1, bc = -1;
        for (let k = 0; k < W * H; k++) if (B.dist[k] >= 0 && dm.ds[k] > bt) { bt = dm.ds[k]; bc = k }
        d = bc >= 0 ? firstStep(B, bc) : 0;
      }
      return { d: (mem.d = d) };
    }
    const foes = S.players.filter(q => q.alive && q.id !== i);
    const foeCells = new Set(foes.map(q => idx(cellOf(q.x), cellOf(q.y))));
    const B = bfs(S, p, dm, P.margin);
    const canDrop = p.used < p.max && !bombAt(S, cx, cy);
    const escapeWith = () => {
      const dm2 = dangerMap(S, { x: cx, y: cy, t: FUSE, pow: p.pow, pierce: p.pierce });
      const r = nearestCalm(S, p, dm2, P.margin + 2);
      return r.best >= 0 && r.B.dist[r.best] <= 9 ? r : null;
    };
    // 2. 放炸彈？
    if (canDrop) {
      const cells = blastCells(S, cx, cy, p.pow, p.pierce);
      const hitsFoe = cells.some(c => foeCells.has(c));
      const bricks = cells.filter(c => S.g[c] === BRICK).length;
      let trapFoe = false;
      if (P.trap) {   // 放下去對手就無路可逃 → 必放
        const near = foes.filter(q => Math.abs(cellOf(q.x) - cx) + Math.abs(cellOf(q.y) - cy) <= p.pow + 3);
        if (near.length) {
          const dm2 = dangerMap(S, { x: cx, y: cy, t: FUSE, pow: p.pow, pierce: p.pierce });
          trapFoe = near.some(q => nearestCalm(S, q, dm2, 0).best < 0);
        }
      }
      const want = trapFoe || (hitsFoe && R() < P.aggro) || (bricks > 0 && (mem.goal === here || mem.goal < 0) && R() < 0.9);
      if (want) {
        const r = escapeWith();
        if (r) { const d = firstStep(r.B, r.best); mem.goal = -1; return { d: (mem.d = d), b: true } }
      }
    }
    // 3. 找目標
    let best = -1, bs = -INF;
    for (let c = 0; c < W * H; c++) {
      if (B.dist[c] < 0 || !calm(dm, c)) continue;
      const dist = B.dist[c];
      let sc = -dist * 1.2 + R() * 0.8;
      const it = S.item[c];
      if (it) sc += (it === 6 ? 16 : it === 4 ? 10 : 22) * P.itemW;
      if (p.used < p.max) {
        const cx2 = c % W, cy2 = (c - cx2) / W, cells = blastCells(S, cx2, cy2, p.pow, p.pierce);
        let br = 0, fh = 0;
        for (const k of cells) { if (S.g[k] === BRICK && !S.item[k]) br++; if (foeCells.has(k)) fh++ }
        sc += br * 4 + fh * 18 * P.aggro;
      }
      // 靠近敵人一點
      let md = INF; for (const q of foes) md = Math.min(md, Math.abs(cellOf(q.x) - c % W) + Math.abs(cellOf(q.y) - Math.floor(c / W)));
      if (md < INF) sc -= md * 0.35 * P.aggro;
      if (c === here) sc -= 1.5;
      if (sc > bs) { bs = sc; best = c }
    }
    mem.goal = best;
    let d = best >= 0 ? firstStep(B, best) : 0;
    if (d && P.slip && R() < P.slip) d = 1 + Math.floor(R() * 4);   // 低等級偶爾手滑
    return { d: (mem.d = d) };
  }

  const api = { W, H, U, TPS, FUSE, FLAME, SHRINK_AT, END_AT, SPIRAL, E, WALL, BRICK, ITEMS, DX, DY, SPAWN, idx, cellOf, mid, rng, newRound, step, moveP, placeBomb, passable, blastCells, dangerMap, aiThink, STAGES, aiParams, bombAt, speedOf, tryKick };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BM = api;
})(typeof window !== 'undefined' ? window : globalThis);
