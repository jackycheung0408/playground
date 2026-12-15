// 搶紅包檢查：node redpacket/_dev/test.mjs
import fs from "fs"; import path from "path"; import vm from "vm"; import { fileURLToPath } from "url";
const dir = fileURLToPath(new URL("../", import.meta.url)), rd = f => fs.readFileSync(path.join(dir, f), "utf8");
const fails = [], check = (ok, m) => { if (!ok) fails.push(m) };
const app = rd("app.js"), core = rd("core.js"), sw = rd("sw.js");
for (const [n, s] of [["core.js", core], ["app.js", app], ["sw.js", sw]]) try { new vm.Script(s) } catch (e) { check(false, n + " 語法錯誤：" + e.message) }
for (const f of ["manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable.png", "apple-touch-icon.png", "_dev/games-entry.json", "../covers/redpacket.webp"]) check(fs.existsSync(path.join(dir, f)), "少了 " + f);
JSON.parse(rd("manifest.webmanifest")); JSON.parse(rd("_dev/games-entry.json"));
check(!/document\.|window\.|localStorage|Math\.random/.test(core), "core.js 不能碰 DOM／localStorage／Math.random");
for (const k of app.matchAll(/ls\.(?:get|set)\('([^']+)'/g)) check(/^(rp\.|pg\.)/.test(k[1]), "localStorage 前綴要 rp.：" + k[1]);
for (const f of ["core.js", "app.js"]) check(sw.includes('"' + f + '"'), "sw.js 少了 " + f);
check(rd("../pg-board.js").includes("redpacket:"), "pg-board.js GAMES 少了 redpacket");
const ctx = {}; vm.createContext(ctx);
vm.runInContext(core + ";this.X={W,H,TIME,newGame,step,swipe,MAX_SCORE}", ctx);
const X = ctx.X, DT = 1 / 60;
// 機器人：每幀對每個紅包劃一小段（不碰泡泡）
function play(seed, greedy) {
  const G = X.newGame(seed);
  while (!G.over) {
    X.step(G, DT);
    for (const o of [...G.objs]) if (o.y < X.H - 20 && o.y > 60 && (greedy || o.kind === 'pk' && !o.empty || o.kind === 'god')) {
      const near = G.objs.some(q => q.kind === 'q' && Math.hypot(q.x - o.x, q.y - o.y) < q.r + 6);
      if (!greedy && near) continue;
      X.swipe(G, o.x - 2, o.y, o.x + 2, o.y);
    }
  }
  return G;
}
const a = play(7), b = play(7); check(a.money === b.money, "同種子要可重現");
let sum = 0, mx = 0; for (let s = 1; s <= 20; s++) { const g = play(s); sum += g.money; mx = Math.max(mx, g.money) }
const avg = sum / 20; console.log("聰明機器人平均 $" + Math.round(avg) + "，最高 $" + mx);
check(avg > 20000, "好好玩應該搶得到 2 萬以上");
check(mx < X.MAX_SCORE, "分數上限 " + X.MAX_SCORE + " 太低：" + mx);
const g = play(3, true); check(g.asked > 0 && g.money < play(3).money, "亂劃會被問住、分數較低（" + g.money + "）");
// 被問住時劃不到
const G = X.newGame(1); G.stun = 1; G.objs.push({ kind: 'pk', x: 100, y: 100, r: 30, val: 100, alive: true });
check(X.swipe(G, 90, 100, 110, 100).length === 0, "卡住時不能搶");
if (fails.length) { console.log("✗ 搶紅包\n- " + fails.join("\n- ")); process.exit(1) } else console.log("✓ 搶紅包 測試通過");
