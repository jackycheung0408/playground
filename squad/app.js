/* 上班戰隊：畫面、操作、聲音、結算。規則在 core.js（SQ），圖在 art.js（SQArt）。window.__sq 是測試掛鉤。 */
(function () {
  'use strict';
  const $ = q => document.querySelector(q), A = SQArt, Z = SQSprite, J = window.PGJuice, D = SQ.DT, AR = SQ.ARENA;
  const ls = { get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
  const cv = $('#cv'), cx = cv.getContext('2d'), stk = $('#stk');
  let W, H, DPR, SC, VW, VH, GY, S = null, run = false, paused = false, last = 0, acc = 0, cam = 0, shake = 0, hold = 0, T = 0, parts = [], nums = [], ban = null, viv = !!ls.get('sq.gray', 0), last1 = 0, menuT = -9, holdT = 0, sparks = [], startAt = 0, overT = 0;
  function resize() {
    DPR = Math.min(2.5, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    const land = W > H, sideways = land && H < 480, ctl = sideways ? 0 : 196, h = H - ctl;   // 直立時按鈕在畫面下方，不蓋住戰鬥
    SC = Math.min(W / (land ? 340 : 300), h / 190); if (land) SC = Math.min(SC, h / 205); VW = W / SC; VH = H / SC; GY = (h - (sideways ? 46 : land ? 40 : 30)) / SC;
    const q = Math.min(3, devicePixelRatio || 1); stk.width = 150 * q; stk.height = 150 * q; stk.q = q; drawStick(); Z.clear(); menuT = -9;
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
g.beginPath(); g.arc(75, 75, 70, 0, 7); g.fillStyle = 'rgba(255,255,255,.88)'; g.fill(); g.strokeStyle = '#14204a'; g.lineWidth = 2.5; g.stroke(); for (const [k, a] of [['u', 0], ['r', 1], ['d', 2], ['l', 3]]) A.at(75, 75, a * Math.PI / 2, () => A.poly([0, -62, 12, -47, -12, -47], dir[k] ? '#e42a24' : '#14204a')); g.beginPath(); g.arc(75 + sx * 30, 75 + sy * 30, 28, 0, 7); g.fillStyle = '#e42a24'; g.fill(); g.lineWidth = 3.5; g.strokeStyle = '#fff'; g.stroke(); g.beginPath(); g.arc(75 + sx * 30, 75 + sy * 30, 30, 0, 7); g.lineWidth = 2; g.strokeStyle = '#14204a'; g.stroke();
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
      case 'hit': tn(e.big ? 130 : 200, .08, 'square', .09, 0, 70); last1 = (S.combo > 1 ? last1 : 0) + e.d; sparks.push({ x: e.x + (Math.random() - .5) * 10, y: e.y + 10 + Math.random() * 10, r: e.big ? 44 : 27, t: 0, s: Math.random() * 99 }); if (e.big) { if (T - holdT > .4 || T < holdT) { hold = .04; holdT = T } shake = Math.max(shake, 3) } break;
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
      case 'item': say(`${e.n}　${e.d}`, '#ffe07a', 1, 20); J.sfx('coin'); J.buzz(12); puff(e.x, e.y, 12, '#ffe07a', 110); break;
      case 'guard': say('雨傘擋掉了！', '#d8b8ff', .9, 20); tn(700, .1, 'square', .08); puff(e.x, e.y, 14, '#b88cf0', 120); break;
      case 'audit': if (e.d) nums.push({ x: e.x, y: e.y, s: '連擊加成 +' + e.d, t: .9, c: '#9cf0a0' }); break;
      case 'freeze': tn(1200, .3, 'triangle', .1, 0, 500); break;
      case 'splat': puff(e.x, 4, 5, e.own ? '#e8b070' : '#ff9a6a', 70); break;
      case 'stage': say(`第 ${S.loop * 7 + S.stage + 1} 關　${SQ.st(S).n}`, '#fff', 1.8, 22); cam = 0; break;
      case 'go': say('前進 ▶', '#fff', 1); J.sfx('good'); break;
      case 'boss': say(e.n + ' 出現！', '#ffffff', 1.5, 28); tn(110, .5, 'sawtooth', .1, 0, 80); break;
      case 'stun': say(e.robo ? '快按必殺！' : '連按兩下換人！', '#ffe07a', 2, 24); J.sfx('coin'); shake = 6; break;
      case 'wake': say('它又站起來了', '#ffffff'); break;
      case 'fin': say(e.max ? '能量全滿！特大一擊！' : '合體！普通的一擊！', '#ffe07a', 1.9, 26); for (let i = 0; i < 6; i++) tn(330 * Math.pow(1.19, i), .12, 'square', .08, i * .08); shake = 10; J.buzz([40, 40, 80]); break;
      case 'grow': say(SQ.st(S).boss + ' 變大了！', '#ffffff', 1.8, 26); tn(70, 1.2, 'sawtooth', .12, 0, 200); shake = 8; break;
      case 'robo': say('公車機器人，出動！', '#8ff0ff', 1.6, 24); J.sfx('win'); break;
      case 'rfin': say('末班車，不停靠！', '#ffe07a', 2, 28); for (let i = 0; i < 8; i++) tn(220 * Math.pow(1.16, i), .14, 'square', .09, i * .09); shake = 14; J.buzz([60, 40, 60, 40, 120]); break;
      case 'clear': say(S.perfect ? '無傷過關！+4000' : '下班！過關！', '#9cf0a0', 2.3, 28); J.sfx('win'); { const o = Math.min(6, S.stage + 1); if (S.free && !S.loop && o > ls.get('sq.open', 0)) ls.set('sq.open', o) } break;
      case 'life': say(S.lives ? (e.why === 'time' ? '時間到！' : '倒下了！') + `還有 ${S.lives} 次` : '……', '#ffffff', 1.5, 24); J.sfx('bad'); shake = 9; break;
      case 'over': overT = S.win ? .4 : 1.2; break;
    }
  }

  // ---------- 畫 ----------
  const phaseBig = () => /^(robo|rstun|rfin)$/.test(S.phase) || S.phase === 'clear' && S.gb;
  function pose() {
    const p = S.p, a = p.act; if (p.stun > 0) return { k: 'hurt' }; if (p.dash > 0) return { k: 'dash' };
    if (a) { if (a.k === 'atk') return { k: 'atk', i: a.i, u: Math.min(1, a.t / (SQ.hero(S).tm * .5)) }; if (a.id === 'spin') return { k: 'spin' }; if (a.id === 'upper' || a.id === 'heal' || a.id === 'freeze') return { k: 'up' }; if (a.id === 'ram' || a.id === 'shield') return { k: 'dash' }; if (a.id === 'bills' || a.id === 'aid') return { k: 'up' }; if (a.id === 'audit') return { k: a.t < .3 ? 'up' : 'atk', i: 2, u: 1 }; if (a.id === 'drip') return { k: 'spin' }; if (a.id === 'dive' || a.id === 'quake') return { k: 'dive' }; if (a.id === 'shot') return { k: 'poke' }; if (a.id === 'baton') return { k: 'atk', i: 2, u: (a.t * 10) % 1 }; if (a.id === 'slam') return { k: a.t < .34 ? 'up' : 'atk', i: 2, u: 1 }; return { k: 'cast' } }
    if (p.y > 0) return { k: 'jump' }; return { k: p.run > 0 ? 'run' : 'idle' };
  }
  const shadow = (x, r, y = 0) => { cx.globalAlpha = Math.max(.15, .8 - y / 320); A.soft(x, 1, r * 1.5 * Math.max(.5, 1 - y / 300), 5, '#000000ff'); cx.globalAlpha = 1 };
  function bossAt(x, y, sc, b, move) { A.at(x, -y, 0, () => { const a = b.st === 'wind'; if (a) cx.translate(Math.sin(T * 60) * 1, 0); if (b.fl > 0) cx.globalAlpha = .45; Z.boss(cx, SQ.st(S).k, { a, mv: move, down: b.st === 'down' || b.st === 'dizzy', act: b.st === 'act' ? b.mv : 0 }, T); cx.globalAlpha = 1 }, sc * (b.f || -1) * (b.flip || 1), sc) }
  function slash(x, y, f, r, u, c) { cx.save(); cx.translate(x, y); cx.scale(f, 1); cx.globalAlpha = Math.max(0, 1 - u); cx.beginPath(); cx.arc(0, 0, r, -1.5, 1); cx.arc(-r * .28, 0, r * .8, .95, -1.4, true); cx.closePath(); cx.globalCompositeOperation = 'lighter'; const q = cx.createRadialGradient(0, 0, r * .5, 0, 0, r); q.addColorStop(0, c + '00'); q.addColorStop(.75, c + '99'); q.addColorStop(1, c); cx.fillStyle = q; cx.fill(); cx.restore(); cx.globalAlpha = 1 }
  function beam(x0, x1, y, h, u) { const w = Math.max(0, (x1 - x0) * Math.min(1, u)), b = h * (1.5 + Math.sin(T * 60) * .12); cx.save(); cx.globalCompositeOperation = 'lighter'; const q = cx.createLinearGradient(0, y - b / 2, 0, y + b / 2); for (const [p, c] of [[0, '#ff601000'], [.24, '#ff7a1a99'], [.4, '#ffc040'], [.5, '#ffffff'], [.6, '#ffc040'], [.76, '#ff7a1a99'], [1, '#ff601000']]) q.addColorStop(p, c); cx.fillStyle = q; cx.beginPath(); cx.roundRect(x0 - b * .2, y - b / 2, w + b * .2, b, [b / 2, 0, 0, b / 2]); cx.fill(); for (let i = 0; i < 5; i++) { const a = ((T * 900 + i * 97) % Math.max(1, w)); cx.fillStyle = '#fff6d0aa'; cx.fillRect(x0 + a, y + Math.sin(i * 3.1 + T * 9) * h * .36, 26, 1.2) } A.soft(x0, y, h * .9, h * .9, '#fff0b0ee'); cx.restore() }
  function world() {
    const p = S.p, big = phaseBig(); let tx;
    if (big) tx = Math.max(0, 180 - VW / .8 / 2); else { tx = p.x - VW * .42; if (S.lock || S.phase !== 'walk') { const m = AR - VW; tx = m > 0 ? Math.max(S.x0, Math.min(S.x0 + m, S.boss ? (p.x * .62 + S.boss.x * .38) - VW / 2 : p.x - VW / 2)) : S.x0 + m / 2 } }
    cam += (tx - cam) * (big ? 1 : 1 - Math.pow(.88, fdt * 60)); const q = shake > 0 ? shake : 0, ox = (Math.random() - .5) * q, oy = (Math.random() - .5) * q;
    cx.setTransform(DPR * SC, 0, 0, DPR * SC, ox * DPR, oy * DPR); A.use(cx); A.bg(SQ.sk(S), big ? 60 : cam, VW, VH, GY, T, big);
    if (big) { giant(); return }
    cx.translate(-cam, GY);
    if (S.phase === 'walk' && !S.lock && S.pt > .5 && Math.sin(T * 7) > 0) A.poly([p.x + 40, -84, p.x + 58, -74, p.x + 40, -64], '#ffc040');
    for (const b of S.shots) if (!b.own && b.k === 'drop') { cx.globalAlpha = .35 + .25 * Math.sin(T * 20); A.el(b.x, 1, 16, 4.4, '#ff3a2a', 0); cx.globalAlpha = 1 }
    const b = S.boss;
    if (b) {
      if (b.st === 'wind' && S.phase === 'boss') { cx.globalAlpha = .3; const c = '#ff3a2a'; if (b.mv === 'sweep') A.rr(b.f > 0 ? b.x - 20 : b.x - 96, -44, 116, 44, 6, c, 0); if (b.mv === 'charge') A.rr(b.f > 0 ? b.x : b.x - 240, -8, 240, 8, 3, c, 0); if (b.mv === 'jump') A.el(p.x, 1, 72, 6, c, 0); cx.globalAlpha = 1; A.txt('!', b.x, -b.y - 104, 24, '#ff3a2a', '#fff', 4) }
      let sc = 1, y = b.y, x = b.x; if (S.phase === 'grow') sc = 1 + S.pt * S.pt * .9; if (S.phase === 'intro') y = Math.max(0, 1 - S.pt / .5) * 220; if (S.phase === 'fin') { x += S.pt > .9 ? Math.sin(T * 70) * 4 : 0 }
      shadow(x, 24 * sc, y); if (S.phase !== 'fin' || S.pt < 1.7 || Math.sin(T * 50) > 0) bossAt(x, y, sc, b, b.st === 'go'); if (b.fr > 0) ice(x, 40);
      if (b.st === 'act' && b.mv === 'sweep') slash(b.x, -40, b.f, 92, .4, '#ffe0d0'); if (S.phase === 'stun') for (let i = 0; i < 3; i++) A.at(x + Math.cos(T * 4 + i * 2.1) * 26, -74 + Math.sin(T * 4 + i * 2.1) * 5, T * 3, () => A.txt('★', 0, 0, 12, '#ffc040'));
    }
    for (const f of S.foes) { shadow(f.x, 12, f.y); A.at(f.x, -f.y, f.st === 'ow' ? -.25 * f.f : 0, () => { if (f.fl > 0) cx.globalAlpha = .45; Z.foe(cx, f.k, { wind: f.st === 'wind', move: f.st === 'go' }, T + f.sd * 9); cx.globalAlpha = 1 }, f.f, 1); if (f.fr > 0) ice(f.x, 16); { const by = -f.y - f.h - 34; cx.fillStyle = '#0a080ccc'; cx.fillRect(f.x - 16, by - 1, 32, 5.4); cx.fillStyle = '#d8402a'; cx.fillRect(f.x - 15, by, 30 * Math.max(0, f.hp / f.max), 3.4) }   // 原作：戰鬥員頭上小血條
      if (f.st === 'wind') A.txt('!', f.x, -f.y - (f.k === 'fly' ? 34 : 72), 15, '#ff3a2a', '#fff', 3) }
    if (S.phase === 'fin') {
      const x = Math.max(cam + 48, Math.min(cam + VW - 48, b.x > p.x ? b.x - 130 : b.x + 130)), f = b.x > p.x ? 1 : -1; for (let i = 0; i < 3; i++) A.at(x - f * (i - 1) * 25, i === 1 ? -14 : 0, 0, () => Z.hero(cx, S.team[i], { k: S.pt < .8 ? 'up' : 'cast' }, T, viv), f, 1);
      if (S.pt > .8) { cx.save(); cx.translate(x + f * 22, 0); cx.scale(f, 1); beam(0, 300, -44, (S.finMax ? 84 : 40) * Math.min(1, (2 - S.pt) * 3), (S.pt - .8) * 5); cx.restore(); if (Math.random() < .5) puff(b.x, 40, 3, '#ffe07a', 200) }
    } else {
      const ps = pose(), a = p.act; shadow(p.x, 12, p.y);
      if (a && a.k === 'sp') { if (a.id === 'spin') { for (const s of [1, -1]) slash(p.x, -p.y - 34, s * (Math.sin(T * 30) > 0 ? 1 : -1), 62, .35, '#dff2ff') } if (a.id === 'heat' && a.t > .12) { cx.globalAlpha = .65; { const hx = p.x + p.f * 62; cx.globalAlpha = 1; A.glow(hx, -60, 80, '#ff7a2088'); cx.save(); cx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const y = (T * 260 + i * 31) % 160; A.soft(hx + Math.sin(T * 14 + i * 2) * 16, -y, 22 - y * .07, 26, i % 3 ? '#ff7a24bb' : '#ffe08acc') } cx.restore() } cx.globalAlpha = 1 } if (a.id === 'slam') A.at(p.x, a.t < .34 ? -120 + a.t * 60 : -26, 0, () => { A.B(-34, -26, 68, 50, 4, '#c4c2bc', .9); A.B(-30, -31, 60, 7, 2, '#8a8890', .8); A.B(-26, -19, 34, 9, 1, '#2a3444', .6); A.B(13, -19, 12, 9, 1, '#4a8a5a', .5); A.B(-24, 2, 48, 5, 1, '#3a383f', .5); A.P([-20, 4, 20, 4, 24, 14, -24, 14], '#eeeae0', .5) }); if (a.id === 'upper') slash(p.x, -p.y - 44, p.f, 44, .3, '#ffe98a'); if (a.id === 'freeze') { cx.globalAlpha = .9; A.at(p.x, -p.y - 88, 0, () => { A.B(-25, -11, 50, 22, 7, '#34323a', .9); A.C(-15, 0, 7, '#e8301c', .7); A.C(0, 0, 7, '#5a5030', .7); A.C(15, 0, 7, '#2c4a34', .7); A.glow(-15, 0, 34, '#ff3020bb') }); cx.globalAlpha = 1 } }
      if (a && a.k === 'sp') { const y = -p.y - 36;
        if (a.id === 'bills') for (let i = 0; i < 18; i++) { const q = (T * 1.3 + i * .37) % 1, w = 66 * (1 - q * .25), n = T * 9 + i * 1.9; A.at(p.x + Math.cos(n) * w, -q * 112, Math.sin(n) * .9, () => { A.B(-5, -8, 10, 16, .6, '#fffdf4', .6); A.S([-3, -4, 3, -4], .8, '#1ea854'); A.S([-3, 0, 3, 0], .6, '#8a8890'); A.S([-3, 3, 1, 3], .6, '#8a8890') }) }
        if (a.id === 'audit' && a.t > .2) A.at(p.x, -62, 0, () => { const z = Math.min(1, (a.t - .2) * 8); cx.scale(z, z); A.B(-30, -22, 60, 40, 5, '#1ea854', 1.4); A.B(-24, -17, 48, 14, 2, '#d8ffe0', .6); A.txt('結清', 0, -9.6, 12, '#0c6a34'); for (let i = 0; i < 10; i++) A.B(-24 + i % 5 * 10, 1 + (i / 5 | 0) * 8, 8, 6, 1, i % 5 === 4 ? '#ffc81e' : '#ffffff', .3) });
        if (a.id === 'dive' || a.id === 'quake') for (let i = 0; i < 4; i++) A.S([p.x - p.f * (a.id === 'dive' ? 26 + i * 8 : -12 + i * 8), y - 30 - i % 2 * 12, p.x - p.f * (a.id === 'dive' ? 54 + i * 8 : -12 + i * 8), y - 66 - i % 2 * 12], 2.4, '#ffffffcc');
        if (a.id === 'drip') for (const q of [1, -1]) slash(p.x, y, q * (Math.sin(T * 34) > 0 ? 1 : -1), 50, .25, '#ffc0e0');
        if (a.id === 'shot') slash(p.x + p.f * 30, y, p.f, 44, .2 + a.t, '#ffb0d8');
        if (a.id === 'baton') slash(p.x + p.f * 4, y - 6, p.f * (Math.sin(T * 62) > 0 ? 1 : 1), 58, (a.t * 10) % 1 * .8, '#d8f03c');
        if (a.id === 'aid') A.at(p.x, -p.y - 92, 0, () => { A.glow(0, 0, 40, '#ffb0d099'); A.B(-16, -10, 32, 22, 3, '#ffffff', 1.2); A.S([-6, -11, -6, -15, 6, -15, 6, -11], 2, '#8c98b4'); A.txt('♥', 0, 2, 16, '#e8307a') });
        if (a.id === 'torch' && a.t > .1) { cx.save(); cx.globalCompositeOperation = 'lighter'; const q = cx.createLinearGradient(p.x, 0, p.x + p.f * 260, 0); q.addColorStop(0, '#fffbd0ee'); q.addColorStop(1, '#fff0a000'); cx.fillStyle = q; cx.beginPath(); cx.moveTo(p.x + p.f * 18, y - 4); cx.lineTo(p.x + p.f * 260, y - 58); cx.lineTo(p.x + p.f * 260, y + 40); cx.lineTo(p.x + p.f * 18, y + 4); cx.fill(); A.soft(p.x + p.f * 20, y, 18, 18, '#ffffffff'); cx.restore() } }
      if (a && a.k === 'atk') { const h = SQ.hero(S), u = a.t / (h.tm * (a.i === 2 ? 1.35 : 1)); if (u > .2) slash(p.x + p.f * 2, -p.y - 38, p.f, h.rg + (a.i === 2 ? 8 : 0), .35 + u * .65, a.i === 2 ? '#ffc860' : '#e8f0ff') }
      if (p.dash > 0) for (let i = 1; i < 4; i++) { cx.globalAlpha = .28 - i * .07; A.at(p.x - p.f * i * 13, -p.y, 0, () => Z.hero(cx, S.hero, ps, T, viv), p.f, 1); cx.globalAlpha = 1 }
      if (S.phase === 'fin' && S.pt > 1.1 && b) { const u = Math.min(1, (S.pt - 1.1) / .25); A.at(b.x, 0, 0, () => A.boom(74 * u, T, 3)) }
      if (!(p.inv > .25 && !a && p.dash <= 0 && Math.sin(T * 45) > .2)) { if (S.pow > 0) A.glow(p.x, -p.y - 34, 52, '#ff8a2066'); if (S.fast > 0) for (let i = 0; i < 3; i++) A.S([p.x - p.f * (16 + i * 5), -p.y - 12 - i * 17, p.x - p.f * (34 + i * 5), -p.y - 12 - i * 17], 2, '#4ac0ffcc'); A.at(p.x, -p.y, S.phase === 'over' && !S.win ? -1.3 : 0, () => Z.hero(cx, S.hero, ps, T, viv), p.f, 1); if (a && a.id === 'shield') A.at(p.x + p.f * 27, -p.y - 32, 0, () => { A.B(-5, -28, 11, 56, 4, '#c8e0f4', 1.2); A.B(-3, -7, 7, 14, 1, '#3c4058', .6); A.S([-2, -24, -2, 24], 1.4, '#ffffffcc') }, p.f, 1); if (S.guard > 0) A.at(p.x - p.f * 2, -p.y - 84, Math.sin(T * 3) * .12, () => Z.item(cx, 'brolly', T), .7) }
    }
    for (const q of S.items) { if (q.t > 7.5 && Math.sin(T * 22) < 0) continue; const y = q.y + 20 + Math.sin(T * 4 + q.x) * 2; shadow(q.x, 9, q.y); A.at(q.x, -y, 0, () => Z.item(cx, q.k, T)); if (q.t > .6) A.txt(SQ.ITEMS[q.k].n, q.x, -y - 24, 10, '#14204a', '#ffffff', 2.6) }
    for (const b of S.shots) A.at(b.x, -b.y, 0, () => A.shot(b, T + b.x * .01)); fxDraw();
  }
  const ice = (x, w) => { cx.globalAlpha = .62; A.P([x - w, 0, x - w * 1.1, -w * 1.5, x - w * .5, -w * 2.3, x + w * .3, -w * 2.1, x + w, -w * 1.4, x + w * 1.08, 0], '#8ccce8', .8); cx.globalAlpha = .5; A.poly([x - w * .8, -w * .2, x - w * .8, -w * 1.4, x - w * .4, -w * 2, x - w * .5, -w * .3], '#f4feff'); cx.globalAlpha = 1 };
  function giant() {
    cx.translate(0, GY); const k = Math.min(.8, VW / 372); cx.scale(k, k); if (VW / k > 372) cx.translate((VW / k - 372) / 2, 0);
    const r = S.rb, g = S.gb, a = r.act; shadow(r.x, 36); shadow(g.x, 60);
    if (g.st === 'wind') { A.txt('!', g.x - 10, -172, 34, '#ff4a3a', '#fff', 6); cx.globalAlpha = .22 + .12 * Math.sin(T * 24); if (g.mv === 'beam') A.rr(r.x, -76, g.x - r.x, 30, 8, '#ff3a2a', 0); else A.el(r.x, 1, 52, 8, '#ff3a2a', 0); cx.globalAlpha = 1 }
    const f = S.phase === 'rfin' ? S.pt : 0; if (!(f > 1.7 || S.phase === 'clear')) { g.f = 1; g.flip = -1; let x = g.x, y = 0; if (g.st === 'rest' && g.t > .75 && g.mv !== 'beam') x -= 34; if (g.st === 'rest' && g.t > .7 && g.mv === 'beam') { cx.save(); beam(r.x + 20, g.x - 20, -62, 30, 1); cx.restore() } if (f > .7) x += Math.sin(T * 70) * 5; bossAt(x, y, 1.95, g, g.st === 'go'); if (g.st === 'dizzy' || g.st === 'down') for (let i = 0; i < 3; i++) A.txt('★', x + Math.cos(T * 4 + i * 2.1) * 44, -172 + Math.sin(T * 4 + i * 2.1) * 9, 22, '#ffc040') }
    const rs = 1.12; A.at(r.x, 0, r.stun > 0 ? -.1 : 0, () => { if (r.fl > 0) cx.globalAlpha = .45; Z.robo(cx, { guard: r.gd > 0, atk: a && a.k === 'atk' ? Math.sin(Math.min(1, a.t / .3) * Math.PI) : f > .5 ? 1 : a ? .7 : 0, move: !a && (key.l || key.r || dir.l || dir.r) }, T, viv); cx.globalAlpha = 1 }, rs);
    if (a && a.k === 'beam' && a.t > .28) beam(r.x + 62, g.x, -66, 34, (a.t - .28) * 8); if (f > .6 && f < 1.9) { beam(r.x + 70, 520, -68, 84 * Math.min(1, (1.9 - f) * 4), (f - .6) * 5); if (Math.random() < .7) puff(g.x, 70, 4, '#ffe07a', 230) }
    fxDraw();
  }
  function fxDraw() { for (const q of sparks) A.at(q.x, -q.y, 0, () => A.spark(q.r, q.t / .2, q.s)); for (const q of parts) { cx.globalAlpha = Math.min(1, q.t * 4); A.ci(q.x, -q.y, q.r, q.c, 0) } cx.globalAlpha = 1; for (const n of nums) { cx.globalAlpha = Math.min(1, n.t * 4); A.txt(n.s, n.x, -n.y, 13 * (n.z || 1), n.c, '#1f1f24', 2.4) } cx.globalAlpha = 1 }
  // 方正血條：黑底、紅血、黃綠能量；魔王的從右邊往左扣
  const slant = (x, y, w, h, c, k = h * .5) => { cx.fillStyle = c; cx.beginPath(); cx.moveTo(x + k, y); cx.lineTo(x + w + k, y); cx.lineTo(x + w - k, y + h); cx.lineTo(x - k, y + h); cx.fill() }, NV = '#14204a', HC = ['#e42a24', '#f0a800', '#1f66dc', '#1ea854', '#f0589a', '#4a5074'];
  function bar(x, y, w, h, v, c, rev) { const k = h * .32; slant(x - 4, y - 4, w + 8, h + 8, NV, k); slant(x - 2, y - 2, w + 4, h + 4, '#fff', k); slant(x, y, w, h, '#c4cee4', k); v = Math.max(0, Math.min(1, v)); if (v > 0) { slant(rev ? x + w * (1 - v) : x, y, w * v, h, c, k); cx.globalAlpha = .35; slant((rev ? x + w * (1 - v) : x) + k * .6, y, w * v, h * .36, '#fff', k * .36); cx.globalAlpha = 1 } }
  const L = (s, x, y, z, c, al = 'left', st = '', o = 0) => { cx.font = `${st} bold ${z}px ${A.FONT}`; cx.textAlign = al; cx.textBaseline = 'middle'; if (o) { cx.lineWidth = o; cx.strokeStyle = 'rgba(20,32,74,.92)'; cx.lineJoin = 'round'; cx.strokeText(s, x, y) } cx.fillStyle = c; cx.fillText(s, x, y) };
  const face = (x, y, w, h, f, c) => { cx.fillStyle = NV; cx.beginPath(); cx.roundRect(x - 2, y - 2, w + 4, h + 4, 10); cx.fill(); cx.fillStyle = '#fff'; cx.beginPath(); cx.roundRect(x, y, w, h, 8); cx.fill(); x += 2; y += 2; w -= 4; h -= 4; cx.fillStyle = c || '#bfe6ff'; cx.fillRect(x, y, w, h); cx.save(); cx.beginPath(); cx.rect(x, y, w, h); cx.clip(); f(); cx.restore() };
  function hud() {
    cx.setTransform(DPR, 0, 0, DPR, 0, 0); const top = safe + 4, big = phaseBig(), hp = big ? S.rb.hp : S.hp, wide = W > 700, b = big ? S.gb : S.boss, fight = b && /^(boss|stun|robo|rstun)$/.test(S.phase), low = S.time <= 10 && Math.sin(T * 12) > 0;
    // 最上面：時間條＋一句話
    const tw = wide ? Math.min(480, W - 260) : W - 122, tx = wide ? (W - tw) / 2 : 8; cx.fillStyle = NV; cx.beginPath(); cx.roundRect(tx - 2, top, tw + 4, 30, 10); cx.fill(); cx.save(); cx.beginPath(); cx.roundRect(tx, top + 2, tw, 26, 8); cx.clip(); cx.fillStyle = '#fff'; cx.fillRect(tx, top, tw, 30); const mob = S.phase === 'walk'; if (fight || mob) { cx.fillStyle = low && !mob ? '#ff8c84' : '#ffd84a'; cx.fillRect(tx, top + 2, tw * Math.max(0, Math.min(1, 1 - S.time / ((mob ? SQ.MOB_T : big ? SQ.ROBO_T : SQ.BOSS_T) * (S.tw.tK || 1)))), 26) } cx.restore();   // 原作：藍條由左往右填滿
    const msg = S.phase === 'stun' ? '連按兩下「換人」終結！' : S.phase === 'rstun' ? '按「必殺」終結！' : fight ? `打倒${SQ.st(S).boss}！　${Math.max(0, Math.ceil(S.time))}` : S.phase === 'walk' ? '把戰鬥員通通打倒！' : `第 ${S.loop * 7 + S.stage + 1} 關　${SQ.st(S).n}`; L(msg, tx + tw / 2, top + 15.5, Math.min(14, tw / (msg.length * .92)), NV, 'center', '', 0);
    const y = top + 56, bw = Math.min(280, W / 2 - 66), x = 54;
    face(5, y - 10, 38, 40, () => A.at(big ? 20 : 18, y + (big ? 64 : 102), 0, () => Z.face(cx, big ? 'r' + viv : S.hero + '.' + viv, big ? [-50, -142, 50, 10] : [-14, -70, 14, -34], () => big ? A.robo({}, 0, viv) : A.hero(S.hero, { k: 'idle' }, 0, viv)), big ? .46 : 1.65));
    bar(x - 2, y + 19, bw * .86, 5, S.en / 100, S.en >= 30 ? '#18b4e8' : '#8ca4c4'); bar(x, y - 4, bw, 14, hp / 100, big ? HC[0] : HC[S.hero]); L(big ? '公車機器人' : SQ.hero(S).n, x - 4, y + 38, 12, '#fff', 'left', '', 3.4); if (!big) { S.team.forEach((h, i) => { const q = x + bw * .42 + i * 15, on = h === S.hero; cx.beginPath(); cx.arc(q, y + 37, on ? 6.4 : 4.6, 0, 7); cx.fillStyle = HC[h]; cx.fill(); cx.lineWidth = on ? 2.6 : 1.6; cx.strokeStyle = '#fff'; cx.stroke(); cx.lineWidth = 1; cx.strokeStyle = NV; cx.beginPath(); cx.arc(q, y + 37, on ? 8 : 5.6, 0, 7); cx.stroke() }); let bx = x - 4; for (const [v, m, n, c] of [[S.pow, 8, '攻擊變強', '#ff9a4a'], [S.fast, 10, '跑更快', '#6ad0ff']]) if (v > 0) { L(n + ' ' + Math.ceil(v), bx, y + 56, 12, c, 'left', '', 3.4); bx += n.length * 12 + 24 } }
    L('♥'.repeat(Math.max(0, S.lives)), x + bw, y + 38, 14, '#ff5a50', 'right', '', 3.4);
    if (fight) { const bx = W - 54 - bw; bar(bx, y - 4, bw, 14, b.hp / b.max, '#8c34d0', 1); face(W - 43, y - 10, 38, 40, () => A.at(W - 22, y + 94, 0, () => Z.face(cx, 'b' + SQ.st(S).k, [-20, -112, 20, -38], () => A.boss(SQ.st(S).k, {}, 0)), -1.32, 1.32), '#ffd0e0') }
    // 左下黑底分數
    const sy = Math.min(H - 30, GY * SC + 8) - (W > H && H < 480 ? GY * SC - 100 - top : 0), sw = 104; cx.fillStyle = NV; cx.beginPath(); cx.roundRect(6, sy - 2, sw + 4, 26, 9); cx.fill(); cx.fillStyle = '#fff'; cx.beginPath(); cx.roundRect(8, sy, sw, 22, 7); cx.fill(); L(S.score, 8 + sw - 7, sy + 12, 16, NV, 'right', '', 0); if (S.tw.id !== 'normal') L(S.tw.n, 10, sy + 32, 12, '#ffe07a', 'left', '', 3);
    if (S.tw.id !== 'normal' && S.t < 2.2) { const a = Math.min(1, (2.2 - S.t) * 3), bw = Math.min(W - 24, 300), by = top + (wide ? 40 : 84); cx.globalAlpha = a; cx.fillStyle = NV; cx.beginPath(); cx.roundRect((W - bw) / 2 - 2, by - 2, bw + 4, 54, 12); cx.fill(); cx.fillStyle = '#ffd84a'; cx.beginPath(); cx.roundRect((W - bw) / 2, by, bw, 50, 10); cx.fill(); cx.globalAlpha = a; L('本局：' + S.tw.n, W / 2, by + 16, 17, NV, 'center', '', 0); L(S.tw.d, W / 2, by + 36, 13, NV, 'center', '', 0); cx.globalAlpha = 1 }   // 本局狀況橫幅，自己消失、不擋操作
    if (!big && /^(walk|boss)$/.test(S.phase)) for (const f of (b && S.phase === 'boss' ? [b] : []).concat(S.foes)) { const x = f.x - cam; if ((f.st === 'wind' || f.st === 'act') && (x < 4 || x > VW - 4)) { const l = x < 4; cx.globalAlpha = .6 + .4 * Math.sin(T * 24); L(l ? '◀!' : '!▶', l ? 8 : W - 8, (GY - 34) * SC, 26, '#ff3a2a', l ? 'left' : 'right', '', 4); cx.globalAlpha = 1 } }   // 畫面外要出招：邊緣閃警告
    if (S.combo > 1) { const z = Math.min(34, W * .085), cy = y + (W > H && H < 480 ? 116 : 74); L(last1, 16 + z * 2, cy - z * .78, z * .62, '#fff', 'center', '', 4); L(S.combo + 'combo', 16, cy, z, '#ffd81e', 'left', '', 6) }
    if (ban) { const u = 1 - ban.t / ban.T, z = Math.min(ban.z, (W - 24) / (ban.s.length * 1.02)) * (u < .1 ? 1.5 - u * 5 : 1); cx.globalAlpha = Math.min(1, ban.t * 4); L(ban.s, W / 2, GY * SC * (W > H && H < 480 ? .56 : .56), z, ban.c, 'center', '', 5); cx.globalAlpha = 1 }
  }
  let fdt = D, safe = 0, spn = '';
  // 選隊：點沒選的人會換掉最早選的那個，永遠是三個
  let team = ls.get('sq.team', [0, 1, 2]); if (!Array.isArray(team) || team.length !== 3 || new Set(team).size !== 3 || !team.every(i => SQ.HEROES[i])) team = [0, 1, 2];
  let look = team[0];
  function pick() { const box = $('#pick'); box.innerHTML = ''; SQ.HEROES.forEach((h, i) => { const b = document.createElement('button'), c = document.createElement('canvas'), at = team.indexOf(i); c.width = 132; c.height = 132; b.type = 'button'; b.className = at >= 0 ? 'on' : ''; b.style.setProperty('--c', HC[i]); b.setAttribute('aria-label', h.n + (at >= 0 ? '，已上場' : '')); b.setAttribute('aria-pressed', at >= 0); const g = c.getContext('2d'); A.use(g); A.at(56, 342, 0, () => A.hero(i, { k: 'idle' }, 0, viv), 5); A.use(cx); b.append(c); if (at >= 0) { const n = document.createElement('i'); n.textContent = at + 1; b.append(n) } b.onclick = () => { look = i; if (at < 0) { team = team.slice(1).concat(i); ls.set('sq.team', team) } J.sfx('tap'); pick() }; box.append(b) });
    const h = SQ.HEROES[look]; $('#who').innerHTML = `<b>${h.n}</b>　` + ['n', 'u', 'd', 'j'].map(k => SQ.SP[h.s[k]].n).join('・') }
  // 開始畫面：特攝片海報。白天的城市，機器人站起來，身後爆炸，三人擺隊形；下半（橫放時右邊）是白底三色斜條
  function menuArt() {
    const wide = W > H * 1.15, gp = H * (wide ? .84 : Math.min(.52, 1 - 428 / H)), k = gp / (wide ? 205 : 215), vw = W / k, vh = H / k, x = vw * (wide ? .28 : .5), gy = gp / k, f = Math.min(1, vw * (wide ? .56 : 1) / 205); cx.setTransform(DPR * k, 0, 0, DPR * k, 0, 0); A.use(cx); A.bg(1, 210, vw, vh, gy, T, 1);
    A.at(x - 62 * f, gy - 8, 0, () => A.boom(58 * f, T, 1)); A.at(x + 66 * f, gy - 8, 0, () => A.boom(62 * f, T, 7)); A.at(x, gy - 6, 0, () => { A.soft(0, 0, 60, 8, '#10206088'); A.robo({}, T, viv) }, 1.42 * f);
    [1, 2, 0].forEach(i => { const z = (i ? 1.62 : 1.8) * f, y = gy + (i ? 10 : 17); A.at(x + [-14, -62, 66][i] * f, y, 0, () => { A.soft(2, 0, 26, 4, '#102060cc'); A.hero(team[i], { k: 'pose', slot: i }, T + i, viv) }, i === 1 ? -z : z, z) });
    const cs = ['#e42a24', '#ffc81e', '#1f66dc', '#f6f9ff']; if (wide) cs.forEach((c, i) => { const a = vw * .535 + i * 7; A.poly([a + 26, 0, vw + 40, 0, vw + 40, vh, a - 26, vh], c) }); else cs.forEach((c, i) => { const a = gy + 22 + i * 5; A.poly([0, a + 7, vw, a - 7, vw, vh, 0, vh], c) });
  }
  // 提早畫下一張背景（一格一張圖磚），只在玩家不能操作的過場做
  function prep() { const f = S.phase; if (/^(intro|fin|grow)$/.test(f)) A.prep(SQ.sk(S), VW, VH, GY, 1); else if (/^(rfin|clear)$/.test(f) && S.order[S.stage + 1] != null) A.prep(S.order[S.stage + 1], VW, VH, GY, 0) }

  // ---------- 迴圈 ----------
  function frame(now) {
    requestAnimationFrame(frame); let dt = Math.min(.05, (now - last) / 1000 || 0); last = now; { const n = Math.round(dt * 120); if (n && Math.abs(dt - n / 120) < .0024) dt = n / 120 }   // 螢幕每格時間有零點幾毫秒的誤差，湊成整格，才不會有時走 0 步有時走 2 步
    if (paused || document.hidden) return; T += dt;
    if (!run) { if (!$('#title').hidden && T - menuT >= 1 / 30 - .002) { menuT = T; menuArt() } return }
    if (hold > 0) hold -= dt; else { acc += dt; while (acc >= D - 1e-6) { acc -= D; SQ.step(S, input()); for (const e of S.ev) fx(e); if (hold > 0) { acc = 0; break } } }
    shake = Math.max(0, shake - dt * 26); for (const q of parts) { q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy -= 160 * dt } parts = parts.filter(q => q.t > 0); for (const n of nums) { n.t -= dt; n.y += 34 * dt } nums = nums.filter(n => n.t > 0); for (const q of sparks) q.t += dt; sparks = sparks.filter(q => q.t < .2); if (ban && (ban.t -= dt) <= 0) ban = null;
    const kc = phaseBig() ? '防禦' : '換人'; if ($('#kC').textContent !== kc) $('#kC').textContent = kc; $('#kC').classList.toggle('hot', S.phase === 'stun'); $('#kS').classList.toggle('hot', S.phase === 'rstun');
    { const h = SQ.hero(S).s, n = phaseBig() ? '下車鈴' : SQ.SP[h[S.p.y > 4 ? 'j' : key.u || dir.u ? 'u' : key.d || dir.d ? 'd' : 'n']].n; if (spn !== n) { spn = n; $('#kS').innerHTML = '必殺<small>' + n + '</small>' } $('#kS').classList.toggle('dim', S.en < (phaseBig() ? 40 : 30) && S.phase !== 'rstun') }
    fdt = dt; world(); prep(); hud(); if (!phaseBig()) Z.warm(cx, DPR * SC, S.team, viv, ['grunt', 'toss', 'fly', 'tank'].slice(0, S.loop ? 4 : 2 + S.stage)); if (S.phase === 'over' && (overT -= dt) <= 0) finish();
  }
  function ui(n) { for (const k of ['title', 'over', 'pz']) $('#' + k).hidden = k !== n; $('#ctl').hidden = $('#pause').hidden = n !== 'play'; $('#home').hidden = n === 'play' || n === 'pz' }
  function start(o) { if (!J.muted) try { J.ctx() } catch (e) { }   // 按開始就啟動音效，不然第一次出拳會頓 0.1 秒
    if (o.free) o = Object.assign({}, o, { last: ls.get('sq.tw', ''), twist: null, seed: null }); o = Object.assign({}, o, { team }); S = SQ.newGame(o); if (o.free) ls.set('sq.tw', S.tw.id); S.opt = o; startAt = Date.now(); run = true; paused = false; acc = 0; parts = []; nums = []; sparks = []; last1 = 0; ban = null; hold = 0; cam = 0; clearIn(); ui('play'); for (const e of S.ev) fx(e); try { goatcounter.count({ path: 'squad-start', event: true }) } catch (e) { } }
  function setPause(v) { if (!run) return; paused = v; clearIn(); ui(v ? 'pz' : 'play') }
  function finish() {
    run = false; clearIn(); const best = ls.get('sq.best', 0), nw = S.free && S.score > best; if (nw) ls.set('sq.best', S.score);
    $('#ot').textContent = S.win ? SQ.st(S).boss + ' 打倒了' : S.why === 'time' ? '時間到，遲到了' : '今天請假了'; $('#od').textContent = S.score.toLocaleString() + ' 分';
    $('#op').textContent = S.free ? `打倒 ${S.cleared} 隻魔王・最高 ${S.best} 連擊` + (nw ? '・個人新紀錄' : `・個人最佳 ${Math.max(best, S.score).toLocaleString()}`) : `選關練習・最高 ${S.best} 連擊`; if (S.tw.id !== "normal") $("#op").textContent = `本局：${S.tw.n}・` + $("#op").textContent;
    const el = $('#slot'); el.innerHTML = ''; ui('over'); $('#over').scrollTop = 0; if (window.PGBoard) try { PGBoard.submit('squad', S.free && S.score > 0 ? S.score : null, el) } catch (e) { }
  }
  function stages() { const o = ls.get('sq.open', 0); $('#stages').innerHTML = SQ.STAGES.map((q, i) => `<button type="button" data-i="${i}" ${i > o ? 'disabled' : ''} aria-label="第 ${i + 1} 關 ${q.boss}">${i + 1}</button>`).join('') }
  $('#stages').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) start({ stage: +b.dataset.i }) };
  const menu = () => { run = false; paused = false; stages(); pick(); ui('title') };
  $('#free').onclick = () => start({ free: true }); $('#again').onclick = () => start(S.opt); $('#menu').onclick = $('#quit').onclick = menu; $('#resume').onclick = () => setPause(false); $('#pause').onclick = () => setPause(true);
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('squad') };
  let hn = 0; const tint = () => { $('#h1').classList.toggle('viv', viv); $('#sub').innerHTML = viv ? '沒睡飽，連顏色都沒有了，挑三個人上班' : '挑三個人上場，打倒魔王準時打卡' }; $('#h1').onclick = () => { if (++hn % 5) return; viv = !viv; ls.set('sq.gray', viv ? 1 : 0); tint(); pick(); J.sfx('win') };
  document.addEventListener('visibilitychange', () => { if (document.hidden && run && !paused) setPause(true) }); addEventListener('blur', clearIn); addEventListener('contextmenu', e => { if (run) e.preventDefault() });
  $('#mT').append(J.muteButton()); const pr = document.createElement('div'); pr.style.cssText = 'position:fixed;top:0;height:env(safe-area-inset-top);visibility:hidden'; document.body.append(pr); const rs = () => { safe = pr.offsetHeight; resize() }; addEventListener('resize', rs); rs(); tint(); stages(); pick(); ui('title'); requestAnimationFrame(frame);
  // 圖示：紅業務帶頭，後面是公車機器人
  window.__icon = (g, m) => { A.use(g); const q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#1c78e8'); q.addColorStop(1, '#c8ecff'); g.fillStyle = q; g.fillRect(0, 0, 512, 512); const k = m ? .8 : 1; A.at(256, 256, 0, () => { A.at(-150, 250, 0, () => A.boom(150, 1, 1)); A.at(150, 250, 0, () => A.boom(150, 1, 7)); A.at(0, 236, 0, () => A.robo({}, 0, 0), 3.7); A.at(-4, 300, 0, () => A.hero(0, { k: 'pose' }, 0, 0), 5.6) }, k); A.use(cx) };
  window.__sq = { get s() { return S }, start, SQ, finish, step(n, o) { for (let i = 0; i < n; i++) { SQ.step(S, o); for (const e of S.ev) fx(e) } } };
})();
