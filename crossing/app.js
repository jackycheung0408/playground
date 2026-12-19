// 紅綠燈過馬路：畫面、操作、音效、存檔、排行榜
const $ = s => document.querySelector(s);
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
const today = () => dayKeyAt(Date.now());
let set = ls.get('cr.set', { snd: true, vib: true });
const PJ = window.PGJuice;
try { if (PJ && localStorage.getItem('pg.mute') == null && set.snd === false) PJ.setMuted(true) } catch (e) { }
if (PJ) set.snd = !PJ.muted;
let G = null, hold = false, paused = false, last = 0, banT = 0, flash = 0, shake = 0;
const cv = $("#cv"), hx = cv.getContext("2d"), lo = document.createElement("canvas"), lx = lo.getContext("2d"); let cx = lx; const PS = 3; let post = [];
const tx = (str, x, y, font, col, al) => { const a = cx.globalAlpha; post.push(() => { hx.globalAlpha = a; hx.font = font; hx.fillStyle = col; hx.textAlign = al || "center"; hx.textBaseline = "middle"; hx.fillText(str, x, y); hx.globalAlpha = 1 }) };

/* ---------- 音效 ---------- */
let AC = null; const ac = () => { if (!AC) try { AC = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { } if (AC && AC.state === 'suspended') AC.resume() };
function tone(f, d = .08, type = 'square', vol = .06, f2) {
  if ((PJ && PJ.muted) || !AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02);
}
const buzz = ms => { if (set.vib && PJ) PJ.buzz(ms) };
let chirpT = 0;

/* ---------- 流程 ---------- */
function toTitle() {
  $("#title").hidden = false; $("#game").hidden = true; $("#mOver").hidden = true; $("#mPause").hidden = true; G = null;
  const b = ls.get('cr.best', 0), d = ls.get('cr.dbest', null);
  $("#tBest").textContent = [b ? `無盡最佳 ${b} 公尺` : '', d && d.key === today() ? `今日挑戰 ${d.score} 公尺` : ''].filter(Boolean).join(' · ');
  $("#bBoard").hidden = !hasBoard();
  $("#tSnd").textContent = set.snd ? '🔊 音效 開' : '🔈 音效 關'; $("#tVib").textContent = set.vib ? '📳 震動 開' : '📴 震動 關';
}
function start(mode) {
  ac(); const seed = mode === 'daily' ? dailySeed(today()) : 'free-' + Date.now().toString(36) + Math.floor(Math.random() * 1e6);
  G = newGame(seed, mode); G.key = today(); hold = false; paused = false;
  $("#title").hidden = true; $("#game").hidden = false; $("#hint").hidden = false; resize();
  banner(G.X.name, 1.6); last = performance.now(); requestAnimationFrame(loop);
}
function banner(t, s = 1.2) { const b = $("#banner"); b.textContent = t; b.style.opacity = 1; banT = s }
function loop(now) {
  if (!G) return; let dt = Math.min(.05, (now - last) / 1000); last = now;
  if (!paused && !G.over) {
    while (dt > 0) { const d = Math.min(dt, 1 / 60); step(G, d, hold); dt -= d }
    for (const e of G.ev.splice(0)) onEv(e);
  }
  if (banT > 0 && (banT -= 1 / 60) <= 0) $("#banner").style.opacity = 0;
  draw(now / 1000); hud();
  if (G && !G.over) requestAnimationFrame(loop);
}
function onEv(e) {
  if (e.t === 'green') { tone(1320, .12, 'sine', .08); banner('小綠人亮了！走！', .9) }
  else if (e.t === 'red') tone(300, .2, 'square', .04);
  else if (e.t === 'haz') { const nm = { turn: '左轉車！', yellow: '搶黃燈機車！', deliv: '外送員衝過來！', uncle: '推車阿伯來了' }[e.k]; tone(e.k === 'uncle' ? 500 : 880, .15, 'sawtooth', .05, e.k === 'uncle' ? 400 : 700); banner(nm, .8) }
  else if (e.t === 'bump') { tone(220, .15, 'triangle', .1); banner('阿伯借過～', .8); buzz(20) }
  else if (e.t === 'hit') { tone(160, .35, 'sawtooth', .12, 60); buzz([60, 40, 90]); flash = .35; shake = .3; if (PJ) { PJ.shake($('#hud')); PJ.float($('#hHeart'), '💔', '#ff6b6b') } banner(G.hearts > 0 ? '叭——！被擦到了' : '叭——！', 1) }
  else if (e.t === 'cross') { tone(990, .1, 'sine', .08); setTimeout(() => tone(1480, .12, 'sine', .08), 90); buzz(15); if (PJ) { PJ.pop($('#hDist')); PJ.float($('#hDist'), '+' + Math.round(e.L), '#3ee07a') } banner(`過了！+${Math.round(e.L)} 公尺　下一個：${G.X.name}`, 1.6); $("#hint").hidden = true }
  else if (e.t === 'over') setTimeout(gameOver, 700);
}
function hud() {
  if (!G) return; $("#hHeart").textContent = '❤️'.repeat(Math.max(0, G.hearts)) + '🤍'.repeat(Math.max(0, HEARTS - G.hearts));
  $("#hName").textContent = G.X.name; $("#hDist").textContent = score(G); $("#hX").textContent = `第 ${G.crossed + 1} 個路口` + (G.mode === 'daily' ? ' · 今日挑戰' : '');
}
function gameOver() {
  const s = score(G), daily = G.mode === 'daily'; let best = false;
  if (daily) { const d = ls.get('cr.dbest', null); if (!d || d.key !== G.key || s > d.score) { ls.set('cr.dbest', { key: G.key, score: s }); best = true } }
  else { if (s > ls.get('cr.best', 0)) { ls.set('cr.best', s); best = true } }
  const c = $("#overCard"); c.innerHTML = `<h2>${G.crossed >= 10 ? '馬路如虎口，你是虎' : G.crossed >= 4 ? '平安回家（大概）' : '叭叭叭——'}</h2><div class="big"></div><p style="text-align:center" id="oLine"></p><button class="btn main" id="oAgain">再走一次</button>` +
    (hasBoard() ? '<button class="btn" id="oBoard">看排行榜</button>' : '') + '<button class="btn" id="oHome">回首頁</button><div id="oSub"></div>';
  c.querySelector('.big').textContent = s + ' 公尺';
  $("#oLine").textContent = `過了 ${G.crossed} 個路口` + (best ? ' · 新紀錄！' : '');
  $("#mOver").hidden = false; const mode = G.mode, row = { score: s, crossed: G.crossed, hits: G.hits };
  $("#oAgain").onclick = () => { $("#mOver").hidden = true; start(mode) };
  $("#oHome").onclick = toTitle;
  submitScore({ ...row, mode }); if (hasBoard()) $("#oBoard").onclick = openBoard;
}

/* ---------- 操作 ---------- */
const down = e => { if (!G || paused) return; if (e.target.closest && e.target.closest('button')) return; e.preventDefault(); ac(); hold = true };
const up = () => { hold = false };
$("#game").addEventListener('pointerdown', down); addEventListener('pointerup', up); addEventListener('pointercancel', up);
$("#game").addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (e.code === 'Space' || e.code === 'ArrowUp') { hold = true; e.preventDefault() } });
addEventListener('keyup', e => { if (e.code === 'Space' || e.code === 'ArrowUp') hold = false });
addEventListener('blur', () => hold = false);
document.addEventListener('visibilitychange', () => { if (document.hidden && G && !G.over) pauseOn() });
function pauseOn() { paused = true; hold = false; $("#mPause").hidden = false }
$("#pause").onclick = pauseOn;
$("#bResume").onclick = () => { paused = false; $("#mPause").hidden = true; last = performance.now() };
$("#bQuit").onclick = () => { $("#mPause").hidden = true; paused = false; G.over = true; gameOver() };
$("#bDaily").onclick = () => start('daily'); $("#bFree").onclick = () => start('free');
$("#bBoard").onclick = openBoard;
$("#tSnd").onclick = () => { set.snd = !set.snd; if (PJ) PJ.setMuted(!set.snd); ls.set('cr.set', set); toTitle() };
$("#tVib").onclick = () => { set.vib = !set.vib; ls.set('cr.set', set); buzz(30); toTitle() };

