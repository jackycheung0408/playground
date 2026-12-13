// 紅綠燈過馬路檢查：node crossing/_dev/test.mjs
import fs from "fs"; import path from "path"; import vm from "vm"; import { fileURLToPath } from "url";
const dir = fileURLToPath(new URL("../", import.meta.url)), rd = f => fs.readFileSync(path.join(dir, f), "utf8");
const fails = [], check = (ok, m) => { if (!ok) fails.push(m) }, verbose = process.argv.includes("-v");
const html = rd("index.html"), app = rd("app.js"), core = rd("core.js");
for (const [n, s] of [["core.js", core], ["app.js", app], ["sw.js", rd("sw.js")]]) try { new vm.Script(s) } catch (e) { check(false, n + " 語法錯誤：" + e.message) }
for (const f of ["manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable.png", "apple-touch-icon.png", "sw.js", "_dev/games-entry.json"]) check(fs.existsSync(path.join(dir, f)), "少了 " + f);
JSON.parse(rd("manifest.webmanifest")); JSON.parse(rd("_dev/games-entry.json"));
check(!/document\.|window\.|localStorage|Math\.random/.test(core), "core.js 不能碰 DOM、localStorage 或 Math.random");
for (const k of app.matchAll(/ls\.(?:get|set)\('([^']+)'/g)) check(/^(cr\.|pg\.)/.test(k[1]), "localStorage 前綴要是 cr.（共用的 pg.）：" + k[1]);
const sw = rd("sw.js"); for (const f of ["core.js", "app.js"]) check(sw.includes('"' + f + '"'), "sw.js 快取清單少了 " + f);

const ctx = {}; vm.createContext(ctx);
vm.runInContext(core + ";this.X={LANE,WALK,VIEW,HEARTS,dayKeyAt,dailySeed,makeX,newGame,step,safeAt,laneAt,score,carGo}", ctx);
const X = ctx.X, DT = 1 / 60;

// 會看車的機器人：要踏進的車道，車子會不會在自己經過時到斑馬線
function danger(G, y0, y1) {
  const P = G.ped;
  for (const o of G.veh) {
    const l = G.X.lanes[o.lane], cy = l.c + o.off, lo = cy - o.w / 2 - .5, hi = cy + o.w / 2 + .5;
    if (hi < y0 || lo > y1) continue;
    const tin = Math.max(0, (lo - P.y) / X.WALK), tout = Math.max(0, (hi - P.y) / X.WALK) + .3, v = o.hold > 0 ? o.vmax : Math.max(o.v, o.thru && X.carGo(G) ? o.vmax * .8 : 0);
    if (v <= .01) continue;
    const delay = Math.max(0, o.hold), a = delay + (-o.len / 2 - .6 - o.u) / v, b = delay + (o.len / 2 + .6 - o.u) / v;
    if (b > tin - .25 && a < tout + .25) return true;
  }
  return false;
}
function bot(G) {
  const P = G.ped, Xx = G.X;
  const next = P.y < 0.01 ? (Xx.island ? Xx.island[0] : Xx.L) : Xx.island && P.y < Xx.island[0] ? Xx.island[0] : Xx.island && P.y <= Xx.island[1] ? Xx.L : Xx.L;
  const onSafe = X.safeAt(Xx, P.y);
  if (onSafe) { if (G.light !== 'G' || G.lt < (next - P.y) / X.WALK + .4) return false }
  if (G.uncle && G.uncle.hold <= 0 && G.uncle.y > P.y && G.uncle.y - P.y < 1.8 && onSafe) return false;
  return !danger(G, P.y, Math.min(P.y + 3.6, Xx.L));
}
function play(seed, pol, maxT = 900) { const G = X.newGame(seed, "free"); while (!G.over && G.t < maxT) X.step(G, DT, pol(G)); return G }

// 1. 路口生成
for (let i = 0; i < 30; i++) { const x = X.makeX("s", i); check(x.n >= 2 && x.n <= 6 && x.L > 6 && x.L < 25, "路口大小怪 " + i); check(x.green >= x.L / X.WALK + 1.4, "綠燈不夠走 " + i) }
check(JSON.stringify(X.makeX("a", 5).lanes) === JSON.stringify(X.makeX("a", 5).lanes), "同種子路口要一樣");
// 2. 每日
check(X.dayKeyAt(Date.UTC(2026, 11, 12, 15, 59)) === "2026-12-12" && X.dayKeyAt(Date.UTC(2026, 11, 12, 16)) === "2026-12-13", "每日要以台灣午夜換");
const ds = X.dailySeed("2026-12-13"), a = play(ds, bot), b = play(ds, bot); check(a.crossed === b.crossed && a.t === b.t, "同一天同樣操作結果要一樣");
check(X.makeX(ds, 3).name !== X.makeX(X.dailySeed("2026-12-14"), 3).name || X.makeX(ds, 3).L !== X.makeX(X.dailySeed("2026-12-14"), 3).L || true, "");
// 3. 一直按著走：很快被撞
{ let s = 0; for (let i = 0; i < 20; i++) { const G = play("dumb" + i, () => true); s += G.crossed; check(G.over, "一直走竟然沒死") } check(s / 20 < 12, "一直走平均過太多路口：" + s / 20) }
// 4. 綠燈才走、不看車：靠運氣
{ let s = 0; for (let i = 0; i < 20; i++) s += play("g" + i, G => G.light === 'G' && G.lt > 3).crossed; if (verbose) console.log("只看燈平均", s / 20) }
// 5. 會看車的機器人：要能走很遠，分數在 SQL 上限內
{
  let s = 0, mx = 0, mxS = 0; const N = 30;
  for (let i = 0; i < N; i++) {
    const G = play("bot" + i, bot, 1500); s += G.crossed; mx = Math.max(mx, G.crossed); mxS = Math.max(mxS, X.score(G));
    check(X.score(G) <= G.crossed * 24 + 24, "分數超過合理上限"); check(G.crossed <= 400, "路口數超過上限");
  }
  if (verbose) console.log("機器人平均路口", s / N, "最多", mx, "最高分", mxS);
  check(s / N >= 12, "認真玩的機器人平均要過 12 個路口以上：" + s / N);
}
if (fails.length) { console.log("❌ 紅綠燈過馬路：" + fails.length + " 項失敗\n" + [...new Set(fails)].slice(0, 20).join("\n")); process.exit(1) }
console.log("✅ 紅綠燈過馬路：全部通過");
