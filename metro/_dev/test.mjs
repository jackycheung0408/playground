// 捷運擠車廂檢查：node metro/_dev/test.mjs
import fs from "fs";import path from "path";import os from "os";import vm from "vm";import {spawnSync} from "child_process";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8"),fails=[],check=(ok,m)=>{if(!ok)fails.push(m)};
const js=[...html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join("\n;\n"),tmp=path.join(os.tmpdir(),"metro-check.js");fs.writeFileSync(tmp,js);
const r=spawnSync("node",["--check",tmp],{encoding:"utf8"});check(r.status===0,"語法錯誤：\n"+r.stderr);
check(!/supabase|debugger/i.test(html),"不該有 Supabase 或除錯碼");check(/Date\.now\(\)\+8\*3600e3/.test(html),"每日要用台灣時間");
for(const f of["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
JSON.parse(fs.readFileSync(path.join(dir,"manifest.webmanifest"),"utf8"));JSON.parse(fs.readFileSync(path.join(dir,"_dev/games-entry.json"),"utf8"));
const core=html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];check(!/document|window|localStorage|Math\.random/.test(core),"核心不能碰 DOM 或 Math.random");
const ctx={};vm.createContext(ctx);vm.runInContext(core+";Object.assign(this,{Game,MT,KINDS,CARS,makeRun,hashStr,scoreOf,bonusOf,TWISTS,pickTwist,rng})",ctx);
const {Game,MT,KINDS,CARS,makeRun,hashStr,scoreOf,bonusOf,TWISTS,pickTwist,rng}=ctx;
// 每日種子
const s=hashStr("metro-2026-12-10");check(JSON.stringify(makeRun(s))===JSON.stringify(makeRun(s)),"同種子班車要一樣");
check(JSON.stringify(makeRun(s).list)!==JSON.stringify(makeRun(hashStr("metro-2026-12-11")).list),"隔天班車要不同");
const kinds=new Set(),cars=new Set();for(let i=0;i<60;i++){const u=makeRun(hashStr("d"+i));cars.add(u.car);u.list.forEach(p=>kinds.add(p.kind))}
check(kinds.size===Object.keys(KINDS).length&&cars.size===CARS.length,"每種乘客、車廂都要抽得到");
// 計分
check(bonusOf(50)===0&&bonusOf(51)===4&&scoreOf(100,80,2)===190&&scoreOf(0,0,5)===0,"計分公式不對");
// 夾到判定：正好放在門上
{const g=new Game(1);g.b.length=1;const b=g.b[0];b.x=180;b.y=220;g.sync(b);check(g.where(b)===1&&g.summary().clamped===1&&g.summary().score===0,"門口要算夾到");
 b.y=110;g.sync(b);check(g.where(b)===2,"車內要算上車");b.y=420;g.sync(b);check(g.where(b)===0,"月台要算沒上車");
 // 門框旁的牆擋得住：從左下硬拖穿牆
 const h=new Game(1);h.b.length=1;h.next=MT.LIST;const c=h.b[0];c.x=55;c.y=330;c.a=0;h.sync(c);h.grab(55,330);h.moveTo(55,100);for(let i=0;i<120;i++)h.step();check(h.where(c)===0,"不能穿牆上車")}
// 機器人：拖到門口再往裡塞
function play(seed,fast,o,G=Game){const g=o?new G(seed,o):new G(seed);let tgt=null,ph=0,t=0,n=0;
 while(!g.over){if(!g.drag){if(t--<=0){const w=g.b.filter(b=>b.y>MT.WB).sort((a,b)=>a.y-b.y)[0];if(w&&g.left>1.5){g.grab(w.c[0].x,w.c[0].y);ph=0;t=0}}}
  else{const b=g.drag.b;t++;if(ph===0){g.moveTo(180,Math.max(250,b.y-60>250?300:240));if(Math.abs(b.x-180)<14&&b.y<320){ph=1;t=0}}else g.moveTo([70,290,180][n%3],[60,60,90][n%3]);
   if(t>60||(ph===1&&t>25)){g.drop();n++;t=fast?8:30}}
  g.step();g.ev.length=0;
  for(const b of g.b)if(![b.x,b.y,b.a].every(Number.isFinite)){check(false,"座標壞掉 seed "+seed);return g}}
 return g}
let tot=0,lo=1e9,hi=0,ns=0,ra=0;const t0=Date.now(),N=12;
for(let i=0;i<N;i++){const g=play(i*7919+1,i%2),u=g.summary();check(g.over&&g.t===MT.DUR,"時間到要結束");
 for(const b of g.b)for(const c of b.c)if(c.x<MT.X0-30||c.x>MT.X1+30||c.y<MT.Y0-5||c.y>MT.H+5)check(false,"有人跑出場外 seed "+i);
 tot+=u.score;lo=Math.min(lo,u.score);hi=Math.max(hi,u.score);ns+=u.n;ra+=u.rate}
console.log(`  機器人 ${N} 局：平均 ${Math.round(tot/N)} 分（${lo}～${hi}）、${(ns/N).toFixed(1)} 人、乘載率 ${Math.round(ra/N)}%，${Date.now()-t0}ms`);
check(tot/N>120,"機器人拿不到分");
check(JSON.stringify(play(s,1).summary())===JSON.stringify(play(s,1).summary()),"同種子同操作結果要一樣");

// ===== 自由模式劇本 =====
{// 今日挑戰跟 main 版一模一樣（30 天班車＋機器人結果）
 const mh=path.join(dir,"_dev/main-core.html");let mainCore=null;
 const gs=spawnSync("git",["show","origin/main:metro/index.html"],{cwd:dir,encoding:"utf8"});
 if(gs.status===0)mainCore=gs.stdout.match(/<script id="core">([\s\S]*?)<\/script>/)[1];
 if(mainCore&&!/TWISTS/.test(mainCore)){const c2={};vm.createContext(c2);vm.runInContext(mainCore+";Object.assign(this,{Game,makeRun,hashStr})",c2);
  for(let d=1;d<=30;d++){const k="metro-2027-01-"+String(d).padStart(2,"0"),sd=hashStr(k);
   check(JSON.stringify(makeRun(sd))===JSON.stringify(c2.makeRun(sd)),"今日班車跟 main 不同 "+k);
   if(d<=2)check(JSON.stringify(play(sd,d%2).summary())===JSON.stringify(play(sd,d%2,null,c2.Game).summary()),"今日結果跟 main 不同 "+k)}}
 else console.log("  （略過 main 比對：main 已含劇本或抓不到）")}
{const a=new Game(123,{last:null}),b=new Game(123,{last:null});check(a.twist.id===b.twist.id&&JSON.stringify(a.run)===JSON.stringify(b.run),"同種子劇本要一樣");
 const op=new Set();for(let i=0;i<10;i++){const g=new Game(i*104729+7,{last:null});op.add(g.twist.id+JSON.stringify(g.run.list.slice(0,9).map(p=>p.kind))+g.run.car)}check(op.size>=8,"10 個種子開局要至少 8 種");
 let last=null,nn=0;for(let i=0;i<300;i++){const g=new Game(i+1,{last});check(g.twist.id!==last,"劇本不能連續一樣");if(g.twist.id==='normal')nn++;last=g.twist.id}
 check(nn>40&&nn<110,"平常日約 1/4："+nn);
 for(const t of TWISTS)check(t.n.length<=5&&t.d.length<=14,"劇本名稱太長 "+t.n);
 check(!new Game(1).twist,"今日挑戰不能有劇本")}
// 公平度：FAIR=1 node metro/_dev/test.mjs（每劇本新手／熟手各 NF 局，約 7 分鐘）；平常只每劇本打一局確認能打完
const FAIR=!!process.env.FAIR,NF=FAIR?+(process.env.NF||20):1,med=a=>{a=[...a].sort((x,y)=>x-y);return(a[a.length>>1]+a[(a.length-1)>>1])/2},FT=[];let base=null;
for(const t of TWISTS){if(process.env.ONLY&&t.id!=='normal'&&!process.env.ONLY.split(',').includes(t.id))continue;const r=[[],[]];for(let i=0;i<NF;i++)for(const f of FAIR?[0,1]:[TWISTS.indexOf(t)%2]){const g=play(i*7919+13+f,f,{twist:t.id});check(g.over,"劇本要能打完 "+t.id);r[f].push(g.summary().score)}
 if(!FAIR){continue}const m=[med(r[0]),med(r[1])],mx=Math.max(...r[0],...r[1]);if(!base)base=m;FT.push([t.n,m[0],(m[0]/base[0]).toFixed(2),m[1],(m[1]/base[1]).toFixed(2),mx]);
 for(const f of[0,1]){const q=m[f]/base[f];check(q>=.75&&q<=1.3,`劇本 ${t.n} ${f?"熟手":"新手"} 中位比 ${q.toFixed(2)}`)}
 check(mx<=3000,"分數超過上限 "+t.n)}
if(FAIR)console.log("  劇本｜新手中位｜比｜熟手中位｜比｜最高\n"+FT.map(r=>"  "+r.join("｜")).join("\n"));
if(fails.length){console.log("❌ 測試失敗：\n- "+[...new Set(fails)].join("\n- "));process.exit(1)}console.log("✅ 全部通過");
