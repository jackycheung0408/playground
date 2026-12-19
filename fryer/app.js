// 鹽酥雞炸鍋：畫面與操作
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const ls = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) { } } };
  ['mG', 'mT'].forEach(id => { const b = window.PGJuice.muteButton(); document.getElementById(id).append(b) });
  const NB = 4;
  let S = null, last = 0, raf = 0;

  // 料桶
  $('#bins').innerHTML = FR.FOODS.map(f => `<button class="bin" data-f="${f.id}"><span class="sw" style="background:${f.raw}"></span>${f.n}<small>約 ${f.cook} 秒</small></button>`).join('');
  $('#bins').onclick = e => { const b = e.target.closest('.bin'); if (b && S) drop(b.dataset.f) };
  $('#pot').innerHTML = Array.from({ length: NB }, (_, i) => `<button class="bk" data-i="${i}">空籃</button>`).join('');
  $('#pot').onclick = e => { const b = e.target.closest('.bk'); if (b && S) lift(+b.dataset.i) };
  $('#tray').onclick = e => { const b = e.target.closest('.food'); if (b && S) { S.tray.splice(+b.dataset.i, 1); drawTray(); toast('倒掉了') } };
  $('#s-salt').onclick = () => toggle('salt');
  $('#s-spicy').onclick = () => toggle('spicy');
  $('#bag').onclick = bag;
  $('#start').onclick = () => start(false); $('#startDaily').onclick = () => start(true); $('#again').onclick = () => start(lastDaily);
  $('#back').onclick = () => { $('#end').hidden = true; $('#game').hidden = true; $('#title').hidden = false; $('.home').hidden = false; showBest() };
  $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open('fryer') };

  let tt = 0;
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 1100) }
  const J = window.PGJuice;
  function beep(f, d) { J.tone(f, d, 'triangle', .12) }
  function vib(n) { J.buzz(n) }

  let lastDaily = false;
  function start(daily) {
    const day = FR.twDate(); lastDaily = !!daily;
    S = { day, daily: !!daily, orders: FR.makeOrders(daily ? day : 'r' + ((Math.random() * 4e9) >>> 0), 40), oi: 0, t: FR.GAME_SEC, score: 0, combo: 0, served: 0, gone: 0, gold: 0, burnt: 0,
      baskets: Array(NB).fill(null), tray: [], salt: false, spicy: false, pat: 0 };
    S.pat = S.orders[0].patience;
    $('#title').hidden = true; $('#end').hidden = true; $('#game').hidden = false; $('.home').hidden = true;
    drawOrder(); drawTray(); drawSeason(); drawHud();
    last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  const cur = () => S.orders[S.oi % S.orders.length];

  function drop(f) {
    const i = S.baskets.indexOf(null);
    if (i < 0) { toast('油鍋滿了'); return }
    S.baskets[i] = { food: f, t: 0 }; beep(180, .15); vib(10); J.pop(document.querySelector('#pot').children[i]);
  }
  function lift(i) {
    const b = S.baskets[i]; if (!b) return;
    const d = b.t / FR.FOOD[b.food].cook, g = FR.grade(d);
    S.baskets[i] = null;
    S.tray.push({ food: b.food, d, drip: FR.DRAIN_SEC });
    if (S.tray.length > 10) S.tray.shift();
    toast(FR.FOOD[b.food].n + '・' + FR.GRADE_N[g]); beep(g === 'gold' ? 880 : 300, .12);
    if (g === 'gold') J.sfx('coin'); else J.shake($('#tray'));
    drawTray();
  }
  function toggle(k) { S[k] = !S[k]; drawSeason() }
  function season() { return S.salt && S.spicy ? 'both' : S.salt ? 'salt' : S.spicy ? 'spicy' : 'none' }

  function bag() {
    const o = cur(), got = FR.pick(o, S.tray);
    if (!got) { toast('料還沒齊'); return }
    const items = got.map(i => ({ food: S.tray[i].food, d: S.tray[i].d, drained: S.tray[i].drip <= 0 }));
    const r = FR.scoreBag(o, items, season(), S.pat / o.patience, S.combo);
    S.tray = S.tray.filter((_, i) => !got.includes(i));
    S.score = Math.max(0, S.score + r.pts); S.served++; S.gold += r.gold;
    S.burnt += items.filter(it => FR.grade(it.d) === 'burnt').length;
    S.combo = r.perfect ? S.combo + 1 : 0;
    let msg = (r.pts >= 0 ? '+$' : '-$') + Math.abs(r.pts);
    if (r.perfect) msg += '　完美！'; else if (!r.seasonOk) msg += '　粉撒錯'; else if (r.oily) msg += '　太油'; else if (r.gold < items.length) msg += '　熟度差一點';
    toast(msg); beep(r.perfect ? 1200 : 600, .2); vib(r.perfect ? [20, 40, 20] : 20);
    if (r.pts < 0) { J.sfx('bad'); J.shake($('#order')) } else { J.sfx(r.perfect ? 'good' : 'tap'); J.pop($('#score')); J.float($('#score'), (r.pts >= 0 ? '+$' : '-$') + Math.abs(r.pts), r.perfect ? '#ffd84a' : '#fff') }
    next();
  }
  function next() { S.oi++; S.pat = cur().patience; S.salt = S.spicy = false; drawOrder(); drawTray(); drawSeason(); drawHud() }

  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!S) return;
    S.t -= dt; S.pat -= dt;
    S.baskets.forEach(b => { if (b) b.t += dt });
    let dripChanged = false;
    S.tray.forEach(t => { if (t.drip > 0) { t.drip -= dt; if (t.drip <= 0) dripChanged = true } });
    if (dripChanged) drawTray();
    if (S.pat <= 0) { S.gone++; S.combo = 0; S.score = Math.max(0, S.score - 80); toast(cur().who + ' 等不及走了 -$80'); vib(80); J.sfx('bad'); J.shake($('#queue')); next() }
    drawPot(); drawHud();
    $('#pat').style.width = Math.max(0, S.pat / cur().patience * 100) + '%';
    $('#pat').style.background = S.pat / cur().patience < .3 ? '#e04030' : '#3fbf5f';
    if (S.t <= 0) return end();
    raf = requestAnimationFrame(loop);
  }

  function drawHud() {
    $('#time').textContent = '⏱ ' + Math.max(0, Math.ceil(S.t));
    $('#score').textContent = '$' + S.score;
    $('#combo').textContent = S.combo > 1 ? '連續完美 ×' + S.combo : '';
  }
  function drawOrder() {
    const o = cur();
    $('#who').textContent = '第 ' + (S.oi + 1) + ' 位・' + o.who;
    const cnt = {}; o.items.forEach(i => cnt[i] = (cnt[i] || 0) + 1);
    $('#its').innerHTML = Object.keys(cnt).map(i => `<span class="tag" data-f="${i}">${FR.FOOD[i].n}${cnt[i] > 1 ? '×' + cnt[i] : ''}</span>`).join('');
    $('#ss').textContent = '要：' + FR.SEASON_N[o.season];
    $('#wn').textContent = 1 + (S.oi % 3);
  }
  function drawPot() {
    S.baskets.forEach((b, i) => {
      const el = $('#pot').children[i];
      if (!b) { if (el.dataset.f) { el.dataset.f = ''; el.className = 'bk'; el.innerHTML = '空籃' } return }
      const f = FR.FOOD[b.food], d = b.t / f.cook;
      if (el.dataset.f !== b.food) {
        el.dataset.f = b.food; el.className = 'bk on';
        el.innerHTML = `<div class="food">${f.n}</div><div class="bar"><i style="left:${.9 / 1.6 * 100}%;width:${(1.18 - .9) / 1.6 * 100}%"></i><u></u></div><div class="lb"></div>`;
      }
      el.querySelector('.food').style.background = FR.color(b.food, d);
      el.querySelector('.food').style.color = d > 1.3 ? '#f3dcc0' : '#3a2410';
      el.querySelector('u').style.width = Math.min(100, d / 1.6 * 100) + '%';
      el.querySelector('.lb').textContent = FR.GRADE_N[FR.grade(d)];
    });
  }
  function drawTray() {
    const need = FR.pick(cur(), S.tray);
    $('#tray').innerHTML = S.tray.length ? S.tray.map((t, i) => `<div class="food${t.drip > 0 ? ' oil' : ''}" data-i="${i}" style="background:${FR.color(t.food, t.d)};color:${t.d > 1.3 ? '#f3dcc0' : '#3a2410'}">${FR.FOOD[t.food].n}<span class="g">${FR.GRADE_N[FR.grade(t.d)]}</span></div>`).join('')
      : '<div class="empty">瀝油盤（撈起來放這，點一下可倒掉）</div>';
    $('#bag').disabled = !need;
    const have = {}; S.tray.forEach(t => have[t.food] = (have[t.food] || 0) + 1);
    const cnt = {}; cur().items.forEach(i => cnt[i] = (cnt[i] || 0) + 1);
    document.querySelectorAll('#its .tag').forEach(el => el.classList.toggle('ok', (have[el.dataset.f] || 0) >= cnt[el.dataset.f]));
  }
  function drawSeason() { $('#s-salt').classList.toggle('on', S.salt); $('#s-spicy').classList.toggle('on', S.spicy) }

  function end() {
    cancelAnimationFrame(raf);
    const sc = S.score; J.sfx('win'); lastRes = { sc, served: S.served, gold: S.gold, daily: S.daily };
    $('#endScore').textContent = '$' + sc;
    $('#endStat').textContent = `出了 ${S.served} 袋・金黃 ${S.gold} 塊・焦掉 ${S.burnt} 塊・跑掉 ${S.gone} 位`;
    const key = 'fr.best', b = JSON.parse(ls.get(key) || '{}');
    if (S.daily && (b.day !== S.day || sc > b.s)) ls.set(key, JSON.stringify({ day: S.day, s: sc }));
    $('#board').innerHTML = '';
    $('#end').hidden = false;
    if (window.PGBoard) try { { const v = FR.validScore(sc) ? sc : null; if (S.daily) PGBoard.submitDaily('fryer', v, $('#board')); else PGBoard.submit('fryer', v, $('#board')) } } catch (e) { }
    window.__fr = { score: sc, served: S.served };
    S = null;
  }
  let lastRes = null;
  function pic() {
    const R = lastRes || { sc: 0, served: 0, gold: 0, daily: false }, c = document.createElement('canvas'); c.width = 720; c.height = 720; const x = c.getContext('2d');
    x.fillStyle = '#4a260c'; x.fillRect(0, 0, 720, 720);
    x.textAlign = 'center'; x.fillStyle = '#ffd98a'; x.font = '900 60px "Cubic11",system-ui,sans-serif'; x.fillText('鹽酥雞炸鍋', 360, 110);
    x.fillStyle = '#ffc23c'; x.font = '900 190px "Cubic11",system-ui,sans-serif'; x.fillText('$' + R.sc, 360, 340);
    x.fillStyle = '#fff'; x.font = '700 44px "Cubic11",system-ui,sans-serif'; x.fillText('出了 ' + R.served + ' 袋・金黃 ' + R.gold + ' 塊', 360, 430);
    const cols = ['#e8c060', '#d89a2a', '#b8741a', '#e8d090']; cols.forEach((cl, i) => { x.fillStyle = cl; const px = 180 + i * 120; x.fillStyle = '#2a2320'; x.fillRect(px - 52, 506, 104, 72); x.fillStyle = cl; x.fillRect(px - 44, 514, 88, 56); x.fillStyle = '#0003'; x.fillRect(px - 44, 558, 88, 12); x.fillRect(px + 32, 514, 12, 56) });
    x.fillStyle = '#f0d0a8'; x.font = '36px "Cubic11",system-ui,sans-serif'; x.fillText(R.daily ? '今日客人' : '90 秒營業額', 360, 650); return c
  }
  window.addEventListener('load', () => { if (window.PGBoard && PGBoard.pics) PGBoard.pics.fryer = pic });
  function showBest() {
    let b = {}; try { b = JSON.parse(ls.get('fr.best') || '{}') } catch (e) { }
    $('#best').textContent = b.day === FR.twDate() ? '今日最佳 $' + b.s : '';
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) last = performance.now() });
  showBest();
  window.__frState = () => S;
})();
