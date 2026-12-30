/* 敲磚仔：20 張自己排的磚牆（台灣主題）。每張 13 欄。
 * . 空　1～8 色磚（1 紅 2 橘 3 黃 4 綠 5 藍 6 紫 7 粉 8 白）　S 鐵磚（要打好幾下）　G 銅磚（打不破）
 * 第 5、10、15、20 張是「大牆關」：又高又密、鐵磚多。 */
(function (root) {
  'use strict';
  const M = [
    ['紅燈籠', [
      '......G......',
      '.....SSS.....',
      '....1111.....'.slice(0, 13),
      '...1111111...',
      '..113333311..',
      '..111111111..',
      '..113333311..',
      '...1111111...',
      '....11111....',
      '.....SSS.....',
      '......3......',
      '.....3.3.....']],
    ['珍奶杯', [
      '.....8.......',
      '......8......',
      '.......8.....',
      '..SSSSSSSSS..',
      '...2222222...',
      '...2222222...',
      '...2222222...',
      '...2626262...',
      '...6262626...',
      '....66666....']],
    ['鐵窗花', [
      'SSSSSSSSSSSSS',
      'S.....5.....S',
      'S...55555...S',
      'S..5..S..5..S',
      'S.5..S.S..5.S',
      'S..5..S..5..S',
      'S...55555...S',
      'S.....5.....S',
      'SSSSSSSSSSSSS']],
    ['鳳梨', [
      '.....4.4.....',
      '....4.4.4....',
      '.....444.....',
      '....33333....',
      '...3232323...',
      '...3323233...',
      '...3232323...',
      '...3323233...',
      '....33333....']],
    ['大牆・廟宇屋脊', [
      '1.....G.....1',
      '11..1SSS1..11',
      '.1111111111..'.slice(0, 13),
      '.SSSSSSSSSSS.',
      '.2222222222 2'.replace(' ', '2'),
      '.3.3.3.3.3.3.',
      '.SSSSSSSSSSS.',
      '.1G1111111G1.',
      '.11111111111.',
      '.1.1.1.1.1.1.',
      '.SSSSSSSSSSS.',
      'GG.........GG']],
    ['天燈', [
      '.....777.....',
      '....77777....',
      '...7737377...',
      '...7777777...',
      '...7737377...',
      '....77777....',
      '.....888.....',
      '......2......',
      '.............',
      '.2.........2.',
      '.............']],
    ['台灣島', [
      '........44...',
      '.......444...',
      '......4444...',
      '......4444...',
      '.....44444...',
      '.....4444....',
      '....44444....',
      '....4444.....',
      '...4444......',
      '....444......',
      '.....44......',
      '.....4.......']],
    ['茶壺', [
      '.....SSS.....',
      '......5......',
      '...5555555...',
      '..555858555..',
      '5.555555555.5',
      '.55555555555.',
      '..555555555..',
      '...5555555...',
      '....SSSSS....']],
    ['紅包', [
      '.11111111111.',
      '.1333333333 1'.replace(' ', '3'),
      '.11333333311.',
      '.1113333311 1'.replace(' ', '1'),
      '.11111311111.',
      '.11113331111.',
      '.11111311111.',
      '.11111111111.',
      '.SSSSSSSSSSS.']],
    ['大牆・高樓', [
      '......8......',
      '......S......',
      '.....555.....',
      '....SSSSS....',
      '.....555.....',
      '....SSSSS....',
      '.....555.....',
      '....SSSSS....',
      '.....555.....',
      '...SSSSSSS...',
      '...5555555...',
      '..SSSSSSSSS..',
      'G.555555555.G',
      'GSSSSSSSSSSSG']],
    ['粽子', [
      '......4......',
      '.....444.....',
      '....44844....',
      '...4448444...',
      '..888888888..',
      '..444484444..',
      '.44444844444.',
      'SSSSSSSSSSSSS']],
    ['鞭炮', [
      '6...........6',
      '.6.1.1.1.1.6.',
      '..61.1.1.16..',
      '...1.1.1.1...',
      '...1.1.1.1...',
      '...3.3.3.3...',
      '...1.1.1.1...',
      '...1.1.1.1...',
      '...S.S.S.S...']],
    ['蓮花', [
      '......7......',
      '.....777.....',
      '..7..777..7..',
      '..77.777.77..',
      '...7777777...',
      '....77777....',
      '.4444444444 4'.replace(' ', '4'),
      '..4.......4..',
      '4444.....4444']],
    ['竹林', [
      '4.4..4..4.4..',
      '4.4..4..4.4..',
      'S.S..S..S.S..',
      '4.4..4..4.4..',
      '4.4..4..4.4..',
      'S.S..S..S.S..',
      '4.4..4..4.4..',
      '4.4..4..4.4..',
      'S.S..S..S.S..'].map(r => r.slice(0, 11) + r.slice(0, 2))],
    ['大牆・城門', [
      'SSSSSSSSSSSSS',
      'S2S2S2S2S2S2S',
      'SSSSSSSSSSSSS',
      '2222222222222',
      '22SSS222SSS22',
      '22S.S222S.S22',
      '22SSS222SSS22',
      '2222222222222',
      '2222.....2222',
      '222.......222',
      'GG.........GG',
      'GG.........GG']],
    ['月餅', [
      '....22222....',
      '..222222222..',
      '.22233333222.',
      '.22332223322.',
      '.22323332322.',
      '.22332223322.',
      '.22233333222.',
      '..222222222..',
      '....22222....']],
    ['機車', [
      '.............',
      '.......SS....',
      '...1111111...',
      '..111111111..',
      '.11111111111.',
      '..S.......S..',
      '.SSS.....SSS.',
      '..S.......S..']],
    ['風箏', [
      '......6......',
      '.....636.....',
      '....63336....',
      '...6333336...',
      '..633353336..',
      '...6333336...',
      '....63336....',
      '.....636.....',
      '......6......',
      '.......1.....',
      '......1......',
      '.......1.....']],
    ['貓咪', [
      '..8.......8..',
      '..88.....88..',
      '..888888888..',
      '..885888588..',
      '..888878888..',
      '.88887778888.',
      '..888888888..',
      '...8888888...',
      '....SSSSS....']],
    ['大牆・龍柱', [
      'G..4444444..G',
      'GS.4SSSSS4.SG',
      'G..4444444..G',
      'GS..3...3..SG',
      'G..3S3.3S3..G',
      'GS..3...3..SG',
      'G..1111111..G',
      'GS.1SSSSS1.SG',
      'G..1111111..G',
      'GS.6666666.SG',
      'G..6SSSSS6..G',
      'GS.6666666.SG',
      'G...........G']]];
  root.BRMAPS = M.map(([n, rows]) => ({ n, rows: rows.map(r => (r + '.............').slice(0, 13)) }));
})(typeof window === 'undefined' ? globalThis : window);
/* 敲磚仔：規則（不碰畫面、可重現）。世界 416×520，磚 32×16，13 欄。單位 px 與秒。
 * 球每一小步最多走 2px、x 和 y 分開檢查碰撞，所以再快也不會穿磚或穿板，也不會卡進磚裡。 */
