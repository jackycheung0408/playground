// 全站排行榜共用模組測試：語法、每款接上的遊戲都有設定＋SQL 上下限、送分流程（假 fetch＋假 DOM）
import fs from 'fs'; import vm from 'vm'; import assert from 'assert';
const root = decodeURIComponent(new URL('../', import.meta.url).pathname);
const src = fs.readFileSync(root + 'pg-board.js', 'utf8');
const sql = fs.readFileSync(root + '_dev/supabase/pg_scores.sql', 'utf8');
const store = {}, calls = [];
const ctx = { localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => store[k] = String(v) }, crypto: { randomUUID: () => '12345678-aaaa-bbbb-cccc-1234567890ab' } };
ctx.fetch = async (url, o) => { const fn = url.split('/').pop(), b = JSON.parse(o.body); calls.push([fn, b]);
  const r = fn === 'pg_board' ? { top: [{ k: 'x', name: 'A', score: 5, me: true, rk: 1 }], mine: { rk: 1 }, total: 1 } : { res: 'best' };
  return { ok: true, status: 200, json: async () => r } };
vm.createContext(ctx); vm.runInContext(src, ctx);
const B = ctx.PGBoard; let ok = 0, dual = 0;
// 1. 每款有 GAMES 設定的遊戲：SQL pg_games 有一筆、遊戲 index.html 有載入並呼叫 submit
for (const g of Object.keys(B.GAMES)) {
  assert.match(sql, new RegExp(`\\('${g}',\\s*-?\\d+,\\s*\\d+,\\s*(true|false)`), `SQL 少了 ${g}`);
  const at = { yuelao: 'joss' }[g] || g;   // 併進別款的遊戲：榜代號不變，送分在主遊戲裡
  const html = fs.readFileSync(root + at + '/index.html', 'utf8'), js = html + (fs.existsSync(root + at + '/app.js') ? fs.readFileSync(root + at + '/app.js', 'utf8') : '');
  assert(html.includes('src="../pg-board.js"'), g + ' 沒載入 pg-board.js');
  assert(js.includes(`.submit('${g}'`) || js.includes('PGBoard.legacy(fn,body)'), g + ' 沒接上排行榜');
  assert.equal(typeof B.GAMES[g].f(1234), 'string');
  assert.match(g + B.DAILY, /^[a-z][a-z0-9_]{1,19}$/, g + ' 代號加 _d 會超過 SQL 的格式限制');
  // 雙榜：有 daily 的遊戲，SQL 要有 <id>_d 一列、遊戲要送今日題小榜
  if (B.GAMES[g].daily) {
    assert.match(sql, new RegExp(`\\('${g}_d',\\s*-?\\d+,\\s*\\d+,\\s*(true|false)`), `SQL 少了 ${g}_d`);
    assert(js.includes(`.submitDaily('${g}'`) || js.includes(`.submit('${g}_d'`), g + ' 有 daily 設定卻沒送今日題小榜');
    assert.equal(typeof B.GAMES[g].daily.what, 'string'); dual++;
  }
  // 自由模式榜（主榜不是自由模式的遊戲）：SQL 要有 <id>_f、遊戲要送
  if (B.GAMES[g].free) { assert.match(sql, new RegExp(`\\('${g}_f',\\s*-?\\d+,\\s*\\d+,\\s*(true|false)`), `SQL 少了 ${g}_f`); assert(js.includes(`.submit('${g}_f'`), g + ' 有 free 設定卻沒送自由模式榜') }
  ok++;
}
// 2. 反過來：SQL 有的遊戲 GAMES 也要有（<id>_d 要對到有 daily 的遊戲）
for (const m of sql.matchAll(/^\s*,?\s*\('([a-z0-9_]+)',\s*-?\d+/gm)) assert(B.conf(m[1]), 'GAMES 少了 ' + m[1] + (m[1].endsWith('_d') ? '（或少了 daily 設定）' : ''));
assert.equal(B.conf('tiaoqi_d'), null);   // 沒 daily 的遊戲不會冒出小榜
const gd = B.conf('goldfish_d'); assert.equal(gd.base, 'goldfish'); assert.equal(gd.n, '夜市撈撈樂'); assert.equal(gd.f(1234), B.GAMES.goldfish.f(1234));
// 3. 格式
assert.equal(B.GAMES.wash.f(3 * 10000 + 9999 - 123), '★★★ 12.3 秒');
assert.equal(B.GAMES.balloon.daily.f(8750), '87.5%'); assert.equal(B.GAMES.balloon.f(87), '87 張');
// 4. 暱稱：JSON 存、舊的純字串也讀得到；擋髒話
store['pg.nick'] = JSON.stringify('小明'); assert.equal(B.myNick(), '小明');
store['pg.nick'] = '舊名'; assert.equal(B.myNick(), '舊名');
assert(B._badNick('幹你娘') && B._badNick('x'.repeat(13)) && !B._badNick('阿傑'));
// 5. 裝置編號固定
const d = B.devId(); assert(d.length >= 8 && B.devId() === d);
// 6. 送分：沒 anchor 也不會壞；null 分數不送
B.submit('metro', null, null); assert.equal(calls.length, 0);
store['pg.nick'] = JSON.stringify('小明');
B.submit('metro', 612.4, null); await new Promise(r => setTimeout(r, 10));
assert.deepEqual(calls[0], ['pg_submit', { p_game: 'metro', p_device: d, p_name: '小明', p_score: 612 }]);
assert.equal(calls[1][0], 'pg_board');
B.submit('nope', 5, null); assert.equal(calls.length, 2);
// 6b. 今日題小榜：submitDaily → <id>_d，附加欄位進 p_extra；沒 daily 的遊戲送不出去
await new Promise(r => setTimeout(r, 20)); calls.length = 0;
B.submitDaily('goldfish', 777, null, { fish: 8 }); await new Promise(r => setTimeout(r, 10));
assert.deepEqual(calls[0], ['pg_submit', { p_game: 'goldfish_d', p_device: d, p_name: '小明', p_score: 777, p_extra: { fish: 8 } }]);
assert.deepEqual(calls[1][1], { p_game: 'goldfish_d', p_device: d, p_scope: 'day' });
B.submitDaily('tiaoqi', 5, null); B.submit('nope_d', 5, null); await new Promise(r => setTimeout(r, 10)); assert.equal(calls.length, 2);
// 7. 舊榜轉接：gf_submit → pg_submit（附加欄位進 extra；goldfish 改版前的快取頁面送的是每日挑戰 → goldfish_d）、golf 組合分、boba 榜的 week、檢舉用 k
calls.length = 0;
await B.legacy('gf_submit', { p_device: d, p_name: '小明', p_score: 900, p_fish: 9 });
assert.deepEqual(calls[0][1], { p_game: 'goldfish_d', p_device: d, p_name: '小明', p_score: 900, p_extra: { score: 900, fish: 9 } });
await B.legacy('golf_submit', { p_device: d, p_name: '小明', p_strokes: 3, p_sec: 42, p_par: 3 }); assert.equal(calls[1][1].p_score, 30042); assert.equal(calls[1][1].p_game, 'golf_d');
const bd = await B.legacy('boba_board', { p_device: d, p_scope: 'week' }); assert.equal(calls[2][1].p_scope, 'week'); assert.equal(bd.top[0].id, 'x');
await B.legacy('zb_board', { p_device: d }); assert.equal(calls[3][1].p_scope, 'all');
await B.legacy('gf_report', { p_id: 'x', p_device: d }); assert.deepEqual(calls[4][1], { p_game: 'goldfish_d', p_key: 'x', p_device: d });
await assert.rejects(B.legacy('nope_submit', {}));
// 8. 分享文字：每個榜都產得出來、網址對到遊戲資料夾、越少越好的榜和 SQL 的 lower 一致
for (const m of sql.matchAll(/^\s*,?\s*\('([a-z0-9_]+)',\s*(-?\d+),\s*\d+,\s*(true|false)/gm)) {
  const i = B.shareInfo(m[1], Math.max(+m[2], 30)), id = m[1].replace(/_[df]$/, '');
  assert.equal(i.url, `https://playgroundtw.com/${id}/`); assert.equal(i.text.includes('贏我'), m[3] === 'true', m[1] + ' 的越少越好和 SQL 不一致（改 pg-board.js 的 LOW）');
  assert.equal(i.text.includes('今日挑戰'), m[1].endsWith('_d'));
}
assert.equal(B.shareInfo('goldfish', 1234).text, '我在《夜市撈撈樂》拿到 1,234 分，你能超過嗎？');
assert.equal(B.shareInfo('goldfish_d', 900, Date.UTC(2026, 11, 14, 16, 1)).text, '我在《夜市撈撈樂》今日挑戰 12/15 拿到 900 分，你能超過嗎？');   // 台灣午夜換日
assert.equal(B.shareInfo('nope', 1), null); B.shareRow('zombie', 5, null);
// 8b. 離線補傳：存最好的一筆、連上網補送後清掉；今日題過期就丟；伺服器拒收的不重送、斷線的留著
{ const good = ctx.fetch, q = () => JSON.parse(store['pg.queue'] || '{}'), w = ms => new Promise(r => setTimeout(r, ms)); calls.length = 0;
  ctx.fetch = async () => { throw new TypeError('Failed to fetch') };
  await assert.rejects(B.legacy('zb_submit', { p_device: d, p_name: '小明', p_score: 900, p_kills: 1 })); assert.equal(q().zombie.score, 900);
  B.enqueue('metro', 300); B.enqueue('metro', 500); B.enqueue('metro', 400); assert.equal(q().metro.score, 500);
  B.enqueue('golf', 300040); B.enqueue('golf', 280040); B.enqueue('golf', 290040); assert.equal(q().golf.score, 280040);   // 越少越好
  B.enqueue('goldfish_d', 700, { fish: 7 }); assert.equal(await B.flush(), 0); assert.equal(Object.keys(q()).length, 4);
  const o = q(); o.metro_d = { score: 5, day: '01/01' }; store['pg.queue'] = JSON.stringify(o); ctx.fetch = good;
  assert.equal(await B.flush(), 4); assert.deepEqual(q(), {});
  assert.deepEqual(calls.map(c => c[1].p_game).sort(), ['goldfish_d', 'golf', 'metro', 'zombie']); assert.deepEqual(calls.find(c => c[1].p_game === 'goldfish_d')[1].p_extra, { fish: 7 });
  B.enqueue('metro', 9e9); ctx.fetch = async () => ({ ok: false, status: 400, json: async () => ({ message: 'bad score' }) }); assert.equal(await B.flush(), 0); assert.deepEqual(q(), {}); ctx.fetch = good; calls.length = 0 }
// 9. 換一款玩：推薦名單都有設定和封面；不推薦自己、優先沒玩過的
for (const p of B.PICKS) { assert(B.GAMES[p], '推薦名單沒有這款：' + p); assert(fs.existsSync(root + 'covers/' + p + '.webp'), '推薦缺封面：' + p) }
store['pg.recent'] = JSON.stringify(B.PICKS.slice(0, 5));
for (const g of Object.keys(B.GAMES)) { const a = B.picks(g); assert.equal(new Set(a).size, 3); assert(!a.includes(g) && !a.some(x => B.PICKS.slice(0, 5).includes(x)), g) }
// 10. 加到桌面提示不能在遊戲中自動跳出來
assert(/auto&&home&&/.test(fs.readFileSync(root + 'pg-install.js', 'utf8')), 'pg-install 只有首頁能自動出現');
// 11. 離線快取：SHELL 的檔案都在、版號和首頁用的一致（不一致的話離線會缺檔或裝不起來）
const sw = fs.readFileSync(root + 'sw.js', 'utf8'), home = fs.readFileSync(root + 'index.html', 'utf8');
for (const [, u] of sw.match(/SHELL = \[(.*?)\]/)[1].matchAll(/'([^']+)'/g)) { if (u !== '/') assert(fs.existsSync(root + u.slice(1).split('?')[0]), 'sw.js 快取清單缺檔：' + u); if (u.includes('?v=')) assert(home.includes(u.slice(1)), 'sw.js 版號和首頁不一致：' + u) }
assert.equal(sw.match(/C = '([^']+)'/)[1], fs.readFileSync(root + 'pwa.js', 'utf8').match(/caches\.open\('([^']+)'\)/)[1], 'sw.js 和 pwa.js 的快取名要一致');
console.log(`pg-board：${ok} 款遊戲設定一致（${dual} 款有今日題小榜）✅ 全部通過`);
// 12. 分享：玩笑句每款都有、版號一致、挑戰連結解析與輸贏、QR 尺寸
{ const S = fs.readFileSync(root + 'pg-share.js', 'utf8'), c2 = { TextEncoder }; vm.createContext(c2); vm.runInContext(S, c2); const P = c2.PGShare;
  for (const g of Object.keys(B.GAMES)) assert(P.LINES[g] && [...P.LINES[g]].length <= 22, g + ' 缺分享玩笑句或超過 22 字（pg-share.js 的 LINES）');
  for (const g of Object.keys(P.LINES)) assert(B.GAMES[g], 'LINES 多了不存在的遊戲 ' + g);
  const v = src.match(/PSV = (\d+)/)[1]; for (const [n, t] of [['index.html', home], ['sw.js', sw]]) assert(t.includes('pg-share.js?v=' + v), n + ' 的 pg-share.js 版號要和 PSV 一致');
  const T = Date.UTC(2026, 11, 15, 4), p = (id, q) => B.parseVs(id, q, T);
  assert.equal(p('goldfish', '?x=1'), null); assert.equal(p('goldfish', '?vs=abc'), null); assert.equal(p('nope', '?vs=5'), null); assert.equal(p('zombie', '?vs=5&d=1215'), null);
  const a = p('goldfish', '?vs=872'), d1 = p('goldfish', '?vs=900&d=1215'), d0 = p('goldfish', '?vs=900&d=1214'), g9 = p('tiaoqi', '?vs=30');
  assert.deepEqual([a.g, a.s, a.old, d1.g, d1.old, d0.old], ['goldfish', 872, false, 'goldfish_d', false, true]);
  assert.deepEqual([B.judge('goldfish', 902, a), B.judge('goldfish', 872, a), B.judge('goldfish', 800, a), B.judge('goldfish_d', 902, a), B.judge('goldfish_d', 950, d0), B.judge('tiaoqi', 28, g9), B.judge('tiaoqi', 31, g9)], [1, 0, -1, null, null, 1, -1]);
  const f = p('golf', '?vs=120&m=f'); assert.deepEqual([f.g, B.judge('golf_f', 150, f), B.judge('golf', 150, f), p('golf', '?vs=300040').g, p('goldfish', '?vs=5&m=f')], ['golf_f', 1, null, 'golf', null]);
  assert.equal(B.shareInfo('golf_f', 120).text, '我在《糖果高爾夫》自由模式 拿到 120 分，你能超過嗎？'); assert.equal(B.conf('goldfish_f'), null);
  assert.equal(B.vsText('goldfish', 902, a), '贏朋友 30 分！'); assert.equal(B.vsText('goldfish_d', 902, a), '');
  const m = P.qr('https://playgroundtw.com/breakfast/?vs=123456789012&d=1215'); assert(m.length === 33 && m.every(r => r.length === 33 && r.every(x => x === 0 || x === 1))); assert.equal(P.qr('x'.repeat(79)), null);
  console.log('分享：' + Object.keys(P.LINES).length + ' 句、挑戰連結、QR ✅') }
// 合輯：games.json 標 in 的遊戲，返回要回到同一個合輯頁
{ for (const g of JSON.parse(fs.readFileSync(root + 'games.json', 'utf8'))) { const h = B.hubOf(g.id), hub = g.in && fs.readFileSync(root + g.in + '/index.html', 'utf8').includes('data-hub'); assert.equal(h ? h[0] : null, hub ? g.in : null, g.id + '：pg-board.js 的 HUBS 和 games.json 的 in 對不上') }
  console.log('合輯返回 ✅') }
