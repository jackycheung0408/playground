// 夜市攤販：畫面與操作
(function () {
  'use strict';
  const $ = s => document.querySelector(s), J = window.PGJuice, A = window.ART, sfx = n => J && J.sfx(n);
  const ls = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) { } } };
  const cv = $('#cv'), ctx = cv.getContext('2d'), buf = document.createElement('canvas'), g = buf.getContext('2d'), D = PXA.on(g), O = '#2a1410';
  let PX = 2, W = 188, HH = 400, dpr = 1, S = null, mode = 'free', total = 0, night = 1, bestCombo = 0, served = 0, sel = -1, last = 0, clock = 0, paused = true, texts = [], pops = [], idle = 0, ptr = null, shown = [0, 0, 0], shakeT = 0, tiles = [], note = null, done = null;
  const learned = new Set(JSON.parse(ls.get('st.learned') || '[]'));
  function fit() { const b = $('#stage').getBoundingClientRect(); dpr = Math.min(3, devicePixelRatio || 1); PX = Math.max(1, Math.min(2, Math.floor(b.height / 340 * dpr) / dpr)); W = Math.floor(b.width / PX); HH = Math.floor(b.height / PX); buf.width = W; buf.height = HH; cv.width = b.width * dpr; cv.height = b.height * dpr; if (S) draw() }
  addEventListener('resize', fit);
  // 版面（像素圖座標）
  const lay = () => { const top = 48, cy = Math.round(Math.max(138, HH * .39)); return { top, cy, bench: cy + 10, cx: W / 2, sw: W / 3, by: Math.round(cy + 30 + Math.max(0, (HH - cy - 30 - 100 - 66) * .45)) } };
  const active = () => S && sel >= 0 && S.seats[sel] ? S.seats[sel].items.find(x => !x.done) : null;
  function choose(i) { if (S.seats[i]) { const it = active(); if (it) it.hot = false; sel = i; idle = 0 } }
  function auto() { if (sel >= 0 && S.seats[sel]) return; sel = -1; let b = 1e9; S.seats.forEach((c, i) => { if (c && c.pat < b) { b = c.pat; sel = i } }); idle = 0 }

  function startNight() { const day = ST.twDate(); S = ST.newShift(mode === 'daily' ? ST.hashStr('stall-' + day) : Math.random() * 4294967296 >>> 0, mode === 'daily' ? ST.DAILY_NIGHT : night, mode === 'daily'); S.day = day; sel = -1; texts = []; pops = []; done = null; shown = [0, 0, 0];
    show(null); const open = ST.openStalls(S.night), nw = ST.FOODS[open[open.length - 1]].n; paused = false; note = { t: 2.2, a: mode === 'daily' ? '今日挑戰' : `第 ${night} 晚`, b: mode === 'daily' ? '全部攤位都開，2 分鐘賺最多' : `目標 $${ST.target(night)}` + (night < ST.ORDER.length ? `　新攤位：${nw}` : '') }; fit(); sfx('win') }
  function start(m) { mode = m; total = 0; night = 1; bestCombo = 0; served = 0; startNight() }
  function show(id) { for (const x of ['menu', 'end', 'pause', 'stalls', 'help']) $('#' + x).hidden = x !== id; $('#hud').hidden = !!id && id !== 'pause'; paused = !!id }
  function over() { sfx(S.money >= ST.target(night) || mode === 'daily' ? 'win' : 'bad'); total += S.money; served += S.served; bestCombo = Math.max(bestCombo, S.best);
    const ok = mode === 'free' && S.money >= ST.target(night), stat = `<div><b>${S.served}</b><span>服務</span></div><div><b>${S.good}</b><span>讚</span></div><div><b>${S.lost}</b><span>氣走</span></div>`; $('#eStat').innerHTML = stat; $('#board').innerHTML = '';
    $('#eTitle').textContent = mode === 'daily' ? '收攤！今日挑戰' : ok ? `第 ${night} 晚達標！` : `第 ${night} 晚沒達標，收攤`;
    $('#eScore').textContent = '$' + (ok ? S.money : mode === 'daily' ? S.money : total).toLocaleString();
    $('#eSub').textContent = mode === 'daily' ? `最長連續讚 ${S.best} 位` : ok ? `目標 $${ST.target(night)}・累計 $${total.toLocaleString()}` : `今晚 $${S.money}，差 $${ST.target(night) - S.money}・總共賺的錢就是分數`;
    $('#bNext').hidden = !ok; $('#bAgain').hidden = ok; if (ok) $('#bNext').textContent = ST.ORDER[night + 1] ? `下一晚（新攤位：${ST.FOODS[ST.ORDER[night + 1]].n}）` : '下一晚'; show('end');
    if (ok) return; const B = window.PGBoard;
    if (mode === 'daily') { const d = JSON.parse(ls.get('st.daily') || '{}'); if (d.day !== S.day || S.money > d.m) ls.set('st.daily', JSON.stringify({ day: S.day, m: S.money })); if (B) try { B.submitDaily('stall', ST.validDaily(S.money) ? S.money : null, $('#board'), { served: S.served, combo: S.best }) } catch (e) { } }
    else { if (total > (+ls.get('st.best') || 0)) { ls.set('st.best', total); $('#eSub').textContent = '新紀錄！' + $('#eSub').textContent } if (B) try { B.submit('stall', ST.validScore(total) ? total : null, $('#board'), { night, served }) } catch (e) { } } }
  function menu() { S = null; const d = JSON.parse(ls.get('st.daily') || '{}'); $('#mBest').textContent = [+ls.get('st.best') ? '最佳 $' + (+ls.get('st.best')).toLocaleString() : '', d.day === ST.twDate() ? '今日 $' + d.m : ''].filter(Boolean).join('・'); show('menu') }

  // ---- 手勢 → 步驟 ----
  const say = (x, y, t, c, big) => texts.push({ x, y, t, c, l: 1, big });
  function result(r, it) { if (!r) return; const L = lay(); idle = 0;
    if (r.bad) { sfx('bad'); shakeT = .25; say(L.cx, L.by + 20, ST.cur(it).t === 'circle' ? '太快，皮斷了' : ST.cur(it).t === 'pick' ? '單子上沒有' : '方向不對', '#ff9c88'); return }
    if (r.step) { const G = ST.grade(r.q), st = ST.FOODS[it.kind].steps[it.i - 1].t; if (!learned.has(st)) { learned.add(st); ls.set('st.learned', JSON.stringify([...learned])) } say(L.cx, L.by + 10, ['可惜', '不錯', '完美'][G], ['#ff9c88', '#ffe070', '#a8f090'][G], true); sfx(G === 2 ? 'good' : G ? 'put' : 'bad');
      if (it.done) { done = { it, t: .32, i: sel }; const c = S.seats[sel]; if (c.items.every(x => x.done)) { const i = sel, face = c, m = ST.serve(S, i); pops.push({ i, look: face.look, l: .9, m }); say(L.sw * (i + .5), L.top + 26, '+$' + m.money, '#ffe070', true); sfx('coin'); J && J.pop($('#hMoney')); if (m.combo >= 2) say(L.sw * (i + .5), L.top + 12, `連續讚 x${m.combo}`, '#a8f090'); sel = -1 } } return }
    if (!r.soft) sfx('tap') }
  function doAct(ev) { const it = active(); if (it && !done) { if (ev.swipe === 'u' && it.kind === 'stirfry') it.tossT = clock; result(ST.act(it, ev), it) } }
  const pos = e => { const b = cv.getBoundingClientRect(); return { x: (e.clientX - b.left) / PX, y: (e.clientY - b.top) / PX, t: e.timeStamp } };
  cv.addEventListener('pointerdown', e => { if (paused || !S) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId) } catch (x) { } const p = pos(e), L = lay();
    if (p.y < L.cy + 8) { const i = Math.min(2, Math.max(0, p.x / L.sw | 0)); if (S.seats[i] && i !== sel) { choose(i); sfx('tick') } return }
    ptr = { ...p, sx: p.x, sy: p.y, id: e.pointerId }; const it = active(); if (!it) return; const s = ST.cur(it);
    if (s.t === 'stop') doAct({ tap: 1 }); else if (s.t === 'hold') { doAct({ hold: true }); ptr.hold = true } else if (s.t === 'pick') { const t = tiles.find(t => p.x >= t.x && p.x < t.x + t.w && p.y >= t.y && p.y < t.y + t.h); if (t) doAct({ pick: t.n }) } });
  cv.addEventListener('pointermove', e => { if (!ptr || e.pointerId !== ptr.id || paused) return; const it = active(); const p = pos(e); if (!it) return; const s = ST.cur(it), L = lay();
    if (s.t === 'swipe') { const dx = p.x - ptr.sx, dy = p.y - ptr.sy; if (!ptr.used && Math.max(Math.abs(dx), Math.abs(dy)) > 16) { ptr.used = true; doAct({ swipe: Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'r' : 'l' : dy > 0 ? 'd' : 'u' }) } }
    else if (s.t === 'shake') doAct({ dist: Math.abs(p.x - ptr.x) * PX });
    else if (s.t === 'circle') { const cy = L.by + 50; let a = Math.atan2(p.y - cy, p.x - L.cx) - Math.atan2(ptr.y - cy, ptr.x - L.cx); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; if (Math.hypot(p.x - L.cx, p.y - cy) > 8) doAct({ ang: a, dt: Math.max(.008, (p.t - ptr.t) / 1000) }) }
    ptr.x = p.x; ptr.y = p.y; ptr.t = p.t });
  const up = e => { if (ptr && e.pointerId === ptr.id) { if (ptr.hold) { const it = active(); if (it && ST.cur(it).t === 'hold') doAct({ hold: false }) } ptr = null } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  // 電腦：方向鍵撥、空白鍵點／倒、數字選料
  const KD = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd' };
  addEventListener('keydown', e => { if (!S || paused) return; const it = active(), s = it && ST.cur(it); if (e.key === 'Escape') return pause(); if (!s) return; if (KD[e.key]) { e.preventDefault(); if (e.repeat) return; if (s.t === 'swipe') doAct({ swipe: KD[e.key] }); else if (s.t === 'shake') doAct({ dist: 60 }); else if (s.t === 'circle') doAct({ ang: .6, dt: .1 }) } else if (e.key === ' ') { e.preventDefault(); if (e.repeat) return; doAct(s.t === 'hold' ? { hold: true } : { tap: 1 }) } else if (s.t === 'pick' && s.from[+e.key - 1]) doAct({ pick: s.from[+e.key - 1] }) });
  addEventListener('keyup', e => { if (e.key === ' ' && active() && ST.cur(active()).t === 'hold') doAct({ hold: false }) });

  // ---- 畫 ----
  function text(t, x, y, px, col, al) { ctx.font = `${px}px "Cubic11","PingFang TC",sans-serif`; ctx.textAlign = al || 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, px * .24); ctx.strokeStyle = O; ctx.strokeText(t, x * PX, y * PX); ctx.fillStyle = col || '#fff8e8'; ctx.fillText(t, x * PX, y * PX) }
  function arrow(x, y, d, c) { const { box } = D; for (let i = 0; i < 7; i++) { const w = i + 1, k = 6 - i; if (d === 'u') box(x - w, y - 7 + i, w * 2, 1, c); if (d === 'd') box(x - w, y + 6 - i, w * 2, 1, c); if (d === 'l') box(x - 7 + i, y - w, 1, w * 2, c); if (d === 'r') box(x + 6 - i, y - w, 1, w * 2, c) } if (d === 'u') box(x - 3, y, 6, 7, c); if (d === 'd') box(x - 3, y - 7, 6, 7, c); if (d === 'l') box(x, y - 3, 7, 6, c); if (d === 'r') box(x - 7, y - 3, 7, 6, c) }
  function draw() { const L = lay(), { box, obox, disc } = D, T = []; tiles = []; g.imageSmoothingEnabled = false; const R = Math.round, put = (im, x, y) => g.drawImage(im, R(x), R(y)), it = done ? done.it : active();
    put(A.backdrop(W, L.cy + 4), 0, 0);
    // 客人
    for (let i = 0; i < 3; i++) { const c = S.seats[i], x = L.sw * (i + .5), pop = pops.find(p => p.i === i); shown[i] = c ? Math.min(1, shown[i] + .09) : 0;
      if (pop && !c) { put(A.person(pop.look, pop.m.grade === 0 ? 1 : 0), x - 17, L.cy - 44 - Math.abs(Math.sin(pop.l * 12)) * 4); continue } if (!c) continue;
      const f = c.pat / c.max, mood = f > .55 ? 0 : f > .25 ? 1 : 2; put(A.person(c.look, mood), x - 17 + (mood === 2 ? Math.sin(clock * 30) : 0), L.cy - 44 + (1 - shown[i]) * 44);
      if (shown[i] < 1) continue; const n = c.items.length, bw = n * 27 + 5, bx = Math.max(3, Math.min(W - bw - 3, x - bw / 2)), by = L.cy - 88, on = i === sel;
      obox(bx, by, bw, 32, on ? '#fff0b0' : '#f4ece0', '#ffffff', on ? '#e04030' : O); if (on) { box(bx - 2, by - 2, bw + 4, 1, '#ffd050'); box(bx - 2, by + 33, bw + 4, 1, '#ffd050') } box(x - 3, by + 33, 6, 2, O); box(x - 2, by + 32, 4, 2, on ? '#fff0b0' : '#f4ece0');
      c.items.forEach((a, k) => { put(A.food(a.kind), bx + 4 + k * 27, by + 1); if (a.done) { box(bx + 14 + k * 27, by + 14, 12, 10, O); box(bx + 15 + k * 27, by + 15, 10, 8, '#58b040'); tick(bx + 17 + k * 27, by + 16) } });
      box(bx + 3, by + 27, bw - 6, 3, '#5c4030'); box(bx + 3, by + 27, (bw - 6) * f, 3, f > .55 ? '#58b040' : f > .25 ? '#f4a828' : '#e04030') }
    put(A.awning(W, 'red'), 0, L.top - 16); put(A.wood(W, HH - L.cy), 0, L.cy);
    // 工作檯
    const bx = R(L.cx - 50), by = L.by; if (it) { const c = done ? null : S.seats[sel], st = done ? null : ST.cur(it), F = ST.FOODS[it.kind], sx = shakeT > 0 ? R(Math.sin(shakeT * 70) * 3) : 0;
      obox(bx - 24, by - 10, 148, 122, '#e8d8b8', '#fff8e0'); box(bx - 24, by + 108, 148, 4, '#c0a478'); for (let k = 0; k < 9; k++) box(bx - 18 + k * 17, by - 6, 8, 1, '#d4bf98');
      g.save(); g.translate(bx + sx, by + (st && st.t === 'pick' ? 11 : 0)); A.big(D, it, null, clock, st && st.t === 'shake' ? it.v : 0); g.restore();
      if (c) { const x = L.sw * (sel + .5); for (let k = 0; k < 6; k++) box(x - 6 + k, L.cy + 12 + k, 12 - k * 2, 1, '#ffd050') }
      if (st) { const base = by + 118, bot = HH - 8; T.push([st.say, L.cx, base + 3, 17, '#fff8e8']);
        const wide = Math.min(150, W - 30), gx = R(L.cx - wide / 2), gy = base + 14;
        if (st.t === 'stop') { obox(gx, gy, wide, 14, '#483028'); const m = v => R(Math.min(1, v / 1.12) * wide); box(gx, gy, m(.4), 14, '#e8dcc0'); box(gx + m(.4), gy, m(.72) - m(.4), 14, '#ecc070'); box(gx + m(.72), gy, m(.92) - m(.72), 14, '#ffd030'); box(gx + m(.72), gy, m(.92) - m(.72), 3, '#fff4a0'); box(gx + m(.92), gy, wide - m(.92), 14, '#5c2c1c'); const x = gx + m(it.v); box(x - 3, gy - 5, 6, 24, O); box(x - 2, gy - 4, 4, 22, '#fff'); T.push(['生', gx + 9, gy + 23, 14, '#e8dcc0'], ['金黃', gx + m(.82), gy + 23, 14, '#ffd030'], ['焦', gx + wide - 8, gy + 23, 14, '#e89878']) }
        if (st.t === 'hold') { obox(gx, gy, wide, 12, '#483028'); box(gx, gy, wide * Math.min(1, it.v / 1.05), 12, it.kind === 'drink' ? '#c89058' : '#f0dca8'); const x = gx + wide * ST.LINE / 1.05; box(x - 9, gy, 18, 3, '#a8f090'); box(x - 2, gy - 5, 4, 22, O); box(x - 1, gy - 4, 2, 20, '#a8f090') }
        if (st.t === 'shake' || st.t === 'circle') { obox(gx, gy, wide, 10, '#483028', null); box(gx, gy, wide * Math.min(1, it.v), 10, '#58b040'); box(gx, gy, wide * Math.min(1, it.v), 2, '#a8f090') }
        if (st.t === 'swipe') { const n = st.dirs.length, w = 26; st.dirs.forEach((d, k) => { const x = L.cx + (k - (n - 1) / 2) * w, now = k === it.v; obox(x - 11, gy, 22, 22, k < it.v ? '#58b040' : now ? '#ffd050' : '#7c6850', now ? '#fff4a0' : null, O); if (k >= it.v) arrow(R(x), gy + 11, d, now ? '#843020' : '#c8b898'); else { tick(x - 4, gy + 7, 1.5) } }) }
        if (st.t === 'pick') { const need = it.need[it.i]; obox(bx - 22, by - 8, need.length * 21 + 4, 25, '#fffbe8', null, '#a82020'); need.forEach((a, k) => { put(A.ing(a, 20), bx - 19 + k * 21, by - 6); if (it.got.includes(a)) { box(bx - 9 + k * 21, by + 7, 10, 8, '#58b040'); tick(bx - 7 + k * 21, by + 8) } });
          const n = st.from.length, room = bot - gy, cols = n <= 4 ? n : room > 82 ? 3 : n, rows = Math.ceil(n / cols), w = Math.min(54, Math.floor((W - 12 - (cols - 1) * 5) / cols)), h = Math.min(44, Math.floor((room - (rows - 1) * 5) / rows)); st.from.forEach((a, k) => { const x = R(L.cx - (cols * (w + 5) - 5) / 2 + (k % cols) * (w + 5)), y = gy + (k / cols | 0) * (h + 5), got = it.got.includes(a); obox(x, y, w, h, got ? '#8cc070' : '#fff4dc', '#fff'); box(x, y + h - 3, w, 3, got ? '#58904c' : '#d8bc90'); put(A.ing(a, 22), x + w / 2 - 11, y + 2); if (h > 34) T.push([a, x + w / 2, y + h - 11, 15, '#fff8e8']); tiles.push({ x, y, w, h, n: a }) }) }
        // 沒動作時：手指示範
        if (idle > (learned.has(st.t) ? 3.5 : .7) && st.t !== 'pick') { const q = clock * 1.1 % 1; let x = L.cx, y = by + 56; if (st.t === 'swipe') { const d = st.dirs[it.v], k = (q - .5) * 56; x += d === 'r' ? k : d === 'l' ? -k : 0; y += d === 'd' ? k : d === 'u' ? -k : 0 } if (st.t === 'shake') x += Math.sin(clock * 9) * 32; if (st.t === 'circle') { x += Math.cos(clock * 4) * 36; y += Math.sin(clock * 4) * 32 } const press = st.t === 'stop' ? it.v > .72 && it.v < .92 : st.t !== 'hold' || q < .7; if (st.t !== 'stop' || press) hand(x, y, press) } }
      T.push([F.n, bx + 122, by - 1, 16, '#ffe070', 'right']) }
    else if (!S.over) T.push(['等客人上門…', L.cx, L.by + 50, 20, '#ffe8c0']);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(buf, 0, 0, W * PX, HH * PX);
    for (const t of T) text(...t); for (const t of texts) { ctx.globalAlpha = Math.min(1, t.l * 2); text(t.t, t.x, t.y - (1 - t.l) * 16, t.big ? 26 : 19, t.c) } ctx.globalAlpha = 1;
    if (note) { ctx.globalAlpha = Math.min(1, note.t * 3); ctx.fillStyle = 'rgba(26,12,16,.82)'; ctx.fillRect(0, (L.by + 14) * PX, W * PX, 120); text(note.a, L.cx, L.by + 34, 32, '#ffe070'); text(note.b, L.cx, L.by + 57, 17); ctx.globalAlpha = 1 }
    $('#hMoney').textContent = '$' + S.money; $('#hTar').textContent = mode === 'daily' ? '今日挑戰' : `第${night}晚 目標 $${ST.target(night)}`; const s = Math.ceil(S.t); $('#hTime').textContent = (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); $('#hTime').className = s <= 10 ? 'low' : ''; $('#hMoney').className = mode === 'free' && S.money >= ST.target(night) ? 'ok' : '' }
  function tick(x, y, k = 1) { [[0, 2], [1, 3], [2, 4], [3, 3], [4, 2], [5, 1]].forEach(([a, b]) => D.box(x + a * k, y + b * k, Math.ceil(k), 2 * k, '#fff')) }
  function hand(x, y, p) { const { box } = D; x = Math.round(x); y = Math.round(y); if (p) { box(x - 5, y - 1, 10, 1, '#fff'); box(x - 1, y - 5, 2, 3, '#fff') } y += p ? 0 : 5; box(x - 3, y, 7, 13, O); box(x - 6, y + 9, 17, 13, O); box(x - 2, y + 1, 5, 14, '#fff8f0'); box(x - 5, y + 11, 15, 10, '#fff8f0'); box(x + 3, y + 10, 1, 5, '#c8b0a0'); box(x + 6, y + 11, 1, 4, '#c8b0a0') }
  function frame(now) { requestAnimationFrame(frame); const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now; if (!S || paused) return; clock += dt; idle += dt; shakeT = Math.max(0, shakeT - dt);
    texts.forEach(t => t.l -= dt * 1.1); texts = texts.filter(t => t.l > 0); pops.forEach(p => p.l -= dt); pops = pops.filter(p => p.l > 0); if (done && (done.t -= dt) <= 0) done = null;
    if (note) { if ((note.t -= dt) <= 0) note = null; else if (note.t > .3) { draw(); return } }
    for (const e of ST.step(S, dt)) { if (e.e === 'leave') { say(lay().sw * (e.i + .5), lay().top + 40, '等太久，走了', '#ff9c88'); sfx('bad'); if (sel === e.i) sel = -1 } if (e.e === 'come') sfx('tick'); if (e.e === 'over') { draw(); over(); return } }
    if (!done) { auto(); const it = active(); if (it) result(ST.tick(it, dt), it) } draw() }
  function pause() { if (S && !S.over && !paused) { const it = active(); if (it) it.hot = false; ptr = null; show('pause') } }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause() });
  $('#bStart').onclick = () => start('free'); $('#bDaily').onclick = () => start('daily'); $('#bAgain').onclick = () => start(mode); $('#bNext').onclick = () => { night++; startNight() };
  $('#bPause').onclick = pause; $('#bGo').onclick = () => show(null); $('#bQuit').onclick = $('#bMenu').onclick = menu; $('#bBoard').onclick = () => window.PGBoard && PGBoard.open('stall'); $('#bHelp').onclick = () => show('help'); $('#bStalls').onclick = () => show('stalls');
  document.querySelectorAll('.back').forEach(b => b.onclick = menu);
  // 單攤專門玩：併進來的原版遊戲
  const url = c => c.toDataURL(), NAMES = { eggcake: '跳房子雞蛋糕', shake: '珍奶搖搖杯', pancake: '蔥抓餅快手', breakfast: '早餐店老闆娘', shrimp: '剝蝦達人', stirfry: '熱炒店喊菜', apple: '一刀削蘋果', bento: '今日便當', betel: '檳榔攤包葉', zongzi: '綁粽子' };
  $('#list').innerHTML = [...ST.ORDER.filter(k => ST.FOODS[k].old).map(k => [ST.FOODS[k].old, NAMES[ST.FOODS[k].old], k]), ...ST.OLD.map(([d, n]) => [d, n, 'drink'])].map(([d, n, k]) => `<a href="../${d}/"><img src="${url(A.food(k))}" alt="" width="48" height="48">${n}</a>`).join('');
  $('#mIcons').innerHTML = ST.ORDER.map(k => `<img src="${url(A.food(k))}" alt="${ST.FOODS[k].n}" width="40" height="40">`).join('');
  if (J) $('#mSnd').append(J.muteButton());
  function pic() { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1080; c.height = 1350; x.imageSmoothingEnabled = false; x.drawImage(A.backdrop(180, 225), 0, 0, 1080, 1350); x.drawImage(A.awning(180, 'red'), 0, 0, 1080, 78); x.textAlign = 'center'; const t = (s, y, px, col) => { x.font = `${px}px "Cubic11",sans-serif`; x.lineWidth = px * .22; x.lineJoin = 'round'; x.strokeStyle = O; x.strokeText(s, 540, y); x.fillStyle = col; x.fillText(s, 540, y) };
    t('夜市攤販', 330, 120, '#ffe070'); t($('#eTitle').textContent, 440, 48, '#fff8e8'); t($('#eScore').textContent, 660, 180, '#ffe070'); t(`服務 ${mode === 'daily' && S ? S.served : served} 位客人`, 770, 48, '#fff8e8'); ST.ORDER.slice(0, 8).forEach((k, i) => x.drawImage(A.food(k), 150 + (i % 4) * 205, 850 + (i / 4 | 0) * 215, 168, 168)); return c }
  const setPic = () => { if (window.PGBoard) PGBoard.pics.stall = pic }; setPic(); addEventListener('load', setPic);
  window.__st = { get S() { return S }, get sel() { return sel }, active, lay, draw, frame, fit, get tiles() { return tiles }, get PX() { return PX } };
  document.fonts && document.fonts.load && document.fonts.load('16px Cubic11').catch(() => { }); menu(); fit(); requestAnimationFrame(frame);
})();
