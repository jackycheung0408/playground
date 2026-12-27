(function () {
  var $ = function (s) { return document.querySelector(s) };
  var S = null, timer = 0, lastSec = 0;
  var J = window.PGJuice || { sfx: function () { }, pop: function () { }, shake: function () { }, float: function () { } };
  if (window.PGJuice) $('#mute').appendChild(PGJuice.muteButton());
  function today() { return new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10) }
  function load(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d } catch (e) { return d } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } }
  function dinfo() {
    var d = load('wc.daily', {}), t = today();
    var st = WC.daily(t).start;
    var sb = load('wc.sprint', 0); $('#sinfo').textContent = sb ? '連解最佳 ' + sb + ' 個' : '';
    $('#dinfo').textContent = '今天起始詞「' + st.w + '」' + (d.date == t ? '・今日最佳 ' + d.best + ' 個' : '');
  }
  function start(daily) {
    if (daily == 'sprint') return sprint();
    $('#skip').hidden = true; $('#give').textContent = '認輸';
    var homo = !daily && $('#homo').checked, seed;
    if (daily) { var D = WC.daily(today()); seed = D.seed } else seed = (Math.random() * 4294967296) >>> 0;
    var rnd = WC.rng(seed);
    S = { daily: daily, homo: homo, rnd: rnd, used: {}, n: 0, aiTurn: 0, prev: null, over: false, log: [], miss: [] };
    $('#combo').textContent = '';
    $('#title').hidden = true; $('#game').hidden = false; $('#msg').hidden = true; $('#chain').innerHTML = '';
    $('#mode').textContent = daily ? '今日挑戰 ' + today().slice(5) : (homo ? '自由・同音可' : '自由・同字');
    var w = daily ? WC.daily(today()).start : WC.startWord(rnd);
    say(w, 'ai', '開局'); myTurn();
  }
  // 限時連解：每題一個起始詞，接上一個＝1 分，然後換下一題；總時間 3 分鐘
  function sprint() {
    S = { sprint: true, homo: false, rnd: WC.rng((Math.random() * 4294967296) >>> 0), used: {}, n: 0, prev: null, over: false, log: [], miss: [], streak: 0, bonus: 0 };
    $('#combo').textContent = '';
    S.limit = WC.SPRINT_TIME; S.left = WC.SPRINT_TIME * 1000; S.t0 = performance.now();
    $('#title').hidden = true; $('#game').hidden = false; $('#msg').hidden = true; $('#chain').innerHTML = '';
    $('#mode').textContent = '限時連解 3 分鐘'; $('#score').textContent = '接了 0 個';
    $('#skip').hidden = false; $('#give').textContent = '結束';
    nextQ(); cancelAnimationFrame(timer); tick();
  }
  function nextQ() {
    var o = WC.sprintWord(S.rnd, S.n, S.used);
    if (!o) return end('詞庫用光了！');
    say(o, 'ai', '第 ' + (S.n + 1) + ' 題'); showQ();
  }
  function showQ() {
    $('#ch').textContent = S.prev.l;
    $('#nt').innerHTML = '用「<b>' + S.prev.l + '</b>」開頭';
    var box = $('#opts'); box.innerHTML = '';
    WC.options(S.prev, S.used, false, S.rnd, S.n >= 3).forEach(function (o) {
      var b = document.createElement('button'); b.textContent = o.w; b.onclick = function () { play(o.w, b, o.src) }; box.appendChild(b);
    });
    $('#tip').textContent = ''; $('#inp').value = '';
  }
  function say(o, who, note) {
    S.used[o.w] = 1; S.prev = o;
    S.log.push({ w: o.w, who: who });
    var d = document.createElement('div'); d.className = 'w ' + who + (o.w.length == 4 ? ' idi' : '');
    d.innerHTML = '<span class="k">' + o.f + '</span>' + o.w.slice(1, -1) + '<span class="k">' + o.l + '</span>' + (note ? '<small>' + note + '</small>' : '');
    var a = defs(o.w);
    if (a) { var m = document.createElement('span'); m.className = 'mean'; m.textContent = a[0]; d.appendChild(m); d.setAttribute('role', 'button'); d.onclick = function () { look(o.w) } }
    $('#chain').appendChild(d); $('#chain').scrollTop = 1e9;
  }
  // 詞義：教育部《國語辭典簡編本》，照原文顯示（CC BY-ND，不可改寫）。卡片上只露一行，點開看全文，看的時候計時暫停
  function defs(w) { return (window.WC_DEFS && Object.prototype.hasOwnProperty.call(WC_DEFS, w)) ? WC_DEFS[w] : null }
  function look(w) {
    var a = defs(w); if (!a) return;
    $('#dw').textContent = w; var x = $('#dx'); x.innerHTML = '';
    a.forEach(function (t) { var p = document.createElement('p'); p.textContent = t; x.appendChild(p) });
    $('#dok').textContent = S && !S.over ? '繼續（計時暫停中）' : '關閉'; $('#def').hidden = false; x.scrollTop = 0;
  }
  function sys(t) { var d = document.createElement('div'); d.className = 'sys'; d.textContent = t; $('#chain').appendChild(d); $('#chain').scrollTop = 1e9 }
  function myTurn() {
    if (S.sprint) return showQ();
    S.limit = WC.timeLimit(S.n); S.left = S.limit * 1000; S.t0 = performance.now();
    $('#ch').textContent = S.prev.l;
    $('#nt').innerHTML = '用「<b>' + S.prev.l + '</b>」' + (S.homo ? '（' + S.prev.pl + '）' : '') + '開頭';
    var box = $('#opts'); box.innerHTML = '';
    WC.options(S.prev, S.used, S.homo, S.rnd, S.n >= 3).forEach(function (o) {
      var b = document.createElement('button'); b.textContent = o.w; b.onclick = function () { play(o.w, b, o.src) }; box.appendChild(b);
    });
    $('#tip').textContent = ''; $('#inp').value = '';
    cancelAnimationFrame(timer); tick();
  }
  function tick() {
    if (S.over) return;
    var now = performance.now(); if (!$('#def').hidden && S.tk) S.t0 += now - Math.max(S.tk, S.t0); S.tk = now;
    var rem = S.left - (now - S.t0);
    $('#tfill').style.width = Math.max(0, Math.min(100, rem / (S.limit * 1000) * 100)) + '%';
    var sec = Math.ceil(rem / 1000), hurry = rem < 3000 && rem > 0;
    $('#need').classList.toggle('hurry', hurry);
    if (hurry && sec != lastSec) J.sfx('tick'); lastSec = sec;
    if (rem <= 0) return end('時間到！');
    timer = requestAnimationFrame(tick);
  }
  function play(word, btn, src) {
    if (S.over || S.busy) return;
    var r = WC.check(S.prev, word, S.used, S.homo);
    if (!r.ok) {
      $('#tip').textContent = src ? '錯字！是「' + src + '」' : r.why; J.sfx('bad'); J.shake(btn || $('#inp'));
      if (S.sprint) { S.streak = 0; combo() }
      if (src && S.miss.indexOf(src) < 0) S.miss.push(src);
      if (btn) { btn.classList.add('bad'); btn.disabled = true; S.left -= 3000; $('#tip').textContent += '（扣 3 秒）' }
      return;
    }
    S.n++; $('#score').textContent = '接了 ' + S.n + ' 個';
    J.sfx('good'); J.pop($('#score')); J.float($('#score'), '+1');
    if (S.sprint) {
      S.streak++; var add = 0;
      if (r.o.w.length > 2 && !btn) add += WC.SPRINT_IDIOM;
      if (S.streak % WC.SPRINT_STREAK == 0) add += WC.SPRINT_BONUS;
      if (add) { S.left += add * 1000; S.bonus += add; J.sfx('coin'); J.float($('#ch'), '+' + add + ' 秒', '#8aff8a') }
      combo(); say(r.o, 'me'); return nextQ()
    }
    say(r.o, 'me'); cancelAnimationFrame(timer); S.busy = true; $('#opts').innerHTML = '';
    $('#nt').textContent = 'AI 想一下…'; $('#ch').textContent = r.o.l;
    setTimeout(aiTurn, 550 + S.rnd() * 500);
  }
  function aiTurn() {
    S.busy = false; if (S.over) return;
    var o = WC.aiPick(S.prev, S.used, S.homo, S.aiTurn++, S.rnd);
    if (!o) {
      sys('AI 接不出「' + S.prev.l + '」，換新詞繼續');
      var t = 0; do { o = WC.startWord(S.rnd) } while (S.used[o.w] && ++t < 50);
      say(o, 'ai', '換新詞');
    } else say(o, 'ai');
    myTurn();
  }
  function combo() { $('#combo').textContent = S.streak >= 2 ? '連 ' + S.streak + ' 題・再 ' + (WC.SPRINT_STREAK - S.streak % WC.SPRINT_STREAK) + ' 題 +' + WC.SPRINT_BONUS + ' 秒' : '' }
  function end(why) {
    S.over = true; cancelAnimationFrame(timer); $('#need').classList.remove('hurry');
    J.sfx(S.n > 0 ? 'win' : 'bad');
    if (window.PGBoard && window.WCPic) { var snap = { log: S.log.slice(), n: S.n, sprint: S.sprint, daily: S.daily }; PGBoard.pics.wordchain = function () { return WCPic(snap) } }
    if (S.sprint) return sprintEnd(why);
    var c = WC.candidates(S.prev, S.used, S.homo);
    var hint = c.length ? '其實可以接：' + c.slice(0, 4).map(function (o) { return o.w }).join('、') : '「' + S.prev.l + '」開頭的詞詞庫裡已經沒有了，AI 把你逼進死路！';
    var m = $('#msg'); m.hidden = false;
    m.innerHTML = '<h2>' + why + '</h2><div class="st">' + S.n + ' 個</div><p>連續接了 ' + S.n + ' 個詞</p>' + '<button class="btn main" id="again">再來一局</button><button class="btn" id="back">回主選單</button>' + '<p style="color:#d8bca4">' + hint + '</p><div id="board"></div>';
    missed(); $('#again').onclick = function () { start(S.daily) }; $('#back').onclick = home;
    if (S.daily) {
      var d = load('wc.daily', {}), t = today();
      if (d.date != t || S.n > d.best) save('wc.daily', { date: t, best: S.n });
      if (window.PGBoard) try { PGBoard.submitDaily('wordchain', WC.validScore(S.n) ? S.n : null, $('#board')) } catch (e) { }
    }
  }
  function sprintEnd(why) {
    var c = WC.candidates(S.prev, S.used, false);
    var m = $('#msg'); m.hidden = false;
    m.innerHTML = '<h2>' + why + '</h2><div class="st">' + S.n + ' 個</div><p>限時 3 分鐘接了 ' + S.n + ' 個詞' + (S.bonus ? '・獎勵 +' + S.bonus + ' 秒' : '') + '</p>' + '<button class="btn main" id="again">再來一局</button><button class="btn" id="back">回主選單</button>' + (c.length ? '<p style="color:#d8bca4">「' + S.prev.w + '」其實可以接：' + c.slice(0, 3).map(function (o) { return o.w }).join('、') + '</p>' : '') + '<div id="board"></div>';
    missed(); $('#again').onclick = function () { start('sprint') }; $('#back').onclick = home;
    if (S.n > load('wc.sprint', 0)) save('wc.sprint', S.n);
    if (window.PGBoard) try { PGBoard.submit('wordchain', S.n > 0 && WC.validScore(S.n) ? S.n : null, $('#board')) } catch (e) { }
  }
  // 結算：點錯的詞列出來，點了看意思
  function missed() {
    var a = S.miss.filter(defs).slice(-6); if (!a.length) return;
    var d = document.createElement('div'); d.id = 'miss'; d.innerHTML = '<p>點錯的詞，點一下看意思</p>';
    a.forEach(function (w) { var b = document.createElement('button'); b.textContent = w; b.onclick = function () { look(w) }; d.appendChild(b) });
    $('#msg').insertBefore(d, $('#board'));
  }
  function home() { if (S) { S.over = true; cancelAnimationFrame(timer) } $('#game').hidden = true; $('#msg').hidden = true; $('#title').hidden = false; dinfo() }
  // 提示：把對的那個選項框起來，扣 5 秒
  $('#hintb').onclick = function () {
    if (!S || S.over || S.busy) return;
    var b = Array.prototype.filter.call($('#opts').children, function (x) { return !x.disabled && WC.check(S.prev, x.textContent, S.used, S.homo).ok })[0];
    if (!b || b.classList.contains('hint')) return;
    b.classList.add('hint'); S.left -= 5000; S.streak = 0; if (S.sprint) combo(); $('#tip').textContent = '框起來的就是答案（扣 5 秒）';
  };
  $('#bDaily').onclick = function () { start(true) };
  $('#bSprint').onclick = function () { start('sprint') };
  $('#skip').onclick = function () {
    if (!S || !S.sprint || S.over) return;
    S.left -= WC.SPRINT_SKIP * 1000; S.streak = 0; combo(); J.sfx('bad'); sys('跳過「' + S.prev.w + '」，扣 ' + WC.SPRINT_SKIP + ' 秒'); nextQ();
  };
  $('#bFree').onclick = function () { start(false) };
  $('#give').onclick = function () { if (S && !S.over) end('認輸了') };
  $('#rank').onclick = function () { if (window.PGBoard) PGBoard.open('wordchain') };
  $('#typ').onsubmit = function (e) { e.preventDefault(); var v = $('#inp').value.trim(); if (v) play(v); $('#inp').value = '' };
  $('#homo').checked = !!load('wc.homo', false);
  $('#homo').onchange = function () { save('wc.homo', $('#homo').checked) };
  $('#def').onclick = function (e) { if (e.target.id == 'def' || e.target.id == 'dok') $('#def').hidden = true };
  if (window.WB_DICT) WC.extend(WB_DICT);
  dinfo();
  // 切到背景的時間不算（回來時把計時起點往後挪）
  let awayAt = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { awayAt = Date.now(); return } if (!awayAt) return; const d = Date.now() - awayAt; awayAt = 0; if (S && !S.over) { S.t0 += d; S.tk = performance.now() } });
})();