/* ---------- 畫面 ---------- */
let W = 0, H = 0, DPR = 1;
function resize() { DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; lo.width = Math.ceil(W / PS); lo.height = Math.ceil(H / PS) }
addEventListener('resize', resize);
const CAR = ['#e84a3c', '#f2f2f2', '#2f6fd6', '#f4c430', '#3b3b3b', '#8fa3b5'], MOTO = ['#e8e8e8', '#d23b3b', '#2c8bd6', '#222', '#f08a24', '#6fbf5a'];
function rr(x, y, w, h) { cx.beginPath(); cx.rect(x, y, w, h) }
const OUT = '#2a2320';
function draw(t) {
  if (!G) return; const X = G.X, top = 70, bot = 40, avail = H - top - bot;
  const s = Math.min(Math.max(W / (2 * VIEW), W / 17), avail / (X.L + 7)), ox = W / 2, oy = top + (avail + (X.L + 7) * s) / 2 - 3.5 * s;
  const SX = x => ox + x * s, SY = y => oy - y * s;
  cx.setTransform(1 / PS, 0, 0, 1 / PS, 0, 0); cx.imageSmoothingEnabled = false; post = []; let shx = 0, shy = 0;
  if (shake > 0) { shake -= 1 / 60; shx = Math.round((Math.random() - .5) * 8 * shake / .3); shy = Math.round((Math.random() - .5) * 8 * shake / .3) }
  // 人行道
  cx.fillStyle = '#c9b59a'; cx.fillRect(-10, -10, W + 20, H + 20);
  cx.fillStyle = '#bba585'; const tile = 1.2 * s;
  for (let y = SY(X.L) - tile * 40; y < H; y += tile) for (let x = ((y / tile | 0) % 2) * tile / 2 - tile; x < W; x += tile) cx.fillRect(x, y, tile - 2, tile - 2);
  // 路口（右邊橫向路）
  const bx0 = SX(CW + 1.4), bx1 = SX(CW + 1.4 + 9);
  cx.fillStyle = '#3c4148'; cx.fillRect(bx0, 0, bx1 - bx0, H);
  // 馬路
  cx.fillRect(-10, SY(X.L), W + 20, X.L * s);
  cx.fillStyle = '#8c8c8c'; cx.fillRect(-10, SY(X.L) - 3, bx0 + 10, 3); cx.fillRect(bx1, SY(X.L) - 3, W, 3); cx.fillRect(-10, SY(0), bx0 + 10, 3); cx.fillRect(bx1, SY(0), W, 3);
  if (X.island) { cx.fillStyle = '#8fb56e'; cx.fillRect(-10, SY(X.island[1]), bx0 + 10, (X.island[1] - X.island[0]) * s); cx.fillStyle = '#d9d9d9'; cx.fillRect(SX(-CW), SY(X.island[1]), 2 * CW * s, (X.island[1] - X.island[0]) * s) }
  // 車道線
  for (let i = 1; i < X.lanes.length; i++) {
    const a = X.lanes[i - 1], b = X.lanes[i]; if (a.y1 !== b.y0) continue; const y = SY(b.y0);
    if (a.dir !== b.dir) { cx.fillStyle = '#f2c230'; cx.fillRect(-10, y - 3, bx0 + 10, 2); cx.fillRect(-10, y + 1, bx0 + 10, 2) }
    else { cx.fillStyle = '#eee'; for (let x = 0; x < bx0; x += s * 3) cx.fillRect(x, y - 1, s * 1.6, 2) }
  }
  // 停止線、斑馬線
  cx.fillStyle = '#fff'; const nearTop = X.lanes.filter(l => l.dir > 0).reduce((m, l) => Math.max(m, l.y1), 0);
  cx.fillRect(SX(-STOP) - 2, SY(nearTop), 4, nearTop * s);
  for (let y = .3; y < X.L - .2; y += 1) { if (X.island && y > X.island[0] - .2 && y < X.island[1]) continue; cx.fillRect(SX(-CW), SY(y + .5), 2 * CW * s, .5 * s) }
  // 車輛方向箭頭
  cx.fillStyle = '#4a5057';
  for (const l of X.lanes) { const ax = SX(-8), ay = SY(l.c), d = l.dir, u = Math.max(3, s * .35); cx.fillRect(ax - d * u * 2, ay - u * .4, u * 4, u * .8); cx.fillRect(ax + d * u * 1, ay - u * 1.2, u, u * 2.4); cx.fillRect(ax + d * u * 2, ay - u * .6, u, u * 1.2) }
  // 推車阿伯
  const U = G.uncle; if (U) drawUncle(SX(0), SY(U.y), s * 1.3, U.hold > 0 && (t * 6 | 0) % 2);
  // 行人
  const P = G.ped; if (!(P.inv > 0 && (t * 10 | 0) % 2)) drawPed(SX(0), SY(P.y), s * 1.7, P.walk ? t : 0, P.stun > 0);
  // 車
  for (const o of G.veh) {
    const l = X.lanes[o.lane], x = o.u * o.dir, y = l.c + o.off;
    if (o.hold > 0) {
      const blink = (t * 6 | 0) % 2; cx.globalAlpha = blink ? .9 : .4;
      if (Math.abs(x) > VIEW - 1) { const ex = o.dir > 0 ? 14 : W - 14; cx.fillStyle = OUT; cx.fillRect(ex - 15, SY(y) - 15, 30, 30); cx.fillStyle = '#ff3b3b'; cx.fillRect(ex - 12, SY(y) - 12, 24, 24); tx('!', ex, SY(y) + 1, '900 16px "Cubic11",sans-serif', '#fff') }
      else drawVeh(o, SX(x), SY(y), s, t);
      cx.globalAlpha = 1; continue;
    }
    drawVeh(o, SX(x), SY(y), s, t);
  }
  // 號誌（對面人行道）
  drawSignal(SX(CW + .9), SY(X.L + 1.2), s, t);
  if (flash > 0) { flash -= 1 / 60; cx.fillStyle = `rgba(255,40,40,${Math.min(.5, flash)})`; cx.fillRect(0, 0, W, H) }
  // 危險提示：紅燈還在路上
  if (G.light === 'R' && !safeAt(X, P.y)) { tx('紅燈了！快走！', W / 2 + 2, H - 68, '900 22px "Cubic11",sans-serif', OUT); tx('紅燈了！快走！', W / 2, H - 70, '900 22px "Cubic11",sans-serif', (t * 4 | 0) % 2 ? '#ff4b4b' : '#fff') }
  hx.setTransform(1, 0, 0, 1, 0, 0); hx.imageSmoothingEnabled = false; hx.clearRect(0, 0, cv.width, cv.height);
  hx.drawImage(lo, 0, 0, lo.width, lo.height, shx * DPR, shy * DPR, lo.width * PS * DPR, lo.height * PS * DPR);
  hx.setTransform(DPR, 0, 0, DPR, shx, shy); for (const f of post) f(); hx.setTransform(1, 0, 0, 1, 0, 0);
}
function drawVeh(o, x, y, s, t) {
  cx.save(); cx.translate(x, y); if (o.dir < 0) cx.scale(-1, 1);
  const L = o.len * s, w = o.w * s;
  cx.fillStyle = OUT; rr(-L / 2 - 2, -w / 2 - 2, L + 4, w + 4); cx.fill();
  if (o.kind === 'car' || o.kind === 'turn' || o.kind === 'bus') {
    const col = o.kind === 'bus' ? '#2f9a5a' : o.kind === 'turn' ? '#f2f2f2' : CAR[o.col];
    cx.fillStyle = col; rr(-L / 2, -w / 2, L, w); cx.fill();
    cx.fillStyle = '#26323d'; rr(L / 2 - L * (o.kind === 'bus' ? .1 : .32), -w * .38, L * .12, w * .76); cx.fill(); rr(-L / 2 + L * .1, -w * .36, L * .1, w * .72); cx.fill();
    if (o.kind === 'bus') { cx.fillStyle = '#fff'; cx.fillRect(-L * .4, -w * .1, L * .7, w * .2) }
    if (o.kind === 'turn' && (t * 4 | 0) % 2) { cx.fillStyle = '#ffae00'; cx.fillRect(L / 2 - s * .5, -w / 2, s * .5, s * .5); cx.fillRect(-L / 2, -w / 2, s * .5, s * .5) }
    if (o.kind === 'turn') { cx.fillStyle = '#ffae00'; cx.fillRect(-s * .5, -s * .1, s, s * .2); cx.fillRect(s * .3, -s * .5, s * .2, s * .6) }
    cx.fillStyle = '#fff6b0'; cx.fillRect(L / 2 - 3, -w / 2 + 2, 3, w * .2); cx.fillRect(L / 2 - 3, w / 2 - 2 - w * .2, 3, w * .2);
  } else {
    const col = o.kind === 'deliv' ? '#2a2a2a' : o.kind === 'yellow' ? '#ffd21f' : MOTO[o.col];
    cx.fillStyle = OUT; rr(-L / 2 - 2, -w * .18 - 2, L + 4, w * .36 + 4); cx.fill(); cx.fillStyle = '#222'; rr(-L / 2, -w * .18, L, w * .36); cx.fill();
    cx.fillStyle = OUT; rr(-L * .3 - 2, -w * .45 - 2, L * .6 + 4, w * .9 + 4); cx.fill(); cx.fillStyle = col; rr(-L * .3, -w * .45, L * .6, w * .9); cx.fill();
    if (o.kind === 'deliv') { cx.fillStyle = ['#ff7a1a', '#1fbf8f', '#e8395a'][o.col % 3]; cx.fillRect(-L / 2 - s * .1, -w * .6, s * .9, w * 1.2) }
    cx.fillStyle = OUT; cx.fillRect(L * .05 - w * .46, -w * .46, w * .92, w * .92); cx.fillStyle = o.kind === 'yellow' ? '#e33' : '#f7f7f7'; cx.fillRect(L * .05 - w * .36, -w * .36, w * .72, w * .72);
    if (o.kind === 'yellow') { cx.fillStyle = '#fff'; for (let i = 1; i < 4; i++) cx.fillRect(-L / 2 - i * 8 - 8, -w * .3 + i * 3 - 1, 8, 3) }
  }
  cx.restore();
}
// 彩蛋：有全站玩家卡頭像（帳號頁設定，存在 pg.me）就把頭換成你的頭像
let _av = null, _avAt = 0;
function myAv() { const n = Date.now(); if (n - _avAt > 5000) { _avAt = n; try { const m = JSON.parse(localStorage.getItem('pg.me') || 'null'); _av = m && m.avatar && window.PG && PG.av ? PG.av(m.avatar) : null } catch (e) { _av = null } } return _av }
function drawPed(x, y, s, t, stun) {
  const sw = Math.sin(t * 10) * s * .25, r = s * .32;
  cx.fillStyle = OUT; cx.fillRect(x - s * .5 - 2, y - s * .3 - 2, s + 4, s * .6 + 4);
  cx.fillStyle = '#2a3b8f'; cx.fillRect(x - s * .28, y + sw - s * .05, s * .18, s * .35); cx.fillRect(x + s * .1, y - sw - s * .05, s * .18, s * .35);
  cx.fillStyle = '#ffd23a'; cx.fillRect(x - s * .48, y - s * .3, s * .96, s * .6);
  cx.fillStyle = '#e8463a'; cx.fillRect(x - s * .2, y - s * .05, s * .4, s * .22);
  const me = myAv();
  cx.fillStyle = OUT; cx.fillRect(x - r - 2, y - s * .05 - r - 2, r * 2 + 4, r * 2 + 4);
  if (me) { cx.fillStyle = '#ffd9b0'; cx.fillRect(x - r, y - s * .05 - r, r * 2, r * 2); tx(me, x, y - s * .05, `${r * 2}px sans-serif`, '#000') }
  else { cx.fillStyle = '#2b1d14'; cx.fillRect(x - r, y - s * .05 - r, r * 2, r * 2) }
  if (stun) { cx.fillStyle = '#ffd34a'; const q = s * .22, sy = y - s * .9; cx.fillRect(x - q * 2, sy, q, q); cx.fillRect(x + q, sy - q, q, q); cx.fillRect(x - q * .5, sy - q * 1.6, q, q) }
}
function drawUncle(x, y, s, warn) {
  cx.fillStyle = OUT; cx.fillRect(x - s * .8 - 2, y - s * 1.7 - 2, s * 1.6 + 4, s * 1.4 + 4);
  cx.fillStyle = '#8a5a2b'; cx.fillRect(x - s * .8, y - s * 1.7, s * 1.6, s * 1.4);
  cx.fillStyle = '#c9a26b'; cx.fillRect(x - s * .65, y - s * 1.55, s * .6, s * .5); cx.fillRect(x + s * .05, y - s * 1.5, s * .6, s * .55); cx.fillRect(x - s * .4, y - s * .95, s * .7, s * .45);
  cx.fillStyle = OUT; cx.fillRect(x - s * .45 - 2, y - 2, s * .9 + 4, s * .5 + 4); cx.fillStyle = '#556b2f'; cx.fillRect(x - s * .45, y, s * .9, s * .5);
  cx.fillStyle = '#e9e2d0'; cx.fillRect(x - s * .26, y + s * .0, s * .52, s * .5);
  if (warn) { cx.fillStyle = '#ff3b3b'; cx.fillRect(x + s * .9, y - s * 1.6, s * .3, s * .7); cx.fillRect(x + s * .9, y - s * .7, s * .3, s * .3) }
}
function drawSignal(x, y, s, t) {
  const g = G.light === 'G', w = Math.max(54, s * 3.2), h = w * 1.25, fl = g && G.lt < 5 && (t * 3 | 0) % 2;
  cx.fillStyle = '#555'; cx.fillRect(x - 3, y, 6, s * 1.2);
  cx.fillStyle = OUT; rr(x - w / 2 - 3, y - h - 3, w + 6, h + 6); cx.fill(); cx.fillStyle = '#111'; rr(x - w / 2, y - h, w, h); cx.fill();
  const cy = y - h * .62, sz = h * .4;
  const u = sz * .13, col = g ? '#3ee07a' : '#ff4b4b'; cx.fillStyle = col;
  const px = (a, b, c, d) => cx.fillRect(x + a * u, cy + b * u, c * u, d * u);
  if (g && !fl) { // 走路小綠人（方塊）
    const k = Math.sin(t * (G.lt < 5 ? 18 : 9)) > 0 ? 1 : -1;
    px(-1, -4.2, 2, 2); px(-1.2, -2, 2.4, 3); px(k > 0 ? -2.4 : -1.2, -1.6, 1.2, 1.4); px(k > 0 ? 1.2 : 0, -1.6, 1.2, 1.4);
    px(k > 0 ? -2 : -.2, 1, 1.4, 3); px(k > 0 ? .6 : -1.2, 1, 1.4, 3);
  } else if (!g) { // 站著的小紅人
    px(-1, -4.2, 2, 2); px(-1.2, -2, 2.4, 3.2); px(-2.4, -1.8, 1.2, 2.4); px(1.2, -1.8, 1.2, 2.4); px(-1.2, 1.2, 1, 3); px(.2, 1.2, 1, 3);
  }
  tx(String(Math.max(0, Math.ceil(G.lt))).padStart(2, '0'), x, y - h * .16, `900 ${h * .26}px "Cubic11",ui-monospace,monospace`, g ? '#3ee07a' : '#ff4b4b');
  if (g && G.lt < 5 && !(PJ && PJ.muted) && AC && t - chirpT > .25) { chirpT = t; tone(2200, .03, 'square', .02) }
  else if (g && !(PJ && PJ.muted) && AC && t - chirpT > .6) { chirpT = t; tone(1800, .04, 'square', .015) }
}

