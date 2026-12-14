// 魔王城經營：畫面（canvas 地城、備戰商店、戰鬥技能、遺物三選一、結算）
(function () {
  'use strict';
  const $ = id => document.getElementById(id), G = window.DL;
  const ls = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) {} } };
  const cv = $('cv'), cx = cv.getContext('2d');
  let st = null, tab = 'trap', sel = null, focus = -1, arm = -1, speed = 1, acc = 0, last = 0, cell = 36, dpr = 1, fxs = [], shake = 0, routeCache = null, ended = false;

  // ---------- 選單 ----------
  function menu() {
    $('menu').hidden = false; $('game').hidden = true; $('end').hidden = true; $('reward').hidden = true;
    $('best').textContent = ls.get('dl.best') ? Number(ls.get('dl.best')).toLocaleString() + ' 分' : '—';
  }
  function start() {
    st = G.newRun(Date.now() + '-' + Math.random()); ended = false; sel = null; focus = -1; arm = -1; fxs = []; tab = 'trap';
    $('menu').hidden = true; $('game').hidden = false; $('end').hidden = true; $('reward').hidden = true;
    layout(); ui(); say(`第 1 波：${partyTxt(st.next)} 要來了，先擺點東西吧。`);
  }
  $('startBtn').onclick = start;
  $('boardBtn').onclick = () => window.PGBoard && PGBoard.open('dungeonlord');
  $('quit').onclick = () => { if (!st || st.over || confirm('放棄這座城？這局不計分。')) { st = null; menu() } };
  $('endMenu').onclick = menu; $('endAgain').onclick = start;

  // ---------- 版面 ----------
  function layout() {
    const g = $('game'), cs = getComputedStyle(g);
    const H = g.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    $('build').hidden = false; $('fight').hidden = true;
    const used = $('game').querySelector('.top').offsetHeight + 22 + $('relics').offsetHeight + $('build').offsetHeight + 5 * 4;
    const Wd = Math.min(g.clientWidth - 12, 460);
    cell = Math.max(22, Math.floor(Math.min(Wd / G.W, (H - used) / G.H)));
    dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = cell * G.W * dpr; cv.height = cell * G.H * dpr; cv.style.width = cell * G.W + 'px'; cv.style.height = cell * G.H + 'px';
    if (st) { $('build').hidden = st.phase != 'build'; $('fight').hidden = st.phase == 'build' }
  }
  addEventListener('resize', () => { if (st) layout() });

  const partyTxt = list => { const m = {}; for (const k of list) m[k] = (m[k] || 0) + 1; return Object.entries(m).map(([k, n]) => G.HERO[k].e + G.HERO[k].n + (n > 1 ? '×' + n : '')).join(' ') };
  let sayT = 0;
  function say(t) { $('info').innerHTML = t; sayT = performance.now() }

  // ---------- 介面 ----------
  function ui() {
    if (!st) return;
    $('wv').textContent = st.over ? `第 ${st.wave} 波失守` : st.phase == 'fight' ? `第 ${st.wave} 波` : `備戰 → 第 ${st.wave + 1} 波`;
    $('hp').textContent = `😈 ${st.lord}/${st.lordMax}`;
    $('gd').textContent = `💰 ${st.gold}`;
    $('build').hidden = st.phase != 'build'; $('fight').hidden = st.phase == 'build';
    $('relics').textContent = Object.entries(st.rel).map(([id, n]) => G.RELICS.find(r => r.id == id).e + (n > 1 ? n : '')).join(' ');
    if (st.phase == 'build') shopUI(); else skillUI();
  }
  function shopUI() {
    for (const b of $('tabs').children) b.classList.toggle('on', b.dataset.t == tab);
    const box = $('shop'); box.innerHTML = '';
    for (const [k, d] of Object.entries(G.DEF)) {
      if (d.t != tab) continue;
      const b = document.createElement('button'), un = G.unlocked(st, k), c = G.price(st, d.cost);
      b.innerHTML = `<span class="e">${d.e}</span>${d.n}<b style="color:var(--gold)">${un ? c : '第' + d.un + '波'}</b>`;
      if (!un) b.classList.add('lock'); else if (st.gold < c) b.disabled = true;
      if (sel == k) b.classList.add('on');
      b.onclick = () => { if (!un) { tip(`<b>${d.e}${d.n}</b>：第 ${d.un} 波解鎖`); return } sel = sel == k ? null : k; focus = -1; shopUI(); draw() };
      box.append(b);
    }
    const it = focus >= 0 && st.items[focus];
    $('itemAct').hidden = !it; $('goRow').hidden = !!it;
    if (it) {
      const d = G.DEF[it.k], uc = G.upCost(st, it);
      tip(`<b>${d.e}${d.n} Lv${it.lv}</b>　${d.d}${d.t == 'trap' ? (it.known ? '　<b>👁 已被勇者看穿</b>' : '　（尚未被發現）') : ''}`);
      $('upBtn').textContent = it.lv >= 3 ? '已滿級' : `⬆️ 升級 ${uc}`; $('upBtn').disabled = it.lv >= 3 || st.gold < uc;
      $('sellBtn').textContent = `賣掉 +${G.sellValue(it)}`;
    } else if (sel) { const d = G.DEF[sel]; tip(`<b>${d.e}${d.n}</b>：${d.d}。${d.t == 'room' ? '點<b>牆邊</b>發亮的格子蓋。' : '點走道放下。'}`) }
    else tip(`下一波：<b>${partyTxt(st.next)}</b><br>虛線＝他們打算走的路，擺完東西路線會變。`);
  }
  function tip(h) { $('tip').innerHTML = h }
  function skillUI() {
    const box = $('skills');
    if (!box.children.length) {
      G.SKILLS.forEach((s, n) => { const b = document.createElement('button'); b.innerHTML = `<span class="e">${s.e}</span>${s.n}<i></i>`; b.onclick = () => skillTap(n); box.append(b) });
      const sp = document.createElement('button'); sp.id = 'spd'; sp.onclick = () => { speed = speed >= 3 ? 1 : speed + 1; skillUI() }; box.append(sp);
    }
    G.SKILLS.forEach((s, n) => { const b = box.children[n], c = st.cd[n], full = G.skillCd(st, n); b.disabled = c > 0; b.classList.toggle('on', arm == n); b.querySelector('i').style.height = (c > 0 ? c / full * 100 : 0) + '%' });
    $('spd').textContent = speed + '×';
    $('tip2').textContent = arm >= 0 ? `點地圖施放「${G.SKILLS[arm].n}」：${G.SKILLS[arm].d}（再點按鈕取消）` : '勇者入侵中！冷卻好的技能可以點。';
  }
  function skillTap(n) {
    if (!st || st.phase != 'fight' || st.cd[n] > 0) return;
    if (G.SKILLS[n].target == 'none') { if (G.cast(st, n)) { shake = 8; arm = -1 } }
    else arm = arm == n ? -1 : n;
    skillUI();
  }
  $('tabs').onclick = e => { const t = e.target.closest('button'); if (!t) return; tab = t.dataset.t; sel = null; focus = -1; shopUI(); draw() };
  $('upBtn').onclick = () => { if (G.upgrade(st, focus)) { pop(focus, '⬆️'); ui(); routeCache = null; draw() } };
  $('sellBtn').onclick = () => { if (G.sell(st, focus)) { focus = -1; ui(); routeCache = null; draw() } };
  $('closeBtn').onclick = () => { focus = -1; shopUI(); draw() };
  $('goBtn').onclick = () => {
    if (!st || !G.startWave(st)) return; sel = null; focus = -1; arm = -1; $('skills').innerHTML = ''; ui();
    say(`第 ${st.wave} 波：<b>${partyTxt(st.party)}</b> 闖進來了！`);
  };

  // ---------- 點地圖 ----------
  cv.addEventListener('pointerdown', e => {
    if (!st) return; const r = cv.getBoundingClientRect();
    const c = Math.floor((e.clientX - r.left) / cell), rr = Math.floor((e.clientY - r.top) / cell); if (c < 0 || c >= G.W || rr < 0 || rr >= G.H) return;
    const i = G.idx(rr, c);
    if (st.phase == 'fight') {
      if (arm < 0) return;
      if (G.cast(st, arm, i)) { if (G.SKILLS[arm].id == 'rock') shake = 6; arm = -1; skillUI() } else say('那裡不能放');
      return;
    }
    if (st.phase != 'build') return;
    if (st.items[i]) { focus = focus == i ? -1 : i; sel = null; shopUI(); draw(); return }
    if (sel) {
      if (G.place(st, sel, i)) { pop(i, G.DEF[sel].e); routeCache = null; if (st.gold < G.price(st, G.DEF[sel].cost)) sel = null; ui() }
      else if (!G.canPlace(st, sel, i)) say(G.DEF[sel].t == 'room' ? '房間要蓋在貼著走道的牆上' : '只能放在走道（入口、王座除外）');
      else say('金幣不夠');
      draw(); return;
    }
    focus = -1; shopUI(); draw();
  });
  function pop(i, e) { fxs.push({ t: 'txt', i, s: e, life: .8, max: .8, col: '#fff' }) }

  // ---------- 主迴圈 ----------
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(.1, (now - last) / 1000 || 0); last = now;
    if (!st || $('game').hidden) return;
    if (st.phase == 'fight') {
      acc += dt * speed; let n = 0;
      while (acc >= G.DT && st.phase == 'fight' && n++ < 12) { G.tick(st); acc -= G.DT; eat() }
      if (st.phase != 'fight') { acc = 0; afterWave() }
      skillUI(); $('hp').textContent = `😈 ${st.lord}/${st.lordMax}`; $('gd').textContent = `💰 ${st.gold}`;
    }
    for (const f of fxs) f.life -= dt; fxs = fxs.filter(f => f.life > 0);
    shake = Math.max(0, shake - dt * 30);
    draw(now);
  }
  function eat() {
    for (const f of st.fx) {
      if (f.t == 'dmg') fxs.push({ t: 'txt', i: f.i, s: '-' + f.v, life: .7, max: .7, col: '#ffd0d0', dx: (Math.random() - .5) * .5 });
      else if (f.t == 'mdmg') fxs.push({ t: 'txt', i: f.i, s: '-' + f.v, life: .6, max: .6, col: '#9fd4ff', dx: (Math.random() - .5) * .5 });
      else if (f.t == 'kill') { fxs.push({ t: 'txt', i: f.i, s: '+' + f.v + '💰', life: 1.2, max: 1.2, col: '#f2c14e' }); fxs.push({ t: 'boom', i: f.i, life: .4, max: .4, col: '#f2c14e' }) }
      else if (f.t == 'trap') fxs.push({ t: 'boom', i: f.i, life: .35, max: .35, col: f.k == 'frost' ? '#8fd8ff' : f.k == 'poison' ? '#c27aff' : '#ff7a3a', big: G.DEF[f.k].area });
      else if (f.t == 'disarm') { fxs.push({ t: 'txt', i: f.i, s: '🔧拆掉了', life: 1.2, max: 1.2, col: '#ffe08a' }); say('🗝️ 盜賊拆掉了一個陷阱！') }
      else if (f.t == 'hit') { shake = 10; fxs.push({ t: 'txt', i: G.THRONE, s: `😈-${f.v}`, life: 1.4, max: 1.4, col: '#ff6b6b' }); say(`${G.HERO[f.k].e}${G.HERO[f.k].n}摸到王座！魔王 -${f.v}`) }
      else if (f.t == 'steal') say(`🗝️ 盜賊順手摸走 ${f.v} 金幣！`);
      else if (f.t == 'rock') fxs.push({ t: 'boom', i: f.i, life: .6, max: .6, col: '#c9a37a', big: 1.4 });
      else if (f.t == 'fear') fxs.push({ t: 'flash', life: .5, max: .5 });
      else if (f.t == 'mdie') fxs.push({ t: 'boom', i: f.i, life: .4, max: .4, col: '#888' });
      else if (f.t == 'heal') fxs.push({ t: 'txt', i: f.i, s: '+', life: .6, max: .6, col: '#8f8' });
      else if (f.t == 'bolt' || f.t == 'arrow') fxs.push({ t: 'line', a: f.from, b: f.i, life: .2, max: .2, col: f.t == 'bolt' ? '#c58aff' : '#e8d48a' });
      else if (f.t == 'revive' || f.t == 'summon') fxs.push({ t: 'boom', i: f.i, life: .5, max: .5, col: '#7f7' });
    }
    st.fx.length = 0;
  }
  function afterWave() {
    routeCache = null; ui();
    if (st.over) return gameOver();
    say(`守住第 ${st.wave} 波！收入 +${st.lastInc} 💰（擊殺 ${st.kills}）`);
    if (st.offer) showOffer();
  }
  function showOffer() {
    $('reward').hidden = false; $('rwTitle').textContent = `第 ${st.wave} 波守住了！挑一件遺物`; $('rwSub').textContent = `魔王 ${st.lord}/${st.lordMax}　金幣 ${st.gold}`;
    const box = $('rwList'); box.innerHTML = '';
    st.offer.forEach((r, n) => { const b = document.createElement('button'); b.className = 'pick'; b.innerHTML = `<span class="e">${r.e}</span><span><b>${r.n}</b><small>${r.d}${st.rel[r.id] ? `（已有 ${st.rel[r.id]}）` : ''}</small></span>`; b.onclick = () => { G.pickRelic(st, n); $('reward').hidden = true; ui(); draw() }; box.append(b) });
  }
  $('rwSkip').onclick = () => { G.pickRelic(st, 9); $('reward').hidden = true; ui() };
  function gameOver() {
    if (ended) return; ended = true;
    const s = G.score(st), b = Number(ls.get('dl.best') || 0); if (s > b) ls.set('dl.best', s);
    $('end').hidden = false; $('endScore').textContent = s.toLocaleString() + ' 分';
    $('endInfo').innerHTML = `撐過 ${st.wave - 1} 波・擊退 ${st.kills} 名勇者${s > b ? '<br>🎉 新紀錄！' : ''}`;
    $('endBoard').innerHTML = '';
    if (window.PGBoard) PGBoard.submit('dungeonlord', s, $('endBoard'));
  }

  // ---------- 繪圖 ----------
  const C = { wall: '#2a2233', wallTop: '#352b40', floor: '#5a4a3e', floor2: '#544538', slot: '#4a3a5a' };
  function cpos(i) { const [r, c] = G.rc(i); return [(c + .5) * cell, (r + .5) * cell] }
  function draw(now = performance.now()) {
    if (!st) return;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (shake) cx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
    cx.fillStyle = '#100c14'; cx.fillRect(-20, -20, cell * G.W + 40, cell * G.H + 40);
    const build = st.phase == 'build', selD = sel && G.DEF[sel];
    // 地板與牆
    for (let i = 0; i < G.N; i++) {
      const [r, c] = G.rc(i), x = c * cell, y = r * cell;
      if (G.WALK[i]) { cx.fillStyle = (r + c) % 2 ? C.floor : C.floor2; cx.fillRect(x, y, cell, cell) }
      else {
        cx.fillStyle = C.wall; cx.fillRect(x, y, cell, cell); cx.fillStyle = C.wallTop; cx.fillRect(x + 1, y + 1, cell - 2, cell * .55);
        cx.strokeStyle = '#1c1624'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(x, y + cell * .55); cx.lineTo(x + cell, y + cell * .55); cx.moveTo(x + cell / 2, y); cx.lineTo(x + cell / 2, y + cell * .55); cx.stroke();
      }
      if (build && selD && G.canPlace(st, sel, i)) { cx.fillStyle = 'rgba(242,193,78,.22)'; cx.fillRect(x + 2, y + 2, cell - 4, cell - 4) }
    }
    // 入口、王座
    { const [x, y] = cpos(G.SPAWN); cx.fillStyle = '#1d3a2a'; cx.fillRect(x - cell / 2, y - cell / 2, cell, cell); emo('🚪', x, y, cell * .7) }
    { const [x, y] = cpos(G.THRONE); cx.fillStyle = '#5a1f2a'; cx.fillRect(x - cell / 2, y - cell / 2, cell, cell); emo('😈', x, y + Math.sin(now / 300) * 1.5, cell * .8) }
    // 路線預測
    if (build) {
      if (!routeCache) routeCache = G.route(st);
      cx.save(); cx.strokeStyle = 'rgba(255,240,200,.75)'; cx.lineWidth = Math.max(2, cell * .07); cx.setLineDash([cell * .18, cell * .14]); cx.lineDashOffset = -now / 40;
      cx.beginPath(); routeCache.forEach((i, n) => { const [x, y] = cpos(i); n ? cx.lineTo(x, y) : cx.moveTo(x, y) }); cx.stroke(); cx.restore();
    }
    // 範圍提示
    const showR = (i, rad, col) => { const [r, c] = G.rc(i); cx.strokeStyle = col; cx.lineWidth = 2; cx.setLineDash([4, 3]); cx.strokeRect((c - rad) * cell + 1, (r - rad) * cell + 1, (2 * rad + 1) * cell - 2, (2 * rad + 1) * cell - 2); cx.setLineDash([]) };
    if (focus >= 0 && st.items[focus]) { const it = st.items[focus], d = G.DEF[it.k]; if (d.t == 'room') showR(focus, d.radius + (it.k == 'vault' ? 0 : it.lv - 1), '#f2c14e'); else if (d.area) showR(focus, d.area, '#f2c14e'); else if (d.range > 2) { const [x, y] = cpos(focus); cx.strokeStyle = '#f2c14e'; cx.beginPath(); cx.arc(x, y, d.range * cell, 0, 7); cx.stroke() } }
    // 物件
    for (const k in st.items) {
      const it = st.items[k], d = G.DEF[it.k], [x, y] = cpos(+k), [r, c] = G.rc(+k);
      if (d.t == 'room') { cx.fillStyle = '#3d2c52'; rr(c * cell + 2, r * cell + 2, cell - 4, cell - 4, 6); cx.fill(); emo(d.e, x, y, cell * .6) }
      else if (d.t == 'trap') {
        cx.globalAlpha = it.off ? .3 : 1; cx.fillStyle = 'rgba(0,0,0,.25)'; cx.beginPath(); cx.arc(x, y, cell * .38, 0, 7); cx.fill();
        emo(d.e, x, y, cell * .5); cx.globalAlpha = 1;
        if (it.off) { cx.strokeStyle = '#ff6b6b'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x - cell * .25, y - cell * .25); cx.lineTo(x + cell * .25, y + cell * .25); cx.stroke() }
        else if (it.known) emo('👁', x + cell * .3, y - cell * .3, cell * .3);
      } else {
        if (it.hp <= 0) { cx.globalAlpha = .25; emo(d.e, x, y, cell * .6); cx.globalAlpha = 1; if (it.respawn > 0) emo('⏳', x, y, cell * .35); }
        else { cx.fillStyle = it.temp ? 'rgba(120,255,140,.18)' : 'rgba(80,40,110,.55)'; cx.beginPath(); cx.arc(x, y, cell * .42, 0, 7); cx.fill(); emo(d.e, x, y, cell * .62); bar(x, y - cell * .46, it.hp / it.max, '#7fd17f') }
      }
      if (it.lv > 1) { cx.fillStyle = '#f2c14e'; cx.font = `900 ${cell * .26}px system-ui`; cx.textAlign = 'left'; cx.textBaseline = 'alphabetic'; cx.fillText('★'.repeat(it.lv - 1), c * cell + 2, (r + 1) * cell - 2) }
      if (+k == focus) { cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.strokeRect(c * cell + 1, r * cell + 1, cell - 2, cell - 2) }
    }
    // 勇者
    if (!build) for (const h of st.heroes) {
      if (h.gone) continue;
      const [r, c] = G.heroPos(h), x = (c + .5) * cell, y = (r + .5) * cell, d = G.HERO[h.k], rad = cell * (d.boss ? .42 : .34);
      cx.fillStyle = d.boss ? '#5a4410' : '#2d4a6e'; cx.strokeStyle = '#f2d27a'; cx.lineWidth = 2; cx.beginPath(); cx.arc(x, y, rad, 0, 7); cx.fill(); cx.stroke();
      emo(d.e, x, y, rad * 1.25); bar(x, y - rad - 4, h.hp / h.max, '#ff6b6b');
      if (h.stun > 0) emo('💫', x + rad * .7, y - rad * .7, cell * .3);
      if (h.dis > 0) emo('🔧', x - rad * .8, y - rad * .7, cell * .3);
      if (h.dotT > 0) emo('🤢', x + rad * .8, y + rad * .6, cell * .26);
      if (h.slow > 0) emo('🐌', x - rad * .8, y + rad * .6, cell * .26);
    }
    // 特效
    for (const f of fxs) {
      const a = f.life / f.max;
      if (f.t == 'txt') { const [x, y] = cpos(f.i); cx.globalAlpha = Math.min(1, a * 2); cx.font = `900 ${cell * .34}px system-ui`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineWidth = 3; cx.strokeStyle = '#000'; const yy = y - cell * .3 - (1 - a) * cell * .6, xx = x + (f.dx || 0) * cell; cx.strokeText(f.s, xx, yy); cx.fillStyle = f.col; cx.fillText(f.s, xx, yy); cx.globalAlpha = 1 }
      else if (f.t == 'boom') { const [x, y] = cpos(f.i); cx.globalAlpha = a * (f.big ? .5 : .8); cx.fillStyle = f.col; cx.beginPath(); cx.arc(x, y, cell * (.3 + (f.big || 0) * .9) * (1.2 - a * .4), 0, 7); cx.fill(); cx.globalAlpha = 1 }
      else if (f.t == 'line') { const [x1, y1] = cpos(f.a), [x2, y2] = cpos(f.b); cx.globalAlpha = a; cx.strokeStyle = f.col; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(x1, y1); cx.lineTo(x2, y2); cx.stroke(); cx.globalAlpha = 1 }
      else if (f.t == 'flash') { cx.globalAlpha = a * .5; cx.fillStyle = '#a0102a'; cx.fillRect(0, 0, cell * G.W, cell * G.H); cx.globalAlpha = 1 }
    }
    if (arm >= 0) { cx.strokeStyle = 'rgba(242,193,78,.8)'; cx.lineWidth = 3; cx.strokeRect(1.5, 1.5, cell * G.W - 3, cell * G.H - 3) }
  }
  function emo(e, x, y, s) { cx.font = `${s}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",system-ui`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(e, x, y + s * .05) }
  function bar(x, y, p, col) { const w = cell * .7; cx.fillStyle = '#000a'; cx.fillRect(x - w / 2, y - 2, w, 4); cx.fillStyle = col; cx.fillRect(x - w / 2, y - 2, w * Math.max(0, p), 4) }
  function rr(x, y, w, h, r) { cx.beginPath(); cx.roundRect ? cx.roundRect(x, y, w, h, r) : cx.rect(x, y, w, h) }

  menu(); requestAnimationFrame(loop);
  window.__dl = { get st() { return st }, start, place: (k, i) => { const r = G.place(st, k, i); routeCache = null; ui(); return r }, go: () => $('goBtn').onclick(), set speed(v) { speed = v } };
})();
