// 熱炒店喊菜檢查：node stirfry/_dev/test.mjs
import fs from "fs"; import path from "path"; import vm from "vm"; import { fileURLToPath } from "url";
const dir = fileURLToPath(new URL("../", import.meta.url)), rd = f => fs.readFileSync(path.join(dir, f), "utf8");
const fails = [], check = (ok, m) => { if (!ok) fails.push(m) };
const app = rd("app.js"), core = rd("core.js");
for (const [n, s] of [["core.js", core], ["app.js", app], ["sw.js", rd("sw.js")]]) try { new vm.Script(s) } catch (e) { check(false, n + " 語法錯誤：" + e.message) }
for (const f of ["manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable.png", "apple-touch-icon.png", "_dev/games-entry.json"]) check(fs.existsSync(path.join(dir, f)), "少了 " + f);
JSON.parse(rd("manifest.webmanifest")); JSON.parse(rd("_dev/games-entry.json"));
check(!/document\.|window\.|localStorage|Math\.random/.test(core), "core.js 不能碰 DOM、localStorage 或 Math.random");
for (const k of app.matchAll(/ls\.(?:get|set)\('([^']+)'/g)) check(/^(sf\.|pg\.)/.test(k[1]), "localStorage 前綴要是 sf.：" + k[1]);
for (const f of ["core.js", "app.js"]) check(rd("sw.js").includes('"' + f + '"'), "sw.js 快取清單少了 " + f);
check(/PGBoard\.submit\('stirfry'/.test(app), "結算要呼叫 PGBoard.submit('stirfry')");
check(fs.readFileSync(path.join(dir, "../pg-board.js"), "utf8").includes("stirfry:"), "pg-board.js GAMES 少了 stirfry");

const ctx = {}; vm.createContext(ctx);
vm.runInContext(core + ";this.X={TWISTS,pickTwist,DISHES,NIGHT,newGame,step,listen,shout,serve,toss,score,makeOrder,rngOf,dailySeed}", ctx);
const X = ctx.X;

// 客人講的話照簡稱＋改口拆回來，要等於真正的單
function parse(sp) {
  const names = []; X.DISHES.forEach((d, i) => [d.n, ...d.a].forEach(a => names.push([a, i]))); names.sort((a, b) => b[0].length - a[0].length);
  const find = s => { for (const [a, i] of names) if (s.startsWith(a)) return i; return -1 };
  let [main, fix] = sp.split("……啊"); main = main.slice(main.indexOf("，") + 1);
  const o = []; for (let s of main.split("、")) { const i = find(s); if (i >= 0) o.push(i) }
  if (fix) { const [a, b] = fix.split("不要了，換"); const i = find(a), j = find(b); o[o.indexOf(i)] = j }
  return o;
}
const R = X.rngOf("t");
for (let n = 0; n < 2000; n++) { const t = R() * X.NIGHT, o = X.makeOrder(R, t), p = parse(o.speech); check(JSON.stringify(p) === JSON.stringify(Array.from(o.order)), "聽得懂的話要對得上單：" + o.speech); check(new Set(o.order).size === o.order.length, "同一張單不能重複菜"); if (fails.length) break }

// 機器人：err＝記錯一道的機率
function play(seed, err, tw, M = X, slow = 0) {
  const G = M.newGame(seed, tw), r = M.rngOf(seed + "bot"); let cd = 0;
  while (!G.over) {
    M.step(G, 1 / 30); cd -= 1 / 30; if (cd > 0) continue; cd = 0.6 + slow;
    const T = G.tables.find(t => t.st === "call");
    if (T) { const o = Array.from(T.order); if (r() < err) o[0] = (o[0] + 1) % 12; M.shout(G, T.id, o); cd = 2.5 + o.length * .8 + slow * 3; continue }
    const d = G.pass[0]; if (d) { const t = G.tables.find(t => t.st === "wait" && t.want.includes(d.d)); t ? M.serve(G, d.uid, t.id) : M.toss(G, d.uid) }
  }
  return G;
}
const g1 = play("stirfry-2026-12-13", 0), g2 = play("stirfry-2026-12-13", 0), g3 = play("stirfry-2026-12-13", .5);
check(X.score(g1) === X.score(g2), "同一天要可重現");
check(X.score(g1) > 4000, "記對的機器人一晚要賺 > 4000，實際 " + X.score(g1));
check(X.score(g3) < X.score(g1), "記錯要賺比較少");
check(X.score(g1) < 30000, "分數上限 30000，實際 " + X.score(g1));
// 上錯桌被念
const G = X.newGame("x"); X.step(G, 2); const T = G.tables.find(t => t.st === "call"); X.shout(G, T.id, [T.order[0]]); for (let i = 0; i < 300; i++) X.step(G, 1 / 30);
const other = G.tables.find(t => t !== T); check(X.serve(G, G.pass[0].uid, other.id) === "wrong" && G.scold === 1, "上錯桌要被念");
// 今日挑戰完全不變：和 2026-12-29 main 版比 20 天（單子內容與機器人分數）
const old = {}; vm.createContext(old); vm.runInContext(rd("_dev/fixtures/core-2026-12-29.js") + ";this.X={newGame,step,shout,serve,toss,score,rngOf,dailySeed,makeOrder}", old);
for (let d = 0; d < 20; d++) { const seed = X.dailySeed(Date.UTC(2026, 11, 1) + d * 864e5); check(seed === old.X.dailySeed(Date.UTC(2026, 11, 1) + d * 864e5), "每日種子");
  const a = play(seed, .1), b = play(seed, .1, undefined, old.X); check(X.score(a) === old.X.score(b) && a.served === b.served && a.scold === b.scold, "今日挑戰要和舊版一樣：" + seed);
  const ra = X.rngOf(seed), rb = old.X.rngOf(seed); for (let i = 0; i < 30; i++) { const t = i * 6; check(JSON.stringify(X.makeOrder(ra, t)) === JSON.stringify(old.X.makeOrder(rb, t)), "今日單子要一樣") } }
// 劇本：至少 6 種、約四分之一平常日、不連續、同種子相同、10 個種子至少 8 種開局
check(X.TWISTS.length >= 7, "劇本至少 6 種"); for (const t of X.TWISTS) check(t.n.length <= 5 && t.d.length <= 14, "劇本名稱或說明太長：" + t.n);
{ let nm = 0; for (let k = 0; k < 2000; k++) { const t = X.pickTwist(X.rngOf("p" + k), "ball"); check(t.id !== "ball", "不連續同一種"); if (t.id === "normal") nm++ } check(nm > 380 && nm < 640, "平常日約四分之一：" + nm) }
{ const open = k => { const tw = X.pickTwist(X.rngOf("free-" + k + "tw")), G = X.newGame("free-" + k, tw); X.step(G, 14); return tw.id + G.tables.map(t => t.speech).join() }; check(open(7) === open(7), "同種子相同"); check(new Set(Array.from({ length: 10 }, (_, k) => open(k))).size >= 8, "10 個種子至少 8 種開局") }
// 公平：每種劇本新手／熟手各 20 局，分數中位數在平常日的 0.75～1.3 倍；不超過上限 30000
const med = a => a.sort((x, y) => x - y)[a.length >> 1], tab = [], base = {};
for (const t of X.TWISTS) { const lo = [], hi = []; for (let i = 0; i < 20; i++) { const a = play("free-" + i, .3, t, X, .5), b = play("free-" + i, .02, t); lo.push(X.score(a)); hi.push(X.score(b)); check(a.over && b.over, "要能打完"); check(X.score(b) < 30000, "上限") }
  if (t.id === "normal") { base.lo = med(lo); base.hi = med(hi) } const rl = med(lo) / base.lo, rh = med(hi) / base.hi; tab.push(t.n + "\t新手 " + rl.toFixed(2) + "\t熟手 " + rh.toFixed(2)); if (!process.env.TW) check(rl >= .75 && rl <= 1.3 && rh >= .75 && rh <= 1.3, t.n + " 分數比例 " + rl.toFixed(2) + " / " + rh.toFixed(2)) }
console.log(tab.join("\n"));
console.log("perfect", X.score(g1), "sloppy", X.score(g3), "scold", g1.scold, g3.scold);
if (fails.length) { console.log("✗ 熱炒店喊菜\n" + fails.join("\n")); process.exit(1) } else console.log("✓ 熱炒店喊菜測試通過");
