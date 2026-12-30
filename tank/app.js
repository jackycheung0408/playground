/* 鐵殼小隊：畫面、操作、聲音。規則在 core.js（TK），外殼在 ../pg-arcade.js。
 * 版面照原作：灰色外框、黑色方形場地、右側資訊欄（剩餘敵車圖示、1P 命數、旗子＋關卡）。
 * 手機：左半邊按住拖＝方向（拖一點點就換方向），右半邊＝開火（按住連發）。鍵盤：方向鍵／WASD、空白鍵／Z／J 開火。 */
(function () {
  'use strict';
  const M = TK, J = window.PGJuice, TAU = Math.PI * 2, sin = Math.sin, F = 'Arial,"PingFang TC","Noto Sans TC",sans-serif';
  const WW = 248, WH = 224, FX = 8, FY = 8;     // 世界：灰框 + 208 場地 + 右側資訊欄
  let twT = 0, g, K = 1, OX = 0, OY = 0, land = false, pops = [], msg = null, shake = 0, banner = 0, tallyT = 0;
  const stick = { id: null, ox: 0, oy: 0, x: 0, y: 0, dir: -1 }, fireP = new Set(), keys = [], inp = { dir: -1, fire: false, want: 0 };
  let padC = null, fireC = null;
  const P = (c, f, w = 0, s = '#000') => { g.beginPath(); f(); if (c) { g.fillStyle = c; g.fill() } if (w) { g.strokeStyle = s; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke() } };
  const rr = (c, x, y, w, h, r, lw, s) => P(c, () => g.roundRect(x, y, w, h, r), lw, s), ci = (x, y, r, c, w, s) => P(c, () => g.arc(x, y, Math.max(.1, r), 0, TAU), w, s);
  const T = (s, x, y, z, c, al = 'center', o = 0, oc = '#000') => { g.font = `900 ${z}px ${F}`; g.textAlign = al; g.textBaseline = 'middle'; if (o) { g.lineWidth = o; g.strokeStyle = oc; g.lineJoin = 'round'; g.strokeText(s, x, y) } g.fillStyle = c; g.fillText(s, x, y) };
  const at = (x, y, r, f, k = 1) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(k, k); f(); g.restore() };

  // ---------- 地形 ----------
  function terrain(s, t, top) {
    const m = s.map, C = M.C, N = M.N;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = m[y * N + x], X = x * C, Y = y * C;
      if (top) { if (v === M.TR) { const k = (x * 7 + y * 13) % 5; ci(X + 2, Y + 2, 2.9, k < 2 ? '#2f9a2a' : '#46b83a'); ci(X + 1.4, Y + 1.3, 1.2, '#7ad85a') } continue }
      if (v === M.BR) { const o = (y & 1) ? 2 : 0; g.fillStyle = '#b8461c'; g.fillRect(X, Y, C, C); g.fillStyle = '#e0703a'; g.fillRect(X + .3, Y + .3, C - .6, 1.6); g.fillStyle = '#8a3010'; g.fillRect(X, Y + C - .5, C, .5); g.fillStyle = '#d8c8b0'; g.fillRect(X + ((x + o / 2) % 2 ? 0 : C - .4), Y, .4, C) }
      else if (v === M.ST) { if ((x & 1) || (y & 1)) continue; const ok = m[y * N + x + 1] === M.ST && m[(y + 1) * N + x] === M.ST; if (!ok) { g.fillStyle = '#b8bcc4'; g.fillRect(X, Y, C, C); continue } rr('#a8acb4', X, Y, 8, 8, .8); g.fillStyle = '#eef0f4'; g.fillRect(X + 2, Y + 2, 4, 4); P('#7a7e88', () => { g.moveTo(X + 8, Y); g.lineTo(X + 8, Y + 8); g.lineTo(X, Y + 8); g.lineTo(X + 2, Y + 6); g.lineTo(X + 6, Y + 6); g.lineTo(X + 6, Y + 2); g.closePath() }) }
      else if (v === M.WA) { g.fillStyle = '#2a5ad8'; g.fillRect(X, Y, C, C); const w = sin(t * 3 + x * .9 + y * .5); if ((x + y) % 2 === 0) { g.fillStyle = 'rgba(190,220,255,.7)'; g.fillRect(X + .5 + w, Y + 1.5, 2, .5) } }
      else if (v === M.IC) { g.fillStyle = '#d8e0ea'; g.fillRect(X, Y, C, C); if ((x + y * 3) % 4 === 0) { g.strokeStyle = '#ffffff'; g.lineWidth = .5; g.beginPath(); g.moveTo(X, Y + 3); g.lineTo(X + 3, Y); g.stroke() } } }
  }
  // 基地：原創的「小隊旗台」——磚紅底座、白色旗桿、黃旗；被打中變瓦礫
  function base(alive) { const x = M.BASE.x, y = M.BASE.y;
    if (!alive) { for (let i = 0; i < 7; i++) ci(x + 3 + (i * 37 % 11), y + 9 + (i * 13 % 6), 2.2, i % 2 ? '#6a6a6a' : '#8a5a3a'); P(null, () => { g.moveTo(x + 4, y + 14); g.lineTo(x + 13, y + 5) }, 1.2, '#ccc'); return }
    rr('#7a2a14', x + 1, y + 10, 14, 6, 1); rr('#c8501e', x + 2, y + 10.5, 12, 2, .5); g.fillStyle = '#eee'; g.fillRect(x + 7.4, y + 1, 1.2, 10); P('#ffd21e', () => { g.moveTo(x + 8.6, y + 1.2); g.lineTo(x + 15, y + 3.6); g.lineTo(x + 8.6, y + 6.2) }, .5, '#a86a00'); ci(x + 8, y + 1, 1, '#ffd21e') }
  // 坦克：原創外觀（圓角車身、兩條履帶、圓砲塔），朝上畫再旋轉
  const COL = [['#c8ccd4', '#8a909c', '#eef0f4'], ['#c8ccd4', '#8a909c', '#eef0f4'], ['#c8ccd4', '#8a909c', '#eef0f4'], ['#c8ccd4', '#8a909c', '#eef0f4']];
  function tank(o, t, me, k) {
    let c = me ? ['#f2c21e', '#a87a08', '#fff2a0'] : COL[o.k];
    if (!me && o.k === 3) c = [['#c8ccd4', '#8a909c', '#eef0f4'], ['#c8ccd4', '#8a909c', '#eef0f4'], ['#e8d040', '#8a7a10', '#fff4a0'], ['#58b04a', '#2a6a22', '#b8f0a0'], ['#58b04a', '#2a6a22', '#b8f0a0']][o.hp] || c;
    if (!me && o.flash && (t * 6 | 0) % 2) c = ['#e8402a', '#8a1a0a', '#ffb0a0'];
    const tr = (o.x + o.y) * 1.2 % 3;
    at(o.x + 8, o.y + 8, o.d * Math.PI / 2, () => {
      for (const sx of [-1, 1]) { rr('#3a3a3a', sx * 5.2 - 2.4, -7.6, 4.8, 15.2, 1.4); g.fillStyle = c[1]; for (let i = -7 + tr; i < 7; i += 3) g.fillRect(sx * 5.2 - 2, i, 4, 1) }
      rr(c[0], -4.2, -5.2, 8.4, 11, 2, .5, c[1]); if (!me && o.k === 1) { g.fillStyle = c[1]; g.fillRect(-3, 3, 6, 1); g.fillRect(-3, 4.4, 6, .6) }
      g.fillStyle = c[1]; g.fillRect(-.9, -8.6, 1.8, 8); if (!me && o.k === 2) g.fillRect(-1.3, -8.8, 2.6, 2);
      ci(0, .6, me ? 3.4 : 3, c[2], .6, c[1]); if (me && k >= 1) for (let i = 0; i < k; i++) ci(-2 + i * 2, .6, .5, '#e8402a');
      if (!me && o.k === 3) { rr(c[1], -3, -3.8, 6, 1.2, .4) }
    });
  }
  function spark(x, y, t) { const q = (t * 8) % 4, r = 3 + Math.abs(q - 2) * 2.5; at(x, y, t * 2, () => { for (let i = 0; i < 4; i++) at(0, 0, i * TAU / 4, () => P('#fff', () => { g.moveTo(0, -r); g.lineTo(1, 0); g.lineTo(-1, 0); g.closePath() })) }) }
  function item(k, x, y, t) { if ((t * 4 | 0) % 2) return; rr('#1a1a1a', x, y, 16, 16, 2); rr('#e8e8e8', x + 1, y + 1, 14, 14, 2); at(x + 8, y + 8, 0, () => { const R = '#d82a1a';
    if (k === 'helmet') { P(R, () => { g.arc(0, 1, 5.4, Math.PI, 0); g.lineTo(6.4, 2.6); g.lineTo(-6.4, 2.6); g.closePath() }); rr('#1a1a1a', -5, 2.6, 10, 1.4, .5) }
    else if (k === 'clock') { ci(0, .4, 5.4, '#fff', 1.4, R); P(null, () => { g.moveTo(0, .4); g.lineTo(0, -3); g.moveTo(0, .4); g.lineTo(2.6, 1.6) }, 1.2, '#1a1a1a') }
    else if (k === 'shovel') { P(null, () => { g.moveTo(-4, -5); g.lineTo(2, 1) }, 1.6, '#7a4a1a'); P(R, () => { g.moveTo(1, 0); g.lineTo(5.4, 1.4); g.lineTo(4.6, 5.4); g.lineTo(.6, 4.6); g.closePath() }) }
    else if (k === 'star') P('#f2c21e', () => { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 2.6 : 6; g.lineTo(Math.cos(a) * r, Math.sin(a) * r + .5) } g.closePath() }, .6, R);
    else if (k === 'bomb') { ci(0, 1.4, 4.8, '#1a1a1a'); P(null, () => { g.moveTo(2, -2.4); g.quadraticCurveTo(4, -5, 5.6, -4.4) }, 1, '#7a4a1a'); ci(5.6, -4.6, 1.2, '#ffb02a') }
    else { at(0, 0, 0, () => tank({ x: -8, y: -8, d: 0 }, 0, 1, 0), .62) } }) }

  // ---------- 主畫面 ----------
  function layout(W, H, safe) { land = W > H * 1.05; const ctl = land ? 0 : Math.min(240, H * .34); const aw = land ? W - 2 * Math.min(200, W * .2) : W, ah = H - safe - ctl - (land ? 0 : 44);
    K = Math.min(aw / WW, ah / WH); OX = (W - WW * K) / 2; OY = land ? safe + (H - safe - WH * K) / 2 : safe + 44 + Math.max(0, (ah - WH * K) / 2);
    const r = Math.max(46, Math.min(70, (land ? (W - WW * K) / 2 : W) * .2));
    if (land) { padC = [OX / 2, H * .62, r]; fireC = [W - OX / 2, H * .62, r * .8] } else { const cy = OY + WH * K + (H - OY - WH * K) / 2; padC = [Math.max(r + 16, W * .24), cy, r]; fireC = [Math.min(W - r - 10, W * .78), cy, r * .8] } }
  function draw(q, W, H, s, t, safe) {
    g = q; layout(W, H, safe); const d = s || demo; g.fillStyle = '#6a6a6a'; g.fillRect(0, 0, W, H);
    let sx = 0, sy = 0; if (shake > 0) { sx = (Math.random() - .5) * 4 * shake; sy = (Math.random() - .5) * 4 * shake }
    g.save(); g.translate(OX + sx, OY + sy); g.scale(K, K);
    rr('#7a7a7a', 0, 0, WW, WH, 3); g.save(); g.translate(FX, FY); g.fillStyle = '#000'; g.fillRect(0, 0, 208, 208); g.save(); g.beginPath(); g.rect(0, 0, 208, 208); g.clip();
    terrain(d, t, 0); base(d.base);
    if (d.item) item(d.item.k, d.item.x, d.item.y, t);
    for (const o of d.foes) o.born > 0 ? spark(o.x + 8, o.y + 8, t) : tank(o, t, 0);
    if (d.me) { if (d.me.born > 0) spark(d.me.x + 8, d.me.y + 8, t); else { tank(d.me, t, 1, d.star); if (d.me.shield > 0) { g.globalAlpha = .55 + .3 * sin(t * 30); ci(d.me.x + 8, d.me.y + 8, 11, null, 1.2, '#ffffff'); g.globalAlpha = 1 } } }
    for (const b of d.shots) at(b.x, b.y, b.d * Math.PI / 2, () => P(b.me ? '#fff' : '#ffd0a0', () => { g.moveTo(0, -2.4); g.lineTo(1.3, 1.2); g.lineTo(-1.3, 1.2); g.closePath() }));
    terrain(d, t, 1);
    for (const b of d.booms) { const k = 1 - b.t / .6; g.globalAlpha = Math.min(1, b.t * 3); ci(b.x, b.y, 4 + k * 10, '#ff8a1a'); ci(b.x, b.y, 2 + k * 6, '#fff2a0'); g.globalAlpha = 1 }
    for (const p of pops) { g.globalAlpha = Math.min(1, p.t * 2); T(p.s, p.x, p.y - (1 - p.t) * 8, 6, '#fff', 'center', 1.6, '#000'); g.globalAlpha = 1 }
    if (d.freeze > 0 && s) { g.globalAlpha = .12; g.fillStyle = '#9ad0ff'; g.fillRect(0, 0, 208, 208); g.globalAlpha = 1 }
    g.restore(); g.restore();
    // 右側資訊欄
    const left = 20 - d.qi; for (let i = 0; i < left; i++) at(226 + (i % 2) * 9, 14 + Math.floor(i / 2) * 9, 0, () => { g.fillStyle = '#1a1a1a'; g.fillRect(-3.4, -3.4, 2, 7); g.fillRect(1.4, -3.4, 2, 7); g.fillRect(-1.6, -2, 3.2, 4.6); g.fillRect(-.5, -4, 1, 2.4) });
    T('1P', 234, 118, 9, '#1a1a1a'); at(228, 130, 0, () => tank({ x: -8, y: -8, d: 0 }, 0, 1, 0), .42); T(String(Math.max(0, d.lives - (d.me ? 1 : 0))), 239, 130, 9, '#1a1a1a');
    P(null, () => { g.moveTo(228, 200); g.lineTo(228, 180) }, 1.4, '#1a1a1a'); P('#f07a1a', () => { g.moveTo(228.6, 180); g.lineTo(242, 185); g.lineTo(228.6, 190) }); T(String(d.n), 236, 210, 10, '#1a1a1a');
    if (s) { T(d.score.toLocaleString(), 234, 160, 7, '#fff', 'center', 2, '#333'); if (d.twist.id !== 'normal') T(d.twist.n, 234, 148, d.twist.n.length > 3 ? 5.4 : 6.4, '#f2c21e', 'center', 2, '#333') }
    g.restore();
    if (!s) return;
    if (banner > 0) { const k = Math.min(1, banner * 3, (1.6 - banner) * 6 + .01); g.globalAlpha = Math.max(0, Math.min(1, k)); g.fillStyle = '#7a7a7a'; g.fillRect(OX + FX * K, OY + FY * K, 208 * K, 208 * K); T(`第 ${s.n} 關`, OX + (FX + 104) * K, OY + (FY + 104) * K, 22 * K / 1.6, '#1a1a1a'); g.globalAlpha = 1 }
    if (twT > 0 && twT < 2.2 && s.phase === 'play') { const a = Math.min(1, twT * 3, (2.2 - twT) * 5), x0 = OX + FX * K, w = 208 * K, y0 = OY + (FY + 30) * K; g.globalAlpha = a * .86; g.fillStyle = '#1a1a1a'; g.fillRect(x0, y0, w, 44 * K); g.globalAlpha = a; T('本局狀況：' + s.twist.n, x0 + w / 2, y0 + 15 * K, 13 * K, '#f2c21e'); T(s.twist.t, x0 + w / 2, y0 + 32 * K, 9 * K, '#fff'); g.globalAlpha = 1 }
    if (s.phase === 'tally') tally(s, W, H);
    else if (s.phase === 'lost') { const y = OY + (FY + 104 + 40 * Math.max(0, s.endT - 1)) * K; T('任務失敗', OX + (FX + 104) * K, y, 16 * K, '#e8402a', 'center', 4, '#000') }
    // 觸控鈕
    if (padC) { const [x, y, r] = padC; g.globalAlpha = .55; ci(x, y, r, 'rgba(0,0,0,.35)', 2, '#ddd'); for (let i = 0; i < 4; i++) at(x, y, i * Math.PI / 2, () => P(inp.dir === i ? '#ffd21e' : '#eee', () => { g.moveTo(0, -r * .86); g.lineTo(r * .2, -r * .58); g.lineTo(-r * .2, -r * .58); g.closePath() })); if (stick.id !== null) ci(stick.x, stick.y, r * .32, '#fff'); g.globalAlpha = 1 }
    if (fireC) { const [x, y, r] = fireC; g.globalAlpha = .6; ci(x, y, r, fireP.size || inp.fire ? '#e8402a' : 'rgba(200,40,30,.6)', 2.4, '#fff'); T('開火', x, y, Math.max(14, r * .38), '#fff'); g.globalAlpha = 1 }
  }
  function tally(s, W, H) { g.fillStyle = 'rgba(0,0,0,.92)'; g.fillRect(0, 0, W, H); const cx = W / 2, z = Math.min(W / 18, 22), top = Math.max(50, H / 2 - z * 7.5), shown = Math.min(5, tallyT / .5);
    T(`第 ${s.n} 關`, cx, top, z, '#fff'); T('分數 ' + s.score.toLocaleString(), cx, top + z * 1.6, z * .9, '#f2a03a');
    let tot = 0; for (let i = 0; i < 4; i++) { const y = top + z * (3.6 + i * 1.8), n = s.kills[i]; tot += n; if (i >= shown) continue; T(`${(n * M.FOE[i].pts).toLocaleString()} 分`, cx - z * 2.2, y, z * .8, '#fff', 'right'); T(`${n} ←`, cx + z * .4, y, z * .8, '#fff', 'right'); at(cx + z * 1.6, y, 0, () => tank({ x: -8, y: -8, d: 0, k: i, hp: M.FOE[i].hp }, 0, 0), z / 14) }
    if (shown >= 4) { g.fillStyle = '#fff'; g.fillRect(cx - z * 3, top + z * 10.4, z * 6, 2); T(`打倒 ${tot} 台`, cx, top + z * 11.4, z * .9, '#fff') }
    if (tallyT > 1.5) T('點一下下一關', cx, top + z * 13.2, z * .7, '#ffd21e') }

  // ---------- 聲音、特效 ----------
  const tn = (...a) => J.tone(...a);
  function fx(s) { for (const e of s.ev) switch (e.k) {
    case 'fire': if (e.me) tn(880, .05, 'square', .05, 0, 440); break; case 'brick': if (e.me) tn(180, .07, 'square', .05, 0, 90); break; case 'steel': if (e.me) tn(1400, .04, 'square', .04); break;
    case 'clang': tn(1200, .06, 'square', .06, 0, 700); break; case 'boom': tn(110, .3, 'sawtooth', .12, 0, 40); J.buzz(20); shake = .4; break; case 'pts': pops.push({ s: String(e.v), x: e.x, y: e.y, t: 1 }); break;
    case 'dead': tn(90, .6, 'sawtooth', .16, 0, 30); J.buzz([40, 30, 60]); shake = 1; break; case 'base': tn(70, .9, 'sawtooth', .18, 0, 25); shake = 1.4; break;
    case 'item': tn(1046, .08, 'square', .05); tn(1318, .1, 'square', .05, .08); break; case 'take': J.sfx('good'); pops.push({ s: '500', x: e.x, y: e.y, t: 1 }); break; case 'life': J.sfx('win'); break;
    case 'clear': J.sfx('win'); break; case 'tally': tallyT = 0; break; case 'gameover': J.sfx('bad'); break } }

  // ---------- 輸入 ----------
  const KD = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 }, FK = new Set(['Space', 'KeyZ', 'KeyJ', 'KeyX']);
  let keyFire = false;
  function readDir() { if (stick.id !== null && stick.dir >= 0) return stick.dir; return keys.length ? keys[keys.length - 1] : -1 }
  function stickAt(x, y) { stick.x = x; stick.y = y; const dx = x - stick.ox, dy = y - stick.oy, d = Math.hypot(dx, dy); if (d < 8) return; stick.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0); const lim = 34; if (d > lim) { stick.ox = x - dx / d * lim; stick.oy = y - dy / d * lim } }
  const demo = (() => { const s = M.newGame({ seed: 7, stage: 3 }); s.me = null; return s })(); let demoT = 0;
  const A = PGArcade({ id: 'tank',
    start() { pops = []; shake = 0; banner = 1.6; keys.length = 0; stick.id = null; stick.dir = -1; fireP.clear(); inp.want = 0; const s = M.newGame({ seed: Math.random() * 1e9 | 0, last: PGArcade.ls.get('tank.twist', '') }); PGArcade.ls.set('tank.twist', s.twist.id); twT = s.twist.id === 'normal' ? 0 : 3.6; return s },
    menu() { }, lift() { keys.length = 0; stick.id = null; stick.dir = -1; fireP.clear(); keyFire = false },
    tick(dt, s) {
      if (banner > 0) banner -= dt; if (twT > 0) twT -= dt; inp.dir = readDir(); const want = fireP.size > 0 || keyFire; inp.fire = want; M.step(s, dt, inp); fx(s);
      for (const p of pops) p.t -= dt; pops = pops.filter(p => p.t > 0); if (shake > 0) shake -= dt * 3;
      if (s.phase === 'tally') { tallyT += dt; if (tallyT > 6) { M.next(s); banner = 1.6 } } if (s.phase === 'over') A.end(.4) },
    draw(q, W, H, s, t, safe) { if (!s) { demoT += 1 / 60; if (demo.phase === 'play') { M.step(demo, 1 / 60, {}); if (demo.qi >= 20 && !demo.foes.length) { demo.qi = 0 } } else Object.assign(demo, M.newGame({ seed: 7, stage: 3 }), { me: null }) } draw(q, W, H, s, t, safe) },
    down(x, y, id) { const s = A.S; if (s.phase === 'tally') { if (tallyT > 1.5) { M.next(s); banner = 1.6 } return } const W = A.W;
      if (x < W / 2) { stick.id = id; stick.ox = x; stick.oy = y; stick.x = x; stick.y = y; stick.dir = -1; if (padC && Math.hypot(x - padC[0], y - padC[1]) < padC[2] * 1.1) { stick.ox = padC[0]; stick.oy = padC[1]; stickAt(x, y) } }
      else { fireP.add(id); inp.want = .3 } },
    move(x, y, id) { if (id === stick.id) stickAt(x, y) },
    up(id) { if (id === stick.id) { stick.id = null; stick.dir = -1 } fireP.delete(id) },
    key(c, dn) { const s = A.S; if (dn && s && s.phase === 'tally') { if (tallyT > 1.5) { M.next(s); banner = 1.6 } return }
      if (c in KD) { const d = KD[c], i = keys.indexOf(d); if (i >= 0) keys.splice(i, 1); if (dn) keys.push(d) } else if (FK.has(c)) { keyFire = dn; if (dn) inp.want = .3 } },
    over(s) { const [b, nw] = PGArcade.best('tank', s.score); return { t: s.base ? '坦克用完了' : '旗台被打掉了', d: s.score.toLocaleString() + ' 分', p: `${s.twist.n}・打到第 ${s.n} 關・` + (nw ? '個人新紀錄' : '個人最佳 ' + b.toLocaleString() + ' 分'), score: s.score || null, submit: (v, e) => PGBoard.submit('tank', v, e) } } });

  window.__icon = (c, m) => { g = c; g.fillStyle = '#1a1a1a'; g.fillRect(0, 0, 512, 512); const k = m ? 18 : 24; at(256, 256, 0, () => { for (let x = -10; x < 10; x++) for (let y = -10; y < 10; y++) if (Math.abs(y) > 5 && (x + y) % 3) { g.fillStyle = '#b8461c'; g.fillRect(x * 4, y * 4, 3.6, 3.6) } tank({ x: -8, y: -8, d: 0 }, 0, 1, 0) }, k) };
})();
