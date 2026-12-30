// 熱炒店喊菜：畫面、操作、音效、存檔、排行榜
const $ = s => document.querySelector(s);
const ls = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) { } } };
const set = Object.assign({ snd: true, vib: true }, JSON.parse(ls.get('sf.set') || '{}'));
let G = null, mode = 'free', last = 0, paused = false, sel = null, cur = null, ticket = [], readT = 0, readMax = 0, seenLog = 0;

// ---- 音效 ----
const PJ = window.PGJuice;
try { if (PJ && localStorage.getItem('pg.mute') == null && set.snd === false) PJ.setMuted(true) } catch (e) { }
if (PJ) set.snd = !PJ.muted;
const beep = (f, d = 0.08, type = 'square', v = 0.06) => { if (PJ) PJ.tone(f, d, type, v * 2) };
const buzz = p => { if (set.vib && PJ) PJ.buzz(p) };
// 開局橫幅：本局狀況名稱＋說明，2 秒自己消失、不擋操作（平常日和今日挑戰不顯示）
function banner(tw) { let b = $('#twb'); if (!b) { b = document.createElement('div'); b.id = 'twb'; b.style.cssText = 'position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);z-index:30;pointer-events:none;background:rgba(40,10,10,.88);color:#fff;border:3px solid #ffc93c;border-radius:12px;padding:12px 20px;text-align:center;transition:opacity .4s;white-space:nowrap'; document.body.appendChild(b) }
  clearTimeout(banner.h); if (!tw || tw.id === 'normal') { b.style.opacity = 0; return } b.innerHTML = '<div style="font-size:22px;font-weight:900;color:#ffc93c">' + tw.n + '</div><div style="font-size:15px;margin-top:4px">' + tw.d + '</div>'; b.style.opacity = 1; banner.h = setTimeout(() => b.style.opacity = 0, 2000) }
function toast(m) { const t = $('#toast'); t.textContent = m; t.style.opacity = 1; clearTimeout(toast.h); toast.h = setTimeout(() => t.style.opacity = 0, 1500) }

// ---- 標題 ----
function title() {
  $('#title').hidden = false; $('#game').hidden = true;
  const b = +ls.get('sf.best') || 0, d = JSON.parse(ls.get('sf.dbest') || 'null');
  $('#tBest').textContent = (b ? '最佳一晚 $' + b.toLocaleString() : '') + (d && d.k === dayKeyAt(Date.now()) ? '　今日 $' + d.s.toLocaleString() : '');
  $('#tSnd').textContent = set.snd ? '🔊 音效開' : '🔇 音效關'; $('#tVib').textContent = set.vib ? '📳 震動開' : '📴 震動關';
}
$('#tSnd').onclick = () => { set.snd = !set.snd; if (PJ) PJ.setMuted(!set.snd); ls.set('sf.set', JSON.stringify(set)); title() };
$('#tVib').onclick = () => { set.vib = !set.vib; ls.set('sf.set', JSON.stringify(set)); title() };
$('#bDaily').onclick = () => start('daily');
$('#bFree').onclick = () => start('free');
$('#bBoard').onclick = () => { if (window.PGBoard) PGBoard.open('stirfry') };

function start(m) {
  mode = m; let tw;
  if (m === 'daily') G = newGame(dailySeed(Date.now()));
  else { const seed = 'free-' + Date.now(); tw = pickTwist(rngOf(seed + 'tw'), ls.get('sf.tw')); ls.set('sf.tw', tw.id); G = newGame(seed, tw) }
  banner(tw); sel = null; cur = null; seenLog = 0; paused = false;
  $('#title').hidden = true; $('#game').hidden = false; $('#mOver').hidden = true; $('#ord').hidden = true;
  buildTables(); last = performance.now(); requestAnimationFrame(loop);
}

// ---- 桌子 ----
function buildTables() {
  const w = $('#tbls'); w.innerHTML = '';
  for (const T of G.tables) {
    const b = document.createElement('button'); b.className = 'tb'; b.dataset.t = T.id;
    b.innerHTML = '<span class="no">' + T.id + ' 桌</span><span class="ic"></span><span class="tx"></span><span class="bar"></span>';
    b.onclick = () => tapTable(T.id); w.appendChild(b);
  }
}
function tapTable(id) {
  if (!G || G.over || paused) return;
  const T = G.tables[id - 1];
  if (sel != null) {
    const d = G.pass.find(x => x.uid === sel); const r = serve(G, sel, id); sel = null;
    const el = $('.tb[data-t="' + id + '"]');
    if (r === 'wrong') { beep(140, .25, 'sawtooth', .08); buzz([60, 40, 60]); flash(el, 'flash'); if (PJ) { PJ.shake(el); PJ.float(el, '-$' + SCOLD, '#ff6b6b') } toast(id + ' 桌：「我沒點' + DISHES[d.d].n + '啦！」被念 -$' + SCOLD) }
    else if (r) { if (PJ) { PJ.sfx('good'); PJ.pop(el); PJ.float(el, '+', '#7dff9f') } flash(el, 'good') }
    return;
  }
  if (T.st === 'call') openOrder(id);
  else if (T.st === 'wait') toast(id + ' 桌還在等 ' + T.want.length + ' 道');
}
function flash(el, c) { el.classList.add(c); setTimeout(() => el.classList.remove(c), 350) }

