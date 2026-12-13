// 全站排行榜共用模組測試：語法、每款接上的遊戲都有設定＋SQL 上下限、送分流程（假 fetch＋假 DOM）
import fs from 'fs'; import vm from 'vm'; import assert from 'assert';
const root = new URL('../', import.meta.url).pathname;
const src = fs.readFileSync(root + 'pg-board.js', 'utf8');
const sql = fs.readFileSync(root + '_dev/supabase/pg_scores.sql', 'utf8');
const store = {}, calls = [];
const ctx = { localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => store[k] = String(v) }, crypto: { randomUUID: () => '12345678-aaaa-bbbb-cccc-1234567890ab' } };
ctx.fetch = async (url, o) => { const fn = url.split('/').pop(), b = JSON.parse(o.body); calls.push([fn, b]);
  const r = fn === 'pg_board' ? { top: [{ k: 'x', name: 'A', score: 5, me: true, rk: 1 }], mine: { rk: 1 }, total: 1 } : { res: 'best' };
  return { ok: true, status: 200, json: async () => r } };
vm.createContext(ctx); vm.runInContext(src, ctx);
const B = ctx.PGBoard; let ok = 0;
// 1. 每款有 GAMES 設定的遊戲：SQL pg_games 有一筆、遊戲 index.html 有載入並呼叫 submit
for (const g of Object.keys(B.GAMES)) {
  assert.match(sql, new RegExp(`\\('${g}',\\s*-?\\d+,\\s*\\d+,\\s*(true|false)`), `SQL 少了 ${g}`);
  const html = fs.readFileSync(root + g + '/index.html', 'utf8'), js = html + (fs.existsSync(root + g + '/app.js') ? fs.readFileSync(root + g + '/app.js', 'utf8') : '');
  assert(html.includes('src="../pg-board.js"'), g + ' 沒載入 pg-board.js');
  assert(js.includes(`PGBoard.submit('${g}'`) || js.includes('PGBoard.legacy(fn,body)'), g + ' 沒接上排行榜');
  assert.equal(typeof B.GAMES[g].f(1234), 'string'); ok++;
}
// 2. 反過來：SQL 有的遊戲 GAMES 也要有
for (const m of sql.matchAll(/^\s*\('([a-z0-9_]+)',\s*-?\d+/gm)) assert(B.GAMES[m[1]], 'GAMES 少了 ' + m[1]);
// 3. 格式
assert.equal(B.GAMES.wash.f(3 * 10000 + 9999 - 123), '★★★ 12.3 秒');
assert.equal(B.GAMES.balloon.f(8750), '87.5%');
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
// 7. 舊榜轉接：gf_submit → pg_submit（附加欄位進 extra）、golf 組合分、boba 榜的 week、檢舉用 k
calls.length = 0;
await B.legacy('gf_submit', { p_device: d, p_name: '小明', p_score: 900, p_fish: 9 });
assert.deepEqual(calls[0][1], { p_game: 'goldfish', p_device: d, p_name: '小明', p_score: 900, p_extra: { score: 900, fish: 9 } });
await B.legacy('golf_submit', { p_device: d, p_name: '小明', p_strokes: 3, p_sec: 42, p_par: 3 }); assert.equal(calls[1][1].p_score, 30042);
const bd = await B.legacy('boba_board', { p_device: d, p_scope: 'week' }); assert.equal(calls[2][1].p_scope, 'week'); assert.equal(bd.top[0].id, 'x');
await B.legacy('zb_board', { p_device: d }); assert.equal(calls[3][1].p_scope, 'all');
await B.legacy('gf_report', { p_id: 'x', p_device: d }); assert.deepEqual(calls[4][1], { p_game: 'goldfish', p_key: 'x', p_device: d });
await assert.rejects(B.legacy('nope_submit', {}));
console.log(`pg-board：${ok} 款遊戲設定一致 ✅ 全部通過`);
