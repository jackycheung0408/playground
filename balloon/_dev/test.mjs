// 夜市射氣球檢查：node balloon/_dev/test.mjs
import fs from "fs";import path from "path";import os from "os";import vm from "vm";import {spawnSync} from "child_process";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8");
const fails=[],check=(ok,msg)=>{if(!ok)fails.push(msg)};
const js=[...html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join("\n;\n"),td=fs.mkdtempSync(path.join(os.tmpdir(),"balloon-")),tmp=path.join(td,"c.js");fs.writeFileSync(tmp,js);
const r=spawnSync("node",["--check",tmp],{encoding:"utf8"});fs.rmSync(td,{recursive:true});check(r.status===0,"程式語法錯誤：\n"+r.stderr);
check(!/supabase|debugger/i.test(html),"不該有 Supabase 或除錯碼");
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js","_dev/games-entry.json"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
JSON.parse(fs.readFileSync(path.join(dir,"manifest.webmanifest")));JSON.parse(fs.readFileSync(path.join(dir,"_dev/games-entry.json")));
const core=html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];check(!/document|window|localStorage/.test(core),"核心不能碰 DOM");
const ctx={};vm.createContext(ctx);vm.runInContext(core+";Object.assign(this,{Game,BL,DOLLS,dayKey,dailySeed,tierOf,better,pickDoll,mulberry})",ctx);
const {Game,BL,DOLLS,dayKey,dailySeed,tierOf,better,pickDoll,mulberry}=ctx;
const art=html.match(/const ART=\{([\s\S]*?)\};\nconst svg/)[1];
for(const d of DOLLS)check(new RegExp("(^|\\n) "+d.id+":").test(art),"娃娃沒有圖："+d.id);
check(new Set(DOLLS.map(d=>d.id)).size===16,"娃娃要 16 款、id 不重複");
// 機器人：smart＝算好風與提前量；dumb＝直接點氣球；every＝幾秒一發
function play(seed,smart,every,dt=1/60){const g=new Game(seed),r=mulberry(seed^99);let next=.5;
  for(let i=0;i<20000&&!g.over;i++){if(g.t>=next&&g.t<BL.DUR){const up=g.slots.filter(s=>s.at<=g.t),s=up[Math.floor(r()*up.length)];const p=g.pos(s,smart?g.t+BL.FLY:g.t);g.shoot(p.x-(smart?g.windAt(g.t)*BL.DRIFT:0),p.y);next+=every}g.step(dt)}return g}
let a=0,b=0;for(let i=0;i<100;i++){const s=play(i+1,true,1),d=play(i+1,false,1);check(s.over&&d.over&&s.fly.length===0,"時間到要結束、子彈要落完");a+=s.hits/s.shots;b+=d.hits/d.shots}
console.log(`  100 面牆：看風瞄準命中 ${a.toFixed(0)}%、直接點命中 ${b.toFixed(0)}%`);
check(a>98,"算準風與提前量應該幾乎全中："+a);check(b<65,"直接點不該太容易："+b);check(b>15,"直接點太難："+b);
// 每日種子
const S=dailySeed("2026-12-10"),x=play(S,false,.9),y=play(S,false,.9);check(JSON.stringify(x)===JSON.stringify(y),"同一天同操作結果要一樣");
check(JSON.stringify(new Game(S).rows)!==JSON.stringify(new Game(dailySeed("2026-12-11")).rows),"不同天牆要不同");
const A=new Game(S),B=play(S,true,.5);check(JSON.stringify(A.winds)===JSON.stringify(B.winds)&&JSON.stringify(A.pos(A.slots[3],30))===JSON.stringify(B.pos(B.slots[3],30)),"牆與風不能被玩家打法影響");
check(dayKey(Date.UTC(2026,11,9,15,59))==="2026-12-09"&&dayKey(Date.UTC(2026,11,9,16,0))==="2026-12-10","換日要用台灣午夜");
for(let i=0;i<500;i++){const w=new Game(i).winds;check(w.every((v,k)=>v&&Math.abs(v)<=5&&Number.isInteger(v)&&v!==w[k-1]),"風要 1～5 級且每段不同");check(Math.abs(w[0])<=2,"開場風要小")}
for(let i=0;i<40;i++){const g=new Game(i);for(let t=0;t<61;t+=.5)for(const s of g.slots){const p=g.pos(s,t);check(p.x>15&&p.x<345&&p.y>26&&p.y<474,"氣球跑出牆外")}}
// 最低發數、比較、射速、結束後不能開槍
check(!better({hits:1,shots:1},null)&&!better({hits:29,shots:29},{hits:10,shots:30}),"沒打滿發數不能算");
check(better({hits:30,shots:30},{hits:99,shots:100})&&better({hits:60,shots:60},{hits:30,shots:30})&&!better({hits:30,shots:30},{hits:30,shots:30}),"命中率優先、同率比命中數");
const g=new Game(5);check(!!g.shoot(10,10)&&!g.shoot(10,10),"要有射擊間隔");g.step(.31);check(!!g.shoot(10,10)&&g.shots===2,"間隔後可再射");
const z=new Game(6);z.step(59.9);z.shoot(180,250);z.step(.15);check(!z.over&&!z.shoot(1,1),"時間到不能再射，但飛行中的子彈要算");z.step(.5);check(z.over&&z.ev.length===1,"最後一發要落地");
check([0,7,8,20,35,55,200].map(tierOf).join()==="0,0,1,2,3,4,4","娃娃門檻不對");check(pickDoll(7,{},Math.random)===null,"7 張票沒有娃娃");
const own={};for(let i=0;i<200;i++)for(const p of BL.TIERS){const d=pickDoll(p,own,Math.random);own[d.id]=1}check(Object.keys(own).length===16,"每隻娃娃都要拿得到");
if(fails.length){console.log("❌ 測試失敗：\n- "+[...new Set(fails)].join("\n- "));process.exit(1)}console.log("✅ 全部通過");
