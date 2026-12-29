/* 胖胖打排球：規則（不碰畫面、可重現）。照 1997 原作的節奏：世界 432×304、以「格」為單位，一般每秒 25 格。
 * 數字依公開的逆向資料（見 _dev/parity.md），程式是自己寫的。p[0] 左、p[1] 右。
 * 輸入 inp[i] = { x:-1/0/1, y:-1 上/0/1 下, hit:這格剛按下殺球鈕 } */
(function (root) {
  'use strict';
  const W = 432, H = 304, NET = 216, NTOP = 176, NBAND = 192, NW = 25, BR = 20, PH = 32, PY = 244, BY = 252,
    RUN = 6, JUMP = 16, DIVE = 8, FPS = 25, SLOW = 5, HOME = [36, 396], BALL0 = [56, 376];
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
  // st：0 站地上、1 跳、2 空中揮殺、3 飛撲、4 趴地、5 贏了、6 輸了
  const mk = i => ({ i, x: HOME[i], y: PY, px: HOME[i], py: PY, vy: 0, dx: 0, st: 0, lie: 0, armed: true, f: 0 });
  function serve(s) { s.p = [mk(0), mk(1)]; const x = BALL0[s.srv]; s.b = { x, y: 0, px: x, py: 0, vx: 0, vy: 1, hot: 0, spin: 0 }; s.hits = 0 }
  // o：{ seed, m:'free'|'15'|'2p' }。ph：start 開場 → play → slow 慢動作 → fade 淡出 → ready → play…；end 贏輸動作
  function newGame(o = {}) { const s = { R: rng(o.seed || 1), m: o.m || 'free', sc: [0, 0], srv: 0, ev: [], over: false, t: 0, f: 0, ph: 'start', pf: 0, rally: 0, ai: [{}, {}], fdt: 1 / FPS }; serve(s); return s }
  const goal = s => s.m === 'free' ? 5 : 15, done = s => s.m === 'free' ? s.sc[1] >= 5 : Math.max(...s.sc) >= 15;
  // 球走一格（AI 預測也用）。回傳 0 沒事、1 牆、2 網、3 落地
  function ballFrame(b) {
    let h = 0; const nx = b.x + b.vx, ny = b.y + b.vy;
    if (nx < BR || nx > W - BR) { b.vx = -b.vx; h = 1 }
    if (ny < 0) b.vy = 1;
    if (Math.abs(b.x - NET) < NW && b.y > NTOP) { if (b.y <= NBAND) { if (b.vy > 0) { b.vy = -b.vy; h = 2 } } else { b.vx = b.x < NET ? -Math.abs(b.vx) : Math.abs(b.vx); h = 2 } }
    if (b.y + b.vy > BY) { b.y = BY; b.vy = -b.vy; b.x += b.vx; return 3 }
    b.x += b.vx; b.y += b.vy; b.vy += 1; return h;
  }
  function player(s, p, k, live) {
    const lo = p.i ? NET + PH : PH, hi = p.i ? W - PH : NET - PH;
    if (p.st === 3) { p.x += p.dx; p.vy += 1; p.y += p.vy; if (p.y >= PY) { p.y = PY; p.vy = 0; p.st = 4; p.lie = 5; s.ev.push({ k: 'land', i: p.i }) } }
    else if (p.st === 4) { if (--p.lie <= 0) p.st = 0 }
    else if (p.st >= 5) { if (p.st === 5 && p.y >= PY && s.f % 18 === 0) p.vy = -10; if (p.vy || p.y < PY) { p.vy += 1; p.y = Math.min(PY, p.y + p.vy); if (p.y >= PY) p.vy = 0 } }
    else {
      if (live) p.x += k.x * RUN;
      if (p.st === 0 && live) {
        if (k.hit && k.x) { p.st = 3; p.dx = k.x * DIVE; p.vy = -5; s.ev.push({ k: 'dive', i: p.i }) }
        else if (k.y < 0) { p.st = 1; p.vy = -JUMP; s.ev.push({ k: 'jump', i: p.i }) }
      } else if (p.st >= 1) {
        if (p.st === 1 && k.hit && live) { p.st = 2; s.ev.push({ k: 'swing', i: p.i }) }
        p.vy += 1; p.y += p.vy; if (p.y >= PY) { p.y = PY; p.vy = 0; p.st = 0 }
      }
    }
    p.x = Math.max(lo, Math.min(hi, p.x));
  }
  // 碰球：一般＝水平速度看碰到的位置（偏多少）、往上至少 15；空中揮殺＝按著左右就快（20）不按就慢（10），上／平／下決定角度
  function touch(s, p, k) {
    const b = s.b, ddx = b.x - p.x; if (Math.abs(ddx) > PH || Math.abs(b.y - p.y) > PH) { p.armed = true; return } if (!p.armed) return; p.armed = false; s.hits++;
    const toward = p.i ? -1 : 1, up = Math.max(Math.abs(b.vy), 15);
    if (p.st === 2) { b.vx = (k.x ? 20 : 10) * toward; b.vy = k.y * 2 * up; b.hot = 1; s.ev.push({ k: 'smash', i: p.i, x: (b.x + p.x) / 2, y: (b.y + p.y) / 2 }) }
    else { const v = Math.floor(Math.abs(ddx) / 3); b.vx = v ? v * Math.sign(ddx) : Math.floor(s.R() * 3) - 1; b.vy = -up; b.hot = 0; s.ev.push({ k: 'hit', i: p.i, x: (b.x + p.x) / 2, y: (b.y + p.y) / 2 }) }
  }
  function step(s, inp) {
    s.ev = []; if (s.over) return; s.f++; s.pf++; s.fdt = s.ph === 'slow' ? 1 / SLOW : 1 / FPS; s.t += s.fdt;
    const b = s.b, live = s.ph === 'play', none = { x: 0, y: 0, hit: 0 };
    for (const q of [b, ...s.p]) { q.px = q.x; q.py = q.y }
    if (s.ph === 'start') { if (s.pf >= 50) { s.ph = 'play'; s.pf = 0 } return }
    if (s.ph === 'fade') { if (s.pf >= 5) { s.ph = 'ready'; s.pf = 0; serve(s); for (const q of [s.b, ...s.p]) { q.px = q.x; q.py = q.y } } return }
    if (s.ph === 'ready') { if (s.pf >= 30) { s.ph = 'play'; s.pf = 0 } return }
    s.p.forEach((p, i) => player(s, p, live ? inp[i] || none : none, live));
    if (s.ph === 'end') { if (s.pf >= 75) { s.over = true; s.ev.push({ k: 'over' }) } return }
    b.hot = Math.max(0, b.hot - .04); b.spin += b.vx * .03; const h = ballFrame(b);
    if (h === 1) s.ev.push({ k: 'wall' }); else if (h === 2) s.ev.push({ k: 'net' });
    if (s.ph === 'slow') { if (h === 3) s.ev.push({ k: 'bounce' }); if (s.pf >= 6) { s.pf = 0; if (done(s)) { s.ph = 'end'; const w = s.sc[0] > s.sc[1] ? 0 : 1; s.p[w].st = 5; s.p[1 - w].st = 6; s.p.forEach(p => { p.vy = 0 }) } else s.ph = 'fade' } return }
    if (h === 3) { const w = b.x < NET ? 1 : 0; s.sc[w]++; s.srv = w; s.rally = Math.max(s.rally, s.hits); s.ph = 'slow'; s.pf = 0; s.ev.push({ k: 'point', w, x: b.x }); return }
    s.p.forEach((p, i) => touch(s, p, inp[i] || none));
  }
  // 電腦：lv 0～1。預測落點、站到球後面把球頂過去；球低又來不及就飛撲；空中試六種殺球挑落在對面、離對手遠的
  const level = s => s.m === 'free' ? Math.min(1, s.sc[0] / 20) : .7;
  function land(b0, y = PY - 8, max = 90) { const q = { ...b0 }; let n = 0; while (n < max) { if (q.y >= y && q.vy > 0) break; if (ballFrame(q) === 3) break; n++ } return [q.x, n] }
  function ai(s, i, lv) {
    const m = s.ai[i], p = s.p[i], b = s.b, f = i ? -1 : 1, mine = x => i ? x > NET : x < NET, out = { x: 0, y: 0, hit: 0 };
    if (s.ph !== 'play') { m.lx = null; m.go = null; return out }
    if (m.tick == null || --m.tick <= 0 || m.vx !== b.vx) { if (m.vx !== b.vx) { m.vx = b.vx; m.err = (s.R() - .5) * 2 * (44 * (1 - lv) * (1 - lv) + 2); m.bold = s.R(); m.react = Math.round((1 - lv) * 7) } m.tick = 2; [m.lx, m.ln] = land(b) }
    if (m.react > 0) { m.react--; return out }
    if (p.st === 2 && m.spk) { out.x = m.spk[0]; out.y = m.spk[1]; return out }
    let tx; if (mine(m.lx) || (b.vx * f < 0 && mine(b.x))) tx = m.lx - f * (13 + 8 * m.bold) + m.err; else tx = (i ? 330 : 102) + (m.bold - .5) * 40;
    const d = tx - p.x; out.x = Math.abs(d) < 4 ? 0 : Math.sign(d);
    if (p.st === 0 && mine(m.lx)) {
      const reach = m.ln * RUN + PH + 6;
      if (Math.abs(m.lx - p.x) > reach && m.ln < 9 && b.vy > 0 && s.R() < .35 + .6 * lv) { out.x = Math.sign(m.lx - p.x); out.hit = 1; return out }
      // 跳：約 12 格後球在頭上 90～150 高、在網附近又夠慢
      if (s.R() < .2 + .75 * lv) for (let T = 8; T <= 14; T++) { const q = { ...b }; for (let n = 0; n < T; n++) ballFrame(q); if (Math.abs(q.x - p.x - f * 0) < 30 && q.y > 70 && q.y < 150 && Math.abs(q.x - NET) < 140 && mine(q.x)) { out.y = -1; break } }
    }
    if (p.st === 1 && Math.abs(b.x - p.x) < 60 && Math.abs(b.y - p.y) < 60 && s.R() < .25 + .6 * lv) {
      const o = s.p[1 - i], opts = []; for (const x of [0, f]) for (const y of [-1, 0, 1]) opts.push([x, y]);
      for (let n = opts.length - 1; n > 0; n--) { const r = Math.floor(s.R() * (n + 1));[opts[n], opts[r]] = [opts[r], opts[n]] }
      const up = Math.max(Math.abs(b.vy), 15); for (const [x, y] of opts) { const q = { ...b, vx: (x ? 20 : 10) * f, vy: y * 2 * up }; const [lx] = land(q, BY - 1, 120); if (!mine(lx) && Math.abs(lx - o.x) > 64) { out.x = x; out.y = y; out.hit = 1; m.spk = [x, y]; break } }
      if (!out.hit && Math.abs(o.x - NET) < 80 && s.R() < lv) { out.y = -1; out.hit = 1; m.spk = [0, -1] }
    }
    return out;
  }
  root.VB = { W, H, NET, NTOP, NW, BR, PH, PY, BY, FPS, goal, newGame, step, ai, level, ballFrame, land };
})(typeof window === 'undefined' ? globalThis : window);
