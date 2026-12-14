(function () {
  var $ = function (s) { return document.querySelector(s) };
  var S = null, timer = 0;
  function today() { return new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10) }
  function load(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d } catch (e) { return d } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } }
  function dinfo() {
    var d = load('wc.daily', {}), t = today();
    var st = WC.daily(t).start;
    $('#dinfo').textContent = '今天起始詞「' + st.w + '」' + (d.date == t ? '・今日最佳 ' + d.best + ' 個' : '');
  }
  function start(daily) {
    var homo = !daily && $('#homo').checked, seed;
    if (daily) { var D = WC.daily(today()); seed = D.seed } else seed = (Math.random() * 4294967296) >>> 0;
    var rnd = WC.rng(seed);
    S = { daily: daily, homo: homo, rnd: rnd, used: {}, n: 0, aiTurn: 0, prev: null, over: false };
    $('#title').hidden = true; $('#game').hidden = false; $('#msg').hidden = true; $('#chain').innerHTML = '';
    $('#mode').textContent = daily ? '今日挑戰 ' + today().slice(5) : (homo ? '自由・同音可' : '自由・同字');
    var w = daily ? WC.daily(today()).start : WC.startWord(rnd);
    say(w, 'ai', '開局'); myTurn();
  }
  function say(o, who, note) {
    S.used[o.w] = 1; S.prev = o;
    var d = document.createElement('div'); d.className = 'w ' + who;
    d.innerHTML = '<span class="k">' + o.f + '</span>' + o.w.slice(1, -1) + '<span class="k">' + o.l + '</span>' + (note ? '<small>' + note + '</small>' : '');
    $('#chain').appendChild(d); $('#chain').scrollTop = 1e9;
  }
  function sys(t) { var d = document.createElement('div'); d.className = 'sys'; d.textContent = t; $('#chain').appendChild(d); $('#chain').scrollTop = 1e9 }
  function myTurn() {
    S.limit = WC.timeLimit(S.n); S.left = S.limit * 1000; S.t0 = performance.now();
    $('#ch').textContent = S.prev.l;
    $('#nt').innerHTML = '用「<b>' + S.prev.l + '</b>」' + (S.homo ? '（' + S.prev.pl + '）' : '') + '開頭';
    var box = $('#opts'); box.innerHTML = '';
    WC.options(S.prev, S.used, S.homo, S.rnd).forEach(function (o) {
      var b = document.createElement('button'); b.textContent = o.w; b.onclick = function () { play(o.w, b) }; box.appendChild(b);
    });
    $('#tip').textContent = ''; $('#inp').value = '';
    cancelAnimationFrame(timer); tick();
  }
  function tick() {
    if (S.over) return;
    var rem = S.left - (performance.now() - S.t0);
    $('#tfill').style.width = Math.max(0, rem / (S.limit * 1000) * 100) + '%';
    if (rem <= 0) return end('時間到！');
    timer = requestAnimationFrame(tick);
  }
  function play(word, btn) {
    if (S.over || S.busy) return;
    var r = WC.check(S.prev, word, S.used, S.homo);
    if (!r.ok) {
      $('#tip').textContent = r.why;
      if (btn) { btn.classList.add('bad'); btn.disabled = true; S.left -= 3000; $('#tip').textContent += '（扣 3 秒）' }
      return;
    }
    S.n++; $('#score').textContent = '接了 ' + S.n + ' 個';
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
  function end(why) {
    S.over = true; cancelAnimationFrame(timer);
    var c = WC.candidates(S.prev, S.used, S.homo);
    var hint = c.length ? '其實可以接：' + c.slice(0, 4).map(function (o) { return o.w }).join('、') : '「' + S.prev.l + '」開頭的詞詞庫裡已經沒有了，AI 把你逼進死路！';
    var m = $('#msg'); m.hidden = false;
    m.innerHTML = '<h2>' + why + '</h2><div class="st">' + S.n + ' 個</div><p>連續接了 ' + S.n + ' 個詞</p><p style="color:#c8a890">' + hint + '</p><div id="board"></div>' +
      '<button class="btn main" id="again">再來一局</button><button class="btn" id="back">回主選單</button>';
    $('#again').onclick = function () { start(S.daily) }; $('#back').onclick = home;
    if (S.daily) {
      var d = load('wc.daily', {}), t = today();
      if (d.date != t || S.n > d.best) save('wc.daily', { date: t, best: S.n });
      if (window.PGBoard) try { PGBoard.submit('wordchain', WC.validScore(S.n) ? S.n : null, $('#board')) } catch (e) { }
    }
  }
  function home() { if (S) { S.over = true; cancelAnimationFrame(timer) } $('#game').hidden = true; $('#msg').hidden = true; $('#title').hidden = false; dinfo() }
  $('#bDaily').onclick = function () { start(true) };
  $('#bFree').onclick = function () { start(false) };
  $('#give').onclick = function () { if (S && !S.over) end('認輸了') };
  $('#rank').onclick = function () { if (window.PGBoard) PGBoard.open('wordchain') };
  $('#typ').onsubmit = function (e) { e.preventDefault(); var v = $('#inp').value.trim(); if (v) play(v); $('#inp').value = '' };
  $('#homo').checked = !!load('wc.homo', false);
  $('#homo').onchange = function () { save('wc.homo', $('#homo').checked) };
  dinfo();
})();