(function (root) {
  'use strict';
  const W = 416, H = 520, BW = 32, BH = 16, TOP = 56, PY = 478, PH = 10, PW = 64, LONG = 98, BR = 5, MAXB = 3;
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
  const VAL = [0, 90, 80, 70, 60, 100, 110, 120, 50];
  // 膠囊：自己的名字與顏色。long 加長、multi 三顆球、stick 黏球、slow 減速、laser 雷射、life 加一命、warp 直接過關
  const CAPS = ['long', 'multi', 'stick', 'slow', 'laser', 'life', 'warp'], CAPW = [22, 18, 18, 22, 16, 4, 3];
  function load(s) {
    const m = BRMAPS[(s.stage - 1) % BRMAPS.length], loop = Math.floor((s.stage - 1) / BRMAPS.length); s.br = []; s.mapName = m.n; s.big = s.stage % 5 === 0;
    m.rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === '.') return; const b = { x: x * BW, y: TOP + y * BH, c, hp: 1, flash: 0 }; if (c === 'S') b.hp = 2 + Math.floor((s.stage - 1) / 8); if (c === 'G') b.hp = Infinity; s.br.push(b) }));
    s.base = 290 + 8 * Math.min(19, (s.stage - 1) % BRMAPS.length) + 40 * loop; reset(s); s.caps = []; s.foes = []; s.shots = []; s.foeT = 8; s.banner = 2;
  }
  function reset(s) { s.pad = { x: W / 2, w: PW, tw: PW, eff: null }; s.balls = [{ x: W / 2, y: PY - BR - 1, vx: 0, vy: 0, stuck: 0, off: 0 }]; s.balls[0].stuck = 1; s.stickT = 3; s.spd = s.base; s.hits = 0; s.idle = 0; s.ceil = false; s.eff = null; s.laserT = 0 }
  // o：{ seed, stage }
  function newGame(o = {}) { const s = { R: rng(o.seed || 1), stage: o.stage || 1, score: 0, lives: 3, ev: [], over: false, t: 0, cleared: 0 }; load(s); return s }
  const alive = s => s.br.some(b => b.c !== 'G');
  function aim(b, sp, ang) { b.vx = Math.sin(ang) * sp; b.vy = -Math.cos(ang) * sp }
  function release(s) { for (const b of s.balls) if (b.stuck) { b.stuck = 0; aim(b, s.spd, Math.max(-1, Math.min(1, b.off / (s.pad.w / 2))) * 1.05 || .45) } }
  function setEff(s, e) { s.eff = e; s.pad.tw = e === 'long' ? LONG : PW; if (e !== 'stick') release(s) }
  function capture(s, k) {
    s.score += 1000; s.ev.push({ k: 'cap', c: k });
    if (k === 'life') { s.lives++; return } if (k === 'warp') { s.score += 10000; s.warp = 1; return }
    if (k === 'multi') { setEff(s, null); const b = s.balls.find(q => !q.stuck) || s.balls[0]; if (b.stuck) release(s); const sp = Math.hypot(b.vx, b.vy) || s.spd, a = Math.atan2(b.vx, -b.vy); for (const d of [-.45, .45]) { const n = { ...b }; aim(n, sp, a + d); s.balls.push(n) } return }
    if (k === 'slow') { setEff(s, null); s.spd = s.base * .72; for (const b of s.balls) { const v = Math.hypot(b.vx, b.vy); if (v) { b.vx *= s.spd / v; b.vy *= s.spd / v } } return }
    setEff(s, k);
  }
  const hitPad = (s, b) => { const p = s.pad; return b.vy > 0 && b.y + BR >= PY && b.y + BR <= PY + PH + 6 && b.x >= p.x - p.w / 2 - BR && b.x <= p.x + p.w / 2 + BR };
  function brickAt(s, x, y) { for (const q of s.br) if (x + BR > q.x && x - BR < q.x + BW && y + BR > q.y && y - BR < q.y + BH) return q; return null }
  function hitBrick(s, q, by) {
    s.idle = 0; if (q.hp === Infinity) { q.flash = .2; s.ev.push({ k: 'gold' }); return }
    if (--q.hp > 0) { q.flash = .2; s.ev.push({ k: 'silver', x: q.x, y: q.y }); return }
    s.br.splice(s.br.indexOf(q), 1); s.score += q.c === 'S' ? 50 * s.stage : VAL[+q.c]; s.hits++; s.ev.push({ k: 'brick', x: q.x, y: q.y, c: q.c });
    if (s.hits % 8 === 0) speedUp(s, 1.03);
    // 掉膠囊：場上沒有膠囊、只有一顆球、不是鐵磚
    if (q.c !== 'S' && !s.caps.length && s.balls.length === 1 && s.R() < .16) { let r = s.R() * CAPW.reduce((a, b) => a + b), i = 0; while ((r -= CAPW[i]) > 0) i++; s.caps.push({ x: q.x + BW / 2, y: q.y + BH / 2, k: CAPS[i] }) }
  }
  function speedUp(s, k) { s.spd = Math.min(s.base * 1.9, s.spd * k); for (const b of s.balls) { const v = Math.hypot(b.vx, b.vy); if (v) { b.vx *= s.spd / v; b.vy *= s.spd / v } } }
  // 角度保底：不能太橫（會在兩牆間來回），也不能太直
  function clampAng(b) { const v = Math.hypot(b.vx, b.vy); if (!v) return; let a = Math.atan2(b.vx, -b.vy); const up = b.vy < 0; let t = Math.abs(b.vy) / v; if (t < .34) { const sx = Math.sign(b.vx) || 1, sy = up ? -1 : 1; b.vy = sy * v * .34; b.vx = sx * Math.sqrt(v * v - b.vy * b.vy) } }
  function moveBall(s, b, dt) {
    const steps = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vy) * dt / 2)), h = dt / steps;
    for (let i = 0; i < steps; i++) {
      b.x += b.vx * h; if (b.x < BR) { b.x = BR; b.vx = Math.abs(b.vx); s.ev.push({ k: 'wall' }) } else if (b.x > W - BR) { b.x = W - BR; b.vx = -Math.abs(b.vx); s.ev.push({ k: 'wall' }) }
      let q = brickAt(s, b.x, b.y); if (q) { b.x -= b.vx * h; b.vx = -b.vx; hitBrick(s, q); if (s.laserHit) { } }
      b.y += b.vy * h; if (b.y < TOP - 30 + BR) { b.y = TOP - 30 + BR; b.vy = Math.abs(b.vy); if (!s.ceil) { s.ceil = true; speedUp(s, 1.08) } s.ev.push({ k: 'wall' }) }
      q = brickAt(s, b.x, b.y); if (q) { b.y -= b.vy * h; b.vy = -b.vy; hitBrick(s, q) }
      if (hitPad(s, b)) { const p = s.pad, off = Math.max(-1, Math.min(1, (b.x - p.x) / (p.w / 2))); s.ev.push({ k: "pad", x: b.x }); if (s.eff === 'stick') { b.stuck = 1; b.off = b.x - p.x; b.y = PY - BR - 1; b.vx = b.vy = 0; s.stickT = 2.5; return } aim(b, s.spd, off * 1.05); b.y = PY - BR - .5; return }
      for (const f of s.foes) if (Math.abs(f.x - b.x) < 12 + BR && Math.abs(f.y - b.y) < 12 + BR) { f.dead = 1; s.score += 100; s.ev.push({ k: 'foe', x: f.x, y: f.y }); b.vy = -b.vy }
    }
  }
  // inp：{ px 板子要去的 x, fire 這一刻按下 }
  function step(s, inp, dt) {
    s.ev = []; if (s.over) return; s.t += dt; s.banner = Math.max(0, s.banner - dt); const p = s.pad;
    if (s.dying > 0) { if ((s.dying -= dt) <= 0) { s.dying = 0; if (--s.lives <= 0) { s.over = true; s.ev.push({ k: 'over' }) } else reset(s) } return }
    if (s.clear > 0) { if ((s.clear -= dt) <= 0) { s.clear = 0; s.stage++; s.cleared++; load(s) } return }
    p.w += Math.sign(p.tw - p.w) * Math.min(Math.abs(p.tw - p.w), 200 * dt); if (inp.px != null) p.x = Math.max(p.w / 2, Math.min(W - p.w / 2, inp.px));
    for (const b of s.balls) if (b.stuck) { b.x = Math.max(BR, Math.min(W - BR, p.x + (b.off || 0))); b.y = PY - BR - 1 }
    s.laserT -= dt; if (inp.fire) { if (s.balls.some(b => b.stuck)) { release(s); s.ev.push({ k: 'launch' }) } else if (s.eff === 'laser' && s.laserT <= 0) { s.laserT = .28; for (const d of [-1, 1]) s.shots.push({ x: p.x + d * (p.w / 2 - 6), y: PY }); s.ev.push({ k: 'laser' }) } }
    if (s.balls.some(b => b.stuck) && (s.stickT -= dt) <= 0) { release(s); s.ev.push({ k: 'launch' }) }
    for (const b of s.balls) if (!b.stuck) { moveBall(s, b, dt); clampAng(b) }
    s.balls = s.balls.filter(b => b.y < H + 20); if (s.balls.length > 1 || s.eff) { }
    // 太久沒碰到磚或板：微調角度
    s.idle += dt; if (s.idle > 5) { s.idle = 0; for (const b of s.balls) { const v = Math.hypot(b.vx, b.vy), a = Math.atan2(b.vx, -b.vy) + (s.R() < .5 ? -.22 : .22); if (v) { b.vx = Math.sin(a) * v; b.vy = -Math.cos(a) * v } } s.ev.push({ k: 'nudge' }) }
    for (const q of s.br) q.flash = Math.max(0, q.flash - dt);
    for (const sh of s.shots) { const steps = 8; for (let i = 0; i < steps && !sh.dead; i++) { sh.y -= 900 * dt / steps; const q = s.br.find(q => sh.x > q.x && sh.x < q.x + BW && sh.y > q.y && sh.y < q.y + BH); if (q) { hitBrick(s, q); sh.dead = 1 } for (const f of s.foes) if (Math.abs(f.x - sh.x) < 13 && Math.abs(f.y - sh.y) < 13) { f.dead = 1; sh.dead = 1; s.score += 100; s.ev.push({ k: 'foe', x: f.x, y: f.y }) } } if (sh.y < TOP - 30) sh.dead = 1 }
    s.shots = s.shots.filter(x => !x.dead);
    for (const c of s.caps) { c.y += 95 * dt; if (c.y > PY - 8 && c.y < PY + PH + 8 && Math.abs(c.x - p.x) < p.w / 2 + 10) { c.dead = 1; capture(s, c.k) } if (c.y > H + 20) c.dead = 1 } s.caps = s.caps.filter(c => !c.dead);
    // 小敵人：從上面兩個門飄下來，最多 3 隻；碰到板子就消失（加分）
    if ((s.foeT -= dt) <= 0 && s.foes.length < 3) { s.foeT = 9 + s.R() * 6; const x = s.R() < .5 ? 112 : W - 112; s.foes.push({ x, y: TOP - 22, k: Math.floor(s.R() * 3), t: s.R() * 6, vx: 0 }); s.ev.push({ k: 'gate', x }) }
    for (const f of s.foes) { f.t += dt; const blocked = brickAt(s, f.x, f.y + 14); f.y += (blocked ? 0 : 34) * dt; f.x += Math.sin(f.t * (1.2 + f.k * .4)) * 50 * dt; f.x = Math.max(14, Math.min(W - 14, f.x)); if (f.y > PY - 12 && Math.abs(f.x - p.x) < p.w / 2 + 10) { f.dead = 1; s.score += 100; s.ev.push({ k: 'foe', x: f.x, y: f.y }) } if (f.y > H + 20) f.dead = 1 }
    s.foes = s.foes.filter(f => !f.dead);
    if (s.warp || !alive(s)) { s.warp = 0; s.clear = 1.6; s.ev.push({ k: 'clear' }); return }
    if (!s.balls.length) { s.dying = 1.4; s.eff = null; s.caps = []; s.shots = []; s.ev.push({ k: 'lose' }) }
  }
  // 預測球落到板子高度的 x（機器人與教學用）
  function landX(s, b) { const q = { ...b }; let n = 0; while (q.y < PY - BR && n++ < 4000) { q.x += q.vx / 240; q.y += q.vy / 240; if (q.x < BR) { q.x = 2 * BR - q.x; q.vx = Math.abs(q.vx) } if (q.x > W - BR) { q.x = 2 * (W - BR) - q.x; q.vx = -Math.abs(q.vx) } if (q.vy < 0 && q.y < TOP) return null } return q.x }
  root.BRK = { W, H, BW, BH, TOP, PY, PH, BR, CAPS, newGame, step, landX, maps: () => BRMAPS };
})(typeof window === 'undefined' ? globalThis : window);
