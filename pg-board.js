/* Playground 全站共用排行榜（pg_scores）。遊戲用法：
 *   <script src="../pg-board.js" defer></script>
 *   結算時：PGBoard.submit('metro', 分數, 結算畫面裡某個元素[, 附加欄位])   → 在該元素後面插一塊「全球榜」：自動上傳＋看榜按鈕
 *   只想開榜：PGBoard.open('metro')
 * 雙榜（2026-12-14 定）：主榜＝自由／無盡模式，隨時能玩隨時能上；每日一題是支線小榜，代號＝遊戲代號＋'_d'（SQL 只准 [a-z0-9_]，不能用 -）。
 *   每日題結算：PGBoard.submitDaily('metro', 分數, 元素)（＝submit('metro_d', …)）；GAMES 那筆加 daily: { what: '今日一題…' }，
 *   pg_games 加一列 'metro_d'。有 daily 的遊戲，榜上方會多一排「主榜／今日題」分頁；沒 daily 的遊戲畫面完全不變。
 * 新遊戲：在下面 GAMES 加一筆，並在 _dev/supabase/pg_scores.sql 的 pg_games 加上下限（套 SQL 要先問使用者）。
 * 分享：submit／submitDaily 會自動在榜的下面放一顆「分享」（圖＋玩笑句＋帶分數的網址，見 pg-share.js）；朋友點開會看到「朋友 872 分，換你挑戰」，打完變「回敬朋友」；結算畫面已有自己的「分享」鈕就不重複放。
 *   沒用 submit 的遊戲（自己的榜）：PGBoard.shareRow('zombie', 分數, 某個元素)
 * 換一款玩：同一塊下面會放 3 款還沒玩過的封面＋「全部」；今日題多一句「明天有新的一題」；玩完 2 局（pg.plays）才出現「加到桌面」鈕。
 * 暱稱／裝置：localStorage pg.nick／pg.dev（全站共用）。名字一律用 textContent 顯示。 */
