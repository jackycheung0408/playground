// 廟會自走棋：畫面
(function () {
  'use strict';
  const T = window.AC, $ = s => document.querySelector(s);
  const SAVE = 'autochess.save', STATS = 'autochess.stats';
  let r = null, sel = null, fight = null, speed = 1, raf = 0, info = null;
  const ld = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d } catch (e) { return d } };
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') };
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e };
  const stars = n => '★'.repeat(n);
  const J = window.PGJuice || { sfx() {}, buzz() {}, tone() {}, pop() {}, shake() {}, float() {}, muteButton: () => el('span') };
  function show(id) { for (const s of document.querySelectorAll('.scr')) s.hidden = s.id !== id }
  function toast(t, ms) { const o = el('div', 'toast'); o.textContent = t; document.body.append(o); setTimeout(() => o.remove(), ms || 1500) }
  function save() { if (!r) return; if (r.over) localStorage.removeItem(SAVE); else try { localStorage.setItem(SAVE, JSON.stringify(r)) } catch (e) {} }
  function modal(html, btns) {
    const ov = el('div', 'ov'), box = el('div', 'box', html), col = el('div', 'col'); ov.append(box);
    for (const [t, c, f] of btns || [['好', 'main']]) { const b = el('button', 'btn ' + (c || ''), t); b.onclick = () => { ov.remove(); f && f() }; col.append(b) }
    box.append(col); document.body.append(ov); return box;
  }

  /* ---------- 標題 ---------- */
  function title() {
    show('title'); r = null; stopFight();
    const sv = ld(SAVE, null); $('#goCont').hidden = !sv;
    if (sv) $('#goCont').textContent = `繼續上一局（第 ${sv.round} 回合・❤ ${sv.hp}${sv.daily ? '・今日挑戰' : ''}）`;
    const st = ld(STATS, {}), l = [];
    if (st.best) l.push(`自由模式最佳：撐到第 ${st.best} 回合・共 ${st.runs} 局`);
    if (st.daily && st.daily.d === today()) l.push(`今日挑戰：第 ${st.daily.s} 回合`);
    $('#stats').innerHTML = l.join('<br>');
  }
  function begin(daily) {
    if (ld(SAVE, null) && !confirm('會蓋掉上一局，確定開新局？')) return;
    const seed = daily ? 'daily-' + today() : Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    r = T.newRun(seed, daily ? today() : ''); sel = null; save(); play();
  }
  $('#goNew').onclick = () => begin(false);
  $('#goDaily').onclick = () => begin(true);
  $('#goCont').onclick = () => { const sv = ld(SAVE, null); if (sv) { r = sv; sel = null; play() } };
  $('#goRank').onclick = () => { if (window.PGBoard) PGBoard.open('autochess'); else toast('排行榜載入中') };
  $('#goHelp').onclick = help;

  /* ---------- 尺寸 ---------- */
  function fit() {
    const w = Math.min(innerWidth - 16, 460), h = innerHeight;
    // 其他列約 300px：頂列、羈絆、板凳、資訊、商店、按鈕
    const g = $('#game'); let used = 360;
    if (g && !g.hidden) { used = 0; for (const c of g.children) if (c.id !== 'arena' && !c.hidden) used += c.offsetHeight + 4; used += 12 }   // 量實際其他列高（小螢幕羈絆會折兩行）
    const cs = Math.floor(Math.max(32, Math.min(w / 5, (h - used) / 6)));
    document.documentElement.style.setProperty('--cs', cs + 'px');
    document.documentElement.style.setProperty('--bs', Math.floor(Math.min(46, w / 8 - 4)) + 'px');
  }
  addEventListener('resize', () => { fit(); if (r && !fight) draw() });
  // 商店、羈絆等列的高度變了（圖示換好、折行）就重算棋盤，不然按鈕會被擠出畫面
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => { if (!r || fight || $('#game').hidden) return; const o = document.documentElement.style.getPropertyValue('--cs'); fit(); if (o !== document.documentElement.style.getPropertyValue('--cs')) drawArena() }); for (const c of $('#game').children) if (c.id !== 'arena') ro.observe(c) }

  /* ---------- 主畫面 ---------- */
  function play() { show('game'); fit(); draw(); draw() }   // 第二次用實際列高算棋盤大小
  function draw() {
    if (!r) return;
    const top = $('#top'); top.replaceChildren();
    const need = T.XPN[r.lvl];
    top.append(el('span', 'pill hp', `❤ ${r.hp}`), el('span', 'pill g', `🪙 ${r.gold}`), el('span', 'pill', `第 ${r.round} 回`),
      el('span', 'pill', `Lv${r.lvl}${r.lvl < 9 ? ` ${r.exp}/${need}` : ''}`), el('span', 'pill', `👥 ${T.onBoard(r)}/${T.pop(r)}`));
    if (r.streak > 1 || r.streak < -1) top.append(el('span', 'pill', r.streak > 0 ? `🔥${r.streak}連勝` : `💧${-r.streak}連敗`));
    drawTraits(); if (!fight) fit(); drawArena(); drawBench(); drawShop(); drawInfo();
    $('#bRef').disabled = fight || r.gold < T.REFRESH; $('#bXp').disabled = fight || r.gold < T.XPCOST || r.lvl >= 9;
    $('#bLock').textContent = r.lock ? '🔒' : '🔓'; $('#bLock').classList.toggle('on', r.lock); $('#bLock').disabled = !!fight;
    $('#bGo').disabled = !!fight || (T.onBoard(r) === 0 && !r.bench.some(Boolean));
    $('#lbl').textContent = fight ? '' : `↑ 第 ${r.round} 回合的對手（可預先看陣型）　↓ 你的陣地，點角色再點格子移動`;
  }
  function drawTraits() {
    const box = $('#trs'); box.replaceChildren(); const t = T.traits(r.board);
    const ks = Object.keys(T.TR).filter(k => t.cnt[k]).sort((a, b) => t.lv[b] - t.lv[a] || t.cnt[b] - t.cnt[a]);
    if (!ks.length) box.append(el('span', 'tr', '還沒有羈絆：同種族／職業不同角色 2 隻起跳'));
    for (const k of ks) { const n = t.cnt[k], lv = t.lv[k], nx = T.TH.find(x => x > n);
      const b = el('button', 'tr' + (lv ? ' on' + (lv > 1 ? lv : '') : ''), `${T.TR[k].e}${T.TR[k].n} ${n}${nx ? '/' + nx : ''}`);
      b.onclick = () => { info = { tr: k }; drawInfo() }; box.append(b) }
  }
  function cellXY(i, side) { const rr = Math.floor(i / 5), c = i % 5; return [c, side ? 3 + rr : 2 - rr] }
  function idxOf(y, x) { return (y - 3) * 5 + x }
  function drawArena() {
    const a = $('#arena'); a.replaceChildren();
    for (let y = 0; y < 6; y++) for (let x = 0; x < 5; x++) {
      const c = el('div', 'cell ' + (y < 3 ? 'en' : 'me'));
      if (y >= 3 && !fight) { const i = idxOf(y, x); if (sel && !(sel.w === 'board' && sel.i === i)) c.classList.add('drop'); c.onclick = () => tapBoard(i) }
      if (y < 3 && !fight) c.onclick = () => { const ai = T.aiBoard(r.seed, r.round), i = (2 - y) * 5 + x; if (ai.board[i]) { info = { en: ai.board[i], mult: ai.mult }; sel = null; draw() } };
      a.append(c);
    }
    a.append(el('div', 'mid'));
    if (fight) { for (const u of fight.us) a.append(unitEl(u)); a.append(spdBtn()); return }
    const cs = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cs'));
    const ai = T.aiBoard(r.seed, r.round);
    ai.board.forEach((x, i) => { if (!x) return; const [cx, cy] = cellXY(i, 0); const d = el('div', 'unit en ghost', `<div class="st">${stars(x.star)}</div><div class="e">${T.U[x.id].e}</div>`); d.style.left = cx * cs + 'px'; d.style.top = cy * cs + 'px'; a.append(d) });
    r.board.forEach((x, i) => { if (!x) return; const [cx, cy] = cellXY(i, 1); const d = el('div', 'unit' + (sel && sel.w === 'board' && sel.i === i ? ' sel' : ''), `<div class="st">${stars(x.star)}</div><div class="e">${T.U[x.id].e}</div>`); d.style.left = cx * cs + 'px'; d.style.top = cy * cs + 'px'; a.append(d) });
  }
  function unitEl(u) {
    const cs = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cs'));
    const d = el('div', 'unit' + (u.side ? '' : ' en'), `<div class="st">${stars(u.star)}</div><div class="e">${u.e}</div><div class="bar"><i></i></div><div class="bar mp"><i></i></div>`);
    d.style.left = u.x * cs + 'px'; d.style.top = u.y * cs + 'px'; u.el = d; paint(u); return d;
  }
  function paint(u) {
    const cs = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cs'));
    const d = u.el; if (!d) return; d.style.left = u.x * cs + 'px'; d.style.top = u.y * cs + 'px';
    const b = d.querySelectorAll('.bar i'); b[0].style.width = (100 * u.hp / u.mhp) + '%'; b[1].style.width = (100 * u.mana / u.mm) + '%';
    d.querySelector('.bar').classList.toggle('sh', u.sh > 0);
    if (u.hp <= 0) d.classList.add('dead');
  }
  function spdBtn() { const b = el('button', 'spd', speed === 1 ? '▶ 1×' : speed === 2 ? '▶▶ 2×' : '⏭ 跳過'); b.onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? 9 : 1; b.textContent = speed === 1 ? '▶ 1×' : speed === 2 ? '▶▶ 2×' : '⏭ 跳過' }; return b }
  function drawBench() {
    const box = $('#bench'); box.replaceChildren();
    r.bench.forEach((x, i) => { const c = el('button', 'bc' + (sel && sel.w === 'bench' && sel.i === i ? ' sel' : '') + (sel && !x ? ' drop' : ''), x ? `${T.U[x.id].e}<small>${stars(x.star)}</small>` : '');
      c.onclick = () => tapBench(i); c.disabled = !!fight; box.append(c) });
  }
  function drawShop() {
    const box = $('#shop'); box.replaceChildren();
    const own = new Set([...r.board, ...r.bench].filter(Boolean).map(x => x.id));
    r.shop.forEach((id, i) => {
      if (!id) { box.append(el('div', 'card empty')); return }
      const u = T.U[id], c = el('button', `card c${u.c}${own.has(id) ? ' own' : ''}${r.gold < u.c ? ' no' : ''}`,
        `<div class="e">${u.e}</div><div class="nm">${u.n}</div><div class="tg"><span>${T.TR[u.o].e}${T.TR[u.o].n}</span><span>${T.TR[u.cl].e}${T.TR[u.cl].n}</span></div><div class="cs">🪙${u.c}</div>`);
      c.disabled = !!fight;
      c.onclick = () => { const before = r.merged || 0; if (!T.buy(r, i)) { J.sfx('bad'); J.shake(c); toast(r.gold < u.c ? '金幣不夠' : '板凳滿了，先賣掉或擺上場'); return }
        const up = (r.merged || 0) > before; J.float(c, '−' + u.c + '🪙', '#ffd84a');
        if (up) { J.sfx('win'); toast('✨ 合成升星！') } else J.sfx('coin');
        info = { id, star: 1 }; save(); draw();
        if (up) { const all = [...r.board.map((x, k) => [x, 'board', k]), ...r.bench.map((x, k) => [x, 'bench', k])].filter(z => z[0] && z[0].id === id).sort((a, b) => b[0].star - a[0].star)[0];
          if (all) { const t = all[1] === 'bench' ? $('#bench').children[all[2]] : [...$('#arena').querySelectorAll('.unit:not(.en)')][r.board.slice(0, all[2]).filter(Boolean).length]; if (t) { J.pop(t); t.classList.add('lvup'); setTimeout(() => t.classList.remove('lvup'), 900) } } } };
      box.append(c);
    });
  }
  function unitText(id, star, mult) {
    const u = T.U[id], s = [1, 1.8, 3.24][star - 1] * (mult || 1);
    return `<b>${u.e} ${u.n} ${stars(star)}</b>　${T.TR[u.o].e}${T.TR[u.o].n}・${T.TR[u.cl].e}${T.TR[u.cl].n}・${u.c} 費<br>❤${Math.round(u.hp * s)} ⚔${Math.round(u.atk * s)} 射程${u.rng}　技能：${T.skDesc(id, star)}`;
  }
  function drawInfo() { info0(); $('#info').append(J.muteButton()) }
  function info0() {
    const box = $('#info'); box.replaceChildren();
    if (fight) { box.append(el('div', 'tx', '自動對戰中……藍條是氣，滿了放技能')); return }
    if (sel) { const x = r[sel.w][sel.i]; if (x) { box.append(el('div', 'tx', unitText(x.id, x.star)));
      const b = el('button', 'sellb', `賣 +${T.sellVal(x)}🪙`); b.onclick = () => { const v = T.sellVal(x); T.sell(r, sel.w, sel.i); sel = null; J.sfx('coin'); save(); draw(); J.float($('#top .g'), '+' + v + '🪙') }; box.append(b); return } }
    if (info && info.tr) { const t = T.TR[info.tr]; box.append(el('div', 'tx', `<b>${t.e}${t.n}</b>　（2／4／6 隻不同角色）<br>${t.d.join('｜')}<br>${Object.values(T.U).filter(u => u.o === info.tr || u.cl === info.tr).map(u => u.e + u.n).join(' ')}`)); return }
    if (info && info.en) { box.append(el('div', 'tx', '對手：' + unitText(info.en.id, info.en.star, info.mult))); return }
    if (info && info.id) { box.append(el('div', 'tx', unitText(info.id, info.star))); return }
    box.append(el('div', 'tx', `點商店買角色；同角色同星 3 隻自動升星。每 10 🪙 多 1 利息（最多 5）。`));
  }
  function tapBoard(i) {
    if (sel) { const ok = T.move(r, sel.w, sel.i, 'board', i); J.sfx(ok ? 'put' : 'tap'); if (!ok && !(sel.w === 'board' && sel.i === i)) toast(`人口滿了（${T.pop(r)}），買經驗升級才能多擺`); sel = null; save(); draw(); return }
    if (r.board[i]) { sel = { w: 'board', i }; info = null; J.sfx('tap') } draw();
  }
  function tapBench(i) {
    if (sel) { T.move(r, sel.w, sel.i, 'bench', i); J.sfx('put'); sel = null; save(); draw(); return }
    if (r.bench[i]) { sel = { w: 'bench', i }; J.sfx('tap') } draw();
  }
  $('#bRef').onclick = () => { if (T.refresh(r)) { J.sfx('tick'); J.tone(880, .06, 'triangle', .08, .04); save(); draw(); [...$('#shop').children].forEach(c => J.pop(c)) } };
  $('#bXp').onclick = () => { const lv = r.lvl; if (T.buyXp(r)) { if (r.lvl > lv) { J.sfx('good'); toast(`升到 Lv${r.lvl}，可以擺 ${r.lvl} 隻`) } else J.sfx('put'); save(); draw() } };
  $('#bLock').onclick = () => { r.lock = !r.lock; save(); draw() };
  $('#bGo').onclick = startFight;

  /* ---------- 對戰 ---------- */
  function startFight() {
    if (fight) return; sel = null; info = null;
    if (T.onBoard(r) < T.pop(r) && r.bench.some(Boolean)) { T.autofill(r); toast('空位自動補上板凳的角色') }
    save(); fight = T.battle(r); draw(); J.tone(196, .25, 'square', .08); J.tone(262, .3, 'square', .08, .18); J.buzz(30);
    let acc = 0, last = performance.now();
    const loop = now => {
      acc += Math.min(200, now - last) * speed; last = now;
      while (acc >= 100 && !fight.res) { acc -= 100; T.step(fight); fx() }
      if (speed === 9) while (!fight.res) T.step(fight);
      fight.us.forEach(paint);
      if (fight.res) { raf = 0; setTimeout(done, 600); return }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }
  function fx() {
    const cs = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cs')), a = $('#arena');
    for (const f of fight.fx) { const u = fight.us[f.n]; if (!u || !u.el) continue;
      if (f.k === 'd') { u.el.classList.remove('hit'); void u.el.offsetWidth; u.el.classList.add('hit'); if (f.v >= 5) { const p = el('div', 'pop', f.v); p.style.left = (u.x + .3) * cs + 'px'; p.style.top = u.y * cs + 'px'; a.append(p); setTimeout(() => p.remove(), 600) } }
      if (f.k === 'd' && u.hp <= 0 && !u.boom) { u.boom = 1; if (speed < 9) { J.tone(u.side ? 180 : 520, .12, 'triangle', .1, 0, u.side ? 90 : 900); J.buzz(u.side ? 25 : 10) } }
      if (f.k === 'sk') { u.el.classList.remove('cast'); void u.el.offsetWidth; u.el.classList.add('cast'); if (speed < 9) J.tone(u.side ? 740 : 330, .1, 'sine', .06, 0, u.side ? 1100 : 220) } }
  }
  function stopFight() { if (raf) cancelAnimationFrame(raf); raf = 0; fight = null }
  function done() {
    const b = fight; if (!b) return; const res = T.finish(r, b); fight = null; save();
    if (r.over) return over();
    J.sfx(res.res === 'win' ? 'win' : res.res === 'draw' ? 'tap' : 'bad'); if (res.res === 'lose') J.shake($('#arena'));
    const mv = b.us.filter(u => u.side).sort((a, c) => (c.dmg || 0) - (a.dmg || 0))[0];
    const mvp = mv && mv.dmg ? `<div class="mvp">🏅 MVP：${mv.e} ${T.U[mv.id] ? T.U[mv.id].n : ''} ${stars(mv.star)}　輸出 ${mv.dmg}${mv.k ? `・擊倒 ${mv.k}` : ''}</div>` : '';
    const t = res.res === 'win' ? '🎉 贏了！' : res.res === 'draw' ? '🤝 平手（時間到）' : '😵 輸了';
    const inc = res.base + res.interest + res.sb + res.wb;
    modal(`<h2>第 ${res.round} 回合 ${t}</h2>${res.dmg ? `<div class="big" style="color:#ff8a8a">❤ −${res.dmg}</div>` : ''}
      ${mvp}<div class="rows">收入 +${inc} 🪙：基本 5${res.interest ? `＋利息 ${res.interest}` : ''}${res.sb ? `＋${r.streak > 0 ? '連勝' : '連敗'} ${res.sb}` : ''}${res.wb ? '＋勝場 1' : ''}<br>經驗 +2${r.lock ? '' : '，商店已換新'}<br>剩 ❤ ${r.hp}</div>`, [['下一回合', 'main', draw]]);
    draw();
  }
  function over() {
    const sc = T.score(r), rounds = Math.floor(sc / 100); J.sfx('bad'); J.shake($('#arena'));
    const pic = drawPic(rounds); if (window.PGBoard && PGBoard.pics) PGBoard.pics.autochess = () => pic;
    const st = ld(STATS, {});
    if (r.daily) st.daily = { d: r.daily, s: Math.max(rounds, st.daily && st.daily.d === r.daily ? st.daily.s : 0) };
    else { st.best = Math.max(st.best || 0, rounds); st.runs = (st.runs || 0) + 1 }
    localStorage.setItem(STATS, JSON.stringify(st));
    const box = modal(`<h2>💀 攤位被打爆了</h2><div class="big">撐了 ${rounds} 回合</div><div class="rows">${r.daily ? '今日挑戰・' : ''}贏 ${r.wins} 場・最後 Lv${r.lvl}<br>陣容：${r.board.filter(Boolean).map(x => T.U[x.id].e + stars(x.star)).join(' ') || '（空）'}</div><div id="pgSlot"></div>`,
      [['再來一局', 'main', () => { r = null; begin(false) }], ['回標題', '', title]]);
    const slot = box.querySelector('#pgSlot'); box.append(slot);   // 分數、再來一局先看到，排行榜／分享放下面
    if (window.PGBoard) try { if (r.daily) { if (r.daily === today()) PGBoard.submitDaily('autochess', sc > 0 ? sc : null, slot) } else PGBoard.submit('autochess', sc > 0 ? sc : null, slot) } catch (e) {}
    draw();
  }

  // 結算成品圖：最終陣容 1080×1350（只讀資料，不影響玩法）
  function drawPic(rounds) {
    const W = 1080, H = 1350, F = 'system-ui,-apple-system,"PingFang TC","Noto Sans TC",sans-serif';
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#5a1420'); bg.addColorStop(1, '#1d0a10'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#ffb020' : '#e8402a'; g.beginPath(); g.ellipse(80 + i * 115, 70, 34, 44, 0, 0, 7); g.fill() }   // 廟會燈籠
    g.textAlign = 'center'; g.fillStyle = '#ffd84a'; g.font = `900 64px ${F}`; g.fillText('廟會自走棋', W / 2, 200);
    g.fillStyle = '#fff'; g.font = `900 120px ${F}`; g.fillText(`撐了 ${rounds} 回合`, W / 2, 340);
    g.fillStyle = '#ffd0d0'; g.font = `600 40px ${F}`; g.fillText(`${r.daily ? '今日挑戰・' : ''}贏 ${r.wins} 場・Lv${r.lvl}`, W / 2, 410);
    const cs = 170, bx = (W - cs * 5) / 2, by = 470;
    for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) { g.fillStyle = (x + y) % 2 ? '#3a1a22' : '#4a2230'; g.fillRect(bx + x * cs, by + y * cs, cs, cs) }
    r.board.forEach((u, i) => { if (!u) return; const x = i % 5, y = Math.floor(i / 5), cx = bx + x * cs + cs / 2, cy = by + y * cs + cs / 2;
      g.fillStyle = ['', '#8a8a8a', '#3fa34d', '#3a7bd5', '#a04fd0', '#e0a020'][T.U[u.id].c]; g.beginPath(); g.arc(cx, cy + 8, 66, 0, 7); g.fill();
      g.font = `96px ${F}`; g.fillText(T.U[u.id].e, cx, cy + 40); g.fillStyle = '#ffd84a'; g.font = `900 34px ${F}`; g.fillText(stars(u.star), cx, cy - 46) });
    g.strokeStyle = '#ffd84a'; g.lineWidth = 6; g.strokeRect(bx, by, cs * 5, cs * 3);
    const t = T.traits(r.board), on = Object.keys(T.TR).filter(k => t.lv[k]).map(k => `${T.TR[k].e}${T.TR[k].n}${t.cnt[k]}`);
    g.fillStyle = '#fff'; g.font = `700 44px ${F}`; g.fillText(on.length ? on.join('　') : '沒湊到羈絆', W / 2, by + cs * 3 + 90);
    g.fillStyle = '#ffd0d0'; g.font = `600 36px ${F}`; g.fillText('你能撐幾回合？', W / 2, H - 110);
    g.fillStyle = '#ffd84a'; g.font = `700 36px ${F}`; g.fillText('playgroundtw.com/autochess', W / 2, H - 55);
    return c;
  }

  function help() {
    modal(`<h2>怎麼玩</h2><div class="help">
      <h3>每回合</h3><p>回合開始拿金幣，在下方攤位買角色，點角色再點格子擺上棋盤（下半部）。按「開打！」後自動對戰上半部的對手。</p>
      <p>輸了扣血（基本傷害＋對手活著的角色星數），❤ 歸零就結束。對手一回合比一回合強，20 回合後更兇。</p>
      <h3>升星</h3><p>同角色同星 3 隻自動合成：★→★★→★★★，血量攻擊大約 ×1.8。</p>
      <h3>經濟</h3><p>每回合基本 5 🪙；身上每 10 🪙 多 1 利息（最多 5）；連勝或連敗 2／3／5 場多 1／2／3；贏了再 +1。</p>
      <p>刷新 2 🪙；🔒 鎖店下回合不換。買經驗 4 🪙＋4 經驗，每回合也自動 +2。等級＝能擺幾隻，等級越高越容易出貴角色。</p>
      <h3>羈絆（不同角色 2／4／6 隻）</h3>${Object.values(T.TR).map(t => `<p>${t.e}<b>${t.n}</b>：${t.d.join('／')}</p>`).join('')}
      <h3>小技巧</h3><p>守攤擺前排擋刀，飛鏢、喊聲擺後排。上半部能看到本回合對手的陣型，點它看數值。</p>
      <h3>排行榜</h3><p>自由模式每局隨機，撐越多回合越高（同回合比勝場）。今日挑戰全站同一組商店與對手。</p></div>`);
  }

  if (location.search.includes('cover')) { r = T.newRun('cover-demo'); r.lvl = 6; r.gold = 37; r.round = 9; r.hp = 64; r.wins = 6; r.streak = 3;
    const put = [['general', 2, 2], ['chick', 2, 1], ['lion', 1, 3], ['boba', 1, 12], ['ice', 2, 11], ['fire', 2, 13]]; for (const [id, s, i] of put) r.board[i] = { id, star: s, u: i + 50 };
    r.bench[0] = { id: 'haw', star: 1, u: 90 }; r.bench[1] = { id: 'tofu', star: 1, u: 91 }; r.shop = ['drum', 'eggcake', 'sausage', 'haw', 'medium']; play(); setTimeout(startFight, 300) }
  else title();
})();