// ---- 點菜 ----
function openOrder(id) {
  cur = id; ticket = []; const sp = listen(G, id);
  readMax = readT = Math.min(9, 2.2 + sp.length * 0.085);
  $('#bub').innerHTML = '<div class="who">' + id + ' 桌</div><div class="sp"></div><div class="tm"></div><small>記好了就點泡泡</small>';
  $('#bub .sp').textContent = '「' + sp + '」';
  $('#bub').hidden = false; $('#pick').hidden = true; $('#ord').hidden = false; beep(660, .06, 'triangle');
}
$('#bub').onclick = () => { if (cur && !$('#bub').hidden) readT = 0 };
function showPick() {
  $('#bub').hidden = true; $('#pick').hidden = false; $('#pkT').textContent = cur + ' 桌點了什麼？';
  const mn = $('#mn'); mn.innerHTML = '';
  DISHES.forEach((d, i) => { const b = document.createElement('button'); b.textContent = d.n; b.onclick = () => { const k = ticket.indexOf(i); k < 0 ? ticket.push(i) : ticket.splice(k, 1); beep(520 + i * 30, .04); drawTicket() }; mn.appendChild(b) });
  drawTicket();
}
function drawTicket() {
  $('#tk').innerHTML = ticket.length ? ticket.map(i => '<span>' + DISHES[i].n + '</span>').join('') : '<em>點下面的菜名記單</em>';
  [...$('#mn').children].forEach((b, i) => b.classList.toggle('on', ticket.includes(i)));
}
$('#bShout').onclick = () => {
  if (!ticket.length) { toast('單子是空的'); return }
  if (shout(G, cur, ticket)) { beep(330, .12, 'sawtooth', .07); toast('「' + cur + ' 桌！' + ticket.map(i => DISHES[i].n).join('、') + '！」') }
  closeOrder();
};
$('#bLater').onclick = closeOrder;
function closeOrder() { cur = null; $('#ord').hidden = true }

// ---- 出菜口 ----
function drawPass() {
  const p = $('#pass'), key = G.pass.map(x => x.uid).join() + '|' + sel;
  if (p.dataset.k !== key) {
    p.dataset.k = key; p.innerHTML = '';
    for (const x of G.pass) { const b = document.createElement('button'); b.className = 'dish' + (x.uid === sel ? ' sel' : ''); b.textContent = DISHES[x.d].n; b.onclick = () => { sel = sel === x.uid ? null : x.uid; beep(700, .04) }; p.appendChild(b) }
    $('#toss').hidden = sel == null;
  }
  const c = G.cook.slice(0, G.woks).map(c => '🔥' + DISHES[c.d].n).join('　'), q = G.cook.length - G.woks;
  $('#cook').textContent = (c ? '炒鍋：' + c : '炒鍋閒著') + (q > 0 ? '　後面還有 ' + q + ' 道' : '') + (G.pass.length >= G.passMax ? '　出菜口滿了！' : '');
}
$('#toss').onclick = () => { if (sel != null) { toss(G, sel); sel = null; beep(200, .1) } };

