/* 屋頂跑酷：純邏輯（瀏覽器 window.PK、node module.exports）。座標 y 往下；1 公尺＝20px；固定步長 1/120 秒。 */
(function (root) {
  'use strict';
  const DT = 1 / 120, PX_M = 20, W = 22, H_STAND = 40, H_SLIDE = 20;
  const G = 2300, JUMP_V = 760, DJUMP_V = 690, WALL_V = 720, HOLD_MAX = 0.24, HOLD_G = 0.42;
  const COYOTE = 0.1, BUFFER = 0.13, WALL_GRAB = 0.75, STEP_UP = 14;
  const SPEED0 = 290, SPEED_MAX = 640, DEATH_Y = 760;
  const POW = { shield: 0, feather: 10, magnet: 9, slow: 5 };

  function hashStr(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }
  function twDate(t) { const d = new Date((t == null ? Date.now() : t) + 8 * 3600e3); return d.toISOString().slice(0, 10) }
  function dailySeed(day) { return hashStr('pk' + day) }
  // mulberry32，狀態放在 s.rs 才能整個 state 複製
  function rnd(s) { let t = (s.rs = (s.rs + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const rr = (s, a, b) => a + (b - a) * rnd(s);
  const meters = x => Math.max(0, Math.floor(x / PX_M));
  const speedAt = x => Math.min(SPEED_MAX, SPEED0 + meters(x) * 0.13);

  function newState(seed) {
    const s = {
      seed: seed >>> 0, rs: seed >>> 0, t: 0, x: 60, y: 420, vy: 0, ground: true, wall: -1, wallT: 0, coyote: 0, buf: 0, holdT: 9,
      slide: false, jumps: 0, wj: 0, prevJ: false, shield: 0, inv: 0, feather: 0, magnet: 0, slow: 0, coins: 0, dead: false, why: '',
      bld: [], obs: [], items: [], genX: 0, top: 420, nb: 0, fx: [], ev: []
    };
    s.bld.push({ i: s.nb++, x0: -400, x1: 900, top: 420 }); s.genX = 900;
    coinRow(s, 360, 860, 420);
    gen(s, 2400);
    return s;
  }

  function coinRow(s, a, b, top, lift) { for (let x = a; x <= b; x += 34) s.items.push({ x, y: top - (lift || 30), k: 'coin' }) }

  // 地形產生：一棟一棟往前接，難度看距離
  function gen(s, until) {
    while (s.genX < until) {
      const sp = speedAt(s.genX), d = Math.min(1, meters(s.genX) / 2600), T = s.top;
      let kind = 'roof', r = rnd(s);
      if (s.genX > 1600 && r < 0.1 + 0.08 * d) kind = 'wall';
      let gap, top;
      if (kind === 'wall') { gap = 0; top = Math.max(200, T - rr(s, 110, 160 + 50 * d)) }
      else {
        const gMax = Math.max(80, sp * (0.30 + 0.20 * d));
        gap = rr(s, 60, gMax);
        const big = gap > sp * 0.38;
        top = T + (big ? rr(s, 0, 120) : rr(s, -70, 120));
        if (top < 230) top = 230 + rr(s, 0, 40); if (top > 540) top = 540 - rr(s, 0, 60);
        if (top < T - 75) top = T - 75;
      }
      const x0 = s.genX + gap, w = Math.max(sp * 0.85, rr(s, 380, 1000) - 300 * d), x1 = x0 + w;
      const b = { i: s.nb++, x0, x1, top: Math.round(top), wall: kind === 'wall' };
      s.bld.push(b);
      // 跨縫金幣弧
      if (gap > 90 && rnd(s) < 0.45) { for (let k = 1; k < 5; k++) { const f = k / 5; s.items.push({ x: s.genX + gap * f, y: Math.min(T, b.top) - 70 - Math.sin(f * Math.PI) * 50, k: 'coin' }) } }
      // 屋頂障礙
      const minSp = sp * 0.85, startX = x0 + (b.wall ? 180 : 150);
      let ox = startX + rr(s, 0, 140);
      while (ox < x1 - sp * 0.75) {
        if (rnd(s) < 0.35 + 0.35 * d) {
          const hi = meters(ox) > 150 && rnd(s) < 0.42;
          if (hi) { const ow = rr(s, 50, 110 + 120 * d); s.obs.push({ x: ox, w: ow, y0: b.top - 130, y1: b.top - 27, k: 'sign', b: b.i }); ox += ow }
          else { const oh = rr(s, 22, 32 + 14 * d), ow = rr(s, 26, 48); s.obs.push({ x: ox, w: ow, y0: b.top - oh, y1: b.top, k: 'vent', b: b.i }); ox += ow }
          ox += minSp + rr(s, 0, 160);
        } else {
          if (rnd(s) < 0.35) { const e = Math.min(x1 - 60, ox + 170); coinRow(s, ox, e, b.top) }
          ox += rr(s, 120, 260);
        }
      }
      // 道具：約每 6 棟一個
      if (meters(x0) > 60 && rnd(s) < 0.16) {
        const ks = ['shield', 'feather', 'magnet', 'slow'], k = ks[Math.floor(rnd(s) * 4)];
        const ix = x0 + Math.min(w - 40, rr(s, 40, 120));
        if (!s.obs.some(o => o.b === b.i && ix > o.x - 40 && ix < o.x + o.w + 40)) s.items.push({ x: ix, y: b.top - 34, k });
      }
      s.genX = x1; s.top = b.top;
    }
  }

  function support(s, x) { // 腳下那棟（x 範圍跟玩家重疊）
    let best = null;
    for (const b of s.bld) if (x + W > b.x0 + 2 && x < b.x1 - 2 && (!best || b.top < best.top)) best = b;
    return best;
  }
  function hitBox(s) { const h = s.slide ? H_SLIDE : H_STAND; return [s.x + 3, s.y - h + 3, s.x + W - 3, s.y - 1] }
  const ov = (a, o) => a[0] < o.x + o.w && a[2] > o.x && a[1] < o.y1 && a[3] > o.y0;

  // in: { j: 跳鍵按著, d: 滑鏟鍵按著 }
  function step(s, inp) {
    if (s.dead) return s;
    const dt = DT; s.t += dt; s.ev.length = 0;
    const j = !!inp.j, dn = !!inp.d;
    if (j && !s.prevJ) s.buf = BUFFER;
    s.prevJ = j;
    for (const k of ['feather', 'magnet', 'slow', 'inv']) if (s[k] > 0) s[k] = Math.max(0, s[k] - dt);
    const sp = speedAt(s.x) * (s.slow > 0 ? 0.65 : 1);
    s.sp = sp;

    // 跳（含緩衝、土狼、蹬牆、二段）
    if (s.buf > 0) {
      if (s.wall >= 0 && s.wj < 3) { s.wj++; s.vy = -WALL_V; s.wallT = WALL_GRAB; s.holdT = 0; s.buf = 0; s.ev.push('wj'); s.slide = false }
      else if (s.ground || s.coyote > 0) { s.vy = -JUMP_V; s.ground = false; s.coyote = 0; s.holdT = 0; s.buf = 0; s.slide = false; s.ev.push('j') }
      else if (s.jumps > 0) { s.vy = -DJUMP_V; s.jumps--; s.holdT = 0; s.buf = 0; s.ev.push('dj') }
      else s.buf -= dt;
    }
    if (s.coyote > 0) s.coyote -= dt;

    // 水平
    const xOld = s.x;
    if (s.wall < 0) s.x += sp * dt;
    // 撞到下一棟的側面：小落差直接踏上去，太高就貼牆
    for (const b of s.bld) {
      if (b.x0 >= xOld + W - 0.01 && b.x0 < s.x + W && s.y > b.top + 0.5) {
        if (s.y - b.top <= STEP_UP) { s.y = b.top; s.vy = 0; s.ground = true; continue }
        s.x = b.x0 - W; s.wall = b.i; s.wallT = WALL_GRAB; s.ground = false; s.slide = false;
        if (s.vy > 0) s.vy *= 0.3; s.ev.push('grab');
      }
    }

    // 垂直
    const yOld = s.y;
    if (s.wall >= 0) {
      const b = s.bld.find(q => q.i === s.wall);
      s.wallT -= dt;
      let g = G * (s.wallT > 0 && s.vy > 0 ? 0.3 : 1);
      if (j && s.vy < 0 && s.holdT < HOLD_MAX) { g *= HOLD_G; s.holdT += dt }
      s.vy += g * dt; if (s.wallT > 0 && s.vy > 170) s.vy = 170;
      s.y += s.vy * dt;
      if (!b || s.y <= b.top) { s.wall = -1; if (b && s.vy >= 0) { s.y = b.top; s.ground = true; s.vy = 0; s.wj = 0 } }
    } else if (!s.ground) {
      let g = G;
      if (j && s.vy < 0 && s.holdT < HOLD_MAX) { g *= HOLD_G; s.holdT += dt }
      if (dn && s.vy > -200) g += 2600; // 空中按滑鏟＝快速下墜
      s.vy += g * dt; if (s.vy > 1400) s.vy = 1400;
      s.y += s.vy * dt;
      if (s.vy >= 0) {
        const b = support(s, s.x);
        if (b && yOld <= b.top + 0.5 && s.y >= b.top) { s.y = b.top; s.vy = 0; s.ground = true; s.wj = 0; s.jumps = s.feather > 0 ? 1 : 0; s.ev.push('land') }
      }
    } else {
      const b = support(s, s.x);
      if (!b || b.top > s.y + 0.5) { s.ground = false; s.coyote = COYOTE; s.vy = 0; s.jumps = s.feather > 0 ? 1 : 0 }
    }
    if (s.ground && s.feather > 0) s.jumps = 1;

    // 滑鏟：地面按住才滑；放開時頭上有招牌就繼續滑
    if (s.ground) {
      if (dn) s.slide = true;
      else if (s.slide) { const hb = [s.x + 3, s.y - H_STAND + 3, s.x + W - 3, s.y - 1]; if (!s.obs.some(o => o.k === 'sign' && ov(hb, o))) s.slide = false }
    } else if (s.slide && !dn) s.slide = false;

    // 障礙
    const hb = hitBox(s);
    for (const o of s.obs) {
      if (o.gone || o.x > s.x + 60 || o.x + o.w < s.x - 10) continue;
      if (ov(hb, o)) {
        if (s.inv > 0) continue;
        if (s.shield) { s.shield = 0; s.inv = 0.9; o.gone = 1; s.ev.push('shieldhit'); continue }
        s.dead = true; s.why = o.k === 'sign' ? '撞上招牌' : '絆到水塔'; s.ev.push('die'); return s;
      }
    }
    // 掉下去
    if (s.y > DEATH_Y) {
      if (s.shield) { s.shield = 0; s.inv = 1; s.y = DEATH_Y - 10; s.vy = -1320; s.wall = -1; s.jumps = 1; s.ev.push('rescue') }
      else { s.dead = true; s.why = '掉下去了'; s.ev.push('die'); return s }
    }

    // 撿東西
    const cx = s.x + W / 2, cy = s.y - (s.slide ? 10 : 20);
    for (const it of s.items) {
      if (it.got || it.x > s.x + 220 || it.x < s.x - 220) continue;
      if (it.k === 'coin' && s.magnet > 0) { const dx = cx - it.x, dy = cy - it.y, d = Math.hypot(dx, dy); if (d < 170) { const v = Math.min(d, 900 * dt); it.x += dx / d * v + sp * dt; it.y += dy / d * v } }
      if (Math.abs(it.x - cx) < 22 && Math.abs(it.y - cy) < 28) {
        it.got = 1;
        if (it.k === 'coin') { s.coins++; s.ev.push('coin') }
        else { if (it.k === 'shield') s.shield = 1; else s[it.k] = POW[it.k]; if (it.k === 'feather') s.jumps = 1; s.ev.push('pow:' + it.k) }
      }
    }

    // 往前產地形、丟掉後面的
    if (s.genX < s.x + 2400) gen(s, s.x + 2400);
    if (s.bld.length > 24) { const cut = s.x - 600; s.bld = s.bld.filter(b => b.x1 > cut); s.obs = s.obs.filter(o => o.x + o.w > cut); s.items = s.items.filter(i => i.x > cut && !i.got) }
    return s;
  }

  const dist = s => meters(s.x - 60);
  const clone = s => { const c = Object.assign({}, s); c.bld = s.bld.map(o => Object.assign({}, o)); c.obs = s.obs.map(o => Object.assign({}, o)); c.items = s.items.map(o => Object.assign({}, o)); c.fx = []; c.ev = []; return c };
  function validScore(n) { return Number.isInteger(n) && n >= 10 && n <= 200000 }

  const API = { DT, PX_M, W, H_STAND, H_SLIDE, G, JUMP_V, COYOTE, BUFFER, SPEED0, SPEED_MAX, DEATH_Y, POW, hashStr, twDate, dailySeed, speedAt, meters, newState, step, dist, clone, validScore, support };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.PK = API;
})(typeof self !== 'undefined' ? self : this);
