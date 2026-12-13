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
vm.runInContext(core + ";this.X={DISHES,NIGHT,newGame,step,listen,shout,serve,toss,score,makeOrder,rngOf,dailySeed}", ctx);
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
function play(seed, err) {
  const G = X.newGame(seed), r = X.rngOf(seed + "bot"); let cd = 0;
  while (!G.over) {
    X.step(G, 1 / 30); cd -= 1 / 30; if (cd > 0) continue; cd = 0.6;
    const T = G.tables.find(t => t.st === "call");
    if (T) { const o = Array.from(T.order); if (r() < err) o[0] = (o[0] + 1) % 12; X.shout(G, T.id, o); cd = 2.5 + o.length * .8; continue }
    const d = G.pass[0]; if (d) { const t = G.tables.find(t => t.st === "wait" && t.want.includes(d.d)); t ? X.serve(G, d.uid, t.id) : X.toss(G, d.uid) }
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
console.log("perfect", X.score(g1), "sloppy", X.score(g3), "scold", g1.scold, g3.scold);
if (fails.length) { console.log("✗ 熱炒店喊菜\n" + fails.join("\n")); process.exit(1) } else console.log("✓ 熱炒店喊菜測試通過");
