/* 敲磚仔：20 張自己排的磚牆（台灣主題）。每張 13 欄。
 * . 空　1～8 色磚（1 紅 2 橘 3 黃 4 綠 5 藍 6 紫 7 粉 8 白）　S 鐵磚（要打好幾下）　G 銅磚（打不破）
 * 第 5、10、15、20 張是「大牆關」：又高又密、鐵磚多。 */
(function (root) {
  'use strict';
  const M = [
    ['紅燈籠', [
      '......G......',
      '.....SSS.....',
      '....11111....',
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
      '.11111111111.',
      '.SSSSSSSSSSS.',
      '.22222222222.',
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
      '.13333333331.',
      '.11333333311.',
      '.11133333111.',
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
      '.44444444444.',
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
      'S.S..S..S.S..'].map(r => r[0] + '..' + r[0] + '..' + r[0] + '..' + r[0] + '..' + r[0])],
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
    const m = pick(s), loop = Math.floor((s.stage - 1) / BRMAPS.length); s.br = []; s.mapName = m.n; s.big = s.stage % 5 === 0; s.mapKey = m.key;
    m.rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === '.') return; const b = { x: x * BW, y: TOP + y * BH, c, hp: 1, flash: 0 }; if (c === 'S') b.hp = 2 + Math.floor((s.stage - 1) / 8); if (c === 'G') b.hp = Infinity; s.br.push(b) }));
    s.base = (290 + 8 * Math.min(19, (s.stage - 1) % BRMAPS.length) + 40 * loop) * (s.tw.spd || 1); reset(s); s.caps = []; s.foes = []; s.shots = []; s.foeT = 8 / (s.tw.foes || 1); s.banner = 2; s.windT = 3;
  }
  const add = (s, n) => { s.score += Math.round(n * (s.tw.mul || 1)) };
  // 本局狀況：約四分之一平常日；其他每種有好有壞（分數倍率在測試裡量過，見 _dev/parity.md）
  const TW = [
    { id: 'normal', n: '平常日', d: '照常敲磚', w: 8 },
    { id: 'caps', n: '膠囊大放送', d: '膠囊狂掉，球也變快', w: 4, cap: .32, spd: 1.12, mul: .72 },
    { id: 'wind', n: '大風天', d: '球會被風吹歪，分數加成', w: 4, wind: 1, mul: 1.15 },
    { id: 'mosq', n: '蚊子出沒', d: '小怪變多，打掉分數高', w: 4, foes: 2.2, foe: 2 },
    { id: 'slow', n: '慢慢來', d: '球變慢，但板子變短', w: 4, spd: .86, pw: 58, mul: 1.1 },
    { id: 'wide', n: '阿嬤的扁擔', d: '板子超長，分數打折', w: 4, pw: 90, mul: .95 },
    { id: 'pray', n: '拜過拜', d: '多一塊板子，膠囊少', w: 4, life: 1, cap: .12, mul: 1.12 }];
  function drawTw(R, last) { const L = TW.filter(t => t.id !== last), sum = L.reduce((a, t) => a + t.w, 0); let r = R() * sum; for (const t of L) if ((r -= t.w) < 0) return t; return L[0] }
  // 關卡：20 張圖打散；第 1 關從簡單的抽；每 5 關是大牆；其餘約三分之一用隨機產生的對稱磚牆
  const EASY = [0, 1, 5, 6, 7, 15, 17, 18], BIG = [4, 9, 14, 19], NORM = BRMAPS.map((_, i) => i).filter(i => !BIG.includes(i));
  function deal(s, k, list) { const p = s.pool; if (!p[k] || !p[k].length) { const b = list.filter(i => i !== s.prev); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(s.R() * (i + 1));[b[i], b[j]] = [b[j], b[i]] } p[k] = b } return p[k].shift() }
  function pick(s) {
    let m;
    if (s.stage % 5 === 0) { const i = deal(s, 'big', BIG); m = { ...BRMAPS[i], key: 'm' + i } }
    else if (s.stage === 1) { const i = EASY[Math.floor(s.R() * EASY.length)]; m = { ...BRMAPS[i], key: 'm' + i }; s.pool.norm = null }
    else if (s.R() < .34) m = gen(s.R, s.stage);
    else { let i = deal(s, 'norm', NORM); if ('m' + i === s.prevKey) i = deal(s, 'norm', NORM); m = { ...BRMAPS[i], key: 'm' + i } }
    if (m.key[0] === 'm') s.prev = +m.key.slice(1); s.prevKey = m.key; return m;
  }
  const PAT = [['菱形窗', (x, y, n) => Math.abs(6 - x) + Math.abs(y - (n - 1) / 2) * 1.4 <= 6.2], ['條紋布', (x, y) => y % 2 === 0], ['棋盤格', (x, y) => (x + y) % 2 === 0], ['城牆', (x, y, n) => y > 1 || x % 2 === 0], ['海浪', (x, y) => Math.abs(y - 2.5 - Math.sin(x * .9) * 2) < 1.6], ['同心圓', (x, y, n) => Math.round(Math.hypot((6 - x) * .55, y - (n - 1) / 2)) % 2 === 0], ['方框', (x, y, n) => x === 0 || y === 0 || y === n - 1 || x === 3]];
  function gen(R, stage) {
    for (let tries = 0; tries < 40; tries++) {
      const n = 7 + Math.floor(R() * 4), a = PAT[Math.floor(R() * PAT.length)], b = R() < .45 ? PAT[Math.floor(R() * PAT.length)] : null, cols = ['1', '2', '3', '4', '5', '6', '7', '8'].sort(() => R() - .5).slice(0, 2 + Math.floor(R() * 2)), band = R() < .5;
      const rows = []; for (let y = 0; y < n; y++) { let half = ''; for (let x = 0; x < 7; x++) { const on = a[1](x, y, n) && (!b || b[1](x, y, n) || R() < .15); let c = '.'; if (on) { c = cols[band ? y % cols.length : (x + y) % cols.length]; if (R() < Math.min(.2, .06 + stage * .004)) c = 'S'; if (y < n - 2 && R() < .04) c = 'G' } half += c } rows.push(half.slice(0, 6) + half[6] + [...half.slice(0, 6)].reverse().join('')) }
      while (rows.length && !/[^.]/.test(rows[0])) rows.shift(); const m = { n: '隨手排・' + a[0], rows, key: 'g' + tries }; if (valid(m.rows)) return m;
    }
    return { n: '隨手排・條紋布', rows: ['1111111111111', '.............', '2222222222222', '.............', '3333333333333', '.............', '4444444444444'], key: 'gx' };
  }
  // 關卡有效：可打的磚 20～110 塊，而且每塊都能從下面打到（銅磚當牆、可打的磚當可通過）
  function valid(rows) {
    const n = rows.length, ok = new Set(), q = [], br = []; for (let x = 0; x < 13; x++) { q.push([x, n]) } for (let y = 0; y < n; y++) for (let x = 0; x < 13; x++) if (/[1-8S]/.test(rows[y][x])) br.push(y * 13 + x);
    if (br.length < 20 || br.length > 140) return false; const seen = new Set(q.map(([x, y]) => y * 13 + x));
    while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || X > 12 || Y < 0 || Y > n) continue; const k = Y * 13 + X; if (seen.has(k)) continue; if (Y < n && rows[Y][X] === 'G') continue; seen.add(k); q.push([X, Y]) } }
    return br.every(k => seen.has(k));
  }
  function reset(s) { s.pad = { x: W / 2, w: s.tw.pw || PW, tw: s.tw.pw || PW, eff: null }; s.balls = [{ x: W / 2, y: PY - BR - 1, vx: 0, vy: 0, stuck: 0, off: 0 }]; s.balls[0].stuck = 1; s.stickT = 3; s.spd = s.base; s.hits = 0; s.idle = 0; s.ceil = false; s.eff = null; s.laserT = 0 }
  // o：{ seed, stage }
  function newGame(o = {}) { const R = rng(o.seed || 1), tw = o.tw ? TW.find(t => t.id === o.tw) : drawTw(R, o.last); const s = { R, tw, stage: o.stage || 1, score: 0, lives: 3 + (tw.life || 0), pool: {}, prev: null, ev: [], over: false, t: 0, cleared: 0 }; load(s); return s }
  const alive = s => s.br.some(b => b.c !== 'G');
  function aim(b, sp, ang) { b.vx = Math.sin(ang) * sp; b.vy = -Math.cos(ang) * sp }
  function release(s) { for (const b of s.balls) if (b.stuck) { b.stuck = 0; aim(b, s.spd, Math.max(-1, Math.min(1, b.off / (s.pad.w / 2))) * 1.05 || .45) } }
  function setEff(s, e) { s.eff = e; s.pad.tw = (s.tw.pw || PW) + (e === 'long' ? LONG - PW : 0); if (e !== 'stick') release(s) }
  function capture(s, k) {
    add(s, 1000); s.ev.push({ k: 'cap', c: k });
    if (k === 'life') { s.lives++; return } if (k === 'warp') { add(s, 10000); s.warp = 1; return }
    if (k === 'multi') { setEff(s, null); const b = s.balls.find(q => !q.stuck) || s.balls[0]; if (b.stuck) release(s); const sp = Math.hypot(b.vx, b.vy) || s.spd, a = Math.atan2(b.vx, -b.vy); for (const d of [-.45, .45]) { const n = { ...b }; aim(n, sp, a + d); s.balls.push(n) } return }
    if (k === 'slow') { setEff(s, null); s.spd = s.base * .72; for (const b of s.balls) { const v = Math.hypot(b.vx, b.vy); if (v) { b.vx *= s.spd / v; b.vy *= s.spd / v } } return }
    setEff(s, k);
  }
  const hitPad = (s, b) => { const p = s.pad; return b.vy > 0 && b.y + BR >= PY && b.y + BR <= PY + PH + 6 && b.x >= p.x - p.w / 2 - BR && b.x <= p.x + p.w / 2 + BR };
  function brickAt(s, x, y) { for (const q of s.br) if (x + BR > q.x && x - BR < q.x + BW && y + BR > q.y && y - BR < q.y + BH) return q; return null }
  function hitBrick(s, q, by) {
    s.idle = 0; if (q.hp === Infinity) { q.flash = .2; s.ev.push({ k: 'gold' }); return }
    if (--q.hp > 0) { q.flash = .2; s.ev.push({ k: 'silver', x: q.x, y: q.y }); return }
    s.br.splice(s.br.indexOf(q), 1); add(s, q.c === 'S' ? 50 * s.stage : VAL[+q.c]); s.hits++; s.ev.push({ k: 'brick', x: q.x, y: q.y, c: q.c });
    if (s.hits % 8 === 0) speedUp(s, 1.03);
    // 掉膠囊：場上沒有膠囊、只有一顆球、不是鐵磚
    if (q.c !== 'S' && !s.caps.length && s.balls.length === 1 && s.R() < (s.tw.cap || .16)) { let r = s.R() * CAPW.reduce((a, b) => a + b), i = 0; while ((r -= CAPW[i]) > 0) i++; s.caps.push({ x: q.x + BW / 2, y: q.y + BH / 2, k: CAPS[i] }) }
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
      for (const f of s.foes) if (Math.abs(f.x - b.x) < 12 + BR && Math.abs(f.y - b.y) < 12 + BR) { f.dead = 1; add(s, 100 * (s.tw.foe || 1)); s.ev.push({ k: 'foe', x: f.x, y: f.y }); b.vy = -b.vy }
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
    if (s.tw.wind && (s.windT -= dt) <= 0) { s.windT = 2.2 + s.R() * 2.5; const d = s.R() < .5 ? -1 : 1; for (const b of s.balls) if (!b.stuck) { const v = Math.hypot(b.vx, b.vy); b.vx += d * v * .3; const n = Math.hypot(b.vx, b.vy); b.vx *= v / n; b.vy *= v / n } s.ev.push({ k: 'wind', d }) }
    for (const b of s.balls) if (!b.stuck) { moveBall(s, b, dt); clampAng(b) }
    s.balls = s.balls.filter(b => b.y < H + 20); if (s.balls.length > 1 || s.eff) { }
    // 太久沒碰到磚或板：微調角度
    s.idle += dt; if (s.idle > 5) { s.idle = 0; for (const b of s.balls) { const v = Math.hypot(b.vx, b.vy), a = Math.atan2(b.vx, -b.vy) + (s.R() < .5 ? -.22 : .22); if (v) { b.vx = Math.sin(a) * v; b.vy = -Math.cos(a) * v; clampAng(b) } } s.ev.push({ k: "nudge" }) }
    for (const q of s.br) q.flash = Math.max(0, q.flash - dt);
    for (const sh of s.shots) { const steps = 8; for (let i = 0; i < steps && !sh.dead; i++) { sh.y -= 900 * dt / steps; const q = s.br.find(q => sh.x > q.x && sh.x < q.x + BW && sh.y > q.y && sh.y < q.y + BH); if (q) { hitBrick(s, q); sh.dead = 1 } for (const f of s.foes) if (Math.abs(f.x - sh.x) < 13 && Math.abs(f.y - sh.y) < 13) { f.dead = 1; sh.dead = 1; add(s, 100 * (s.tw.foe || 1)); s.ev.push({ k: 'foe', x: f.x, y: f.y }) } } if (sh.y < TOP - 30) sh.dead = 1 }
    s.shots = s.shots.filter(x => !x.dead);
    for (const c of s.caps) { c.y += 95 * dt; if (c.y > PY - 8 && c.y < PY + PH + 8 && Math.abs(c.x - p.x) < p.w / 2 + 10) { c.dead = 1; capture(s, c.k) } if (c.y > H + 20) c.dead = 1 } s.caps = s.caps.filter(c => !c.dead);
    // 小敵人：從上面兩個門飄下來，最多 3 隻；碰到板子就消失（加分）
    if ((s.foeT -= dt) <= 0 && s.foes.length < 3) { s.foeT = (9 + s.R() * 6) / (s.tw.foes || 1); const x = s.R() < .5 ? 112 : W - 112; s.foes.push({ x, y: TOP - 22, k: Math.floor(s.R() * 3), t: s.R() * 6, vx: 0 }); s.ev.push({ k: 'gate', x }) }
    for (const f of s.foes) { f.t += dt; const blocked = brickAt(s, f.x, f.y + 14); f.y += (blocked ? 0 : 34) * dt; f.x += Math.sin(f.t * (1.2 + f.k * .4)) * 50 * dt; f.x = Math.max(14, Math.min(W - 14, f.x)); if (f.y > PY - 12 && Math.abs(f.x - p.x) < p.w / 2 + 10) { f.dead = 1; add(s, 100 * (s.tw.foe || 1)); s.ev.push({ k: 'foe', x: f.x, y: f.y }) } if (f.y > H + 20) f.dead = 1 }
    s.foes = s.foes.filter(f => !f.dead);
    if (s.warp || !alive(s)) { s.warp = 0; s.clear = 1.6; s.ev.push({ k: 'clear' }); return }
    if (!s.balls.length) { s.dying = 1.4; s.eff = null; s.caps = []; s.shots = []; s.ev.push({ k: 'lose' }) }
  }
  // 預測球落到板子高度的 x（機器人與教學用）
  function landX(s, b) { const q = { ...b }; let n = 0; while (q.y < PY - BR && n++ < 4000) { q.x += q.vx / 240; q.y += q.vy / 240; if (q.x < BR) { q.x = 2 * BR - q.x; q.vx = Math.abs(q.vx) } if (q.x > W - BR) { q.x = 2 * (W - BR) - q.x; q.vx = -Math.abs(q.vx) } if (q.vy < 0 && q.y < TOP) return null } return q.x }
  root.BRK = { TW, gen, valid, rng, W, H, BW, BH, TOP, PY, PH, BR, CAPS, newGame, step, landX, maps: () => BRMAPS };
})(typeof window === 'undefined' ? globalThis : window);
