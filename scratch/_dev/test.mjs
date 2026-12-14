// 刮刮樂老闆檢查：node scratch/_dev/test.mjs
import fs from "fs"; import path from "path"; import vm from "vm"; import { fileURLToPath } from "url";
const dir = fileURLToPath(new URL("../", import.meta.url)), rd = f => fs.readFileSync(path.join(dir, f), "utf8");
const fails = [], check = (ok, m) => { if (!ok) fails.push(m) }, verbose = process.argv.includes("-v");
const html = rd("index.html"), app = rd("app.js"), core = rd("core.js");
for (const [n, s] of [["core.js", core], ["app.js", app], ["sw.js", rd("sw.js")]]) try { new vm.Script(s) } catch (e) { check(false, n + " 語法錯誤：" + e.message) }
for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) try { new vm.Script(m[1]) } catch (e) { check(false, "index.html 語法錯誤：" + e.message) }
for (const f of ["manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable.png", "apple-touch-icon.png", "sw.js", "_dev/games-entry.json"]) check(fs.existsSync(path.join(dir, f)), "少了 " + f);
JSON.parse(rd("manifest.webmanifest")); JSON.parse(rd("_dev/games-entry.json"));
check(!/document\.|window\.|localStorage|Math\.random/.test(core), "core.js 不能碰 DOM、localStorage 或 Math.random");
for (const k of app.matchAll(/ls\.(?:get|set)\('([^']+)'/g)) check(/^(sc\.|pg\.)/.test(k[1]), "localStorage 前綴要是 sc.（共用的 pg.）：" + k[1]);
const sw = rd("sw.js"); for (const f of ["core.js", "app.js"]) check(sw.includes('"' + f + '"'), "sw.js 快取清單少了 " + f);
// 不可用真實彩券商品名
for (const bad of ["台灣彩券", "威力彩", "大樂透", "今彩", "樂透彩", "刮刮樂公司"]) check(!(core + html).includes(bad), "出現真實彩券名稱：" + bad);

const ctx = {}; vm.createContext(ctx); vm.runInContext(core + ";this.X={START_CASH,WHOLE,PACK,DAYS,hashStr,R,dayKeyAt,dailySeed,TICKETS,TT,prizeOf,winRate,payoutRate,layoutOf,judge,CUST,UPS,newShop,lvlOf,slotsOf,custCount,packCost,canBuyPack,buyPack,returnStock,upCost,buyUp,assets,openDay,custAt,orderOf,current,settle,endDay}", ctx);
const X = ctx.X;

// 1. 票面：照中獎金額排，判讀結果一致
check(Math.abs(X.winRate() - .3248) < 1e-9, "中獎率要約 32%");
for (const t of X.TICKETS) {
  const pr = X.payoutRate(t); check(pr > .6 && pr < 2.5, t.name + " 回饋率怪：" + pr.toFixed(2));
  for (let i = 0; i < 3000; i++) {
    const r = X.R("lay", t.id, i), u = r(), prize = i < 30 ? t.top : X.prizeOf(t, u), lay = X.layoutOf(t, prize, r), j = X.judge(t, lay);
    check(lay.cells.length === t.cells, t.name + " 格數不對");
    if (j.prize !== prize) { check(false, `${t.name} 第 ${i} 張：應中 ${prize}，票面判讀 ${j.prize}`); break }
    if (t.kind === "num") { const ns = lay.cells.map(c => c.n); check(new Set(ns).size === ns.length || prize, t.name + " 號碼重複") }
  }
}
// 2. 每日：可重現、台灣午夜換
check(X.dayKeyAt(Date.UTC(2026, 11, 12, 15, 59)) === "2026-12-12" && X.dayKeyAt(Date.UTC(2026, 11, 12, 16)) === "2026-12-13", "每日要以台灣午夜換");
const snap = dk => { const S = X.newShop("daily", X.dailySeed(dk), dk); X.buyPack(S, "mango"); X.buyPack(S, "chick"); X.openDay(S); return JSON.stringify(Array.from({ length: S.open.n }, (_, i) => X.custAt(S, i))) };
check(snap("2026-12-13") === snap("2026-12-13"), "同一天客人不一樣"); check(snap("2026-12-13") !== snap("2026-12-14"), "不同天客人一樣");

// 3. 進貨規則
{ const S = X.newShop("free", 1); S.cash = 99999; check(X.buyPack(S, "mango") && X.buyPack(S, "chick"), "一開始要能進兩種");
  check(X.canBuyPack(S, "boba") === "locked", "珍珠爆爆要 2 級店才解鎖"); X.S = S;
  S.up.lvl = 1; check(X.buyPack(S, "boba"), "2 級店三格"); S.up.lvl = 2; S.stock = { mango: 10, chick: 10 }; check(X.canBuyPack(S, "typh") === "", "3 級店可進颱風假");
  S.up.lvl = 0; check(X.canBuyPack(S, "boba") === "locked" && X.canBuyPack(S, "mango") === "", "已上架的可以續進");
  const c0 = S.cash; X.returnStock(S, "mango"); check(S.cash === c0 + 160 && !S.stock.mango, "退貨退回進價");
  S.cash = 10; S.stock = { mango: 10, chick: 10 }; check(X.canBuyPack(S, "chick") === "cash", "錢不夠不能進");
  const T = X.newShop("free", 2); X.openDay(T); const o = X.settle(T, null); check(o.o.leave === "empty" && T.pop === 8, "沒貨客人走掉、人氣 -2") }

// 4. 機器人經營
function bot(S, opt = {}) {
  const want = () => Math.ceil(X.custCount(S) * 2.2);
  if (opt.up !== false) for (const id of ["lvl", "nail", "light", "cat", "board", "ac"]) { const c = X.upCost(S, id); if (c != null && S.cash > c * (opt.greedy || 2.2)) X.buyUp(S, id) }
  const avail = X.TICKETS.filter(t => t.lvl <= X.lvlOf(S)).slice(-X.slotsOf(S));
  for (const t of X.TICKETS) if (S.stock[t.id] > 0 && !avail.includes(t)) X.returnStock(S, t.id);
  let total = () => avail.reduce((a, t) => a + (S.stock[t.id] || 0), 0), k = 0;
  while (total() < want() && k++ < 40) { const t = avail[k % avail.length]; if (!X.buyPack(S, t.id)) break }
  X.openDay(S); let g = 0; while (S.open.ci < S.open.n && g++ < 50) X.settle(S, opt.slow ? 9 : 4);
  return X.endDay(S);
}
let maxDaily = 0, minDaily = 1e9, sumDaily = 0;
const N = 200;
for (let i = 0; i < N; i++) {
  const dk = X.dayKeyAt(Date.UTC(2026, 11, 13) + i * 864e5), S = X.newShop("daily", X.dailySeed(dk), dk);
  while (!S.done) bot(S, { greedy: 3 });
  const a = X.assets(S); maxDaily = Math.max(maxDaily, a); minDaily = Math.min(minDaily, a); sumDaily += a;
  check(S.phase === "done" && S.day === 8, "每日 7 天要結束");
  check(a <= 3000 + S.stats.sold * 400 + S.stats.wins * 5000, "每日分數超出 SQL 合理範圍：" + a);
  check(a <= 300000, "每日分數超過上限 300000：" + a);
}
console.log(`  每日 7 天機器人總資產：最低 ${minDaily}、平均 ${Math.round(sumDaily / N)}、最高 ${maxDaily}`);
check(sumDaily / N > X.START_CASH * 1.15, "7 天平均要賺錢");
{ // 慢手比快手少賺
  const run = slow => { let s = 0; for (let i = 0; i < 40; i++) { const S = X.newShop("daily", "cmp" + i); while (!S.done) bot(S, { slow, greedy: 3 }); s += X.assets(S) } return s };
  check(run(false) > run(true), "手速快要賺比較多") }
{ // 無限經營：60 天內能升到 5 級店
  let lv = 0, days = []; for (let i = 0; i < 20; i++) { const S = X.newShop("free", "free" + i); let d = 0; while (d++ < 120 && X.lvlOf(S) < 5) bot(S); days.push(d); if (X.lvlOf(S) >= 5) lv++ }
  days.sort((a, b) => a - b); console.log(`  無限經營升到 5 級店：中位數第 ${days[10]} 天（${lv}/20 家在 120 天內做到）`);
  check(lv >= 15, "無限經營要升得到 5 級店"); check(days[10] >= 15, "升太快了：" + days[10]) }
// 4b. 雙榜：自由挑戰（隨機種子 7 天）上主榜、今日挑戰上 scratch_d；舊自畫榜要刪光
{ const app = fs.readFileSync(path.join(dir, "app.js"), "utf8"), html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
  check(/PGBoard\.submit\('scratch', score,/.test(app) && /PGBoard\.submitDaily\('scratch', score,/.test(app) && /PGBoard\.open\('scratch'\)/.test(app), "雙榜：自由挑戰送 submit、今日挑戰送 submitDaily、🏆 開 PGBoard.open");
  check(!/PGBoard\.legacy|rpc\('sc_|mBoard/.test(app + html), "舊自畫榜（sc_submit／mBoard）要刪掉");
  check(/id="tRun"/.test(html) && html.indexOf('id="tRun"') < html.indexOf('id="tDaily"'), "主按鈕要是自由挑戰，今日挑戰第二");
  const S = X.newShop("run", "run-1"); while (!S.done) bot(S); check(S.day > X.DAYS && X.assets(S) <= 300000, "自由挑戰也是 7 天結束、分數在上限內") }
// 5. SQL 上限要和這裡一致
const sql = fs.readFileSync(path.join(dir, "_dev/supabase/sc_daily.sql"), "utf8");
check(/score between 0 and 300000/.test(sql) && /score <= 3000 \+ sold\*400 \+ wins\*5000/.test(sql), "SQL 上限要和測試一致");

if (fails.length) { console.error("✗ 刮刮樂老闆\n" + [...new Set(fails)].join("\n")); process.exit(1) } console.log("✓ 刮刮樂老闆：全部通過");
