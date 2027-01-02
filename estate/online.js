/* 寶島地產王：連線（Supabase Realtime broadcast＋presence，頻道 es:<房號>，不用資料表）。
 * 房主跑唯一一份規則（core.js），每一步廣播整份狀態＋事件；客人只畫畫面、把答案傳給房主。
 * 前半段是不碰畫面的房間規則（node 可測），後半段是房間畫面與連線。畫面端的接口在 app.js 的 ESApp。 */
(function (root) {
  'use strict';
  const SEATS = 8, ASK_LIMIT = 90e3, PRE_LIMIT = 34e3, GRACE = 6e3, HOST_WAIT = 180e3, HOLD_WAIT = 30 * 60e3, KEEP = 12 * 3600e3, CPU = ['胖老闆', '旺伯', '珍珠妹', '胖老闆', '阿嬤', '里長伯', '夜市哥', '麵攤嫂'], CPU_STYLE = ['card', 'land', 'safe', 'card', 'safe', 'land', 'card', 'safe'];

  // 房間名單（真人，第 0 個是房主）→ 四個座位；空位給電腦。暱稱最多 6 個字、重複的加編號
  function seats(list) {
    const used = new Set();
    return Array.from({ length: SEATS }, (_, i) => {
      const p = list[i], base = p ? Array.from(String(p.nick || '').trim() || '玩家').slice(0, 6).join('') : CPU[i];
      let n = base, k = 2; while (used.has(n)) n = base + k++; used.add(n);
      return { n, ai: p ? null : CPU_STYLE[i] };
    });
  }
  // 房主收到客人的答案：要輪到他、而且是回答「現在這一題」（qn）才算
  function accept(E, s, seat, qn, m) {
    if (s.over || s.hold || !s.q || E.actor(s) !== seat || s.pl[seat].ai || m.qn !== qn) return false;
    E.answer(s, m.a); return true;
  }
  // 上一場的紀錄還能不能回去（關掉 app 再開用）
  const usable = (r, now) => !!(r && r.code && r.me && now - r.at < KEEP && (!r.host || r.s || r.lobby));
  const note = (s, t) => { s.log.push(t); s.ev.push({ k: 'msg', t }) };
  // 有人離開：電腦接手。回來了再還給他
  function takeover(s, seat) { const P = s.pl[seat]; if (!P || P.ai) return false; P.ai = CPU_STYLE[seat]; note(s, `${P.n}離開了，電腦接手`); return true }
  function giveBack(s, seat) { const P = s.pl[seat]; if (!P || !P.ai) return false; P.ai = null; note(s, `${P.n}回來了`); return true }
  // 想太久：這一題電腦代答，之後還是他自己玩
  function auto(E, s) { if (s.over || !s.q) return false; const P = s.pl[E.actor(s)]; if (P.ai) return false; if (s.q.k === 'pre' || s.q.k === 'reply') { E.answer(s, null); return true } P.ai = 'safe'; E.ai(s); P.ai = null; return true }
  // 傳給客人的狀態：亂數不給（免得能先算骰子）、訊息只留最後幾則
  const pack = s => Object.assign({}, s, { ev: [], rs: 0, log: s.log.slice(-4) });

  const N = root.ESOnline = { SEATS, ASK_LIMIT, usable, seats, accept, takeover, giveBack, auto, pack };
  if (!root.document) return;

  // ===== 以下是瀏覽器 ===== //
  const $ = q => document.querySelector(q), E = root.ES;
  const SB_URL = 'https://gerqdagicybtyilihvvm.supabase.co', SB_KEY = 'sb_publishable_bPvbJFXUM_Ax2iPLeTS5zw_foV60x5y', CH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v) } catch (e) { return null } };
  let me; try { me = sessionStorage.getItem('es.netid') } catch (e) { }
  if (!me) { me = Math.random().toString(36).slice(2, 10); try { sessionStorage.setItem('es.netid', me) } catch (e) { } }

  let sb = null, ch = null, code = null, host = false, list = [], hostId = null, map = 'tw', rounds = 0, want = 4, opt = { money: 1, cards: 2, infl: 4 }, playing = false, timer = 0, helloAt = 0;
  // 房主用
  let seq = 0, qn = 0, lastQ = null, asked = 0, gid = 0, away = {};
  // 客人用
  let queue = [], gotN = 0, sent = null, hostGone = 0, next = null;

  const back = document.createElement('button'); back.id = 'rejoin'; back.className = 'btn main'; back.hidden = true; $('#netbtn').after(back);
  const app = () => root.ESApp, S = () => app().A.S, live = () => playing && S() && S().pl && S().online;
  const send = m => { if (ch) { m.from = me; ch.send({ type: 'broadcast', event: 'm', payload: m }).catch(() => { }) } };
  const nick = () => (store('pg.nick') || '').trim();

  // ---------- 回到上一場 ----------
  const KEY = 'es.room';
  const saved = () => { try { const r = JSON.parse(store(KEY)); return usable(r, Date.now()) ? r : null } catch (e) { return null } };
  const forget = () => { try { localStorage.removeItem(KEY) } catch (e) { } };
  // 伺服器備份（_dev/supabase/es_rooms.sql）：房主手機的紀錄沒了，用房號＋房主暱稱取回。失敗就算了，不影響遊戲
  const rpc = (fn, body) => fetch(SB_URL + '/rest/v1/rpc/es_room_' + fn, { method: 'POST', keepalive: true, headers: { apikey: SB_KEY, authorization: 'Bearer ' + SB_KEY, 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.ok ? r.text() : '').then(t => t ? JSON.parse(t) : null).catch(() => null);
  let upAt = 0, upData = '';
  function backup(data, now) {
    if (data === upData || !now && Date.now() - upAt < 10e3) return; upAt = Date.now(); upData = data;
    rpc('save', { p_code: code, p_nick: list[0].nick, p_data: data });
  }
  const unbackup = () => { if (host && code && list[0]) { upData = ''; rpc('del', { p_code: code, p_nick: list[0].nick }) } };
  // 房主存整局（含亂數）；客人只要房號和身分
  // 還在房間等人也要記：房主切去傳邀請時最容易被系統關掉
  function remember(s, now) {
    if (!code) return; if (s && s.over) { unbackup(); return forget() }
    if (!playing) return store(KEY, JSON.stringify({ code, me, host, lobby: true, at: Date.now(), map, rounds, want, opt }));
    if (!host) return store(KEY, JSON.stringify({ code, me, at: Date.now() }));
    const r = { code, me, host: true, list, map, rounds, want, seq, qn, gid, s: E.save(s) };
    store(KEY, JSON.stringify({ ...r, at: Date.now() })); backup(JSON.stringify(r), now);
  }

  // ---------- 房間畫面 ----------
  const box = document.createElement('div'); box.id = 'net'; box.className = 'scr'; box.hidden = true;
  box.innerHTML = `<div class="in"><h2>找朋友一起玩</h2>
    <div id="nJoin" class="in"><input id="nNick" maxlength="12" placeholder="你的暱稱" aria-label="你的暱稱">
      <button class="btn main" id="nMake">開房間</button>
      <input id="nCode" maxlength="4" placeholder="4 碼房號" aria-label="房號" autocapitalize="characters" autocomplete="off">
      <button class="btn" id="nGo">加入房間</button></div>
    <div id="nRoom" class="in" hidden><div class="code">房號 <b id="nShow"></b></div>
      <div id="nList" class="rule"></div>
      <select id="nMap" aria-label="地圖"></select>
      <select id="nCpu" aria-label="人數"><option value="4">共 4 人（空位電腦補）</option><option value="5">共 5 人（空位電腦補）</option><option value="6">共 6 人（空位電腦補）</option><option value="7">共 7 人（空位電腦補）</option><option value="8">共 8 人（空位電腦補）</option><option value="3">共 3 人（空位電腦補）</option><option value="2">共 2 人（空位電腦補）</option><option value="0">不要電腦</option></select>
      <select id="nMoney" aria-label="起始資金"><option value="1">起始資金：普通</option><option value="2">起始資金：富裕 ×2</option><option value="0.5">起始資金：窮苦 ×½</option></select>
      <select id="nCards" aria-label="開局卡片"><option value="2">開局卡片：2 張</option><option value="4">開局卡片：4 張</option><option value="0">開局卡片：沒有</option></select>
      <select id="nInfl" aria-label="物價"><option value="4">物價：普通</option><option value="2">物價：飛漲</option><option value="0">物價：不漲</option></select>
      <button class="btn main" id="nStart">開始</button>
      <button class="btn" id="nShare">傳邀請給朋友</button><button class="btn" id="nCopy">複製邀請訊息</button></div>
    <p id="nHint"></p>
    <button class="btn main" id="nHost" hidden></button>
    <button class="btn" id="nBack">← 返回</button></div>`;
  document.body.append(box);
  for (const id in E.MAPS || {}) box.querySelector('#nMap').add(new Option('地圖：' + E.MAPS[id].n, id));
  const css = document.createElement('style');
  css.textContent = '#net select{width:100%;min-height:48px;padding:8px;border:3px solid var(--ink);background:var(--paper);color:var(--ink);font:inherit;font-size:18px;text-align:center;text-align-last:center}#net input{width:100%;min-height:48px;padding:8px;border:3px solid var(--ink);background:#fff;color:var(--ink);font:inherit;font-size:18px;text-align:center;user-select:text;-webkit-user-select:text}#net .code b{font-size:38px;letter-spacing:6px;color:var(--acc);user-select:text;-webkit-user-select:text}#net .pair{display:flex;gap:8px}#net .pair .on{background:var(--acc)}#net .btn:disabled{opacity:.5}#net{background:rgba(30,20,10,.85)}';
  document.head.append(css);
  const hint = t => { $('#nHint').textContent = t };
  function screen() {
    for (const k of ['title', 'over', 'pz']) $('#' + k).hidden = true;
    box.hidden = false; $('#nJoin').hidden = !!code; $('#nRoom').hidden = !code; if (code) roomDraw();
  }
  const OPT_IDS = [['money', '#nMoney'], ['cards', '#nCards'], ['infl', '#nInfl']];
  function roomDraw() {
    $('#nShow').textContent = code;
    const el = $('#nList'); el.textContent = '';
    $('#nCpu').value = want; for (const [k, id] of OPT_IDS) { $(id).value = String(opt[k]); $(id).disabled = !host } const total = Math.max(list.length, want); $('#nCpu').disabled = !host;
    for (let i = 0; i < total; i++) { const p = list[i], d = document.createElement('div'); d.textContent = `${i + 1}. ` + (p ? p.nick + (p.id === me ? '（你）' : '') + (i === 0 ? '・房主' : '') : `電腦 ${CPU[i]}`); el.append(d) }
    if (host) hint(list.length < 2 ? '等朋友加入…（至少 2 個人）' : '人到齊就按開始');
  }
  // 回到房間畫面（這局的地圖收掉，背景換回示範地圖）
  function lobby() { playing = false; const A = app().A; A.menu(); A.S = null; screen(); if (!host && code) hint('等房主按開始…') }

  // ---------- 連線 ----------
  const lib = () => root.supabase ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js'; s.onload = ok; s.onerror = no; document.head.append(s) });
  async function join(c, asHost) {
    quit(); code = c; host = asHost; hostId = asHost ? me : null; list = asHost ? [{ id: me, nick: nick() || '房主' }] : [];
    screen(); hint('連線中…');
    try { await lib() } catch (e) { if (code === c) { quit(); screen(); hint('連不上，檢查網路後再試') } return }
    if (code !== c) return;
    sb = sb || root.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: false }, realtime: { params: { eventsPerSecond: 40 } } });
    const mine = ch = sb.channel('es:' + c, { config: { broadcast: { self: false, ack: false }, presence: { key: me } } });
    mine.on('broadcast', { event: 'm' }, ({ payload }) => { if (ch === mine) recv(payload) });
    mine.on('presence', { event: 'sync' }, () => { if (ch === mine) presence() });
    mine.subscribe(st => {
      if (ch !== mine || st !== 'SUBSCRIBED') return;
      mine.track({ id: me });
      if (host) { roster(); roomDraw(); remember() } else { helloAt = Date.now(); send({ k: 'hello', nick: nick() || '玩家' }) }
    });
    timer = setInterval(beat, 2000);
  }
  function quit(keep) {   // keep：房主只是先離開，之後要回來，不叫大家散場
    if (ch) { if (host && !keep) send({ k: 'bye' }); const c = ch; ch = null; setTimeout(() => sb.removeChannel(c), 300) }
    clearInterval(timer); code = null; host = false; list = []; playing = false; queue = []; sent = null; next = null; away = {}; hostGone = 0; gotN = 0; gid = 0; lastQ = null;
    box.hidden = true; $('#nHost').hidden = true; helloAt = 0;
  }
  function roster() { send({ k: 'room', list, map, rounds, want, opt }) }
  function presence() {
    if (!ch) return; const ids = Object.keys(ch.presenceState()), now = Date.now();
    if (host) {
      if (!playing) { const n = list.length; list = list.filter(p => p.id === me || ids.includes(p.id)); if (list.length !== n) { roster(); if (!box.hidden) roomDraw() } }
      else list.forEach((p, i) => { if (!i) return; if (!ids.includes(p.id)) { away[i] = away[i] || now; return } delete away[i]; if (live() && giveBack(S(), i)) app().fx() });
    } else if (hostId) { if (ids.includes(hostId)) hostGone = 0; else hostGone = hostGone || now }
  }
  // 每 2 秒：房主補送最新狀態（漏接、重新整理都救得回）、處理離開和想太久；客人重送還沒被收到的答案
  const WAITING = '房主斷線了，等他回來（最多 3 分鐘）';
  function beat() {
    const now = Date.now();
    if (host) {
      if (!playing) return remember();
      if (!live()) return; const s = S();
      remember(s);
      for (const i in away) if (now - away[i] > GRACE && takeover(s, +i)) app().fx();
      const w = E.actor(s);   // 房主自己（0）有畫面倒數，不代答
      if (!s.over && !s.hold && s.q && w && !s.pl[w].ai && now - asked > (s.q.k === 'pre' || s.q.k === 'reply' ? PRE_LIMIT : ASK_LIMIT) && auto(E, s)) app().fx();
      send({ k: 's', gid, n: seq, qn, s: pack(s), ev: [] });
    } else {
      if (hostGone && now - hostGone > (live() && S().hold ? HOLD_WAIT : HOST_WAIT)) return ended('房主離線太久。房主回來後可以按「回到上一場」', true);
      if (hostGone && now - hostGone > GRACE && live() && !S().log.includes(WAITING)) S().log.push(WAITING);
      if (!hostId && helloAt && now - helloAt > 5000) { hint('找不到房主'); const b = $('#nHost'); b.hidden = false; b.textContent = `我是房主，用房號 ${code} 重開` }
      if (!hostId) send({ k: 'hello', nick: nick() || '玩家' });
      if (hostId && !playing && !list.some(p => p.id === me)) send({ k: 'hello', nick: nick() || '玩家' });
      if (sent && sent.qn === qn) send(sent);
    }
  }
  function ended(t, keep) { const A = app().A; if (!keep) forget(); quit(); A.menu(); A.S = null; screen(); hint(t) }
  function recv(m) {
    if (!m || m.from === me) return;
    if (host) {
      const i = list.findIndex(p => p.id === m.from);
      if (m.k === 'hello') {
        if (i < 0) {
          if (playing || list.length >= SEATS) return send({ k: 'full', to: m.from, busy: playing });
          list.push({ id: m.from, nick: String(m.nick || '玩家').slice(0, 12) });
        } else if (playing && live()) { delete away[i]; giveBack(S(), i); app().fx(); return }
        roster(); if (!box.hidden) roomDraw();
      } else if (m.k === 'hold' && i > 0 && live()) { setHold(m.on ? list[i].nick : '') }
      else if (m.k === 'a' && i > 0 && live() && accept(E, S(), i, qn, m)) { lastQ = null; app().fx() }
      else if (m.k === 'leave' && i > 0) { if (!playing) { list.splice(i, 1); roster(); if (!box.hidden) roomDraw() } else away[i] = 1 }
      return;
    }
    if (m.k === 'full') { if (m.to === me) ended(m.busy ? '這間正在對戰中' : '房間滿了（最多 8 人）'); return }
    if (m.k === 'room') { hostId = m.from; hostGone = 0; $('#nHost').hidden = true; remember(); list = m.list; map = m.map; rounds = m.rounds; if (m.want != null) want = m.want; if (m.opt) opt = m.opt; if (!box.hidden) { roomDraw(); hint(list.some(p => p.id === me) ? '等房主按開始…' : '') } if (!list.some(p => p.id === me)) send({ k: 'hello', nick: nick() || '玩家' }); return }
    if (m.k === 'bye') { if (m.from === hostId) ended('房主離開了，這局結束'); return }
    if (m.k === 's') {
      hostId = m.from;
      if (m.gid !== gid) { const seat = m.s.seatIds.indexOf(me); if (m.s.over) forget(); if (seat < 0 || m.s.over) return; gid = m.gid; N.seat = seat; gotN = m.n; qn = m.qn; sent = null; queue = []; next = m; playing = true; box.hidden = true; app().A.start({ net: 1 }) }
      else if (m.n > gotN) { gotN = m.n; queue.push(m) }
      remember(m.s);
    }
  }

  // ---------- 給 app.js 用 ----------
  N.seat = 0;
  N.guest = () => playing && !host;
  N.pending = () => !host && !!sent && sent.qn === qn;
  N.queued = () => queue.length;
  N.answer = a => { sent = { k: 'a', a, qn }; send(sent) };
  N.pull = () => { const m = queue.shift(); if (m) qn = m.qn; return m };
  // 房主每走一步就廣播（app.js 的 fx 呼叫）
  N.push = (s, ev) => {
    if (!host || !playing || !s.online) return;
    if (s.q !== lastQ) { lastQ = s.q; qn++; asked = Date.now() }
    send({ k: 's', gid, n: ++seq, qn, s: pack(s), ev });
    remember(s);
  };
  // A.start({net:1}) 之後：有要開的局就開，沒有（按了「再玩一次」）就回房間
  N.begin = () => {
    if (!next) { if (code) lobby(); else { app().A.menu(); app().A.S = null } return }
    const m = next; next = null;
    app().go(m.s);
    if (host) { app().fx() }
  };
  // 回選單＝離開房間
  N.menu = () => {   // 回主畫面不等於結束：紀錄留著，按「回到上一場」接回來
    if (!playing) return;
    if (host) { const s = S(); if (live() && !s.over) { setHold(list[0].nick); remember(s, true) } quit(true) } else { send({ k: 'leave' }); quit() }
  };
  // 暫停：誰按都算，大家一起停
  function setHold(name) { const s = S(); if (!live() || s.over) return; s.hold = name; lastQ = null; app().fx() }
  N.hold = on => { if (!playing) return; if (host) setHold(on ? list[0].nick : ''); else send({ k: 'hold', on }) };
  N.end = () => { unbackup(); forget(); quit(); app().A.menu(); app().A.S = null };
  N.titleSync = () => { const r = saved(); back.hidden = !r; if (!r) return;
    const A = root.ESApp, mins = Math.max(1, Math.round((Date.now() - r.at) / 60e3)), ago = mins < 60 ? `${mins} 分鐘前` : `${Math.round(mins / 60)} 小時前`;
    const info = r.s ? A.about(r.s) : r.lobby ? '房間還沒開始' : '加入朋友的房間';
    A.label(back, `回到上一場（房號 ${r.code}）`, `${info}・${ago}`) };
  async function rejoin() {
    const r = saved(); if (!r) return N.titleSync();
    me = r.me; try { sessionStorage.setItem('es.netid', me) } catch (e) { }
    if (r.host && r.lobby) { map = r.map; rounds = r.rounds; want = r.want; if (r.opt) opt = r.opt }
    await join(r.code, !!r.host); if (code !== r.code || r.lobby && r.host) return;   // 房間：還在的朋友收到名單會自己補報到
    if (!r.host) return hint('正在回到上一場…（房主要在線上）');
    let s; try { s = E.load(r.s) } catch (e) { forget(); quit(); screen(); return hint('上一場的資料壞了') }
    // 題號、序號往後跳，客人手上舊的答案不會被當成新的
    list = r.list; map = r.map; rounds = r.rounds; want = r.want; gid = r.gid; seq = r.seq + 1000; qn = r.qn + 1000; lastQ = null; N.seat = 0;
    next = { s }; playing = true; box.hidden = true; app().A.start({ net: 1 });
  }
  back.onclick = rejoin;

  function startGame() {
    const s = E.newGame({ seed: Math.random() * 1e9 | 0, rounds, map, seats: seats(list), foes: Math.max(list.length, want) - 1, ...opt });
    s.seatIds = list.map(p => p.id); N.seat = 0; gid = 1 + (Math.random() * 1e9 | 0); seq = 0; qn = 0; lastQ = null; away = {};
    next = { s }; playing = true; box.hidden = true; app().A.start({ net: 1 });
  }

  // ---------- 按鈕 ----------
  const named = () => { const v = $('#nNick').value.trim(); if (!v) { hint('先取個暱稱'); $('#nNick').focus(); return false } store('pg.nick', v); return true };
  const open = () => { $('#nNick').value = nick(); hint(''); screen() };
  $('#netbtn').onclick = open;
  $('#nMake').onclick = () => { if (named()) join(Array.from({ length: 4 }, () => CH[Math.random() * CH.length | 0]).join(''), true) };
  $('#nGo').onclick = () => { const c = $('#nCode').value.trim().toUpperCase(); if (!/^[A-Z0-9]{4}$/.test(c)) return hint('房號是 4 碼'); if (!named()) return; const r = saved(); if (r && r.host && r.code === c) return rejoin(); join(c, false) };
  $('#nHost').onclick = async () => {
    const c = code; if (!c) return; quit(); screen(); hint('重開中…');
    const data = await rpc('load', { p_code: c, p_nick: nick() || '房主' });
    if (code) return;   // 等的時間改去做別的了
    if (data) { store(KEY, JSON.stringify({ ...JSON.parse(data), at: Date.now() })); return rejoin() }
    setTimeout(() => join(c, true), 700);   // 沒有備份：舊頻道收掉再用同房號開新房
  };
  $('#nStart').onclick = () => { if (host && list.length >= 2) startGame() };
  $('#nCpu').onchange = e => { if (host) { want = +e.target.value; roster(); roomDraw() } };
  for (const [k, id] of OPT_IDS) $(id).onchange = e => { if (host) { opt = { ...opt, [k]: +e.target.value }; roster(); remember() } };
  $('#nMap').onchange = e => { if (host) { map = e.target.value; roster() } };
  $('#nBack').onclick = () => { if (code) { if (!host) send({ k: 'leave' }); unbackup(); forget(); quit(); N.titleSync(); screen(); hint('') } else { box.hidden = true; $('#title').hidden = false } };
  // 邀請訊息整段自己寫（分享時只傳 text，手機才不會自己拼標題和網址）
  const invite = () => `${nick() || '我'}邀你玩《寶島地產王》！\n買地蓋房收過路費，看誰先當首富。\n房號 ${code}，點這裡直接加入：\n${location.origin + location.pathname}?room=${code}&openExternalBrowser=1`;
  const copy = async t => { try { await navigator.clipboard.writeText(t); hint('已複製，貼到聊天室就能傳') } catch (e) { hint('複製不了，請朋友輸入房號 ' + code) } };
  $('#nCopy').onclick = () => copy(invite());
  $('#nShare').onclick = async () => {
    const text = invite();
    if (navigator.share) { try { await navigator.share({ text }) } catch (e) { if (e.name !== 'AbortError') copy(text) } return }
    copy(text);
  };
  // 連線中的暫停鈕＝大家一起暫停（畫面由 app.js 畫），不開單機那個暫停視窗
  document.addEventListener('click', e => { if (playing && e.target.closest && e.target.closest('#pause')) { e.stopImmediatePropagation(); e.preventDefault(); N.hold(!(S() && S().hold)) } }, true);
  // 鍵盤 P／Esc 開出的暫停視窗不讓規則停
  const run = () => { if (playing) app().A.paused = false };
  document.addEventListener('visibilitychange', run); addEventListener('keydown', run);
  $('#pause').addEventListener('click', run);
  addEventListener('pagehide', () => { if (code && !host) send({ k: 'leave' }) });
  // 切走的瞬間把最新進度送上去
  document.addEventListener('visibilitychange', () => { if (document.hidden && host && live()) remember(S(), true) });
  const q = new URLSearchParams(location.search).get('room');
  N.titleSync();
  const mine = saved();
  if (q && mine && mine.host && mine.code === q.toUpperCase()) addEventListener('load', () => { open(); rejoin() });
  else if (q && /^[A-Z0-9]{4}$/i.test(q) && !(mine && mine.code === q.toUpperCase())) { open(); $('#nCode').value = q.toUpperCase(); hint('填暱稱，按「加入房間」') }
})(typeof window === 'undefined' ? globalThis : window);
