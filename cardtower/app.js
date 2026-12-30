// 小吃爬塔：畫面
(function () {
  'use strict';
  const T = window.CT, $ = s => document.querySelector(s);
  const SAVE = 'cardtower.save', STATS = 'cardtower.stats';
  let r = null, sel = -1, tgt = -1, chSel = localStorage.getItem('cardtower.ch') || 'chef', busy = false;
  const ld = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d } catch (e) { return d } };
  const J = window.PGJuice || { sfx() {}, buzz() {}, pop() {}, shake() {}, muteButton: () => document.createElement('span') };
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') };
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function show(id) { for (const s of document.querySelectorAll('.scr')) s.hidden = s.id !== id }
  function toast(t, ms) { const o = el('div', 'toast'); o.textContent = t; document.body.append(o); setTimeout(() => o.remove(), ms || 1800) }
  function save() { if (!r) return; if (r.over) { localStorage.removeItem(SAVE); return } if (r.scene === 'combat' && r.cb && r.cb.turn > 1) return; try { localStorage.setItem(SAVE, JSON.stringify(r)) } catch (e) {} }
  // 戰鬥中只存「進房那一刻」：中途離開回來＝這場從頭打（同一副洗牌）

  /* ---------- 標題 ---------- */
  function title() {
    show('title'); r = null;
    const box = $('#chars'); box.replaceChildren();
    for (const k in T.CH) { const c = T.CH[k], b = el('button', 'chr' + (k === chSel ? ' on' : ''), `<b>${c.e}</b><strong>${c.n}</strong><small>❤ ${c.hp}｜${esc(c.d)}</small>`); b.onclick = () => { chSel = k; localStorage.setItem('cardtower.ch', k); title() }; box.append(b) }
    const sv = ld(SAVE, null); $('#goCont').hidden = !sv;
    if (sv) $('#goCont').textContent = `繼續上一局（${T.CH[sv.ch].n}・第 ${sv.act} 幕${sv.daily ? '・今日種子' : ''}）`;
    const st = ld(STATS, {}); const line = [];
    for (const k in T.CH) { const s = st[k]; if (s) line.push(`${T.CH[k].n}：最高 ${s.best} 分・${s.runs} 局・破關 ${s.wins || 0}`) }
    const dd = st.daily && st.daily.d === today() ? `今日種子：${st.daily.s} 分` : '';
    $('#stats').innerHTML = line.concat(dd ? [dd] : []).map(esc).join('<br>');
  }
  function begin(daily) {
    if (ld(SAVE, null) && !confirm('會蓋掉上一局的存檔，確定開新局？')) return;
    const seed = daily ? 'daily-' + today() : Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    r = T.newRun(chSel, seed, daily ? today() : ''); save(); go();
  }
  $('#goNew').onclick = () => begin(false);
  $('#goDaily').onclick = () => begin(true);
  $('#goCont').onclick = () => { const sv = ld(SAVE, null); if (!sv) return; r = T.attach(sv); go() };
  $('#goRank').onclick = () => { if (window.PGBoard) PGBoard.open('cardtower'); else toast('排行榜載入中') };
  $('#goHelp').onclick = help;

  function go() {
    if (!r) return title();
    if (r.over || r.scene === 'over') return over();
    if (r.scene === 'map') return map();
    if (r.scene === 'combat') return fight();
    return room();
  }

  /* ---------- 頂列 ---------- */
  function top(box) {
    box.replaceChildren();
    box.append(el('span', 'pill', `❤ ${r.hp}/${r.maxHp}`), el('span', 'pill', `🪙 ${r.gold}`), el('span', 'pill', `${r.act} 幕 ${Math.max(0, r.row + 1)}/12`));
    const deck = el('button', 'pill', `🂠 ${r.deck.length}`); deck.onclick = () => deckView('牌組', r.deck); box.append(deck);
    const rel = el('div', 'rel');
    for (const id of r.relics) { const b = el('button', '', T.R[id].e); b.onclick = () => toast(`${T.R[id].e} ${T.R[id].n}：${T.R[id].d}`, 2600); rel.append(b) }
    box.append(rel); box.append(J.muteButton());
  }

  /* ---------- 地圖 ---------- */
  // SVG 裡放不了 <img>：有像素圖就畫 <image>，沒有就用 emoji 文字
  const nodeIcon = (e, x, y, z) => { const u = window.PGPix && PGPix.url ? PGPix.url(e) : ''; return u ? `<image href="${u}" x="${x - z / 2}" y="${y - z / 2}" width="${z}" height="${z}"/>` : `<text x="${x}" y="${y + z * .36}" text-anchor="middle" font-size="${z * .9}">${e}</text>` };
  function map() {
    show('map'); top($('#mapTop')); save();
    const W = 340, RH = 64, rows = r.map, H = (rows.length + 1) * RH + 40;
    const Y = i => H - 30 - i * RH, X = x => 20 + x * (W - 40);
    const can = T.choices(r);
    let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">`;
    rows.forEach((row, i) => row.forEach(n => n.to.forEach(k => { s += `<line x1="${X(n.x)}" y1="${Y(i)}" x2="${X(rows[i + 1][k].x)}" y2="${Y(i + 1)}" stroke="#6a4858" stroke-width="2" stroke-dasharray="4 4"/>` })));
    rows[rows.length - 1].forEach(n => { s += `<line x1="${X(n.x)}" y1="${Y(rows.length - 1)}" x2="${X(.5)}" y2="${Y(rows.length)}" stroke="#6a4858" stroke-width="2" stroke-dasharray="4 4"/>` });
    rows.forEach((row, i) => row.forEach((n, j) => {
      const c = can.includes(j) && (r.row === i - 1), done = i < r.row || (i === r.row && j === r.col), cur = i === r.row && j === r.col;
      s += `<g class="node${c ? ' can' : ''}${done ? ' done' : ''}${cur ? ' cur' : ''}" data-j="${c ? j : ''}"><circle cx="${X(n.x)}" cy="${Y(i)}" r="19"/>${nodeIcon(T.NODE[n.t][0], X(n.x), Y(i), 22)}</g>`;
    }));
    const bc = can.includes('B');
    s += `<g class="node${bc ? ' can' : ''}" data-j="${bc ? 'B' : ''}"><circle cx="${X(.5)}" cy="${Y(rows.length)}" r="28"/>${nodeIcon('👹', X(.5), Y(rows.length), 34)}</g></svg>`;
    const wrap = $('#mapWrap'); wrap.innerHTML = s;
    wrap.querySelectorAll('.node').forEach(g => g.onclick = () => { const j = g.dataset.j; if (j === '') return; T.enter(r, j === 'B' ? 'B' : +j); sel = -1; tgt = -1; save(); go() });
    const yy = r.row < 0 ? H : Y(r.row); requestAnimationFrame(() => { wrap.scrollTop = yy * wrap.querySelector('svg').getBoundingClientRect().height / H - wrap.clientHeight * .7 });
  }

  /* ---------- 戰鬥 ---------- */
  function stChips(o, extra) {
    const box = el('div', 'sts');
    for (const k in o.st) { const v = o.st[k]; if (!v) continue; const b = el('button', (k === 'weak' || k === 'vuln' || k === 'burn') ? 'bad' : 'good', `${T.ST[k][0]} ${v}`); b.onclick = e => { e.stopPropagation(); toast(`${T.ST[k][0]}：${T.ST[k][1]}`, 2400) }; box.append(b) }
    if (extra) box.append(extra);
    return box;
  }
  function fight() {
    show('fight'); const cb = r.cb; top($('#fTop'));
    const foes = $('#foes'); foes.replaceChildren();
    const live = T.alive(cb);
    if (tgt < 0 || !cb.es[tgt] || cb.es[tgt].hp <= 0) tgt = cb.es.indexOf(live[0]);
    cb.es.forEach((e, i) => {
      const d = el('div', 'foe' + (e.hp <= 0 ? ' dead' : '') + (i === tgt && live.length > 1 ? ' tg' : '') + (T.E[e.id].boss || e.max > 100 ? ' big' : ''));
      d.dataset.i = i;
      const it = e.hp > 0 && T.intent(cb, e), ib = el('div', 'int');
      if (it) { let h = ''; if (it.d) h += `<span class="a">⚔${it.d}${it.x > 1 ? '×' + it.x : ''}</span>`; if (it.b) h += `<span class="b">🛡${it.b}</span>`; if (it.buf) h += '<span class="u">⬆</span>'; if (it.dbf || it.add) h += '<span class="w">⬇</span>'; ib.innerHTML = (h || '…') + `<span class="nmv">${esc(it.n)}</span>`; ib.onclick = ev => { ev.stopPropagation(); toast(intentText(it) + stText(e), 2800) } }
      d.append(ib, el('div', 'em', e.e), el('div', 'nm', esc(e.n) + (e.blk ? `<span class="blk">🛡${e.blk}</span>` : '')));
      const hb = el('div', 'hpb', `<i style="width:${100 * e.hp / e.max}%"></i><span>${e.hp}/${e.max}</span>`); d.append(hb, stChips(e));
      d.onclick = () => { if (busy) return; tgt = i; if (sel >= 0 && T.needsTarget(cb.hand[sel].id, cb.hand[sel].up)) doPlay(); else fight() };
      foes.append(d);
    });
    const me = $('#me'); me.replaceChildren();
    const info = el('div', 'info');
    info.append(el('div', '', `<b>${T.CH[r.ch].n}</b>${cb.pl.blk ? `<span class="blk">🛡${cb.pl.blk}</span>` : ''}${r.ch === 'boba' || cb.pearl ? ` <span class="pearl">⚫ 珍珠 ${cb.pearl}</span>` : ''}`));
    const inc = incoming(cb); if (inc.tot) info.append(el('div', 'inc ' + (inc.hurt ? 'hurt' : 'safe'), inc.hurt ? `⚠ 敵人這回合打 ${inc.tot}，會吃 ${inc.hurt}` : `🛡 擋得住這回合的 ${inc.tot} 傷害`));
    info.append(el('div', 'hpb', `<i style="width:${100 * r.hp / r.maxHp}%"></i><span>${r.hp}/${r.maxHp}</span>`), stChips(cb.pl));
    const orb = el('div', 'orb', `${cb.en}/${T.maxEn(r)}`);
    me.append(el('div', 'em', T.CH[r.ch].e), info, orb);
    $('#pDraw').textContent = `抽牌堆 ${cb.draw.length}`; $('#pDisc').textContent = `棄牌堆 ${cb.disc.length}`; $('#pExh').textContent = `消耗 ${cb.exh.length}`;
    const hand = $('#hand'); hand.replaceChildren(); hand.classList.toggle('many', cb.hand.length > 5); hand.style.setProperty('--n', cb.hand.length);
    cb.hand.forEach((k, i) => { const c = cardEl(k, cb); if (!T.canPlay(cb, i)) c.classList.add('no'); if (i === sel) c.classList.add('sel'); c.onclick = () => tapCard(i); hand.append(c) });
    const k = cb.hand[sel];
    $('#hint').textContent = k ? (T.canPlay(cb, sel) ? (T.needsTarget(k.id, k.up) && live.length > 1 ? '點敵人出牌，或再點一次打紅框' : '再點一次出牌') : notWhy(cb, k)) : (cb.turn === 1 && r.cleared === 0 ? '點牌看說明，再點一次出牌' : '');
    $('#endBtn').disabled = busy;
  }
  function incoming(cb) { let tot = 0; for (const e of T.alive(cb)) { const it = T.intent(cb, e); if (it && it.d) tot += it.d * it.x } return { tot, hurt: Math.max(0, tot - cb.pl.blk) } }
  function stText(o) { const a = []; for (const k in o.st) if (o.st[k]) a.push(`${T.ST[k][0]}${o.st[k]}`); return a.length ? '\n狀態：' + a.join('、') : '' }
  function notWhy(cb, k) { const d = T.C[k.id]; if (d.t === 'junk') return '廢牌不能打出'; if (d.need && cb.pearl < d.need) return `珍珠不夠（要 ${d.need}）`; return '能量不夠' }
  function intentText(it) { const a = []; if (it.d) a.push(`攻擊 ${it.d}${it.x > 1 ? ' × ' + it.x : ''}`); if (it.b) a.push('加格擋'); if (it.buf) a.push('變強'); if (it.dbf) a.push('給你負面狀態'); if (it.add) a.push(`塞 ${it.add} 張焦渣`); return `「${it.n}」：${a.join('、')}` }
  function cardEl(k, cb, big) {
    const d = T.C[k.id], c = el('button', `card ${d.t}${k.up ? ' up' : ''}${big ? ' big' : ''}`);
    const co = d.t === 'junk' ? '' : `<span class="co">${T.cost(k.id, k.up)}</span>`;
    c.innerHTML = `${co}<div class="cn">${esc(d.n)}${k.up ? '+' : ''}</div><div class="cd">${esc(T.desc(k.id, k.up))}</div><div class="ct">${{ atk: '攻擊', skl: '技能', pow: '能力', junk: '廢牌' }[d.t]}${d.r === 'r' ? '・稀有' : d.r === 'u' ? '・少見' : ''}</div>`;
    return c;
  }
  function tapCard(i) { if (busy) return; if (sel === i) return doPlay(); sel = i; J.sfx('tap'); fight() }
  function snap() { const cb = r.cb; return { p: r.hp, pb: cb.pl.blk, e: cb.es.map(e => [e.hp, e.blk]) } }
  function floats(a) {
    const cb = r.cb; let hit = 0, kill = 0;
    const pop = (node, txt, col) => { if (!node) return; const rc = node.getBoundingClientRect(), f = el('div', 'fl'); f.textContent = txt; f.style.color = col; f.style.left = (rc.left + rc.width / 2 - 14) + 'px'; f.style.top = (rc.top + 10) + 'px'; document.body.append(f); setTimeout(() => f.remove(), 900) };
    cb.es.forEach((e, i) => { const n = document.querySelector(`.foe[data-i="${i}"]`); const dh = a.e[i][0] - e.hp; if (dh > 0) { pop(n, '-' + dh, '#ff6a6a'); if (n) { n.classList.add('hit'); J.shake(n) } hit = 1; if (e.hp <= 0 && a.e[i][0] > 0) { kill = 1; n && n.classList.add('die') } } else if (a.e[i][1] > e.blk && e.hp > 0 && dh === 0 && a.e[i][1] - e.blk > 0) pop(n, '🛡-' + (a.e[i][1] - e.blk), '#8fc8ff') });
    if (a.p > r.hp) { pop($('#me'), '-' + (a.p - r.hp), '#ff6a6a'); J.shake($('#me')); J.sfx('bad') }
    else if (r.cb.pl.blk > a.pb) { pop($('#me'), '🛡+' + (r.cb.pl.blk - a.pb), '#8fc8ff'); J.tone && J.tone(440, .08, 'square', .06) }
    if (kill) { J.sfx('good'); J.buzz([20, 30, 40]) } else if (hit) { J.tone && J.tone(180, .09, 'square', .1, 0, 90); J.buzz(18) }
    setTimeout(() => document.querySelectorAll('.hit').forEach(n => n.classList.remove('hit')), 300);
  }
  function doPlay() {
    const cb = r.cb; if (sel < 0 || !T.canPlay(cb, sel)) { fight(); return }
    const a = snap(), src = document.querySelectorAll('#hand .card')[sel], k = cb.hand[sel], kind = T.C[k.id].t, ti = tgt;
    const en0 = cb.en;
    T.play(cb, sel, tgt); sel = -1;
    fly(src, kind === 'atk' ? document.querySelector(`.foe[data-i="${ti}"]`) : $('#me'));
    if (kind === 'pow') J.sfx('coin'); else if (kind !== 'atk') J.sfx('put');
    fight(); floats(a); if (cb.en !== en0) J.pop($('.orb')); afterAction();
  }
  function fly(src, to) {
    if (!src || !to) return; const a = src.getBoundingClientRect(), b = to.getBoundingClientRect(), c = src.cloneNode(true);
    c.className += ' flycard'; c.style.left = a.left + 'px'; c.style.top = a.top + 'px'; c.style.width = a.width + 'px'; c.style.height = a.height + 'px'; c.style.margin = 0; document.body.append(c);
    requestAnimationFrame(() => { c.style.transform = `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.4) rotate(12deg)`; c.style.opacity = '.2' });
    setTimeout(() => c.remove(), 300);
  }
  function afterAction() {
    const cb = r.cb;
    if (cb.lost) { T.lostCheck(r); J.sfx('bad'); setTimeout(over, 700); return }
    if (cb.won || r.scene !== 'combat') { busy = true; J.sfx('win'); setTimeout(() => { busy = false; save(); go() }, 650) }
  }
  $('#endBtn').onclick = () => {
    if (busy || !r || !r.cb) return; busy = true; sel = -1;
    const cb = r.cb, a = snap();
    J.sfx('tick'); T.endTurn(cb);
    busy = false; fight(); floats(a);   // 先解除忙碌再重畫，不然「結束回合」會畫成灰的
    if (cb.lost || cb.won || r.scene !== 'combat') afterAction();
  };
  $('#pDraw').onclick = () => r.cb && deckView('抽牌堆（順序已打亂）', r.cb.draw.slice().sort((a, b) => a.id < b.id ? -1 : 1));
  $('#pDisc').onclick = () => r.cb && deckView('棄牌堆', r.cb.disc);
  $('#pExh').onclick = () => r.cb && deckView('消耗', r.cb.exh);

  /* ---------- 看牌／挑牌 ---------- */
  function deckView(t, list, pickFn, filter) {
    const ov = el('div', 'ov'); ov.append(el('h3', '', esc(t)));
    const g = el('div', 'grid');
    if (!list.length) g.append(el('div', 'mini', '（空的）'));
    for (const k of list) { const c = cardEl(k, null); if (pickFn) { if (filter && !filter(k)) c.classList.add('no'); else c.onclick = () => { ov.remove(); pickFn(k) } } else c.onclick = () => bigCard(k); g.append(c) }
    const x = el('button', 'btn sm', pickFn ? '取消' : '關閉'); x.onclick = () => ov.remove();
    ov.append(g, x); document.body.append(ov);
  }
  function bigCard(k) { const ov = el('div', 'ov'); ov.style.justifyContent = 'center'; const c = cardEl(k, null, true); ov.append(c); if (!k.up && T.C[k.id].t !== 'junk') { ov.append(el('div', 'mini', '升級後：')); ov.append(cardEl({ id: k.id, up: 1 }, null, true)) } ov.onclick = () => ov.remove(); document.body.append(ov) }

  /* ---------- 房間 ---------- */
  function room() {
    show('room'); const box = $('#room'), R0 = r.room; box.replaceChildren(); save();
    const tp = el('div', 'top'); top(tp); box.append(tp);
    const done = el('button', 'btn main', '繼續'); done.style.maxWidth = '340px';
    done.onclick = () => { T.leaveRoom(r); save(); go() };
    if (r.scene === 'reward') {
      box.append(el('h2', '', R0.t === 'T' ? '🎁 寶箱' : R0.t === 'B' ? '👹 魔王倒下了！' : R0.t === 'E' ? '💀 菁英擊敗' : '⚔️ 勝利'));
      const col = el('div', 'col');
      if (R0.gold) { if (!R0.taken.g) { T.takeGold(r); top(tp); J.sfx('coin') } col.append(el('div', 'desc', `🪙 得到 ${R0.gold} 銅板`)) }
      if (R0.relic) { const b = el('button', 'relic' + (R0.taken.r ? ' sold' : ''), `<b>${T.R[R0.relic].e}</b><span><strong>${T.R[R0.relic].n}</strong><br><small>${esc(T.R[R0.relic].d)}</small></span>`); b.onclick = () => { T.takeRelic(r); room() }; col.append(b) }
      box.append(col);
      if (R0.cards.length && !R0.taken.c) {
        box.append(el('div', 'desc', '挑一張加進牌組（也可以不拿）'));
        const row = el('div', 'row');
        R0.cards.forEach((k, i) => { const c = cardEl(k, null, true); c.onclick = () => { T.takeCard(r, i); J.sfx('put'); room() }; row.append(c) });
        box.append(row);
      }
      done.textContent = R0.cards.length && !R0.taken.c ? '不拿牌，繼續' : '繼續';
      box.append(done);
    } else if (r.scene === 'rest') {
      box.append(el('h2', '', '🔥 夜市休息區'), el('div', 'desc', '坐下來喘口氣，或是磨練一下手藝。'));
      const col = el('div', 'col');
      if (!R0.done) {
        const h = T.restHeal(r), a = el('button', 'btn main', h ? `休息：回 ${h} 生命` : '休息（攤車不能回血）'); a.disabled = !h; a.onclick = () => { T.rest(r); J.sfx('good'); room() };
        const b = el('button', 'btn alt', '練功：升級一張牌'); b.onclick = () => deckView('挑一張升級', r.deck, k => { T.restUpgrade(r, k.u); J.sfx('good'); room() }, k => !k.up && T.C[k.id].t !== 'junk');
        col.append(a, b);
      } else { col.append(el('div', 'desc', R0.done === 'rest' ? '精神好多了。' : '手藝更上一層。')); col.append(done) }
      box.append(col);
    } else if (r.scene === 'shop') {
      box.append(el('h2', '', '🪙 雜貨攤'), el('div', 'desc', '老闆娘：「慢慢看，不買也沒關係啦。」'));
      const row = el('div', 'row');
      R0.cards.forEach((k, i) => { const it = el('div', 'item' + (k.sold ? ' sold' : '')); const c = cardEl(k, null); c.onclick = () => { if (!T.buyCard(r, i)) { J.sfx('bad'); return toast('銅板不夠') } J.sfx('coin'); room() }; it.append(c, el('div', 'price', `🪙${k.p}`)); row.append(it) });
      box.append(row);
      const col = el('div', 'col');
      R0.rel.forEach((x, i) => { const b = el('button', 'relic' + (x.sold ? ' sold' : ''), `<b>${T.R[x.id].e}</b><span><strong>${T.R[x.id].n}</strong> <span class="price">🪙${x.p}</span><br><small>${esc(T.R[x.id].d)}</small></span>`); b.onclick = () => { if (!T.buyRelic(r, i)) { J.sfx('bad'); return toast('銅板不夠') } J.sfx('coin'); room() }; col.append(b) });
      const rm = el('button', 'btn' + (R0.rmDone ? ' sold' : ''), `丟掉一張牌 🪙${R0.rm}`); rm.onclick = () => { if (r.gold < R0.rm) return toast('銅板不夠'); deckView('挑一張丟掉', r.deck, k => { T.buyRemove(r, k.u); room() }) };
      col.append(rm, done); done.textContent = '離開'; box.append(col);
    } else if (r.scene === 'event') {
      const ev = T.EV[R0.ev]; box.append(el('h2', '', `${ev.e} ${esc(ev.n)}`), el('div', 'desc', esc(ev.d)));
      const col = el('div', 'col');
      if (!R0.done) ev.ch.forEach((c, i) => { const b = el('button', 'btn', esc(c.t)); b.disabled = c.ok && !c.ok(r); b.onclick = () => { T.eventChoose(r, i); save(); go() }; col.append(b) });
      else {
        col.append(el('div', 'desc', `<b>${esc(R0.done)}</b>`));
        if (R0.pick) { const b = el('button', 'btn alt', R0.pick === 'remove' ? '挑一張丟掉' : '挑一張升級'); b.onclick = () => deckView(b.textContent, r.deck, k => { T.eventPick(r, k.u); room() }, R0.pick === 'upgrade' ? k => !k.up && T.C[k.id].t !== 'junk' : null); col.append(b); done.textContent = '算了，繼續' }
        col.append(done);
      }
      box.append(col);
    } else if (r.scene === 'bossrelic') {
      box.append(el('h2', '', '👑 魔王寶物（選一個）'));
      const col = el('div', 'col');
      R0.opts.forEach((id, i) => { const b = el('button', 'relic', `<b>${T.R[id].e}</b><span><strong>${T.R[id].n}</strong><br><small>${esc(T.R[id].d)}</small></span>`); b.onclick = () => { T.pickBossRelic(r, i); save(); toast(`第 ${r.act} 幕開始！生命回復了一些`); go() }; col.append(b) });
      const sk = el('button', 'btn', '都不要'); sk.onclick = () => { T.leaveRoom(r); save(); go() }; col.append(sk);
      box.append(col);
    }
  }

  /* ---------- 結算 ---------- */
  function over() {
    show('room'); const box = $('#room'); box.replaceChildren();
    const sc = T.score(r);
    localStorage.removeItem(SAVE);
    if (!r._rec) {
      r._rec = 1; const st = ld(STATS, {});
      if (r.daily) st.daily = { d: r.daily, s: Math.max(sc, st.daily && st.daily.d === r.daily ? st.daily.s : 0) };
      else { const s = st[r.ch] || { best: 0, runs: 0, wins: 0 }; s.runs++; s.best = Math.max(s.best, sc); if (r.won) s.wins++; st[r.ch] = s }
      localStorage.setItem(STATS, JSON.stringify(st));
    }
    const fl = (r.act - 1) * 12 + Math.min(12, r.row + 1);
    box.append(el('h2', '', r.won ? '🏆 你征服了夜市！' : '💀 倒在夜市裡了'));
    const sb = el('div', 'scorebox'); sb.append(el('div', 'big-res', sc + ' 分'));
    const a = el('button', 'btn main', '再爬一次'); a.onclick = () => { r = null; begin(false) }; sb.append(a); box.append(sb);
    box.append(el('div', 'desc', `${T.CH[r.ch].n}｜爬到第 ${fl} 層｜打倒 ${r.kills} 隻（菁英 ${r.elites}、魔王 ${r.bosses}）<br><span class="mini">分數＝通過房間×10＋擊倒×3＋菁英×25＋魔王×100${r.won ? '＋破關 300＋剩餘生命' : ''}</span>`));
    const fin = r; if (window.PGBoard && window.CTPic) PGBoard.pics.cardtower = () => CTPic.draw(T, fin, sc);
    J.sfx(r.won ? 'win' : 'bad');
    const slot = el('div'); slot.id = 'pgSlot'; box.append(slot);
    if (window.PGBoard) try { if (r.daily) { if (r.daily === today()) PGBoard.submitDaily('cardtower', sc > 0 ? sc : null, slot) } else PGBoard.submit('cardtower', sc > 0 ? sc : null, slot) } catch (e) {}
    const col = el('div', 'col');
    const d = el('button', 'btn', '看這局牌組'); const deck = r.deck; d.onclick = () => deckView('這局牌組', deck);
    const b = el('button', 'btn', '回標題'); b.onclick = title;
    col.append(d, b); box.append(col);
  }

  /* ---------- 說明 ---------- */
  function help() {
    const ov = el('div', 'ov');
    ov.append(el('h3', '', '怎麼玩'), el('div', 'help', `
<p>🗺️ 從地圖最下面往上爬，每一層選一條路。三幕各 12 層，第 12 層是魔王。</p>
<p>⚡ 每回合有 3 點能量、抽 5 張牌。牌左上角是費用。<b>點一下看說明，再點一次出牌</b>；多隻敵人時點敵人選目標。</p>
<p>🛡 格擋擋傷害，下回合開始歸零。敵人頭上是<b>意圖</b>：⚔ 攻擊（數字已算好）、🛡 格擋、⬆ 變強、⬇ 給你負面狀態。點意圖或狀態看細節。</p>
<p>👨‍🍳 鹽酥雞師傅：疊「火力」讓每段攻擊更痛，用「燙傷」慢慢燒，「消耗」換好處。</p>
<p>🧋 珍奶店員：先存「珍珠」，再一口氣用掉打大傷害或疊格擋。</p>
<p>🎁 打完拿銅板、選一張牌。菁英給遺物；🔥 休息回血或升級牌；🪙 商店買牌、遺物、丟爛牌。牌組越精越強。</p>
<p>💾 每進一個房間自動存檔，關掉回來可繼續（戰鬥中離開會從那場開頭重打）。</p>
<p>🏆 自由模式每局都不同；今日挑戰大家同一張地圖。</p>`));
    const x = el('button', 'btn sm', '知道了'); x.onclick = () => ov.remove(); ov.append(x); document.body.append(ov);
  }

  /* ---------- 封面截圖用 ---------- */
  if (/[?&]cover/.test(location.search)) {
    r = T.newRun('chef', 'cover7'); r.row = 4; r.col = 0;
    T.startFight(r, 'F', ['rat', 'snake']); r.cb.pl.st.str = 2; r.cb.es[1].st.burn = 4; r.cb.es[1].hp = 51; r.cb.es[0].hp = 9; r.cb.pl.blk = 5; r.relics.push('chili', 'lantern'); sel = 1; fight();
  } else if (/[?&]end/.test(location.search)) { // 結算版面截圖用
    r = T.newRun('boba', 'end7'); r.act = 2; r.row = 7; r.kills = 21; r.elites = 2; r.bosses = 1; r.cleared = 19; r.relics.push('lantern'); r.over = 1; over();
  } else title();
  window.__ct = () => r;
})();