(function (root) {
  'use strict';
  const SB = 'https://gerqdagicybtyilihvvm.supabase.co/rest/v1/rpc/', SBK = 'sb_publishable_bPvbJFXUM_Ax2iPLeTS5zw_foV60x5y';
  const pts = s => s.toLocaleString() + ' 分';
  const GAMES = {
    pool: { n: '撞球間', f: s => s + ' 勝分', what: '打贏電腦累計的分數' },
    balloon: { n: '夜市射氣球', f: s => (s / 100).toFixed(1) + '%', what: '今日挑戰命中率' },
    unbox: { n: '拆快遞箱', f: pts, what: '今日包裹' },
    metro: { n: '捷運擠車廂', f: pts, what: '今日班車' },
    scrape: { n: '黏地板除膠', f: pts, what: '今日地板' },
    shrimp: { n: '剝蝦達人', f: pts, what: '今日這盤蝦' },
    scooter: { n: '騎車鑽車陣', f: pts, what: '今日挑戰' },
    shake: { n: '珍奶搖搖杯', f: pts, what: '今日訂單' },
    apple: { n: '一刀削蘋果', f: s => (s / 10) + ' 分', what: '今日水果' },
    trash: { n: '追垃圾車', f: pts, what: '今日挑戰' },
    wash: { n: '高壓洗騎樓', f: s => s ? '★'.repeat(Math.floor(s / 10000)) + ' ' + ((9999 - s % 10000) / 10).toFixed(1) + ' 秒' : '—', what: '今日騎樓（星數優先，再比秒數）' },
    film: { n: '貼膜師傅', f: pts, what: '今日手機' },
    ring: { n: '夜市套圈圈', f: pts, what: '今日攤位' },
    pancake: { n: '蔥抓餅快手', f: pts, what: '今日挑戰' },
    ear: { n: '掏耳朵小舖', f: pts, what: '今日客人' },
    mosquito: { n: '半夜打蚊子', f: pts, what: '今日這晚' },
    price: { n: '猜多少錢', f: pts, what: '今日 5 題（只算第一次）' },
    wire: { n: '解耳機線', f: s => s + ' 步', what: '今日的線（步數越少越好）' },
    joss: { n: '拜拜求籤', f: pts, what: '限時挑戰' },
    // 原本有自己榜的遊戲：畫面沿用各自的榜，靠下面 legacy() 轉接到 pg_scores
    pore: { n: '毛孔小診所', f: pts, what: '今日病人' }, bento: { n: '今日便當', f: pts, what: '今日便當' },
    goldfish: { n: '夜市撈撈樂', f: pts, what: '今日挑戰' }, boba: { n: '手搖大亨', f: s => '$' + s.toLocaleString(), what: '一季資產' },
    chunlian: { n: '春聯小舖', f: pts, what: '今日春聯' }, zombie: { n: '跳跳殭屍攻菜園', f: pts, what: '無盡模式' },
    golf: { n: '糖果高爾夫', f: s => Math.floor(s / 10000) + ' 桿 ' + (s % 10000) + ' 秒', what: '今日球洞' },
    claw: { n: '夾娃娃機台主', f: s => '$' + s.toLocaleString(), what: '總資產' }, dishes: { n: '洗碗槽大作戰', f: pts, what: '今日挑戰' },
    scratch: { n: '刮刮樂老闆', f: pts, what: '今日挑戰' }, onestroke: { n: '一筆畫台灣', f: s => (s / 1000).toFixed(1) + ' 秒', what: '今日一筆畫' },
    eggcake: { n: '跳房子雞蛋糕', f: pts, what: '今日挑戰' },
    breakfast: { n: '早餐店老闆娘', f: s => '$' + s.toLocaleString(), what: '今日客人' },
    zongzi: { n: '綁粽子', f: pts, what: '最佳一串' },
    ktv: { n: '節奏舞王', f: pts, what: '今日挑戰' },
    yuelao: { n: '拜拜求籤', f: s => s + ' 擲', what: '求籤：擲越少次越好' },
    stirfry: { n: '熱炒店喊菜', f: s => '$' + s.toLocaleString(), what: '今日這晚' },
    pachi: { n: '夜市彈珠台', f: pts, what: '三顆珠子最高分' },
    lineup: { n: '五大聯賽排陣容', f: s => s + ' 戰力', what: '8000 萬買 11 人，比戰力' },
    parking: { n: '騎樓停機車', f: s => s + ' 台', what: '限時連解',
      daily: { f: s => s + ' 步', what: '今日挑戰・步數越少越好' } },
    restock: { n: '便利商店補貨', f: pts, what: '今日這批貨' },
    iceslide: { n: '滑冰撞牆', f: s => s + ' 題', what: '限時連解',
      daily: { f: s => s + ' 步', what: '今日挑戰・步數越少越好' } },
    battleship: { n: '戰艦對決', f: s => s + ' 手', what: '打贏困難 AI 用的手數（越少越好）' },
    drawline: { n: '畫線物理', f: s => s + ' 題', what: '限時連解',
      daily: { f: s => Math.floor(s / 10000) + ' 筆・墨水 ' + (s % 10000), what: '今日挑戰・筆數越少越好' } },
    tiltmaze: { n: '重力迷宮', f: s => s + ' 題', what: '限時連解',
      daily: { f: s => (s / 1000).toFixed(2) + ' 秒', what: '今日挑戰・越快越好' } },
    parade: { n: '陣頭護遶境', f: pts, what: '今日關卡' },
    drumfight: { n: '鑼鼓打妖', f: pts, what: '今日廟會' },
    reversi: { n: '黑白棋', f: s => '+' + s + ' 子', what: '打贏大師 AI 的子數差（越多越好）' },
    gomoku: { n: '五子棋', f: s => s + ' 手', what: '打贏困難 AI 用的手數（越少越好）' },
    wordchain: { n: '詞語接龍', f: s => s + ' 題', what: '限時連解',
      daily: { f: s => s + ' 個', what: '今日挑戰' } },
    cardtower: { n: '小吃爬塔', f: s => s + ' 分', what: '自由模式',
      daily: { what: '今日挑戰' } },
    towermaze: { n: '塔防迷宮', f: s => s + ' 波', what: '無盡模式撐過幾波（越多越好）' },
    autochess: { n: '廟會自走棋', f: s => Math.floor(s / 100) + ' 回合・' + (s % 100) + ' 勝', what: '自由模式・撐越多回合越好',
      daily: { what: '今日挑戰' } },
    miner: { n: '黃金礦坑', f: s => '$' + s.toLocaleString(), what: '自由模式' },
    stairs: { n: '下樓梯', f: s => '地下 ' + s + ' 階', what: '自由模式' },
    volley: { n: '胖胖打排球', f: s => s + ' 分', what: '自由模式' },
    fly: { n: '撞飛阿飛', f: s => s.toLocaleString() + ' 公尺', what: '自由模式' },
    snow: { n: '雪地大亂戰', f: s => s.toLocaleString() + ' 人', what: '自由模式' },
    mines: { n: '踩地雷', f: s => s.toLocaleString() + ' 分', what: '自由模式' },
    bubble: { n: '彈珠泡泡', f: s => s.toLocaleString() + ' 分', what: '自由模式' },
    marble: { n: '石獅射珠', f: s => s.toLocaleString() + ' 分', what: '自由模式' },
    bigfish: { n: '海底大胃王', f: s => s.toLocaleString() + ' 分', what: '自由模式' },
    freecell: { n: '新接龍', f: s => s.toLocaleString() + ' 分', what: '自由模式' },
    hearts: { n: '傷心小棧', f: s => s.toLocaleString() + ' 分', what: '自由模式' },
    brawl: { n: '8+9 小英雄', f: s => s.toLocaleString() + ' 分', what: '自由模式' },
    tank: { n: '鐵殼小隊', f: s => s.toLocaleString() + ' 分', what: '自由模式' },
    beans: { n: '小貓偷魚乾', f: s => s.toLocaleString() + ' 分', what: '自由模式' },
    blocks: { n: '拼花磚', f: s => s.toLocaleString() + ' 分', what: '自由模式' },
    brick: { n: '敲磚仔', f: s => s.toLocaleString() + ' 分', what: '自由模式' },
    crates: { n: '廟口搬供品', f: s => s.toLocaleString() + ' 分', what: '自由模式' },
    estate: { n: '寶島地產王', f: s => s.toLocaleString() + ' 分', what: '自由模式' },
    squad: { n: '上班戰隊', f: pts, what: '自由模式' },
    bomber: { n: '爆米花大亂鬥', f: s => s + ' 連勝', what: '打 3 個電腦混戰（三戰兩勝）的連勝場數' },
    siege: { n: '夜市攻城戰', f: s => s + ' 連勝', what: '無盡模式・連勝越多越好',
      daily: { what: '今日挑戰・回合越少越好', f: s => s + ' 回合' } },
    go9: { n: '迷你圍棋', f: s => (s / 10).toFixed(1) + ' 秒', what: '今日 3 題吃子題（越快越好）' },
    betel: { n: '檳榔攤包葉', f: s => '$' + s.toLocaleString(), what: '今晚客人' },
    snakeevo: { n: '貪食蛇', f: s => '第 ' + Math.floor(s / 1e5) + ' 層 · ' + (s % 1e5) + ' 分', what: '今日之塔' },
    sudoku: { n: '數獨', f: s => s + ' 題', what: '限時連解',
      daily: { f: s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), what: '今日挑戰・越快越好' } },
    gemrpg: { n: '寶石地城', f: pts, what: '最佳一局（越高越好）' },
    circuit: { n: '電路連線', f: s => s + ' 題', what: '限時連解',
      daily: { f: s => s + ' 步', what: '今日挑戰・步數越少越好' } },
    xiangqi: { n: '象棋', f: s => s + ' 手', what: '打贏大師 AI 用的手數（越少越好）' },
    parkour: { n: '屋頂跑酷', f: s => s.toLocaleString() + ' 公尺', what: '今日地圖（跑越遠越好）' },
    tiaoqi: { n: '跳棋', f: s => s + ' 手', what: '2 人局打贏困難 AI 的手數（越少越好）' },
    origami: { n: '折紙解謎', f: s => s + ' 題', what: '限時連解',
      daily: { f: s => Math.floor(s / 1000) + ' 折・' + (s % 1000) + ' 秒', what: '今日挑戰・折數越少越好' } },
    wordblock: { n: '拼字方塊', f: pts, what: '自由模式',
      daily: { what: '今日挑戰' } },
    dungeonlord: { n: '魔王城經營', f: pts, what: '最佳一局（越高越好）' }
  };
  // 雙榜：主榜改自由模式的遊戲。what 改成主榜說明，daily 是今日題小榜（f 預設跟主榜同，x＝名字下面的小字，r 有 extra 欄位）
  Object.assign(GAMES.goldfish, { what: '自由模式', x: r => r.fish != null ? `撈 ${r.fish} 隻` + (r.gold ? ` · 金鱗 ${r.gold}` : '') : '',
    daily: { what: '今日挑戰' } });
  const dual = (id, what, daily) => Object.assign(GAMES[id], { what, daily });
  dual('apple', '自由模式', { what: '今日挑戰' });
  dual('balloon', '自由模式', { f: s => (s / 100).toFixed(1) + '%', what: '今日挑戰' });
  GAMES.balloon.f = s => s + ' 張'; GAMES.balloon.x = r => r.acc != null ? `命中率 ${r.acc}%` : '';
  dual('ear', '自由模式', { what: '今日挑戰' });
  dual('film', '自由模式', { what: '今日挑戰' });
  dual('metro', '自由模式', { what: '今日挑戰' });
  dual('mosquito', '自由模式', { what: '今日挑戰' });
  dual('pachi', '自由模式', { what: '今日挑戰' });
  dual('pancake', '自由模式', { what: '今日挑戰' });
  dual('ring', '自由模式', { what: '今日挑戰' });
  dual('scooter', '自由模式', { what: '今日挑戰' });
  dual('scrape', '自由模式', { what: '今日挑戰' });
  dual('shake', '自由模式', { what: '今日挑戰' });
  dual('shrimp', '自由模式', { what: '今日挑戰' });
  dual('trash', '自由模式', { what: '今日挑戰' });
  dual('unbox', '自由模式', { what: '今日挑戰' });
  dual('wash', '自由模式・星星越多越好，同星比秒數', { what: '今日挑戰・星星越多越好，同星比秒數' });
  Object.assign(GAMES.wire, { f: s => '★ ' + s, what: '限時連解' }); GAMES.wire.daily = { what: '今日挑戰・步數越少越好', f: s => s + ' 步' };
  dual('stirfry', '自由模式', { what: '今日挑戰' });
  dual('restock', '自由模式', { what: '今日挑戰' });
  dual('ktv', '自由模式', { what: '今日挑戰' });
  dual('drumfight', '自由模式', { what: '今日挑戰' });
  dual('snakeevo', '自由模式', { what: '今日挑戰' });
  dual('parkour', '自由模式', { what: '今日挑戰' });
  dual('parade', '自由模式', { what: '今日挑戰' });
  dual('go9', '自由模式・越快越好', { what: '今日挑戰・越快越好' });
  dual('price', '自由模式', { what: '今日挑戰' });
  const D = what => ({ daily: { what } });
  Object.assign(GAMES.pore, { what: '自由模式', x: r => r.pct != null ? `清除 ${r.pct}% · 稀有 ${r.rare}` : '' }, D('今日挑戰'));
  Object.assign(GAMES.bento, { what: '自由模式', x: r => r.sec != null ? `${Math.floor(r.sec / 60)}:${String(r.sec % 60).padStart(2, '0')} · 提示 ${r.hints}` : '' }, D('今日挑戰'));
  Object.assign(GAMES.chunlian, { what: '自由模式', x: r => r.miss != null ? `錯 ${r.miss} 次 · ${r.sec} 秒` : '' }, D('今日挑戰'));
  Object.assign(GAMES.golf, { what: '九洞主線・桿數越少越好' }, D('今日挑戰'));
  GAMES.golf.free = { what: '自由模式・分數越高越好', f: pts, x: r => r.holes != null ? `${r.holes} 洞` + (r.tw ? ' · ' + r.tw : '') : '' };
  Object.assign(GAMES.scratch, { what: '自由模式' }, D('今日挑戰'));
  Object.assign(GAMES.eggcake, { what: '自由模式', x: r => r.cakes != null ? `接 ${r.cakes} 顆 · 連續 ${r.best}` : '' }, D('今日挑戰'));
  Object.assign(GAMES.dishes, { what: '自由模式', x: r => r.dishes != null ? `收 ${r.dishes} 個 · 最高 ${r.best} 疊` : '' }, D('今日挑戰'));
  Object.assign(GAMES.breakfast, { what: '自由模式', x: r => r.served != null ? `客人 ${r.served} 位` + (r.lost ? ` · 走掉 ${r.lost}` : '') : '' }, D('今日挑戰'));
  Object.assign(GAMES.onestroke, { what: '自由模式' }, D('今日挑戰'));
  Object.assign(GAMES.betel, { what: '自由模式' }, D('今日挑戰'));
  const DS = '_d', FS = '_f';
  // 代號 → 設定；'xx_d' 是 xx 的今日題小榜（base＝xx）；'xx_f' 是主榜不是自由模式的遊戲另開的自由模式榜（main＝xx，例如高爾夫主榜比桿數）
  function conf(game) {
    if (GAMES[game]) return GAMES[game];
    const m = game && game.endsWith(FS) ? GAMES[game.slice(0, -FS.length)] : null;
    if (m && m.free) return { n: m.n, f: m.free.f || m.f, x: m.free.x, what: m.free.what, main: game.slice(0, -FS.length) };
    const b = game && game.endsWith(DS) ? game.slice(0, -DS.length) : '', g = GAMES[b];
    return g && g.daily ? { n: g.n, f: g.daily.f || g.f, x: g.daily.x || g.x, what: g.daily.what, base: b } : null;
  }
  const home = (g, game) => g.base || g.main || game;   // 榜代號 → 遊戲資料夾
  // 舊 RPC 前綴 → pg 遊戲代號；s：送分參數名（預設 p_score），c：自訂組合分數，scope：舊榜只有歷史榜時用 'all'
  const LEGACY = {
    pore: { g: 'pore_d' }, bento: { g: 'bento_d' }, gf: { g: 'goldfish_d' },   // gf：改版前快取的舊頁面送的是每日挑戰
 boba: { g: 'boba', s: 'p_asset' },
    cl: { g: 'chunlian_d' }, zb: { g: 'zombie', scope: 'all' }, cw: { g: 'claw', s: 'p_assets', scope: 'all' },
    golf: { g: 'golf_d', c: b => b.p_strokes * 10000 + Math.min(9999, b.p_sec) }, dish: { g: 'dishes_d' },
    sc: { g: 'scratch_d' }, stroke: { g: 'onestroke_d', s: 'p_ms' }, egg: { g: 'eggcake_d' }, bf: { g: 'breakfast_d' }
  };

  const ls = {
    get(k) { try { return localStorage.getItem(k) } catch (e) { return null } },
    set(k, v) { try { localStorage.setItem(k, v) } catch (e) {} }
  };
  function devId() {
    let d = ls.get('pg.dev');
    if (!d || d.length < 8) { d = (root.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)).replace(/-/g, '').slice(0, 32); ls.set('pg.dev', d) }
    return d;
  }
  const myNick = () => { const v = ls.get('pg.nick'); if (!v) return ''; try { const j = JSON.parse(v); return typeof j === 'string' ? j : '' } catch (e) { return v } };   // 各遊戲用 JSON 存
  const setNick = n => ls.set('pg.nick', JSON.stringify(n));
  const badNick = n => !n || n.length > 12 || /(fuck|shit|bitch|cunt|nigg|幹你|操你|靠北|雞掰|機掰|三小|王八蛋|去死|婊子|垃圾人|智障)/i.test(n);

  /* 全站帳號（../pg.js）：有登入就帶使用者 JWT，伺服器把成績存到帳號；拿不到（斷網、沒開匿名登入）就用公開金鑰，照常能玩 */
  const PGV = 7;
  function loadPG() {
    if (root.PG || typeof document === 'undefined' || document.getElementById('pgjs')) return;
    const me = document.currentScript || [...document.scripts].find(x => /pg-board\.js/.test(x.src));
    const s = document.createElement('script'); s.id = 'pgjs'; s.src = (me && me.src ? me.src.replace(/pg-board\.js.*$/, '') : '../') + 'pg.js?v=' + PGV; s.defer = true;
    document.head.appendChild(s);
  }
  loadPG();
  // 加到主畫面引導（pg-install.js 自己判斷手機／已安裝／14 天內按過之後再說）
  (function loadInstall() {
    if (typeof document === 'undefined' || document.getElementById('pginstall')) return;
    const me = document.currentScript || [...document.scripts].find(x => /pg-board\.js/.test(x.src));
    const s = document.createElement('script'); s.id = 'pginstall'; s.src = (me && me.src ? me.src.replace(/pg-board\.js.*$/, '') : '../') + 'pg-install.js?v=5'; s.defer = true;
    document.head.appendChild(s);
  })();
  // 共用手感（pg-juice.js）：也幫 iPhone 補上震動，讓各款自己寫的 navigator.vibrate 在 iPhone 也有輕震
  (function loadJuice() {
    if (root.PGJuice || typeof document === 'undefined' || document.getElementById('pgjuice') || [...document.scripts].some(x => /pg-juice\.js/.test(x.src))) return;
    const me = document.currentScript || [...document.scripts].find(x => /pg-board\.js/.test(x.src));
    const s = document.createElement('script'); s.id = 'pgjuice'; s.src = (me && me.src ? me.src.replace(/pg-board\.js.*$/, '') : '../') + 'pg-juice.js'; s.defer = true;
    document.head.appendChild(s);
  })();
  // 離線用（pwa.js）：把共用檔和這一頁存起來，沒網路也能玩
  (function loadPwa() {
    if (typeof document === 'undefined' || document.getElementById('pgpwa')) return;
    const me = document.currentScript || [...document.scripts].find(x => /pg-board\.js/.test(x.src));
    const s = document.createElement('script'); s.id = 'pgpwa'; s.src = (me && me.src ? me.src.replace(/pg-board\.js.*$/, '') : '../') + 'pwa.js'; s.defer = true;
    document.head.appendChild(s);
  })();
  async function tok() {
    try {
      if (!root.PG && typeof document !== 'undefined' && document.getElementById('pgjs')) for (let i = 0; i < 20 && !root.PG; i++) await new Promise(r => setTimeout(r, 50));   // pg.js 剛插入，最多等 1 秒
      return root.PG ? await root.PG.jwt() : SBK;
    } catch (e) { return SBK }
  }
  const api = {
    fetch: (...a) => root.fetch(...a),
    async rpc(fn, body) {
      const r = await api.fetch(SB + fn, { method: 'POST', headers: { apikey: SBK, Authorization: 'Bearer ' + await tok(), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!r.ok) { let m = ''; try { m = (await r.json()).message || '' } catch (e) {} throw new Error(m || 'http ' + r.status) }
      return r.status === 204 ? null : r.json();
    }
  };
  const ERR = { 'bad words': '暱稱有不雅字，換一個', 'bad name': '暱稱要 1～12 字', 'bad score': '這個分數不合理，沒上傳', 'busy': '排行榜有點忙，等一下再試', 'too fast': '送太快了，等幾秒' };
  const errText = e => ERR[e && e.message] || '連不上排行榜，等一下再試';

  /* ---------- 離線補傳 ----------
   * 沒網路時成績存在 pg.queue（每個榜只留最好的一筆），連上網後在首頁或任何接榜的遊戲自動補傳。
   * 主榜補傳算在補上的那天；今日題只有當天補得上（題目每天換，隔天送會混進別題），過期就丟掉。 */
  const netErr = e => !!e && (e.name === 'TypeError' || /^http 5/.test(e.message) || e.message === 'busy' || !!(root.navigator && navigator.onLine === false));
  const queue = () => { try { const q = JSON.parse(ls.get('pg.queue') || '{}'); return q && typeof q === 'object' && !Array.isArray(q) ? q : {} } catch (e) { return {} } };
  const isDaily = game => game.endsWith(DS);
  function enqueue(game, score, extra) {
    const q = queue(), o = q[game], day = twDay();
    if (!o || (isDaily(game) && o.day !== day) || (LOW.has(game) ? score < o.score : score > o.score)) { q[game] = { score, extra, day }; ls.set('pg.queue', JSON.stringify(q)) }
  }
  function unqueue(game, was) { const q = queue(); if (q[game] && q[game].score === was.score && q[game].day === was.day) { delete q[game]; ls.set('pg.queue', JSON.stringify(q)) } }
  let flushing = false;
  async function flush() {
    if (flushing || !myNick() || (root.navigator && navigator.onLine === false)) return 0;
    flushing = true; let n = 0, again = false;
    try {
      for (const [game, it] of Object.entries(queue())) {
        if (!it || !Number.isFinite(it.score) || !conf(game) || (isDaily(game) && it.day !== twDay())) { unqueue(game, it || {}); continue }
        const body = { p_game: game, p_device: devId(), p_name: myNick(), p_score: it.score }; if (it.extra) body.p_extra = it.extra;
        try { await api.rpc('pg_submit', body); unqueue(game, it); n++ }
        catch (e) { if (netErr(e)) break; if (e.message === 'too fast') { again = true; continue } if (e.message !== 'bad words' && e.message !== 'bad name') unqueue(game, it) }
      }
    } finally { flushing = false }
    if (again && typeof document !== 'undefined') setTimeout(flush, 15000);
    if (n && typeof document !== 'undefined') document.dispatchEvent(new CustomEvent('pgb-flushed', { detail: n }));
    return n;
  }
  if (typeof document !== 'undefined' && root.addEventListener) { setTimeout(flush, 3000); root.addEventListener('online', () => setTimeout(flush, 2000)) }

  /* ---------- 舊榜轉接：遊戲裡 rpc('gf_submit'…) 換成 PGBoard.legacy('gf_submit', body)，回傳舊格式 ---------- */
  async function legacy(fn, body) {
    const m = /^([a-z]+)_(submit|board|report)$/.exec(fn), L = m && LEGACY[m[1]];
    if (!L) throw new Error('bad game');
    body = body || {};
    if (m[2] === 'submit') {
      const extra = {}; for (const k in body) if (k !== 'p_device' && k !== 'p_name') extra[k.slice(2)] = body[k];
      const score = L.c ? L.c(body) : body[L.s || 'p_score'];
      let r; try { r = await api.rpc('pg_submit', { p_game: L.g, p_device: body.p_device, p_name: body.p_name, p_score: Math.round(score), p_extra: extra }) }
      catch (e) { if (netErr(e)) enqueue(L.g, Math.round(score), extra); throw e }
      return r && r.res;
    }
    if (m[2] === 'report') return api.rpc('pg_report', { p_game: L.g, p_key: String(body.p_id), p_device: body.p_device });
    const d = await api.rpc('pg_board', { p_game: L.g, p_device: body.p_device, p_scope: L.scope || body.p_scope || 'day' });
    const fix = r => r && Object.assign(r, { id: r.k });   // 舊畫面用 r.id 檢舉
    (d.top || []).forEach(fix); fix(d.mine);
    return d;
  }

  /* ---------- 樣式（只注入一次；用 pgb- 前綴，不碰遊戲本身） ---------- */
  function css() {
    if (typeof document === 'undefined' || document.getElementById('pgb-css')) return;
    const s = document.createElement('style'); s.id = 'pgb-css';
    s.textContent = `
.pgb-box{margin:10px auto;max-width:340px;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.92);color:#2a2320;font:600 14px/1.4 system-ui,-apple-system,"PingFang TC","Noto Sans TC",sans-serif;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,.15)}
.pgb-box .pgb-st{min-height:20px}.pgb-box .pgb-row{display:flex;gap:6px;justify-content:center;margin-top:6px;flex-wrap:wrap}
.pgb-btn{appearance:none;border:0;border-radius:999px;padding:8px 14px;font:700 14px system-ui,-apple-system,"PingFang TC",sans-serif;background:#2a2320;color:#fff;cursor:pointer;min-height:36px}
.pgb-btn.pgb-l{background:#eee6dc;color:#2a2320}
.pgb-in{border:1px solid #c9bcae;border-radius:10px;padding:7px 10px;font:600 16px system-ui,sans-serif;width:9em;max-width:60%}
.pgb-next{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;margin-top:8px;font-size:13px}
.pgb-next a{display:grid;place-items:center;width:48px;height:48px;flex:none;border-radius:10px;overflow:hidden;background:#eee6dc;color:#2a2320;text-decoration:none;font:700 13px system-ui,-apple-system,"PingFang TC",sans-serif}
.pgb-next img{width:48px;height:48px;object-fit:cover;display:block}
.pgb-next>span{white-space:nowrap}.pgb-tip{margin-top:6px;font-size:13px}
.pgb-own{flex-direction:row}.pgb-own .pgb-next{flex-basis:100%;margin-top:2px}
.pgb-share{margin-top:8px}.pgb-share.pgb-own{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:10px auto}.pgb-own>.pgb-vs,.pgb-own>.pgb-row{flex-basis:100%}
#pgb-ov{position:fixed;inset:0;z-index:99999;background:rgba(20,14,10,.55);display:flex;align-items:center;justify-content:center;padding:16px;font:500 15px/1.4 system-ui,-apple-system,"PingFang TC","Noto Sans TC",sans-serif;color:#2a2320}
#pgb-ov .pgb-card{background:#fffaf3;border-radius:18px;width:100%;max-width:380px;max-height:86vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 8px 30px rgba(0,0,0,.3)}
#pgb-ov h3{margin:0;padding:14px 16px 4px;font-size:18px}#pgb-ov .pgb-sub{padding:0 16px;color:#7a6a5c;font-size:13px}
#pgb-ov .pgb-tabs{display:flex;gap:6px;padding:10px 16px}#pgb-ov .pgb-tabs button{flex:1}
#pgb-ov .pgb-tabs .on{background:#2a2320;color:#fff}#pgb-ov .pgb-tabs button:not(.on){background:#eee6dc;color:#2a2320}
#pgb-ov .pgb-kind{padding:10px 16px 0;gap:0}#pgb-ov .pgb-kind button{border-radius:0;background:none!important;color:#7a6a5c!important;border-bottom:3px solid #eee2d4;min-height:32px;padding:6px 8px}
#pgb-ov .pgb-kind button.on{color:#2a2320!important;border-bottom-color:#2a2320}
#pgb-ov .pgb-nm small{display:block;font-weight:500;font-size:12px;color:#7a6a5c;overflow:hidden;text-overflow:ellipsis}
#pgb-ov li.pgb-yd{border:1px dashed #c9bcae;background:none}
#pgb-ov ol{list-style:none;margin:0;padding:0 10px 6px;overflow:auto;flex:1}
#pgb-ov li{display:flex;align-items:center;gap:8px;padding:7px 8px;border-radius:10px}
#pgb-ov li:nth-child(odd){background:rgba(0,0,0,.035)}#pgb-ov li.me{background:#ffe7a8}
#pgb-ov .pgb-rk{width:2.2em;text-align:right;font-weight:800;color:#7a6a5c}
#pgb-ov .pgb-nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:inherit;font-weight:700;text-align:left;background:none;border:0;padding:0;color:inherit;cursor:pointer;text-decoration:underline dotted;text-underline-offset:3px;min-height:32px}
#pgb-ov .pgb-sc{font-weight:800;font-variant-numeric:tabular-nums}
#pgb-ov .pgb-rp{border:0;background:none;color:#b0a090;font-size:12px;padding:4px;cursor:pointer}
#pgb-ov .pgb-msg{padding:14px;text-align:center;color:#7a6a5c}
#pgb-ov .pgb-foot{display:flex;gap:6px;padding:10px 16px 14px;align-items:center;justify-content:space-between;border-top:1px solid #eee2d4;font-size:13px;color:#7a6a5c}
/* 像素風（跟首頁一致：方角、2px 黑框、硬陰影、標題用 Cubic11）。內文維持系統字，小字才好讀 */
@font-face{font-family:"Cubic11";src:url("https://cdn.jsdelivr.net/gh/ACh-K/Cubic-11@1.500/fonts/web/Cubic_11.woff2") format("woff2");font-display:swap}
.pgb-box{border-radius:0;border:2px solid #2a2320;box-shadow:4px 4px 0 #2a2320;background:#fffaf3}
.pgb-btn{border-radius:0;border:2px solid #2a2320;min-height:44px;padding:8px 14px;font-family:"Cubic11","PingFang TC",system-ui,sans-serif;font-weight:400;font-size:15px;box-shadow:3px 3px 0 #2a2320;transition:transform .08s,box-shadow .08s}
.pgb-btn:active{transform:translate(2px,2px);box-shadow:1px 1px 0 #2a2320}
.pgb-btn.pgb-l{background:#fff}
.pgb-btn.pgb-hot{background:#ffd84a;flex:1;font-size:18px;min-height:50px}.pgb-vs{font-weight:800;font-size:16px}.pgb-own>.pgb-vs{background:#fffaf3;color:#2a2320;border:2px solid #2a2320;padding:6px 10px;text-align:center}
.pgb-in{border-radius:0;border:2px solid #2a2320;min-height:44px}
.pgb-next a{border-radius:0;border:2px solid #2a2320;width:52px;height:52px}.pgb-next img{width:48px;height:48px}
#pgb-ov .pgb-card{border-radius:0;border:2px solid #2a2320;box-shadow:6px 6px 0 #2a2320}
#pgb-ov h3,.pgb-box .pgb-st b{font-family:"Cubic11","PingFang TC",system-ui,sans-serif;font-weight:400}
#pgb-ov .pgb-tabs button{border-radius:0}
#pgb-ov .pgb-kind.pgb-k3{padding-bottom:6px}#pgb-ov .pgb-k3 button{white-space:nowrap;font-size:14px;padding:6px 2px}
@media (max-height:640px){.pgb-box{margin:6px auto;padding:6px 10px}.pgb-box .pgb-row{margin-top:4px}.pgb-next{gap:6px;margin-top:4px}.pgb-next a{width:42px;height:42px}.pgb-next img{width:38px;height:38px}.pgb-share{margin-top:4px}.pgb-tip{margin-top:2px}.pgb-btn.pgb-hot{min-height:44px;font-size:16px}}`;
    document.head.appendChild(s);
  }
  const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e };

  /* ---------- 送分 ---------- */
  const pend = {};   // game → {score, box}
  function submit(game, score, anchor, extra) {
    const g = conf(game); if (!g) return;
    let box = anchor && anchor.parentNode && anchor.parentNode.querySelector(':scope > .pgb-box');
    if (score == null || !Number.isFinite(score)) { if (box) box.remove(); delete pend[game]; return }   // 這局不上榜（例如自由模式）
    score = Math.round(score);
    css();
    if (!box && anchor) { box = el('div', 'pgb-box'); anchor.insertAdjacentElement('afterend', box) }
    if (box) {
      const outer = box, sh = shareEl(game, score); box = el('div', 'pgb-main');   // 上半塊換狀態文字，分享鈕留在下面不動
      box.append(el('div', 'pgb-st', '全球榜：上傳中…')); outer.replaceChildren(box, sh, ...nextEls(game));
      setTimeout(() => { if (ownShare()) sh.querySelector('.pgb-row').remove() }, 60);   // 等遊戲把結算畫面顯示出來再看
    }
    pend[game] = { score, box, extra: extra && typeof extra === 'object' ? extra : undefined };
    if (!myNick()) return askNick(game);
    send(game);
  }
  function status(game, text, withNick) {
    const p = pend[game]; if (!p || !p.box) return;
    const row = el('div', 'pgb-row'), b = el('button', 'pgb-btn', '看全球榜');
    b.type = 'button'; b.onclick = () => open(game); row.append(b);
    if (withNick) { const c = el('button', 'pgb-btn pgb-l', '改暱稱'); c.type = 'button'; c.onclick = () => askNick(game, true); row.append(c) }
    p.box.replaceChildren(el('div', 'pgb-st', text), row);
  }
  function askNick(game, again) {
    const p = pend[game]; if (!p || !p.box) return;
    const inp = el('input', 'pgb-in'); inp.maxLength = 12; inp.placeholder = '暱稱（12 字內）'; inp.value = myNick();
    const ok = el('button', 'pgb-btn', again ? '確定' : '上傳'); ok.type = 'button';
    const skip = el('button', 'pgb-btn pgb-l', '不用'); skip.type = 'button';
    const st = el('div', 'pgb-st', again ? '換一個暱稱' : '取個暱稱，上排行榜');
    const go = () => { const n = inp.value.trim(); if (badNick(n)) { st.textContent = n ? '暱稱有不雅字或太長，換一個' : '先打個暱稱'; return } setNick(n); p.box.replaceChildren(el('div', 'pgb-st', '全球榜：上傳中…')); send(game) };
    ok.onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go() };
    skip.onclick = () => status(game, '這次不上傳');
    const row = el('div', 'pgb-row'); row.append(inp, ok, skip);
    p.box.replaceChildren(st, row);
  }
  async function send(game, retry) {
    const p = pend[game]; if (!p) return;
    try {
      const body = { p_game: game, p_device: devId(), p_name: myNick(), p_score: p.score }; if (p.extra) body.p_extra = p.extra;
      const r = await api.rpc('pg_submit', body);
      let rank = '';
      try { const b = await api.rpc('pg_board', { p_game: game, p_device: devId(), p_scope: 'day' }); if (b && b.mine) rank = `${conf(game).base ? '今日挑戰' : '今天'}第 ${b.mine.rk} 名／${b.total} 人` } catch (e) {}
      status(game, (r && r.res === 'best' ? '已上傳！' : '已上傳（今天最佳沒變）') + (rank ? ' ' + rank : ''), true);
    } catch (e) {
      if (e.message === 'too fast' && !retry) { status(game, '等幾秒再上傳…'); setTimeout(() => send(game, true), 11000); return }
      if (e.message === 'bad words' || e.message === 'bad name') return askNick(game, true);
      if (netErr(e)) { enqueue(game, p.score, p.extra); status(game, isDaily(game) ? '沒連上網，成績先存著，今天內連網會自動上榜' : '沒連上網，成績先存著，連網後自動上榜'); return }
      status(game, errText(e));
    }
  }

  /* ---------- 分享成績 ---------- */
  const SITE = 'https://playgroundtw.com/';
  const LOW = new Set('golf onestroke onestroke_d yuelao go9 battleship tiaoqi xiangqi gomoku circuit_d drawline_d iceslide_d origami_d parking_d sudoku_d tiltmaze_d golf_d siege_d wire_d go9_d'.split(' '));   // 越少越好的榜，要和 SQL pg_games 的 lower 一致（測試會擋）
  const twDay = t => new Date((t || Date.now()) + 8 * 3600e3).toISOString().slice(5, 10).replace('-', '/');   // 每日題以台灣午夜換題
  function shareInfo(game, score, t) {
    const g = conf(game); if (!g) return null;
    const val = g.f(score).trim(), low = LOW.has(game), verb = low ? '只用了' : /^-?\$/.test(val) ? '賺到' : /^[^第]*分$/.test(val) ? '拿到' : '達到';
    const day = g.base ? `今日挑戰 ${twDay(t)} ` : g.main ? '自由模式 ' : '', url = SITE + home(g, game) + '/';
    return { name: g.n, val, day, url, text: `我在《${g.n}》${day}${verb} ${val}，你能${low ? '贏我' : '超過'}嗎？` };
  }
  const shown = b => b.getClientRects().length > 0 && !b.closest('.pgb-box,.pgb-own,.pgs');
  const ownShare = () => [...document.querySelectorAll('button')].some(b => /^(分享|分享成績|已複製)$/.test(b.textContent.trim()) && shown(b));
  // 分享次數記到既有的 GoatCounter（事件 share-<遊戲>；朋友點開 vs-open-<遊戲>、打完 vs-done-<遊戲>）
  const count = p => { try { root.goatcounter && goatcounter.count({ path: p, title: p, event: true }) } catch (e) {} };
  const pics = {};   // 遊戲自己的成品圖：PGBoard.pics.<id> = () => canvas（沒有就用封面＋分數的共用圖）
  const PSV = 32; let psP = null;   // 分享圖、玩笑句、小窗都在 pg-share.js；改它要把 PSV、首頁和 sw.js 的 ?v= 一起加 1
  function loadShare() {
    if (root.PGShare) return Promise.resolve(root.PGShare);
    return psP || (psP = new Promise(r => {
      const me = document.querySelector('script[src*="pg-board.js"]'), s = document.createElement('script'); s.src = (me ? me.src.replace(/pg-board\.js.*$/, '') : '../') + 'pg-share.js?v=' + PSV;
      s.onload = () => r(root.PGShare); s.onerror = () => { psP = null; s.remove(); r(null) }; document.head.append(s);
    }));
  }
  /* 朋友挑戰：分享網址帶 ?vs=分數（今日題再加 &d=月日）。分數誰都能改，所以只拿來顯示目標，不進排行榜 */
  const dayKey = t => twDay(t).replace('/', '');
  function parseVs(id, q, t) {
    const m = /[?&]vs=(-?\d{1,12})(?:&|$)/.exec(q || ''), d = /[?&]d=(\d{4})(?:&|$)/.exec(q || ''); if (!m || !GAMES[id]) return null;
    const g = d ? id + DS : /[?&]m=f(?:&|$)/.test(q) ? id + FS : id; if (!conf(g)) return null;
    return { g, s: +m[1], d: d ? d[1] : '', old: !!d && d[1] !== dayKey(t) };
  }
  function judge(game, score, v) {   // → 1 贏、0 平手、-1 輸；null＝不能比
    if (!v || v.old || v.g !== game) return null; return score === v.s ? 0 : (score < v.s) === LOW.has(game) ? 1 : -1;
  }
  function vsText(game, score, v) {
    const r = judge(game, score, v); if (r == null) return ''; const f = conf(game).f, diff = f === pts ? pts(Math.abs(score - v.s)) : '';
    return r === 0 ? `跟朋友平手！都是 ${f(score).trim()}` : diff ? `${r > 0 ? '贏' : '輸'}朋友 ${diff}${r > 0 ? '！' : '，再來一局'}` : `${r > 0 ? '贏朋友了！' : '輸給朋友，再來一局。'}朋友 ${f(v.s).trim()}，你 ${f(score).trim()}`;
  }
  let VS; const SS = { get() { try { return JSON.parse(sessionStorage.getItem('pg.vs')) } catch (e) { return null } }, set(v) { try { sessionStorage.setItem('pg.vs', JSON.stringify(v)) } catch (e) {} } };
  const vsNow = () => { if (VS === undefined) VS = SS.get(); if (VS && VS.d && VS.d !== dayKey()) VS = null; return VS };
  async function hello() {   // 從挑戰連結進來：先看目標，按下去才看到開始畫面（只在剛打開頁面時出現一次）
    const id = (location.pathname.match(/\/([a-z0-9]+)\/(?:index\.html)?$/) || [])[1], v = id && parseVs(id, location.search); if (!v) return;
    VS = v.old ? null : v; SS.set(VS); count('vs-open-' + id);
    try { const u = new URL(location.href); u.searchParams.delete('vs'); u.searchParams.delete('d'); u.searchParams.delete('m'); history.replaceState(history.state, '', u) } catch (e) {}
    const S = await loadShare(); if (!S) return; const g = conf(v.g), what = `要比的是：${g.what}`;
    if (v.old) S.box('題目已經換了', `朋友玩的是 ${v.d.slice(0, 2)}/${v.d.slice(2)} 的題目，跟今天的不一樣，所以不比分。\n來玩今天這題吧！`, '', [['玩今天的', (b, c) => c(), true]]);
    else S.box(`朋友 ${g.f(v.s).trim()}，換你挑戰`, `《${g.n}》\n${what}`, '', [['接受挑戰', (b, c) => c(), true]]);
  }
  if (typeof document !== 'undefined' && root.location) document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', hello) : hello();
  let lastRec = null;
  function isRecord(game, score) {   // 這台裝置的個人最佳（pg.best）；第一次玩不算破紀錄，同一次結算重複呼叫維持原判
    if (lastRec && lastRec.game === game && lastRec.score === score && Date.now() - lastRec.t < 5000) return lastRec.r;
    let b; try { b = JSON.parse(ls.get('pg.best') || '{}') } catch (e) { b = {} } if (!b || typeof b !== 'object') b = {};
    const old = b[game], has = typeof old === 'number', better = has && (LOW.has(game) ? score < old : score > old);
    if (!has || better) { b[game] = score; ls.set('pg.best', JSON.stringify(b)) }
    lastRec = { game, score, t: Date.now(), r: better }; return better;
  }
  function shareEl(game, score) {
    const g = conf(game), id = home(g, game), info = shareInfo(game, score), v = vsNow(), r = judge(game, score, v), rec = isRecord(game, score);
    const wrap = el('div', 'pgb-share'), row = el('div', 'pgb-row'), b = el('button', 'pgb-btn pgb-l', r != null ? '回敬朋友' : rec ? '破紀錄！分享' : '分享'); b.type = 'button'; if (rec) b.classList.add('pgb-hot');
    if (r != null) { wrap.append(el('div', 'pgb-vs', vsText(game, score, v))); if (!lastRec.vs) { lastRec.vs = 1; count('vs-done-' + id) } }
    const url = info.url + '?vs=' + score + (g.base ? '&d=' + dayKey() : g.main ? '&m=f' : '');
    const text = S => {
      const say = r == null ? info.text : `${r > 0 ? '這次我贏了' : r < 0 ? '這次輸你，但我還會回來' : '我們平手'}！《${g.n}》${info.day}我 ${info.val}，你 ${g.f(v.s).trim()}，換你。`;
      return (S && S.LINES[id] ? S.LINES[id] + '\n' : '') + say;
    };
    let ready = null, nick;
    const prep = () => {   // 先把圖做好：按下去才做的話，手機會來不及開分享選單。改了暱稱就重做
      if (ready && nick === myNick()) return ready; nick = myNick();
      return ready = loadShare().then(async S => {
        let pic = null, blob = null; try { pic = pics[id] ? pics[id]() : null } catch (e) {}
        if (S) try { blob = await S.make({ id, name: g.n, val: info.val, badge: r > 0 ? '贏過朋友了！' : rec ? '個人新紀錄！' : info.day.trim(), url, nick, pic }) } catch (e) {}
        return { S, blob };
      });
    };
    setTimeout(() => { if (row.isConnected) prep() }, 300);   // 等遊戲把成品圖畫好
    let busy = false; b.onclick = async () => {
      if (busy) return; busy = true; count('share-' + id); const o = b.textContent; b.textContent = '準備中…';
      try { const { S, blob } = await prep(); b.textContent = o; if (!S) { ready = null; b.textContent = '沒有網路，等等再試'; setTimeout(() => { b.textContent = o }, 1800) } else await S.send({ text: text(S), url, blob, file: 'playground-' + id }) }
      finally { busy = false; if (b.textContent === '準備中…') b.textContent = o }
    };
    row.append(b); wrap.append(row); return wrap;
  }
  /* ---------- 換一款玩 ---------- */
  // 好上手、一局短的優先；已經玩過的往後排。名字用 GAMES 的 n，封面 covers/<id>.webp（測試會擋漏檔）
  const PICKS = 'goldfish shake pore mosquito ring towermaze miner stairs volley fly snow mines bubble marble bigfish freecell hearts brawl tank beans blocks brick crates estate squad autochess trash siege price cardtower parking bomber claw balloon metro'.split(' ');
  const played = () => { try { const a = JSON.parse(ls.get('pg.recent') || '[]'); return Array.isArray(a) ? a : [] } catch (e) { return [] } };
  let lastPlay = 0;
  function markPlay(id) {   // 記一局（同一次結算重複呼叫只算一次）；pg.recent 和首頁「最近玩過」共用
    const t = Date.now(); if (t - lastPlay < 5000) return; lastPlay = t;
    ls.set('pg.plays', String((+ls.get('pg.plays') || 0) + 1)); ls.set('pg.recent', JSON.stringify([id, ...played().filter(x => x !== id)].slice(0, 30)));
  }
  function picks(id) {
    const r = played(), pool = PICKS.filter(x => x !== id), k = pool.length ? [...id].reduce((a, c) => a + c.charCodeAt(0), r.length) % pool.length : 0, rot = pool.slice(k).concat(pool.slice(0, k));
    return rot.filter(x => !r.includes(x)).concat(rot.filter(x => r.includes(x))).slice(0, 3);
  }
  function nextEls(game) {
    const g = conf(game), id = home(g, game), out = [], me = document.querySelector('script[src*="pg-board.js"]'), base = me ? me.src.replace(/pg-board\.js.*$/, '') : '../';
    markPlay(id);
    if (g.base) out.push(el('div', 'pgb-tip', '明天有新的一題，記得回來'));
    const row = el('div', 'pgb-next'); row.append(el('span', '', '換一款玩'));
    if (!(root.navigator && navigator.onLine === false)) picks(id).forEach(x => {   // 沒網路：只留「全部」，首頁會標出哪些能玩
      const a = el('a'), im = el('img'); a.href = base + x + '/'; a.title = GAMES[x].n; a.setAttribute('aria-label', '玩' + GAMES[x].n);
      im.src = base + 'covers/' + x + '.webp'; im.alt = ''; a.onclick = () => count('next-' + x); a.append(im); row.append(a);
    });
    const all = el('a', '', '全部'); all.href = base; all.setAttribute('aria-label', '看全部遊戲'); all.onclick = () => count('next-all'); row.append(all); out.push(row);
    if ((+ls.get('pg.plays') || 0) >= 2 && root.PGInstall && PGInstall.ask && PGInstall.ask()) {
      const r = el('div', 'pgb-row'), b = el('button', 'pgb-btn pgb-l', '加到桌面，下次直接玩'); b.type = 'button'; b.onclick = () => { count('install-ask'); PGInstall.show() }; r.append(b); out.push(r);
    }
    return out;
  }
  /** 給沒用 submit 的遊戲：在 anchor 後面放分享鈕（重複呼叫會換成新的成績） */
  function shareRow(game, score, anchor) {
    if (!anchor || !anchor.parentNode || !conf(game) || !Number.isFinite(score)) return;
    css(); const old = anchor.parentNode.querySelector(':scope > .pgb-own'); if (old) old.remove();
    const r = shareEl(game, Math.round(score)); r.classList.add('pgb-own'); r.append(...nextEls(game)); anchor.insertAdjacentElement('afterend', r);
  }

  /* ---------- 看榜 ---------- */
  async function open(game, scope) {
    const g = conf(game); if (!g) return;
    css(); scope = g.base ? 'day' : scope || 'day';   // 今日題小榜只有今天
    const base = home(g, game), free = GAMES[base].free, dual = !!GAMES[base].daily;
    let ov = document.getElementById('pgb-ov'); if (ov) ov.remove();
    ov = el('div'); ov.id = 'pgb-ov'; ov.setAttribute('role', 'dialog');
    const card = el('div', 'pgb-card'), list = el('ol');
    const tabs = el('div', 'pgb-tabs'), tD = el('button', 'pgb-btn' + (scope === 'day' ? ' on' : ''), '今日'), tA = el('button', 'pgb-btn' + (scope === 'all' ? ' on' : ''), '歷史最佳');
    tD.onclick = () => open(game, 'day'); tA.onclick = () => open(game, 'all'); tabs.append(tD, tA);
    const kind = el('div', 'pgb-tabs pgb-kind'), kM = el('button', 'pgb-btn' + (g.base || g.main ? '' : ' on'), GAMES[base].what.split('・')[0]), kD = el('button', 'pgb-btn' + (g.base ? ' on' : ''), '今日挑戰');
    kM.type = kD.type = 'button'; kM.onclick = () => open(base); kD.onclick = () => open(base + DS); kind.append(kM);
    if (free) { const kF = el('button', 'pgb-btn' + (g.main ? ' on' : ''), free.what.split('・')[0]); kF.type = 'button'; kF.onclick = () => open(base + FS); kind.classList.add('pgb-k3'); kind.append(kF) }
    kind.append(kD);
    const foot = el('div', 'pgb-foot'), who = el('span', '', myNick() ? '你的暱稱：' + myNick() : '還沒取暱稱'), x = el('button', 'pgb-btn', '關閉');
    x.onclick = () => ov.remove(); ov.onclick = e => { if (e.target === ov) ov.remove() };
    foot.append(who, x);
    card.append(el('h3', '', '🏆 ' + g.n + ' 全球榜'));
    if (dual) card.append(kind);
    const sub = dual ? g.what.split('・').slice(1).join('・') : g.what; if (sub) card.append(el('div', 'pgb-sub', sub));
    if (!g.base) card.append(tabs);
    card.append(list, foot);
    ov.append(card); document.body.append(ov);
    list.append(el('li', 'pgb-msg', '載入中…'));
    let d;
    try { d = await api.rpc('pg_board', { p_game: game, p_device: devId(), p_scope: scope }) }
    catch (e) { list.replaceChildren(el('li', 'pgb-msg', errText(e))); return }
    list.replaceChildren();
    const row = r => {
      const li = el('li', r.me ? 'me' : ''), nm = el('button', 'pgb-nm', r.name), sub = g.x && g.x(r); nm.type = 'button'; nm.title = '看玩家卡';
      if (sub) nm.append(el('small', '', sub));
      if (r.k) nm.onclick = async () => { if (!root.PG || !PG.card) return; nm.disabled = true; try { const c = await PG.card(game, r.k); if (c) PG.showCard(c) } finally { nm.disabled = false } };
      li.append(el('span', 'pgb-rk', r.rk), nm, el('span', 'pgb-sc', g.f(r.score)));
      if (!r.me && r.k) {
        const b = el('button', 'pgb-rp', '檢舉'); b.type = 'button'; b.title = '檢舉不雅暱稱或作弊';
        b.onclick = async () => { if (!confirm(`檢舉「${r.name}」？3 人檢舉就會隱藏。`)) return; b.disabled = true; try { await api.rpc('pg_report', { p_game: game, p_key: r.k, p_device: devId() }); b.textContent = '已檢舉' } catch (e) { b.textContent = '失敗' } };
        li.append(b);
      }
      return li;
    };
    if (g.base && d.yesterday) { const y = row(Object.assign({}, d.yesterday, { rk: '👑' })); y.className = 'pgb-yd'; y.querySelector('.pgb-nm').firstChild.textContent = '昨日冠軍 · ' + d.yesterday.name; list.append(y) }
    if (!d.top.length) list.append(el('li', 'pgb-msg', g.base ? '今天還沒有人上榜，搶頭香！' : scope === 'day' ? '今天還沒有人上榜，搶頭香！' : '還沒有人上榜'));
    d.top.forEach(r => list.append(row(r)));
    if (d.mine && d.mine.rk > 30) { list.append(el('li', 'pgb-msg', '⋯')); list.append(row(d.mine)) }
    list.append(el('li', 'pgb-msg', `共 ${d.total} 人`));
  }

  // 併進合輯的遊戲：「回 Playground」改成回合輯頁，才能接著挑下一種（名單和 games.json 的 in 對，測試會擋）
  const HUBS = { stall: ['夜市攤販', 'bento boba shrimp shake apple pancake eggcake zongzi breakfast stirfry betel'], relax: ['療癒小舖', 'pore unbox scrape wash film ear'], fortune: ['算命館', 'astro type16 palm xingming tarot'], chess: ['棋館', 'gomoku go9 reversi tiaoqi xiangqi'], fair: ['夜市遊戲攤', 'goldfish balloon ring claw pachi'], defend: ['守城', 'zombie parade towermaze dungeonlord'], pick: ['抽籤擲骰', 'dice lots'], runner: ['街頭跑酷', 'scooter trash parkour'] };
  const hubOf = id => { const h = Object.keys(HUBS).find(k => HUBS[k][1].split(' ').includes(id)); return h ? [h, HUBS[h][0]] : null };
  function backToHub() {
    const id = (location.pathname.match(/\/([a-z0-9]+)\/(?:index\.html)?$/) || [])[1], h = id && hubOf(id); if (!h || !document.body) return;
    const fix = () => document.querySelectorAll('a[href="../"]').forEach(a => {
      const t = [...a.childNodes].find(n => n.nodeType === 3 && /Playground/.test(n.data)); if (!t) return;
      t.data = t.data.replace(/ ?Playground/, m => (/回 Playground/.test(t.data) ? '' : m[0] === ' ' ? ' ' : '') + h[1]); a.setAttribute('href', '../' + h[0] + '/'); if (a.hasAttribute('aria-label')) a.setAttribute('aria-label', '回' + h[1]);
    });
    fix(); new MutationObserver(fix).observe(document.body, { childList: true, subtree: true });   // 有些選單是玩到一半才產生
  }
  if (typeof document !== 'undefined' && root.location && root.MutationObserver) document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', backToHub) : backToHub();

  const submitDaily = (game, score, anchor, extra) => submit(game + DS, score, anchor, extra);
  root.PGBoard = { pics, parseVs, judge, vsText, submit, submitDaily, shareRow, shareInfo, picks, PICKS, hubOf, enqueue, flush, open, legacy, GAMES, DAILY: DS, conf, api, devId, myNick, _badNick: badNick };
})(typeof window !== 'undefined' ? window : globalThis);