/* ---------- 排行榜：之後接全站共用的 pg-board.js（pg_scores），這裡只留呼叫位置 ---------- */
if (window.PGBoard && PGBoard.pics) PGBoard.pics.crossing = () => { const c = document.createElement('canvas'); c.width = 720; c.height = 720; const x = c.getContext('2d'); x.fillStyle = '#1d2a24'; x.fillRect(0, 0, 720, 720); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '900 52px "Cubic11",sans-serif'; x.fillText('紅綠燈過馬路', 360, 100);
  x.fillStyle = '#3ee07a'; x.font = '900 170px sans-serif'; x.fillText(G ? score(G) : 0, 360, 360); x.fillStyle = '#fff'; x.font = '700 48px sans-serif'; x.fillText('公尺', 360, 430);
  if (G) for (let i = 0; i < HEARTS; i++) { x.fillStyle = '#2a2320'; x.fillRect(360 + (i - HEARTS / 2) * 84 + 8, 500, 68, 68); x.fillStyle = i < G.hearts ? '#e2453c' : '#d6dbe0'; x.fillRect(360 + (i - HEARTS / 2) * 84 + 14, 506, 56, 56) } x.font = '700 38px sans-serif'; x.fillText(G ? `過了 ${G.crossed} 個路口` : '', 360, 630); return c };
// 結算時呼叫 submitScore(row)；pg-board.js 上線後在 index.html 載入它，提供 window.pgBoard.submit(game, row) 與 window.pgBoard.open(game)
const hasBoard = () => !!window.PGBoard;
// 無盡模式上主榜 crossing；今日挑戰上小榜 crossing_d
function submitScore(row) { if (hasBoard()) try { { const el = document.querySelector('#oSub'); row.mode === 'daily' ? PGBoard.submitDaily('crossing', row.score, el) : PGBoard.submit('crossing', row.score, el) } } catch (e) { } }
function openBoard() { if (window.PGBoard) PGBoard.open('crossing') }

// 測試用
window.__cr = { get G() { return G }, hold(v) { hold = v }, start };
toTitle();
