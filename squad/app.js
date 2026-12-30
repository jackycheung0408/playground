/* 路人戰隊：畫面、操作、聲音、結算。規則在 core.js（SQ），圖在 art.js（SQArt）。window.__sq 是測試掛鉤。 */
(function () {
  'use strict';
  const $ = q => document.querySelector(q), A = SQArt, J = window.PGJuice, D = SQ.DT, AR = SQ.ARENA;
  const ls = { get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
  const cv = $('#cv'), cx = cv.getContext('2d'), stk = $('#stk');
  let W, H, DPR, SC, VW, VH, GY, S = null, run = false, paused = false, last = 0, acc = 0, cam = 0, shake = 0, hold = 0, T = 0, parts = [], nums = [], ban = null, viv = !!ls.get('sq.gray', 0), last1 = 0, sparks = [], startAt = 0, overT = 0;
  function resize() {
    DPR = Math.min(2.5, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    const land = W > H, sideways = land && H < 480, ctl = sideways ? 0 : 196, h = H - ctl;   // 直立時按鈕在畫面下方，不蓋住戰鬥
    SC = Math.min(W / (land ? 340 : 300), h / 190); if (land) SC = Math.min(SC, h / 205); VW = W / SC; VH = H / SC; GY = (h - (sideways ? 46 : land ? 40 : 30)) / SC;
    const q = Math.min(3, devicePixelRatio || 1); stk.width = 150 * q; stk.height = 150 * q; stk.q = q; drawStick();
    const hv = $('#hv'); hv.width = 340 * q; hv.height = 104 * q; hv.q = q;
  }

  // ---------- 操作 ----------
  const key = {}, tap = {}, dir = { l: 0, r: 0, u: 0, d: 0 }; let sp = null, sx = 0, sy = 0;
  const press = k => { if (!key[k]) tap[k] = 1; key[k] = 1; const b = { atk: '#kA', sp: '#kS', sw: '#kC', jump: '#kJ' }[k]; if (b) $(b).classList.add('on') };
  const lift = k => { key[k] = 0; const b = { atk: '#kA', sp: '#kS', sw: '#kC', jump: '#kJ' }[k]; if (b) $(b).classList.remove('on') };
  for (const [id, k] of [['#kA', 'atk'], ['#kS', 'sp'], ['#kC', 'sw'], ['#kJ', 'jump']]) { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId) } catch (x) { } press(k); J.buzz(8) }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => lift(k)) }
  function stick(e) { const r = stk.getBoundingClientRect(); sx = Math.max(-1, Math.min(1, (e.clientX - r.left - 75) / 58)); sy = Math.max(-1, Math.min(1, (e.clientY - r.top - 75) / 58)); dir.l = sx < -.3; dir.r = sx > .3; dir.u = sy < -.5; dir.d = sy > .5; drawStick() }
  function drop() { sp = null; sx = sy = 0; dir.l = dir.r = dir.u = dir.d = 0; drawStick() }
  stk.addEventListener('pointerdown', e => { e.preventDefault(); sp = e.pointerId; try { stk.setPointerCapture(sp) } catch (x) { } stick(e) });
  stk.addEventListener('pointermove', e => { if (e.pointerId === sp) stick(e) });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) stk.addEventListener(n, e => { if (e.pointerId === sp) drop() });
  function drawStick() {
    const g = stk.getContext('2d'); g.setTransform(stk.q || 1, 0, 0, stk.q || 1, 0, 0); g.clearRect(0, 0, 150, 150); A.use(g);
    A.ci(75, 75, 70, 'rgba(20,20,24,.34)'); for (const [k, a] of [['u', 0], ['r', 1], ['d', 2], ['l', 3]]) A.at(75, 75, a * Math.PI / 2, () => A.poly([0, -62, 11, -48, -11, -48], dir[k] ? '#f4e04a' : 'rgba(255,255,255,.75)')); A.ci(75 + sx * 30, 75 + sy * 30, 29, 'rgba(255,255,255,.82)');
  }
  const KEYS = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', KeyA: 'l', KeyD: 'r', KeyW: 'u', KeyS: 'd', Space: 'jump', KeyZ: 'atk', KeyJ: 'atk', KeyX: 'sp', KeyK: 'sp', KeyC: 'sw', KeyL: 'sw' };
  addEventListener('keydown', e => { if (!run) return; if (e.code === 'Escape' || e.code === 'KeyP') { setPause(!paused); return } const k = KEYS[e.code]; if (!k || paused) return; e.preventDefault(); if (!e.repeat) press(k) });
  addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) lift(k) });
  function input() { const o = { l: key.l || dir.l, r: key.r || dir.r, u: key.u || dir.u, d: key.d || dir.d, atk: tap.atk, sp: tap.sp, sw: tap.sw, jump: tap.jump, gd: key.sw }; for (const k in tap) delete tap[k]; return o }
  const clearIn = () => { for (const k of ['l', 'r', 'u', 'd', 'atk', 'sp', 'sw', 'jump']) lift(k); for (const k in tap) delete tap[k]; drop() };

  // ---------- 事件：聲音、特效 ----------
  const tn = (...a) => J.tone(...a), say = (s, c, t = 1.1, z = 26) => { ban = { s, c: c || '#fff', t, T: t, z } };
  const puff = (x, y, n, c, v = 90) => { for (let i = 0; i < n && parts.length < 160; i++) { const a = Math.random() * 6.28, q = v * (.4 + Math.random() * .8); parts.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, t: .3 + Math.random() * .3, c, r: 1.6 + Math.random() * 3 }) } };
  function fx(e) {
    switch (e.k) {
      case 'swing': tn(300 + e.i * 80, .06, 'triangle', .06, 0, 160); break;
      case 'hit': tn(e.big ? 130 : 200, .08, 'square', .09, 0, 70); last1 = (S.combo > 1 ? last1 : 0) + e.d; sparks.push({ x: e.x + (Math.random() - .5) * 10, y: e.y + 10 + Math.random() * 10, r: e.big ? 44 : 27, t: 0, s: Math.random() * 99 }); if (e.big) { hold = .05; shake = Math.max(shake, 3) } break;
      case 'kill': tn(420, .12, 'square', .07, 0, 90); puff(e.x, e.y, 12, '#fffbe8', 130); break;
      case 'hurt': case 'rhurt': tn(150, .2, 'sawtooth', .12, 0, 60); shake = 6; J.buzz(40); if (e.k === 'hurt') nums.push({ x: e.x, y: e.y + 26, s: '-' + e.d, t: .8, c: '#ff8a7a' }); break;
      case 'block': tn(500, .06, 'square', .08); shake = 2; break;
      case 'parry': say('完美防禦！', '#8ff0ff'); tn(900, .12, 'square', .1); tn(1350, .2, 'square', .1, .08); shake = 5; J.buzz(30); break;
      case 'ghit': tn(e.big ? 90 : 140, e.big ? .3 : .1, 'square', .12, 0, 50); shake = e.big ? 9 : 3; for (let i = 0; i < (e.big ? 20 : 7); i++) puff(e.x - 30, 70 + Math.random() * 40, 1, '#ffe07a', 170); last1 = e.d; sparks.push({ x: e.x - 24, y: 88 + Math.random() * 30, r: e.big ? 110 : 66, t: 0, s: Math.random() * 99 }); break;
      case 'sp': say(e.n + '！', '#ffe07a', .8, 24); tn(330, .1, 'square', .08); tn(520, .16, 'square', .08, .07); break;
      case 'noen': tn(120, .1, 'square', .06); break;
      case 'swap': tn(660, .06, 'triangle', .1); tn(880, .06, 'triangle', .1, .05); puff(e.x, e.y + 20, 8, '#e6e8ee'); break;
      case 'dash': tn(240, .12, 'triangle', .07, 0, 520); puff(e.x, 6, 5, '#e6e8ee', 60); break;
      case 'jump': tn(280, .1, 'triangle', .07, 0, 460); break;
      case 'throw': tn(520, .07, 'triangle', .06, 0, 300); break;
      case 'tell': if (e.boss) tn(210, .16, 'sawtooth', .06, 0, 260); break;
      case 'boom': tn(80, .25, 'sawtooth', .13, 0, 40); shake = 7; for (let i = -3; i <= 3; i++) puff(e.x + i * e.r / 3.4, 4, 3, e.foe ? '#ffb48a' : '#e6e8ee', 80); break;
      case 'heat': puff(e.x, 30 + Math.random() * 70, 6, '#ffb04a', 70); break;
      case 'heal': J.sfx('good'); puff(e.x, e.y, 12, '#9cf0a0', 70); break;
      case 'freeze': tn(1200, .3, 'triangle', .1, 0, 500); break;
      case 'splat': puff(e.x, 4, 5, e.own ? '#e8b070' : '#ff9a6a', 70); break;
      case 'stage': say(`第 ${S.loop * 7 + S.stage + 1} 關　${SQ.st(S).n}`, '#fff', 1.8, 22); cam = 0; break;
      case 'go': say('前進 ▶', '#fff', 1); J.sfx('good'); break;
      case 'boss': say(e.n + ' 出現！', '#ff9a8a', 1.5, 28); tn(110, .5, 'sawtooth', .1, 0, 80); break;
      case 'stun': say(e.robo ? '快按必殺！' : '連按兩下換人！', '#ffe07a', 2, 24); J.sfx('coin'); shake = 6; break;
      case 'wake': say('它又站起來了', '#ff9a8a'); break;
      case 'fin': say(e.max ? '能量全滿！特大一擊！' : '合體！普通的一擊！', '#ffe07a', 1.9, 26); for (let i = 0; i < 6; i++) tn(330 * Math.pow(1.19, i), .12, 'square', .08, i * .08); shake = 10; J.buzz([40, 40, 80]); break;
      case 'grow': say(SQ.st(S).boss + ' 變大了！', '#ff9a8a', 1.8, 26); tn(70, 1.2, 'sawtooth', .12, 0, 200); shake = 8; break;
      case 'robo': say('路人機器人，出動！', '#8ff0ff', 1.6, 24); J.sfx('win'); break;
      case 'rfin': say('末班車，不停靠！', '#ffe07a', 2, 28); for (let i = 0; i < 8; i++) tn(220 * Math.pow(1.16, i), .14, 'square', .09, i * .09); shake = 14; J.buzz([60, 40, 60, 40, 120]); break;
      case 'clear': say(S.perfect ? '無傷過關！+4000' : '下班！過關！', '#9cf0a0', 2.3, 28); J.sfx('win'); { const o = Math.min(6, S.stage + 1); if (S.free && !S.loop && o > ls.get('sq.open', 0)) ls.set('sq.open', o) } break;
      case 'life': say(S.lives ? (e.why === 'time' ? '時間到！' : '倒下了！') + `還有 ${S.lives} 次` : '……', '#ff9a8a', 1.5, 24); J.sfx('bad'); shake = 9; break;
      case 'over': overT = S.win ? .4 : 1.2; break;
    }
  }

  // ---------- 畫 ----------
  const phaseBig = () => /^(robo|rstun|rfin)$/.test(S.phase) || S.phase === 'clear' && S.gb;
  function pose() {
    const p = S.p, a = p.act; if (p.stun > 0) return { k: 'hurt' }; if (p.dash > 0) return { k: 'dash' };
    if (a) { if (a.k === 'atk') return { k: 'atk', i: a.i, u: Math.min(1, a.t / (SQ.hero(S).tm * .5)) }; if (a.id === 'spin') return { k: 'spin' }; if (a.id === 'upper' || a.id === 'heal' || a.id === 'freeze') return { k: 'up' }; if (a.id === 'ram') return { k: 'dash' }; if (a.id === 'slam') return { k: a.t < .34 ? 'up' : 'atk', i: 2, u: 1 }; return { k: 'cast' } }
    if (p.y > 0) return { k: 'jump' }; return { k: p.run > 0 ? 'run' : 'idle' };
  }
  const shadow = (x, r, y = 0) => { cx.globalAlpha = Math.max(.08, .28 - y / 700); A.el(x, 1, r * Math.max(.5, 1 - y / 300), 3.4, '#000', 0); cx.globalAlpha = 1 };
  function bossAt(x, y, sc, b, move) { A.at(x, -y, 0, () => { const a = b.st === 'wind'; if (a) cx.translate(Math.sin(T * 60) * 1, 0); if (b.fl > 0) cx.globalAlpha = .45; A.boss(SQ.st(S).k, { a, mv: move, down: b.st === 'down' || b.st === 'dizzy', act: b.st === 'act' ? b.mv : 0 }, T); cx.globalAlpha = 1 }, sc * (b.f || -1) * (b.flip || 1), sc) }
  function slash(x, y, f, r, u, c) { cx.save(); cx.translate(x, y); cx.scale(f, 1); cx.globalAlpha = Math.max(0, 1 - u); cx.beginPath(); cx.arc(0, 0, r, -1.5, 1); cx.arc(-r * .28, 0, r * .8, .95, -1.4, true); cx.closePath(); cx.fillStyle = c; cx.fill(); cx.restore(); cx.globalAlpha = 1 }
  function beam(x0, x1, y, h, u) { for (const [k, c] of [[1, '#f0a030'], [.66, '#f8e468'], [.32, '#fff']]) A.rr(x0, y - h * k * (.9 + Math.sin(T * 60) * .1) / 2, Math.max(0, (x1 - x0) * Math.min(1, u)), h * k, 0, c, 0) }
  function world() {
    const p = S.p, big = phaseBig(); let tx;
    if (big) tx = Math.max(0, 180 - VW / .8 / 2); else { tx = p.x - VW * .42; if (S.lock || S.phase !== 'walk') { const m = AR - VW; tx = m > 0 ? Math.max(S.x0, Math.min(S.x0 + m, S.boss ? (p.x * .62 + S.boss.x * .38) - VW / 2 : p.x - VW / 2)) : S.x0 + m / 2 } }
    cam += (tx - cam) * (big ? 1 : .12); const q = shake > 0 ? shake : 0, ox = (Math.random() - .5) * q, oy = (Math.random() - .5) * q;
    cx.setTransform(DPR * SC, 0, 0, DPR * SC, ox * DPR, oy * DPR); A.use(cx); A.bg(SQ.sk(S), big ? 60 : cam, VW, VH, GY, T, big);
    if (big) { giant(); return }
    cx.translate(-cam, GY);
    if (S.phase === 'walk' && !S.lock && S.pt > .5 && Math.sin(T * 7) > 0) A.poly([p.x + 40, -84, p.x + 58, -74, p.x + 40, -64], '#f4e04a');
    for (const b of S.shots) if (!b.own && b.k === 'drop') { cx.globalAlpha = .35 + .25 * Math.sin(T * 20); A.el(b.x, 1, 16, 4.4, '#ff3a2a', 0); cx.globalAlpha = 1 }
    const b = S.boss;
    if (b) {
      if (b.st === 'wind' && S.phase === 'boss') { cx.globalAlpha = .3; const c = '#ff3a2a'; if (b.mv === 'sweep') A.rr(b.f > 0 ? b.x - 20 : b.x - 96, -44, 116, 44, 6, c, 0); if (b.mv === 'charge') A.rr(b.f > 0 ? b.x : b.x - 240, -8, 240, 8, 3, c, 0); if (b.mv === 'jump') A.el(p.x, 1, 72, 6, c, 0); cx.globalAlpha = 1; A.txt('!', b.x, -b.y - 104, 24, '#ff3a2a', '#fff', 4) }
      let sc = 1, y = b.y, x = b.x; if (S.phase === 'grow') sc = 1 + S.pt * S.pt * .9; if (S.phase === 'intro') y = Math.max(0, 1 - S.pt / .5) * 220; if (S.phase === 'fin') { x += S.pt > .9 ? Math.sin(T * 70) * 4 : 0 }
      shadow(x, 24 * sc, y); if (S.phase !== 'fin' || S.pt < 1.7 || Math.sin(T * 50) > 0) bossAt(x, y, sc, b, b.st === 'go'); if (b.fr > 0) ice(x, 40);
      if (b.st === 'act' && b.mv === 'sweep') slash(b.x, -40, b.f, 92, .4, '#ffe0d0'); if (S.phase === 'stun') for (let i = 0; i < 3; i++) A.at(x + Math.cos(T * 4 + i * 2.1) * 26, -74 + Math.sin(T * 4 + i * 2.1) * 5, T * 3, () => A.txt('★', 0, 0, 12, '#f4e04a'));
    }
    for (const f of S.foes) { shadow(f.x, 12, f.y); A.at(f.x, -f.y, f.st === 'ow' ? -.25 * f.f : 0, () => { if (f.fl > 0) cx.globalAlpha = .45; A.foe(f.k, { wind: f.st === 'wind', move: f.st === 'go' }, T + f.sd * 9); cx.globalAlpha = 1 }, f.f, 1); if (f.fr > 0) ice(f.x, 16); { const by = -f.y - f.h - 34; cx.fillStyle = '#e8eaf2'; cx.fillRect(f.x - 15, by, 30, 5); cx.fillStyle = '#e8201a'; cx.fillRect(f.x - 15, by, 30 * Math.max(0, f.hp / f.max), 5); cx.strokeStyle = '#3a4a9a'; cx.lineWidth = 1; cx.strokeRect(f.x - 15, by, 30, 5) }   // 原作：戰鬥員頭上小血條
      if (f.st === 'wind') A.txt('!', f.x, -f.y - (f.k === 'fly' ? 34 : 72), 15, '#ff3a2a', '#fff', 3) }
    if (S.phase === 'fin') {
      const x = Math.max(cam + 48, Math.min(cam + VW - 48, b.x > p.x ? b.x - 130 : b.x + 130)), f = b.x > p.x ? 1 : -1; for (let i = 0; i < 3; i++) A.at(x - f * (i - 1) * 25, i === 1 ? -14 : 0, 0, () => A.hero(i, { k: S.pt < .8 ? 'up' : 'cast' }, T, viv), f, 1);
      if (S.pt > .8) { cx.save(); cx.translate(x + f * 22, 0); cx.scale(f, 1); beam(0, 300, -44, (S.finMax ? 84 : 40) * Math.min(1, (2 - S.pt) * 3), (S.pt - .8) * 5); cx.restore(); if (Math.random() < .5) puff(b.x, 40, 3, '#ffe07a', 200) }
    } else {
      const ps = pose(), a = p.act; shadow(p.x, 12, p.y);
      if (a && a.k === 'sp') { if (a.id === 'spin') { for (const s of [1, -1]) slash(p.x, -p.y - 34, s * (Math.sin(T * 30) > 0 ? 1 : -1), 62, .35, '#dff2ff') } if (a.id === 'heat' && a.t > .12) { cx.globalAlpha = .65; A.rr(p.x + p.f * 62 - 28, -150, 56, 150, 18, '#ff9a3a', 0); A.rr(p.x + p.f * 62 - 15, -150, 30, 150, 12, '#ffe98a', 0); cx.globalAlpha = 1 } if (a.id === 'slam') A.at(p.x, a.t < .34 ? -120 + a.t * 60 : -26, 0, () => { A.rr(-34, -26, 68, 50, 5, A.gr(-26, 24, '#eef0f4', '#a9afbb'), 2.2); A.rr(-26, -18, 52, 9, 2, '#39405a', 1.4); A.rr(-22, 4, 44, 6, 1, '#fff', 1.2) }); if (a.id === 'upper') slash(p.x, -p.y - 44, p.f, 44, .3, '#ffe98a'); if (a.id === 'freeze') { cx.globalAlpha = .9; A.at(p.x, -p.y - 88, 0, () => { A.rr(-24, -10, 48, 20, 8, '#33303f', 2); A.ci(-14, 0, 6.4, '#ff4a3a', 1.2); A.ci(0, 0, 6.4, '#5a5648', 1.2); A.ci(14, 0, 6.4, '#48584a', 1.2) }); cx.globalAlpha = 1 } }
      if (a && a.k === 'atk') { const h = SQ.hero(S), u = a.t / (h.tm * (a.i === 2 ? 1.35 : 1)); if (u > .2) slash(p.x + p.f * 2, -p.y - 38, p.f, h.rg + (a.i === 2 ? 8 : 0), .35 + u * .65, a.i === 2 ? '#f8e468' : '#ffffff') }
      if (p.dash > 0) for (let i = 1; i < 4; i++) { cx.globalAlpha = .28 - i * .07; A.at(p.x - p.f * i * 13, -p.y, 0, () => A.hero(S.hero, ps, T, viv), p.f, 1); cx.globalAlpha = 1 }
      if (!(p.inv > .25 && !a && p.dash <= 0 && Math.sin(T * 45) > .2)) A.at(p.x, -p.y, S.phase === 'over' && !S.win ? -1.3 : 0, () => A.hero(S.hero, ps, T, viv), p.f, 1);
    }
    for (const b of S.shots) A.at(b.x, -b.y, 0, () => A.shot(b, T + b.x * .01)); fxDraw();
  }
  const ice = (x, w) => { cx.globalAlpha = .55; A.rr(x - w, -w * 2.1, w * 2, w * 2.1, 6, '#a8ecff', 1.6); cx.globalAlpha = 1 };
  function giant() {
    cx.translate(0, GY); const k = Math.min(.8, VW / 372); cx.scale(k, k); if (VW / k > 372) cx.translate((VW / k - 372) / 2, 0);
    const r = S.rb, g = S.gb, a = r.act; shadow(r.x, 36); shadow(g.x, 60);
    if (g.st === 'wind') { A.txt('!', g.x - 10, -172, 34, '#ff4a3a', '#fff', 6); cx.globalAlpha = .22 + .12 * Math.sin(T * 24); if (g.mv === 'beam') A.rr(r.x, -76, g.x - r.x, 30, 8, '#ff3a2a', 0); else A.el(r.x, 1, 52, 8, '#ff3a2a', 0); cx.globalAlpha = 1 }
    const f = S.phase === 'rfin' ? S.pt : 0; if (!(f > 1.7 || S.phase === 'clear')) { g.f = 1; g.flip = -1; let x = g.x, y = 0; if (g.st === 'rest' && g.t > .75 && g.mv !== 'beam') x -= 34; if (g.st === 'rest' && g.t > .7 && g.mv === 'beam') { cx.save(); beam(r.x + 20, g.x - 20, -62, 30, 1); cx.restore() } if (f > .7) x += Math.sin(T * 70) * 5; bossAt(x, y, 1.95, g, g.st === 'go'); if (g.st === 'dizzy' || g.st === 'down') for (let i = 0; i < 3; i++) A.txt('★', x + Math.cos(T * 4 + i * 2.1) * 44, -172 + Math.sin(T * 4 + i * 2.1) * 9, 22, '#f4e04a') }
    const rs = 1.12; A.at(r.x, 0, r.stun > 0 ? -.1 : 0, () => { if (r.fl > 0) cx.globalAlpha = .45; A.robo({ guard: r.gd > 0, atk: a && a.k === 'atk' ? Math.sin(Math.min(1, a.t / .3) * Math.PI) : f > .5 ? 1 : a ? .7 : 0, move: !a && (key.l || key.r || dir.l || dir.r) }, T, viv); cx.globalAlpha = 1 }, rs);
    if (a && a.k === 'beam' && a.t > .28) beam(r.x + 62, g.x, -66, 34, (a.t - .28) * 8); if (f > .6 && f < 1.9) { beam(r.x + 70, 520, -68, 84 * Math.min(1, (1.9 - f) * 4), (f - .6) * 5); if (Math.random() < .7) puff(g.x, 70, 4, '#ffe07a', 230) }
    fxDraw();
  }
  function fxDraw() { for (const q of sparks) A.at(q.x, -q.y, 0, () => A.spark(q.r, q.t / .2, q.s)); for (const q of parts) { cx.globalAlpha = Math.min(1, q.t * 4); A.ci(q.x, -q.y, q.r, q.c, 0) } cx.globalAlpha = 1; for (const n of nums) { cx.globalAlpha = Math.min(1, n.t * 4); A.txt(n.s, n.x, -n.y, 13 * (n.z || 1), n.c, '#1f1f24', 2.4) } cx.globalAlpha = 1 }
  // 方正血條：黑底、紅血、黃綠能量；魔王的從右邊往左扣
  function bar(x, y, w, h, v, c, rev) { cx.fillStyle = '#6a6a6e'; cx.fillRect(x - 1, y - 1, w + 2, h + 2); cx.fillStyle = '#141416'; cx.fillRect(x, y, w, h); v = Math.max(0, Math.min(1, v)); cx.fillStyle = c; cx.fillRect(rev ? x + w * (1 - v) : x, y, w * v, h) }
  const L = (s, x, y, z, c, al = 'left', st = '', o = 0) => { cx.font = `${st} bold ${z}px ${A.FONT}`; cx.textAlign = al; cx.textBaseline = 'middle'; if (o) { cx.lineWidth = o; cx.strokeStyle = 'rgba(20,20,22,.8)'; cx.lineJoin = 'round'; cx.strokeText(s, x, y) } cx.fillStyle = c; cx.fillText(s, x, y) };
  const face = (x, y, w, h, f) => { cx.save(); cx.beginPath(); cx.rect(x, y, w, h); cx.clip(); f(); cx.restore() };
  function hud() {
    cx.setTransform(DPR, 0, 0, DPR, 0, 0); const top = safe + 4, big = phaseBig(), hp = big ? S.rb.hp : S.hp, wide = W > 700, b = big ? S.gb : S.boss, fight = b && /^(boss|stun|robo|rstun)$/.test(S.phase), low = S.time <= 10 && Math.sin(T * 12) > 0;
    // 最上面：時間條＋一句話
    const tw = wide ? Math.min(480, W - 260) : W - 122, tx = wide ? (W - tw) / 2 : 8; cx.fillStyle = '#141416'; cx.fillRect(tx, top + 2, tw, 24); const mob = S.phase === 'walk'; if (fight || mob) { cx.fillStyle = low && !mob ? '#c02a20' : '#1f49c4'; cx.fillRect(tx, top + 2, tw * Math.max(0, Math.min(1, 1 - S.time / ((mob ? SQ.MOB_T : big ? SQ.ROBO_T : SQ.BOSS_T) * (S.tw.tK || 1)))), 24) }   // 原作：藍條由左往右填滿
    const msg = S.phase === 'stun' ? '連按兩下「換人」終結！' : S.phase === 'rstun' ? '按「必殺」終結！' : fight ? `打倒${SQ.st(S).boss}！　${Math.max(0, Math.ceil(S.time))}` : S.phase === 'walk' ? '把戰鬥員通通打倒！' : `第 ${S.loop * 7 + S.stage + 1} 關　${SQ.st(S).n}`; L(msg, tx + tw / 2, top + 14.5, Math.min(14, tw / (msg.length * .92)), '#f4f4f4', 'center');
    const y = top + 52, bw = Math.min(280, W / 2 - 52), x = 44;
    face(2, y - 8, 40, 42, () => A.at(20, y + (big ? 52 : 92), 0, () => big ? A.robo({}, 0, viv) : A.hero(S.hero, { k: 'idle' }, 0, viv), big ? .46 : 1.65));
    bar(x, y, bw, 16, hp / 100, '#e8281c'); bar(x, y + 18, bw, 7, S.en / 100, S.en >= 30 ? '#c8dc1c' : '#7c8420'); L(big ? '路人機器人' : SQ.hero(S).n, x, y + 34, 11, '#fff', 'left', '', 2.6); L('♥'.repeat(Math.max(0, S.lives)), x + bw, y + 34, 12, '#e8281c', 'right', '', 2.6);
    if (fight) { const bx = W - 44 - bw; bar(bx, y, bw, 16, b.hp / b.max, '#e8281c', 1); face(W - 42, y - 8, 40, 42, () => A.at(W - 20, y + 94, 0, () => A.boss(SQ.st(S).k, {}, 0), -1.32, 1.32)) }
    // 左下黑底分數
    const sy = Math.min(H - 30, GY * SC + 8) - (W > H && H < 480 ? GY * SC - 100 - top : 0), sw = 104; cx.fillStyle = '#141416'; cx.fillRect(8, sy, sw, 22); L(S.score, 8 + sw - 6, sy + 12, 16, '#f4f4f4', 'right'); if (S.tw.id !== 'normal') L(S.tw.n, 10, sy + 32, 12, '#ffe07a', 'left', '', 3);
    if (S.tw.id !== 'normal' && S.t < 2.2) { const a = Math.min(1, (2.2 - S.t) * 3), bw = Math.min(W - 24, 300), by = top + (wide ? 40 : 84); cx.globalAlpha = a * .88; cx.fillStyle = '#141416'; cx.fillRect((W - bw) / 2, by, bw, 50); cx.fillStyle = '#ffe07a'; cx.fillRect((W - bw) / 2, by, 5, 50); cx.globalAlpha = a; L('本局：' + S.tw.n, W / 2, by + 16, 17, '#ffe07a', 'center'); L(S.tw.d, W / 2, by + 36, 13, '#f4f4f4', 'center'); cx.globalAlpha = 1 }   // 本局狀況橫幅，自己消失、不擋操作
    if (!big && /^(walk|boss)$/.test(S.phase)) for (const f of (b && S.phase === 'boss' ? [b] : []).concat(S.foes)) { const x = f.x - cam; if ((f.st === 'wind' || f.st === 'act') && (x < 4 || x > VW - 4)) { const l = x < 4; cx.globalAlpha = .6 + .4 * Math.sin(T * 24); L(l ? '◀!' : '!▶', l ? 8 : W - 8, (GY - 34) * SC, 26, '#ff3a2a', l ? 'left' : 'right', '', 4); cx.globalAlpha = 1 } }   // 畫面外要出招：邊緣閃警告
    if (S.combo > 1) { const z = Math.min(34, W * .085), cy = y + (W > H && H < 480 ? 116 : 74); L(last1, 16 + z * 2, cy - z * .78, z * .62, '#fff', 'center'); L(S.combo + 'combo', 16, cy, z, '#f4e41c', 'left', 'italic') }
    if (ban) { const u = 1 - ban.t / ban.T, z = Math.min(ban.z, (W - 24) / (ban.s.length * 1.02)) * (u < .1 ? 1.5 - u * 5 : 1); cx.globalAlpha = Math.min(1, ban.t * 4); L(ban.s, W / 2, GY * SC * (W > H && H < 480 ? .56 : .56), z, ban.c, 'center', '', 5); cx.globalAlpha = 1 }
  }
  let safe = 0;
  function menuArt() {
    const hv = $('#hv'), g = hv.getContext('2d'); g.setTransform(hv.q, 0, 0, hv.q, 0, 0); g.clearRect(0, 0, 340, 104); A.use(g); for (let i = 0; i < 3; i++) A.at(78 + i * 88, 100, 0, () => A.hero(i, { k: Math.floor(T / 2) % 3 === i ? 'cast' : 'idle' }, T + i, viv), 1.42); A.use(cx);
    cx.setTransform(DPR * SC, 0, 0, DPR * SC, 0, 0); A.use(cx); A.bg(Math.floor(T / 6) % 7, T * 26, VW, VH, GY, T);
  }

  // ---------- 迴圈 ----------
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (paused || document.hidden) return; T += dt;
    if (!run) { if (!$('#title').hidden) menuArt(); return }
    if (hold > 0) hold -= dt; else { acc += dt; while (acc >= D) { acc -= D; SQ.step(S, input()); for (const e of S.ev) fx(e); if (hold > 0) { acc = 0; break } } }
    shake = Math.max(0, shake - dt * 26); for (const q of parts) { q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy -= 160 * dt } parts = parts.filter(q => q.t > 0); for (const n of nums) { n.t -= dt; n.y += 34 * dt } nums = nums.filter(n => n.t > 0); for (const q of sparks) q.t += dt; sparks = sparks.filter(q => q.t < .2); if (ban && (ban.t -= dt) <= 0) ban = null;
    const kc = phaseBig() ? '防禦' : '換人'; if ($('#kC').textContent !== kc) $('#kC').textContent = kc; $('#kC').classList.toggle('hot', S.phase === 'stun'); $('#kS').classList.toggle('hot', S.phase === 'rstun');
    world(); hud(); if (S.phase === 'over' && (overT -= dt) <= 0) finish();
  }
  function ui(n) { for (const k of ['title', 'over', 'pz']) $('#' + k).hidden = k !== n; $('#ctl').hidden = $('#pause').hidden = n !== 'play'; $('#home').hidden = n === 'play' || n === 'pz' }
  function start(o) { if (o.free) o = Object.assign({}, o, { last: ls.get('sq.tw', ''), twist: null, seed: null }); S = SQ.newGame(o); if (o.free) ls.set('sq.tw', S.tw.id); S.opt = o; startAt = Date.now(); run = true; paused = false; acc = 0; parts = []; nums = []; sparks = []; last1 = 0; ban = null; hold = 0; cam = 0; clearIn(); ui('play'); for (const e of S.ev) fx(e); try { goatcounter.count({ path: 'squad-start', event: true }) } catch (e) { } }
  function setPause(v) { if (!run) return; paused = v; clearIn(); ui(v ? 'pz' : 'play') }
  function finish() {
    run = false; clearIn(); const best = ls.get('sq.best', 0), nw = S.free && S.score > best; if (nw) ls.set('sq.best', S.score);
    $('#ot').textContent = S.win ? SQ.st(S).boss + ' 打倒了' : S.why === 'time' ? '時間到，魔王下班了' : '路人倒下了'; $('#od').textContent = S.score.toLocaleString() + ' 分';
    $('#op').textContent = S.free ? `打倒 ${S.cleared} 隻魔王・最高 ${S.best} 連擊` + (nw ? '・個人新紀錄' : `・個人最佳 ${Math.max(best, S.score).toLocaleString()}`) : `選關練習・最高 ${S.best} 連擊`; if (S.tw.id !== "normal") $("#op").textContent = `本局：${S.tw.n}・` + $("#op").textContent;
    const el = $('#slot'); el.innerHTML = ''; ui('over'); $('#over').scrollTop = 0; if (window.PGBoard) try { PGBoard.submit('squad', S.free && S.score > 0 ? S.score : null, el) } catch (e) { }
  }
  function stages() { const o = ls.get('sq.open', 0); $('#stages').innerHTML = SQ.STAGES.map((q, i) => `<button type="button" data-i="${i}" ${i > o ? 'disabled' : ''} aria-label="第 ${i + 1} 關 ${q.boss}">${i + 1}</button>`).join('') }
  $('#stages').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) start({ stage: +b.dataset.i }) };
  const menu = () => { run = false; paused = false; stages(); ui('title') };
  $('#free').onclick = () => start({ free: true }); $('#again').onclick = () => start(S.opt); $('#menu').onclick = $('#quit').onclick = menu; $('#resume').onclick = () => setPause(false); $('#pause').onclick = () => setPause(true);
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('squad') };
  let hn = 0; const tint = () => { $('#h1').classList.toggle('viv', viv); $('#sub').innerHTML = (viv ? '連顏色都沒有了，還是要打魔王' : '沒有特色的三個人，還是要打魔王') + '<br><small>每局關卡和狀況都不同</small>' }; $('#h1').onclick = () => { if (++hn % 5) return; viv = !viv; ls.set('sq.gray', viv ? 1 : 0); tint(); J.sfx('win') };
  document.addEventListener('visibilitychange', () => { if (document.hidden && run && !paused) setPause(true) }); addEventListener('blur', clearIn); addEventListener('contextmenu', e => { if (run) e.preventDefault() });
  $('#mT').append(J.muteButton()); const pr = document.createElement('div'); pr.style.cssText = 'position:fixed;top:0;height:env(safe-area-inset-top);visibility:hidden'; document.body.append(pr); const rs = () => { safe = pr.offsetHeight; resize() }; addEventListener('resize', rs); rs(); tint(); stages(); ui('title'); requestAnimationFrame(frame);
  window.__sq = { get s() { return S }, start, SQ, finish, step(n, o) { for (let i = 0; i < n; i++) { SQ.step(S, o); for (const e of S.ev) fx(e) } } };
})();
