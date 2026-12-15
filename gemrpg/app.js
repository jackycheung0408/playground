// 寶石地城：畫面（DOM 盤面、滑動／點選交換、動畫、層間獎勵、結算）
(function () {
  'use strict';
  const $ = id => document.getElementById(id), G = window.GR;
  const ICON = { r: '🗡️', b: '🛡️', g: '🍀', y: '⭐', p: '🔮', k: '💀' };
  const ls = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) {} } };
  const wait = ms => new Promise(r => setTimeout(r, window.__grFast ? 0 : ms));
  let st = null, busy = false, sel = -1, cells = [], hintT = 0, kills = [];
  const J = window.PGJuice || { sfx() {}, tone() {}, buzz() {}, pop() {}, shake() {}, float() {} };
  const anim = (el, cls, ms) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms) };

  // ---------- 選單 ----------
  function menu() {
    $('menu').hidden = false; $('game').hidden = true; $('end').hidden = true; $('reward').hidden = true;
    $('best').textContent = ls.get('gr.best') ? Number(ls.get('gr.best')).toLocaleString() + ' 分' : '—';
    $('clsList').innerHTML = '';
    for (const [k, c] of Object.entries(G.CLASSES)) {
      const b = document.createElement('button'); b.className = 'cls';
      b.innerHTML = `<span class="e">${c.e}</span><span><b>${c.n}</b>　❤️${c.hp}<small>${c.d}</small><small>技能：${c.sk.map(s => `${s.n}(${s.c}氣)`).join('、')}</small></span>`;
      b.onclick = () => start(k); $('clsList').append(b);
    }
  }
  function start(cls) {
    st = G.newRun(cls, Date.now() + '-' + Math.random()); ls.set('gr.cls', cls);
    $('menu').hidden = true; $('game').hidden = false; $('end').hidden = true; sel = -1; busy = false;
    kills = []; buildBoard(); drawBoard(st.board, [...Array(G.N).keys()]); render(); say(`第 1 層：${st.en.n} 出現了！`); enter();
  }

  // ---------- 盤面 ----------
  function buildBoard() {
    const bd = $('board'); bd.innerHTML = ''; cells = [];
    for (let i = 0; i < G.N; i++) { const d = document.createElement('div'); d.className = 'gem'; d.dataset.i = i; bd.append(d); cells.push(d) }
  }
  function drawBoard(b, fresh) {
    for (let i = 0; i < G.N; i++) { const d = cells[i]; d.className = 'gem ' + b[i] + (i == sel ? ' sel' : '') + (fresh && fresh.includes(i) ? ' drop' : ''); d.textContent = ICON[b[i]] }
  }
  let down = null;
  $('board').addEventListener('pointerdown', e => { const d = e.target.closest('.gem'); if (!d || busy) return; down = { i: +d.dataset.i, x: e.clientX, y: e.clientY }; e.preventDefault() });
  window.addEventListener('pointermove', e => {
    if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.hypot(dx, dy) < 18) return;
    const i = down.i, x = i % G.W, y = Math.floor(i / G.W); down = null; let j;
    if (Math.abs(dx) > Math.abs(dy)) j = dx > 0 ? (x < G.W - 1 ? i + 1 : -1) : (x > 0 ? i - 1 : -1); else j = dy > 0 ? (y < G.W - 1 ? i + G.W : -1) : (y > 0 ? i - G.W : -1);
    if (j >= 0) trySwap(i, j);
  });
  window.addEventListener('pointerup', () => {
    if (!down) return; const i = down.i; down = null;
    if (sel < 0) sel = i; else if (sel == i) sel = -1; else { const a = sel; sel = -1; if (!trySwap(a, i)) sel = i }
    drawBoard(st.board);
  });

  function trySwap(i, j) {
    if (busy || !st || st.done || st.over) return false;
    const adj = Math.abs(i - j) == G.W || (Math.abs(i - j) == 1 && Math.floor(i / G.W) == Math.floor(j / G.W));
    if (!adj) return false;
    if (!G.canSwap(st.board, i, j)) { cells[i].classList.add('shake'); cells[j].classList.add('shake'); setTimeout(() => { cells[i].classList.remove('shake'); cells[j].classList.remove('shake') }, 300); say('這樣換消不掉'); J.buzz(25); return true }
    play(i, j); return true;
  }
  async function play(i, j) {
    busy = true; sel = -1; clearHint();
    const before = st.board.slice();
    const r = G.swap(st, i, j);
    // 交換動畫
    const dx = (j % G.W - i % G.W), dy = Math.floor(j / G.W) - Math.floor(i / G.W);
    J.sfx('tap'); cells[i].style.transform = `translate(${dx * 100}%,${dy * 100}%)`; cells[j].style.transform = `translate(${-dx * 100}%,${-dy * 100}%)`;
    await wait(150); cells[i].style.transform = cells[j].style.transform = '';
    await animSteps(r.steps);
    if (r.shuffled) { say('沒步了，重新洗牌'); drawBoard(st.board); await wait(300) }
    drawBoard(st.board);
    await showEvents(r.ev, 'me'); render();
    if (r.extra) say('消 5 顆！再動一次');
    if (r.eev.length) { await wait(350); await enemyAnim(r.eev); }
    render(); busy = false; after();
  }
  async function animSteps(steps) {
    for (const s of steps) {
      drawBoard(s.board); if (s.chain > 1) { say(`連鎖 ×${s.chain}！`); if (s.chain >= 3) J.pop($('msg')) }
      J.tone(392 * Math.pow(1.122, s.chain + Math.min(3, s.clear.length - 3)), .1, 'triangle', .12); J.buzz(8 + s.chain * 6);
      await wait(60); s.clear.forEach(c => cells[c].classList.add('pop')); await wait(200);
      const next = steps[steps.indexOf(s) + 1]; drawBoard(next ? next.board : st.board, s.fresh); await wait(170);
    }
  }
  async function enemyAnim(ev) {
    const atk = ev.some(e => e.t == 'hit' || e.t == 'shield'); anim($('eFace'), atk ? 'lunge' : 'bob', 360); if (atk) await wait(160);
    const sk = ev.find(e => e.t == 'skulls'); if (sk) { drawBoard(st.board, sk.cells) }
    await showEvents(ev, 'en');
  }
  const TXT = { hit: ['meBox', '-', '#ff6b6b'], shield: ['meBox', '🛡-', '#7fb0ff'], heal: ['meBox', '+', '#6fe08a'], gain: ['meBox', '🛡+', '#7fb0ff'], energy: ['meBox', '⭐+', '#f2c94c'],
    ehit: ['enemyBox', '-', '#ff6b6b'], eblock: ['enemyBox', '格擋 ', '#7fb0ff'], ptick: ['enemyBox', '☠️', '#9be36b'], eheal: ['enemyBox', '+', '#6fe08a'], drain: ['meBox', '⭐-', '#c9a0ff'] };
  async function showEvents(ev, who) {
    let n = 0;
    for (const e of ev) {
      const t = TXT[e.t];
      if (t && e.v) { fx(t[0], t[1] + e.v, t[2], n++, e.v >= 15);
        if (e.t == 'hit') { J.shake($('game')); anim($('meBox'), 'hurt', 400); J.sfx('bad') }
        if (e.t == 'ehit') { anim($('eFace'), 'flash', 300); J.shake($('enemyBox')); J.tone(e.v >= 15 ? 110 : 160, .14, 'square', .09, 0, 60); J.buzz(e.v >= 15 ? 40 : 18) }
        if (e.t == 'heal' || e.t == 'gain') J.tone(e.t == 'heal' ? 784 : 587, .1, 'sine', .08) }
      if (e.t == 'stunned') say(`${st.en.n} 暈眩中，跳過行動`);
      if (e.t == 'charm') say('🧿 守護符擋下了攻擊');
      if (e.t == 'eguard') say(`${st.en.n} 架起 ${e.v} 格擋`);
      if (e.t == 'ebuff') say(`${st.en.n} 力量 +${e.v}`);
      if (e.t == 'skulls') say(`${st.en.n} 塞了 ${e.cells.length} 顆骷髏`);
      if (e.t == 'purify') { drawBoard(st.board); say(`淨化 ${e.v} 顆骷髏`) }
      render(true);
    }
    if (n) await wait(380);
  }
  function fx(box, text, color, k, big) {
    const d = document.createElement('div'); d.className = 'fx' + (big ? ' big' : ''); d.textContent = text; d.style.color = color; d.style.right = (12 + k * 46) + 'px';
    $(box).append(d); setTimeout(() => d.remove(), 900);
  }
  function say(t) { $('msg').textContent = t }

  // ---------- 狀態列 ----------
  function intentTxt(en) {
    if (en.stun) return ['💫 暈眩中', true];
    const it = G.intent(en);
    return ({ atk: [`⚔️ 攻擊 ${it.v}`], multi: [`⚔️ ${it.v}×${it.k}`], block: [`🛡️ 格擋 ${it.v}`, 1], buff: [`💪 力量 +${it.v}`, 1], skull: [`💀 塞 ${it.v} 骷髏`, 1],
      drain: [`🌀 吸走 ${it.v} 氣`, 1], heal: [`💚 回血 ${it.v}`, 1] })[it.t];
  }
  function render(light) {
    if (!st) return; const en = st.en, C = G.CLASSES[st.cls];
    $('floorTxt').textContent = `第 ${st.floor} / ${G.FLOORS} 層` + (en.boss ? '・魔王' : '');
    $('turnTxt').textContent = st.turns + ' 步';
    $('eFace').textContent = en.e; $('eName').textContent = en.n;
    const [itx, calm] = intentTxt(en); $('intent').textContent = itx; $('intent').className = calm ? 'calm' : '';
    $('eHp').style.width = (100 * en.hp / en.max) + '%'; $('eHpT').textContent = `${en.hp} / ${en.max}`;
    $('eTags').innerHTML = [en.block && `<b>🛡️ ${en.block}</b>`, en.str && `<b>💪 +${en.str}</b>`, en.poison && `<b>☠️ 毒 ${en.poison}</b>`].filter(Boolean).join('');
    $('pFace').textContent = C.e;
    $('pHp').style.width = (100 * st.hp / st.max) + '%'; $('pHpT').textContent = `❤️ ${st.hp} / ${st.max}`;
    $('pEn').style.width = (100 * st.energy / G.MAXE) + '%'; $('pEnT').textContent = `⭐ ${st.energy} / ${G.MAXE}`;
    $('pTags').innerHTML = `<b>🛡️ 護盾 ${st.shield}</b><b>${['r', 'b', 'g', 'y', 'p'].map(k => ICON[k] + st.pow[k]).join(' ')}</b>`;
    if (light) return;
    $('skills').innerHTML = '';
    C.sk.forEach((s, k) => {
      const b = document.createElement('button'), c = G.skillCost(st, k);
      b.innerHTML = `<b><span>${s.n}</span><span>⭐${c}</span></b><span class="d">${s.d}${st.skMul > 1 ? `（×${st.skMul.toFixed(1)}）` : ''}</span>`; b.title = s.d;
      b.disabled = st.energy < c || busy || st.done || st.over; if (!b.disabled) b.className = 'ready';
      b.onclick = () => skill(k); $('skills').append(b);
    });
    fit();
    $('relics').innerHTML = st.relics.map(r => `<span title="${G.RELICS[r].n}：${G.RELICS[r].d}">${G.RELICS[r].e}</span>`).join('');
    $('relics').onclick = () => st.relics.length && say(st.relics.map(r => G.RELICS[r].n + '：' + G.RELICS[r].d).join('；'));
  }
  async function skill(k) {
    if (busy) return; busy = true;
    const ev = G.useSkill(st, k); if (!ev) { busy = false; return }
    say(G.CLASSES[st.cls].sk[k].n + '！'); J.sfx('good'); J.pop($('pFace'));
    const pu = ev.find(e => e.t == 'purify'); if (pu && pu.steps.length) await animSteps(pu.steps);
    drawBoard(st.board); await showEvents(ev); render(); busy = false; after();
  }

  // ---------- 層間 ----------
  function after() {
    if (st.over) return end();
    if (st.done) { anim($('eFace'), 'die', 900); J.sfx(st.en.boss ? 'win' : 'coin'); return setTimeout(reward, window.__grFast ? 0 : 750) }
    armHint();
  }
  function reward() {
    const rw = G.rewards(st), boss = st.en.boss; kills.push({ e: st.en.e, n: st.en.n, boss });
    $('rwTitle').textContent = boss ? `👑 擊敗 ${st.en.n}！` : `打倒 ${st.en.n}`;
    $('rwSub').textContent = `第 ${st.floor} 層完成・❤️ ${st.hp}/${st.max}・挑一個帶走`;
    $('rwList').innerHTML = '';
    rw.forEach(r => { const b = document.createElement('button'); b.className = 'pick' + (r.kind == 'relic' ? ' relic' : '');
      b.innerHTML = `<span class="e">${r.e}</span><span><b>${r.n}</b>${r.kind == 'relic' ? '　<small style="display:inline;color:var(--acc)">遺物</small>' : ''}<small>${r.d}</small></span>`;
      b.onclick = () => { $('reward').hidden = true; J.sfx('coin'); G.take(st, r); render(); drawBoard(st.board); say(`第 ${st.floor} 層：${st.en.n}${st.en.boss ? '（魔王）' : ''} 出現了！`); enter(); armHint() };
      $('rwList').append(b) });
    $('reward').hidden = false;
  }
  function end() {
    const s = G.score(st), best = +(ls.get('gr.best') || 0); if (s > best) ls.set('gr.best', s);
    $('endTitle').textContent = st.won ? '🏆 打倒深淵之王！' : `💀 倒在第 ${st.floor} 層`;
    $('endScore').textContent = s.toLocaleString() + ' 分';
    $('endInfo').textContent = `${G.CLASSES[st.cls].n}・${st.turns} 步・最長連鎖 ${st.maxChain}・遺物 ${st.relics.map(r => G.RELICS[r].e).join('') || '無'}` + (s > best ? '・新紀錄！' : '');
    $('endBoard').innerHTML = ''; $('end').hidden = false; J.sfx(st.won ? 'win' : 'bad');
    if (st.won) kills.push({ e: st.en.e, n: st.en.n, boss: true });
    try { const pic = GRPic.draw(st, kills, s); $('pic').src = pic.toDataURL('image/jpeg', .85); $('pic').alt = $('endTitle').textContent; if (window.PGBoard && PGBoard.pics) PGBoard.pics.gemrpg = () => pic } catch (e) {}
    if (window.PGBoard) PGBoard.submit('gemrpg', s, $('endBoard'));
  }
  // 盤面吃掉剩下的高度（小螢幕也不用捲動就看到技能）
  function fit() {
    const g = $('game'), bd = $('board'); if (g.hidden) return; bd.style.width = '0px';
    const cs = getComputedStyle(g), pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom), gap = parseFloat(cs.rowGap) || 8;
    let used = pad; for (const c of g.children) if (c !== bd && c.offsetHeight) used += c.offsetHeight + gap;
    const w = Math.max(160, Math.min(440, g.clientWidth - 24, g.clientHeight - used - 2)); bd.style.width = w + 'px'; bd.style.fontSize = Math.round(w / 7 * .55) + 'px';
  }
  addEventListener('resize', () => st && fit());
  function enter() { const f = $('eFace'); anim(f, st.en.boss ? 'bossIn' : 'enter', st.en.boss ? 900 : 450); if (st.en.boss) { J.tone(98, .5, 'sawtooth', .08, 0, 70); J.buzz([40, 60, 40]); J.shake($('game')) } }
  // 閒置 6 秒提示一步
  function clearHint() { clearTimeout(hintT); cells.forEach(c => c.classList.remove('hint')) }
  function armHint() { clearHint(); hintT = setTimeout(() => { if (busy || !st || st.done) return; const m = G.moves(st.board)[0]; if (m) m.forEach(i => cells[i].classList.add('hint')) }, 6000) }

  $('quit').onclick = () => { if (confirm('放棄這局？')) { st.over = true; end() } };
  $('endMenu').onclick = menu; $('endAgain').onclick = () => start(st.cls);
  $('boardBtn').onclick = () => window.PGBoard && PGBoard.open('gemrpg');
  if (window.PGJuice) $('gameTop').append(PGJuice.muteButton());
  window.__gr = { get st() { return st }, start, trySwap, skill, get busy() { return busy } };
  menu();
})();
