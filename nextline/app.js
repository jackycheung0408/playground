// 百萬大歌星：歌單匯入、YouTube 官方播放器、跟唱／接唱、本機排行榜
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch (e) { return false } } };
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e };
  let songs = LS.get('nl.songs', []), song, player = null, timer, mode, targets = new Set(), blanks = new Map(), asking, players = 1, level = 'normal', scores, turn, played, cur, total, base, clock, offset = 0, run = 0;

  // ---------- 歌單與匯入 ----------
  const nick = () => { try { return localStorage.getItem('pg.nick') || '' } catch (e) { return '' } };
  $('#nick').value = nick();
  $('#nick').onchange = () => { try { localStorage.setItem('pg.nick', $('#nick').value.trim()) } catch (e) { } };
  for (const id of ['level', 'players', 'group']) { const s = $('#' + id); s.value = LS.get('nl.' + id, s.value); s.onchange = () => { LS.set('nl.' + id, s.value); renderSongs() } }
  const passed = s => LS.get('nl.pass', {})[s.id];
  function songRow(s, locked) {
    const row = el('div', null, 'song' + (locked ? ' locked' : ''));
    const go = el('button', (locked ? '🔒 ' : passed(s) ? '✅ ' : '') + s.title + (s.artist ? '・' + s.artist : '') + (s.yt ? ' ▶' : '') + (s.lines.length ? '' : '（缺歌詞）'));
    go.onclick = () => {
      if (locked) { $('#note').textContent = '先在上一關拿到六成分數。'; return }
      if (!s.lines.length) { $('#title').value = s.title; $('#artist').value = s.artist; $('#year').value = s.year || ''; $('#yt').value = s.yt ? 'https://youtu.be/' + s.yt : ''; $('#importBox').open = true; $('#text').focus(); $('#note').textContent = '貼上這首的歌詞，再按「加入歌單」。'; return }
      open(s);
    };
    row.append(go);
    if (!NL.DEMOS.includes(s)) {
      const link = el('button', '連結'); link.onclick = () => { const v = prompt('這首歌的 YouTube 連結', s.yt ? 'https://youtu.be/' + s.yt : ''); if (v == null) return; s.yt = NL.ytId(v); save() };
      const del = el('button', '刪'); del.onclick = () => { if (confirm('刪除「' + s.title + '」？')) { songs = songs.filter(x => x !== s); save() } };
      row.append(link, del);
    }
    return row;
  }
  function renderSongs() {
    const box = $('#songs'), by = $('#group').value; box.textContent = '';
    if (!by) { for (const s of [...songs, ...NL.DEMOS]) box.append(songRow(s)); return }
    const groups = NL.stages(songs, by);
    if (!groups.length) box.append(el('p', '匯入歌曲並填上' + (by === 'year' ? '年份' : '歌手') + '，才有關卡。', 'note'));
    for (const [name, list] of groups) {
      box.append(el('h2', name + '（' + list.filter(passed).length + '／' + list.length + '）'));
      list.forEach((s, i) => box.append(songRow(s, i > 0 && !passed(list[i - 1]))));
    }
  }
  function save() { if (!LS.set('nl.songs', songs)) $('#note').textContent = '瀏覽器空間不足，這次沒存到。'; renderSongs() }
  function add(text, title, artist, yt, year) {
    const p = NL.parse(text);
    if (p.lines.length < 2) return false;
    const s = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: title || p.title || '未命名', artist: artist || p.artist, year: year || p.year, yt: NL.ytId(yt || p.yt), lines: p.lines };
    const old = songs.find(x => x.title === s.title && x.artist === s.artist);
    if (old) { s.id = old.id; s.yt = s.yt || old.yt; s.year = s.year || old.year; const miss = LS.get('nl.miss', {}); delete miss[s.id]; LS.set('nl.miss', miss) }
    songs = [s, ...songs.filter(x => x !== old)];
    return true;
  }
  $('#files').onchange = async e => {
    let ok = 0; const files = [...e.target.files];
    for (const f of files) { const t = await f.text(); if (add(t, NL.parse(t).title || f.name.replace(/\.[^.]+$/, ''))) ok++ }
    $('#note').textContent = '匯入 ' + ok + '／' + files.length + ' 首'; e.target.value = ''; save();
  };
  $('#add').onclick = () => {
    if (!add($('#text').value, $('#title').value.trim(), $('#artist').value.trim(), $('#yt').value, $('#year').value.trim())) { $('#note').textContent = '至少要兩行歌詞。'; return }
    for (const id of ['#text', '#title', '#artist', '#yt', '#year']) $(id).value = '';
    $('#note').textContent = '已加入歌單'; save();
  };

  // ---------- 歌單分享 ----------
  $('#export').onclick = () => {
    if (!songs.length) { $('#note').textContent = '還沒有自己的歌。'; return }
    const a = el('a'); a.href = URL.createObjectURL(new Blob([NL.pack(songs, $('#withLyrics').checked)], { type: 'application/json' }));
    a.download = '百萬大歌星歌單.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('#import').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    const list = NL.unpack(await f.text()); let n = 0;
    for (const s of list) {
      if (songs.some(x => x.title === s.title && x.artist === s.artist)) continue;
      songs.push({ id: Date.now().toString(36) + n + Math.random().toString(36).slice(2, 5), ...s }); n++;
    }
    $('#note').textContent = list.length ? '匯入 ' + n + ' 首（同名的略過）' : '這不是歌單檔。'; e.target.value = ''; save();
  };

  // ---------- 前奏猜歌 ----------
  let intro = null, answerSong, introTimer, introRun = 0;
  function stopIntro() { introRun++; clearTimeout(introTimer); if (intro && intro.destroy) intro.destroy(); intro = null; $('#introVideo').textContent = ''; $('#introVideo').style.visibility = 'hidden' }
  async function newIntro() {
    stopIntro();
    const pool = songs.filter(s => s.yt);
    answerSong = pool[Math.floor(Math.random() * pool.length)];
    const others = songs.filter(s => s !== answerSong).sort(() => Math.random() - 0.5).slice(0, 3);
    const box = $('#choices'); box.textContent = ''; $('#introMsg').textContent = '';
    for (const s of [answerSong, ...others].sort(() => Math.random() - 0.5)) {
      const b = el('button', s.title); box.append(b);
      b.onclick = () => {
        clearTimeout(introTimer); if (intro && intro.pauseVideo) intro.pauseVideo(); $('#introVideo').style.visibility = 'visible';
        $('#introMsg').textContent = s === answerSong ? '猜對了！' : '是「' + answerSong.title + '」';
        box.textContent = '';
        if (answerSong.lines.length) { const go = el('button', '接著唱這首', 'main'); go.onclick = () => { stopIntro(); $('#intro').hidden = true; open(answerSong) }; box.append(go) }
        const again = el('button', '下一題'); again.onclick = newIntro; box.append(again);
      };
    }
    const id = introRun, host = el('div'); $('#introVideo').append(host);
    try { await ytReady() } catch (e) { $('#introMsg').textContent = 'YouTube 播放器載入失敗。'; return }
    if (id !== introRun) return;
    intro = new YT.Player(host, { width: '100%', height: '100%', videoId: answerSong.yt, playerVars: { playsinline: 1, rel: 0, controls: 0 },
      events: { onStateChange: e => { if (e.data === 1 && $('#introVideo').style.visibility === 'hidden') { clearTimeout(introTimer); introTimer = setTimeout(() => intro && intro.pauseVideo(), 5000) } }, onError: () => { $('#introMsg').textContent = '這支影片不能嵌入，換下一題。'; setTimeout(newIntro, 1200) } } });
  }
  $('#guess').onclick = () => {
    if (songs.length < 2 || !songs.some(s => s.yt)) { $('#note').textContent = '前奏猜歌要至少兩首歌，其中要有 YouTube 連結。'; return }
    $('#home').hidden = true; $('#intro').hidden = false; newIntro();
  };
  $('#replay').onclick = () => { if (intro && intro.seekTo) { intro.seekTo(0, true); intro.playVideo() } };
  $('#introBack').onclick = () => { stopIntro(); $('#intro').hidden = true; $('#home').hidden = false };

  // ---------- 播放 ----------
  const synced = () => song.lines[0].t != null;
  const now = () => (player && player.getCurrentTime ? player.getCurrentTime() : clock == null ? base : base + (performance.now() - clock) / 1000) + offset;
  function play() { if (player && player.playVideo) player.playVideo(); else if (clock == null) clock = performance.now() }
  function pause() { if (player && player.pauseVideo) player.pauseVideo(); else if (clock != null) { base += (performance.now() - clock) / 1000; clock = null } }
  function ytReady() {
    if (window.YT && YT.Player) return Promise.resolve();
    return new Promise((res, rej) => { window.onYouTubeIframeAPIReady = res; const s = el('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { s.remove(); rej() }; document.head.append(s) });
  }
  function stop() { run++; clearInterval(timer); if (player && player.destroy) player.destroy(); player = null; $('#video').textContent = '' }
  async function open(s) {
    stop(); song = s; offset = 0; mode = null; targets = new Set(); blanks = new Map();
    $('#home').hidden = true; $('#play').hidden = false; $('#name').textContent = s.title;
    $('#msg').textContent = synced() ? '' : '這首沒有時間標記：影片自己播，歌詞按「下一句」前進。';
    $('#start').hidden = false; $('#ans').hidden = $('#next').hidden = $('#mic').hidden = $('#tune').hidden = true;
    $('#earlier').hidden = $('#later').hidden = !synced();
    draw(-1); board();
    $('#quiz').textContent = $('#players').value === '2' ? '雙人對唱' : '闖關';
    $('#video').hidden = !s.yt;
    if (!s.yt) return;
    const id = run, host = el('div'); $('#video').append(host);
    try { await ytReady() } catch (e) { $('#msg').textContent = 'YouTube 播放器載入失敗，先只用歌詞玩。'; return }
    if (id !== run) return;
    player = new YT.Player(host, { videoId: s.yt, playerVars: { playsinline: 1, rel: 0 }, events: { onError: () => { $('#msg').textContent = '這支影片不能嵌入播放，回首頁按「連結」換一支。' } } });
  }
  $('#back').onclick = () => { stop(); $('#play').hidden = true; $('#home').hidden = false; renderSongs() };
  $('#earlier').onclick = () => { offset += 0.5; $('#msg').textContent = '歌詞提早 ' + offset + ' 秒' };
  $('#later').onclick = () => { offset -= 0.5; $('#msg').textContent = '歌詞提早 ' + offset + ' 秒' };

  function draw(at) {
    const ol = $('#lyrics'); ol.textContent = '';
    song.lines.forEach((l, i) => {
      const b = blanks.get(i) || (blanks.get(i - 1)?.span === 2 ? { shown: '？？？？？' } : null);
      ol.append(el('li', b ? b.shown : l.text, (i === at ? 'now ' : '') + (b ? 'hide' : '')));
    });
    const li = ol.children[Math.max(at, 0)]; if (li) ol.scrollTop = li.offsetTop - ol.clientHeight / 2;
  }
  function start(m) {
    mode = m; cur = -1; total = 0; asking = false; base = 0; clock = null;
    players = m === 'quiz' ? +$('#players').value : 1; level = $('#level').value; scores = [0, 0]; turn = 0;
    const picks = m === 'quiz' ? NL.pickTargets(song.lines, players === 2 ? 6 : 5) : m === 'practice' ? NL.practiceTargets(song.lines, LS.get('nl.miss', {})[song.id], 5) : [];
    played = picks.length; targets = new Set(picks); blanks = new Map(picks.map(i => [i, NL.blank(song.lines, i, level)]));
    if (m === 'quiz' && !targets.size) { $('#msg').textContent = '歌詞太短，出不了題。'; mode = null; return }
    if (m === 'practice' && !targets.size) { $('#msg').textContent = '這首還沒有唱錯的句子，先玩一次接唱挑戰。'; mode = null; return }
    $('#start').hidden = true; $('#msg').textContent = ''; $('#board').textContent = '';
    if (player && player.seekTo) player.seekTo(0, true);
    play(); draw(-1);
    clearInterval(timer);
    if (synced()) timer = setInterval(tick, 100); else { $('#next').hidden = false; step() }
  }
  $('#quiz').onclick = () => { if ($('#players').value === '2') return start('quiz'); const s = song; stop(); $('#play').hidden = true; startLadder([s]) };
  $('#follow').onclick = () => start('follow');
  function tick() {
    if (asking) return;
    const t = now(), n = song.lines[cur + 1];
    if (n && t >= n.t) return step();
    if (!n && t >= song.lines[cur].t + 4) finish();
  }
  function step() {
    if (cur + 1 >= song.lines.length) return finish();
    cur++; draw(cur);
    if (targets.has(cur)) ask();
  }
  $('#next').onclick = step;
  function ask() {
    asking = true; pause(); $('#next').hidden = true; $('#ans').hidden = false; $('#mic').hidden = !SR; $('#tune').hidden = !navigator.mediaDevices;
    $('#answer').value = ''; $('#answer').focus();
    $('#msg').textContent = (players === 2 ? '換玩家 ' + (turn + 1) + '：' : '') + (level === 'easy' ? '填空格裡的字！' : level === 'hard' ? '接下面兩句！' : '接下一句！');
  }
  $('#ans').onsubmit = e => {
    e.preventDefault(); if (!asking) return;
    const b = blanks.get(cur), said = $('#answer').value;
    const pts = level === 'easy' ? (NL.norm(said).includes(NL.norm(b.answer)) && NL.norm(said).length <= NL.norm(song.lines[cur].text).length ? 100 : 0) : NL.score(NL.similar(said, b.answer));
    total += pts; scores[turn] += pts; if (players === 2) turn = 1 - turn;
    const all = LS.get('nl.miss', {}), miss = all[song.id] || {};
    if (pts === 100) delete miss[cur]; else miss[cur] = (miss[cur] || 0) + 1;
    all[song.id] = miss; LS.set('nl.miss', all);
    targets.delete(cur); blanks.delete(cur); asking = false; draw(cur);
    $('#msg').textContent = (pts === 100 ? '完全正確 +100' : (pts ? '差一點 +' + pts : '沒接到') + '，答案：' + b.answer);
    $('#ans').hidden = $('#mic').hidden = $('#tune').hidden = true; if (!synced()) $('#next').hidden = false;
    if (b.span === 2) { cur++; draw(cur) }
    play();
  };
  // 音準：麥克風收 4 秒，只算穩定度（沒有原唱旋律可比）。聲音不上傳。
  async function tune(btn, msg) {
    let stream, ctx;
    btn.disabled = true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      ctx = new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume();
      const an = ctx.createAnalyser(); an.fftSize = 2048; ctx.createMediaStreamSource(stream).connect(an);
      const buf = new Float32Array(an.fftSize), hz = []; msg.textContent = '唱！';
      for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 100)); an.getFloatTimeDomainData(buf); hz.push(NL.pitch(buf, ctx.sampleRate)) }
      const v = NL.steadiness(hz); msg.textContent = v == null ? '聲音太小，再唱一次。' : '音準穩定度 ' + v + ' 分';
    } catch (e) { msg.textContent = '沒辦法用麥克風。' }
    if (stream) stream.getTracks().forEach(t => t.stop());
    if (ctx) ctx.close();
    btn.disabled = false;
  }
  $('#tune').onclick = () => tune($('#tune'), $('#msg'));
  // 語音作答（瀏覽器內建辨識，聲音會交給瀏覽器廠商處理）
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function sing(input, msg) {
    const r = new SR(); r.lang = 'zh-TW';
    r.onresult = e => { input.value = e.results[0][0].transcript };
    r.onerror = () => { msg.textContent = '聽不到，改用打字。' };
    r.start(); msg.textContent = '請唱…';
  }
  $('#mic').onclick = () => sing($('#answer'), $('#msg'));
  function finish() {
    clearInterval(timer); pause(); asking = false;
    $('#next').hidden = $('#ans').hidden = $('#mic').hidden = $('#tune').hidden = true; $('#start').hidden = false;
    if (mode === 'practice') { $('#msg').textContent = '練完了！答對 ' + Math.round(total / 100) + ' 句'; return }
    if (mode !== 'quiz') { $('#msg').textContent = '唱完了！'; return }
    const asked = scores[0] + scores[1];
    if (players === 2) { $('#msg').textContent = '玩家 1：' + scores[0] + ' 分／玩家 2：' + scores[1] + ' 分。' + (scores[0] === scores[1] ? '平手！' : '玩家 ' + (scores[0] > scores[1] ? 1 : 2) + ' 贏！'); return }
    if (asked >= NL.PASS * 100 * played) { const p = LS.get('nl.pass', {}); p[song.id] = 1; LS.set('nl.pass', p) }
    const all = LS.get('nl.board', {});
    const key = song.id + '.' + level;
    all[key] = [...(all[key] || []), { n: nick() || '玩家', s: total }].sort((a, b) => b.s - a.s).slice(0, 5);
    LS.set('nl.board', all); $('#msg').textContent = '得分 ' + total; board();
  }
  function board() {
    const box = $('#board'), list = LS.get('nl.board', {})[song.id + '.' + $('#level').value] || []; box.textContent = '';
    if (!list.length) return;
    const ol = el('ol'); for (const r of list) ol.append(el('li', r.n + '　' + r.s + ' 分'));
    box.append(el('h2', '本機排行榜'), ol);
  }
  // ---------- 10 關闖關 ----------
  let L = null, lPlayer = null, lTimer, lRun = 0;
  const money = n => n.toLocaleString();
  function lStop() { lRun++; clearInterval(lTimer); if (lPlayer && lPlayer.destroy) lPlayer.destroy(); lPlayer = null; $('#lVideo').textContent = '' }
  function lControls(asking) {
    $('#lAns').hidden = !asking; $('#lMic').hidden = !asking || !SR; $('#lTune').hidden = !asking || !navigator.mediaDevices;
    $('#hHint').disabled = !asking || L.used.hint; $('#hThree').disabled = !asking || L.used.three; $('#hReplay').disabled = !asking || L.used.replay;
    if (!asking) $('#opts').textContent = '';
  }
  function header() {
    $('#lStage').textContent = '第 ' + (L.n + 1) + '／10 關'; $('#lPrize').textContent = money(NL.PRIZES[L.n]); $('#lHave').textContent = '保底 ' + money(NL.safePrize(L.n));
    const box = $('#rungs'); box.textContent = '';
    NL.PRIZES.forEach((p, i) => box.append(el('i', null, i < L.n ? 'done' : i === L.n ? 'on' : NL.SAFE.includes(i) ? 'safe' : '')));
  }
  function startLadder(pool) {
    pool = pool.filter(s => NL.pickLine(s.lines, new Set()) >= 0);
    if (!pool.length) { $('#note').textContent = '歌詞太短，出不了題。'; return }
    L = { pool, n: 0, used: {}, seen: new Map(), level: $('#level').value };
    $('#home').hidden = true; $('#ladder').hidden = false; chooseDisc();
  }
  function chooseDisc() {
    lStop(); header(); lControls(false);
    $('#lVideo').hidden = $('#screen').hidden = $('#lGo').hidden = true; $('#lBoard').textContent = '';
    $('#lMsg').textContent = '選一張唱片';
    const box = $('#discs'); box.textContent = '';
    [...L.pool].sort(() => Math.random() - 0.5).slice(0, 3).forEach(s => {
      const b = el('button'); b.append(el('span'), el('b', s.title.replace(/^示範：/, '')), el('small', s.artist || ''));
      b.onclick = () => question(s); box.append(b);
    });
  }
  async function question(s) {
    const used = L.seen.get(s.id) || new Set(), i = NL.pickLine(s.lines, used); used.add(i); L.seen.set(s.id, used);
    L.song = s; L.i = i; L.blank = NL.blank(s.lines, i, L.level); L.asking = false;
    $('#discs').textContent = ''; $('#screen').hidden = false; $('#prev').textContent = ''; $('#curline').textContent = '♪'; $('#lMsg').textContent = '仔細聽…';
    $('#lVideo').hidden = !s.yt; $('#lVideo').style.visibility = 'visible';
    if (s.yt) {
      const id = lRun, host = el('div'); $('#lVideo').append(host);
      try { await ytReady() } catch (e) { $('#lVideo').hidden = true }
      if (id !== lRun) return;
      if (window.YT && YT.Player) {
        await new Promise(res => { lPlayer = new YT.Player(host, { videoId: s.yt, playerVars: { playsinline: 1, rel: 0 }, events: { onReady: res, onError: () => { $('#lVideo').hidden = true; if (lPlayer.destroy) lPlayer.destroy(); lPlayer = null; res() } } }) });
        if (id !== lRun) return;
      }
    }
    listen();
  }
  // 從前三句播起，播到題目那句停住
  function listen() {
    const s = L.song, i = L.i, from = Math.max(0, i - 3);
    clearInterval(lTimer); $('#lVideo').style.visibility = 'visible';
    if (s.lines[0].t == null) return askQ();
    const t0 = Math.max(0, s.lines[from].t - 1), began = performance.now();
    if (lPlayer && lPlayer.seekTo) { lPlayer.seekTo(t0, true); lPlayer.playVideo() }
    lTimer = setInterval(() => {
      const t = lPlayer && lPlayer.getCurrentTime ? lPlayer.getCurrentTime() : t0 + (performance.now() - began) / 1000;
      if (t >= s.lines[i].t) return askQ();
      let c = -1; while (c + 1 < i && s.lines[c + 1].t <= t) c++;
      $('#prev').textContent = c > 0 ? s.lines[c - 1].text : ''; $('#curline').textContent = c >= 0 ? s.lines[c].text : '♪';
    }, 100);
  }
  function askQ() {
    clearInterval(lTimer); if (lPlayer && lPlayer.pauseVideo) lPlayer.pauseVideo();
    $('#lVideo').style.visibility = 'hidden'; // 作答時不露出畫面裡的字幕
    $('#prev').textContent = L.song.lines[L.i - 1].text; $('#curline').textContent = L.blank.shown;
    const again = L.asking; L.asking = true; lControls(true);
    if (!again) { $('#lInput').value = ''; $('#lMsg').textContent = L.level === 'easy' ? '填空格裡的字！' : L.level === 'hard' ? '接下面兩句！' : '接下一句！' }
  }
  function judge(said) {
    if (!L || !L.asking) return;
    const b = L.blank, line = L.song.lines[L.i].text;
    const ok = L.level === 'easy' ? NL.norm(said).includes(NL.norm(b.answer)) && NL.norm(said).length <= NL.norm(line).length : NL.similar(said, b.answer) >= NL.CLEAR;
    L.asking = false; clearInterval(lTimer); lControls(false);
    const all = LS.get('nl.miss', {}), miss = all[L.song.id] || {};
    if (ok) delete miss[L.i]; else miss[L.i] = (miss[L.i] || 0) + 1;
    all[L.song.id] = miss; LS.set('nl.miss', all);
    $('#curline').textContent = b.answer;
    if (ok) { const p = LS.get('nl.pass', {}); p[L.song.id] = 1; LS.set('nl.pass', p); L.n++ }
    if (ok && L.n < 10) {
      $('#lMsg').textContent = '答對！拿下 ' + money(NL.PRIZES[L.n - 1]);
      $('#lGo').textContent = '下一關 ▶'; $('#lGo').onclick = chooseDisc;
    } else {
      const won = ok ? NL.PRIZES[9] : NL.safePrize(L.n);
      $('#lMsg').textContent = ok ? '100 萬大歌星！' : '答錯了，帶走 ' + money(won);
      const key = 'ladder.' + L.level, all2 = LS.get('nl.board', {});
      all2[key] = [...(all2[key] || []), { n: nick() || '玩家', s: won }].sort((a, c) => c.s - a.s).slice(0, 5); LS.set('nl.board', all2);
      const ol = el('ol'); for (const r of all2[key]) ol.append(el('li', r.n + '　' + money(r.s)));
      $('#lBoard').append(el('h2', '本機排行榜'), ol);
      $('#lGo').textContent = '再挑戰一次'; $('#lGo').onclick = () => startLadder(L.pool);
    }
    $('#lGo').hidden = false;
  }
  $('#ladderStart').onclick = () => startLadder([...songs.filter(s => s.lines.length), ...(songs.some(s => s.lines.length) ? [] : NL.DEMOS)]);
  $('#lAns').onsubmit = e => { e.preventDefault(); if ($('#lInput').value.trim()) judge($('#lInput').value) };
  $('#lQuit').onclick = () => { lStop(); L = null; $('#ladder').hidden = true; $('#home').hidden = false; renderSongs() };
  $('#hHint').onclick = () => { L.used.hint = true; $('#hHint').disabled = true; $('#lMsg').textContent = '開頭是「' + [...L.blank.answer].slice(0, L.level === 'easy' ? 1 : 2).join('') + '…」' };
  $('#hThree').onclick = () => {
    L.used.three = true; $('#hThree').disabled = true;
    const others = [...L.pool, ...NL.DEMOS].flatMap(s => s.lines.map((l, i) => NL.blank(s.lines, i, L.level).answer));
    const box = $('#opts'); box.textContent = '';
    for (const t of NL.choices(L.blank.answer, others)) { const b = el('button', t); b.onclick = () => judge(t); box.append(b) }
  };
  $('#hReplay').onclick = () => { L.used.replay = true; lControls(false); $('#lMsg').textContent = '再聽一次…'; listen() };
  $('#lMic').onclick = () => sing($('#lInput'), $('#lMsg'));
  $('#lTune').onclick = () => tune($('#lTune'), $('#lMsg'));
  renderSongs();
})();