// ---- 主迴圈 ----
function loop(now) {
  if (!G || $('#game').hidden) return;
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!paused) {
    step(G, dt);
    if (cur && !$('#bub').hidden) { readT -= dt; if (readT <= 0) showPick() }
    if (cur && G.tables[cur - 1].st !== 'call') { closeOrder(); toast('客人等太久走掉了') }
  }
  while (seenLog < G.log.length) {
    const e = G.log[seenLog++];
    if (e.k === 'leave') { toast(e.t + ' 桌：「等那麼久，不吃了！」'); beep(120, .3, 'sawtooth', .08); buzz(200) }
    if (e.k === 'done' && PJ) { PJ.sfx('coin'); PJ.pop($('#hM')); PJ.float($('#hM'), '+$' + e.tip, '#ffc93c') }
    if (e.k === 'done') toast(e.t + ' 桌吃飽了 小費 $' + e.tip);
  }
  draw();
  if (G.over) return finish();
  requestAnimationFrame(loop);
}
function draw() {
  const left = Math.ceil(NIGHT - G.t), hh = 18 + Math.floor(G.t / NIGHT * 6);
  $('#hM').textContent = '$' + G.money.toLocaleString(); $('#hS').textContent = (G.tw.id !== 'normal' ? G.tw.n + ' ' : '') + (G.scold ? '被念 ' + G.scold : '');
  $('#hT').textContent = (hh >= 24 ? '凌晨 ' + (hh - 24) : '晚上 ' + (hh - 12)) + ' 點・剩 ' + left + ' 秒';
  for (const T of G.tables) {
    const el = $('.tb[data-t="' + T.id + '"]'); el.className = 'tb ' + T.st + (sel != null && T.st === 'wait' ? ' hot' : '') + (el.classList.contains('flash') ? ' flash' : '') + (el.classList.contains('good') ? ' good' : '');
    const [ic, tx] = T.st === 'call' ? ['🙋', '點菜！'] : T.st === 'wait' ? [T.pat / T.max < .3 ? '😠' : '🍺', '等 ' + T.want.length + ' 道'] : ['🪑', '空桌'];
    el.querySelector('.ic').textContent = ic; el.querySelector('.tx').textContent = tx;
    const bar = el.querySelector('.bar'); bar.style.width = T.st === 'empty' ? 0 : (T.pat / T.max * 100) + '%'; bar.style.background = T.pat / T.max < .3 ? '#e8452c' : '#4cd07d';
  }
  if (cur && !$('#bub').hidden) $('#bub .tm').style.width = Math.max(0, readT / readMax * 100) + '%';
  drawPass();
}

$('#pause').onclick = () => { paused = true; $('#mPause').hidden = false };
$('#bResume').onclick = () => { paused = false; $('#mPause').hidden = true; last = performance.now() };
$('#bQuit').onclick = () => { $('#mPause').hidden = true; G = null; closeOrder(); title() };

function finish() {
  closeOrder(); const s = score(G), dk = dayKeyAt(Date.now());
  const b = +ls.get('sf.best') || 0; if (s > b) ls.set('sf.best', s);
  if (mode === 'daily') { const d = JSON.parse(ls.get('sf.dbest') || 'null'); if (!d || d.k !== dk || s > d.s) ls.set('sf.dbest', JSON.stringify({ k: dk, s })) }
  const word = G.scold === 0 ? '一次都沒被念，神外場！' : G.scold <= 3 ? '老闆點頭：還可以。' : G.scold <= 8 ? '被念了幾次，明天再加油。' : '老闆娘：你明天不用來了。';
  $('#overCard').innerHTML = '<h2>打烊了！' + (mode === 'daily' ? '（今日挑戰）' : G.tw.id !== 'normal' ? '（' + G.tw.n + '）' : '') + '</h2><div class="big">$' + s.toLocaleString() + '</div><p style="text-align:center">' + word + '</p><p>上了 ' + G.served + ' 道菜・吃飽 ' + G.happy + ' 桌・被念 ' + G.scold + ' 次（走掉 ' + G.left + ' 桌）</p><button class="btn main" id="oAgain">再做一晚</button><button class="btn" id="oHome">回標題</button><div id="oSub"></div>';
  if (PJ) PJ.sfx(s > b ? 'win' : 'good');
  if (window.PGBoard && PGBoard.pics) PGBoard.pics.stirfry = () => { const c = document.createElement('canvas'); c.width = 720; c.height = 720; const x = c.getContext('2d'); x.fillStyle = '#2a1410'; x.fillRect(0, 0, 720, 720); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '900 52px Cubic11,sans-serif'; x.fillText('🥘 熱炒店喊菜', 360, 100); x.fillStyle = '#ffc93c'; x.font = '900 150px Cubic11,sans-serif'; x.fillText('$' + s.toLocaleString(), 360, 380); x.fillStyle = '#fff'; x.font = '700 40px Cubic11,sans-serif'; x.fillText('上了 ' + G.served + ' 道菜・吃飽 ' + G.happy + ' 桌', 360, 500); x.fillText('被念 ' + G.scold + ' 次', 360, 570); return c };
  $('#mOver').hidden = false;
  $('#oAgain').onclick = () => start(mode); $('#oHome').onclick = () => { $('#mOver').hidden = true; G = null; title() };
  if (window.PGBoard) try { { if (mode === 'daily') PGBoard.submitDaily('stirfry', s, $('#oSub')); else PGBoard.submit('stirfry', s, $('#oSub')) } } catch (e) { }
}
title();
