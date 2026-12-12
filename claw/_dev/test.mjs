// 夾娃娃機台主檢查：node claw/_dev/test.mjs
import fs from "fs";import path from "path";import vm from "vm";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8");
const fails=[],check=(ok,m)=>{if(!ok)fails.push(m)};
for(const m of html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g))try{new vm.Script(m[1])}catch(e){check(false,"語法錯誤："+e.message)}
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
JSON.parse(fs.readFileSync(path.join(dir,"manifest.webmanifest")));
for(const k of html.matchAll(/ls\.(?:get|set)\('([^']+)'/g))check(/^(cw|pg)\./.test(k[1]),"localStorage 前綴要是 cw. 或 pg.："+k[1]);
const core=html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];check(!/document\.|window\.|localStorage|Math\.random/.test(core),"核心不能碰 DOM 或 Math.random");
const ctx={};vm.createContext(ctx);vm.runInContext(core+";this.X={newGame,runNight,dayInfo,buyStock,buyMachine,setMachine,assets,triesPer,pBase,clawTry,uncle,grab,TOYS,GUARDS,PRICE,UG,CHUTE,MAXM,mCost,toy,rng,hashStr}",ctx);
const X=ctx.X,J=JSON.stringify,clone=o=>JSON.parse(J(o));
// 同一份存檔同一個結果
{const a=X.newGame(42),b=clone(a);const ra=X.runNight(a),rb=X.runNight(b);check(J(ra)===J(rb)&&J(a)===J(b),"同一存檔營業結果要一樣")}
{const a=X.newGame(1),b=X.newGame(2);check(J(X.runNight(a).evs)!==J(X.runNight(b).evs),"不同種子要不同")}
// 保夾：累積到就一定出
{const s=X.newGame(3);s.machines=[{toy:"bear",pow:1,guard:200,acc:0}];s.stock.bear=999;let worst=0;for(let d=0;d<10;d++){const r=X.runNight(s);let run=0;for(const e of r.evs){if(e.k==="try")run++;else{worst=Math.max(worst,run+1);run=0}}}
 check(worst<=20,"保夾 $200 最多 20 次就要出，實際 "+worst)}
// 經營策略：每天補貨、照策略設定，跑 40 天
function play(seed,cfg,days=40){const s=X.newGame(seed);let log=[];
 for(let d=0;d<days&&!s.over;d++){
  if(cfg.expand&&s.machines.length<X.MAXM&&s.cash>X.mCost(s.machines.length)+1500)X.buyMachine(s);
  s.machines.forEach((m,i)=>X.setMachine(s,i,cfg.set(i,s)));
  for(const t of X.TOYS){const need=s.machines.filter(m=>m.toy===t.id).length*cfg.stock;const lack=need-(s.stock[t.id]||0);if(lack>0){const n=Math.min(lack,Math.floor((s.cash-X.MAXM*100)/t.cost));if(n>0)X.buyStock(s,t.id,n)}}
  const r=X.runNight(s);log.push(r)}
 return{s,log,assets:X.assets(s),rep:s.rep}}
const mix=["chick","bear","shiba","blind","bear","shiba","blind","buds"],guardFor={chick:200,bear:400,shiba:400,blind:800,buds:1500};
const P={
 balanced:{expand:true,stock:8,set:i=>({toy:mix[i],pow:3,guard:guardFor[mix[i]]})},
 stingy:{expand:true,stock:8,set:i=>({toy:mix[i],pow:1,guard:0})},
 generous:{expand:true,stock:8,set:i=>({toy:mix[i],pow:5,guard:200})},
 lazy:{expand:false,stock:8,set:i=>({toy:["chick","bear"][i],pow:3,guard:[200,400][i]})},
 budsNoGuard:{expand:false,stock:6,set:()=>({toy:"buds",pow:3,guard:0})},
 budsGuard:{expand:false,stock:6,set:()=>({toy:"buds",pow:3,guard:1500})},
 greedy:{expand:true,stock:10,set:i=>({toy:mix[i],pow:2,guard:guardFor[mix[i]]})}};
const R={};for(const k in P){const a=[];for(let sd=1;sd<=12;sd++)a.push(play(sd*7919,P[k]));R[k]={a:a.reduce((x,y)=>x+y.assets,0)/a.length,rep:a.reduce((x,y)=>x+y.rep,0)/a.length,over:a.filter(x=>x.s.over).length,max:Math.max(...a.map(x=>x.assets)),cust:a[0].log.at(-1)?.served}}
for(const k in R)console.log(" ",k.padEnd(12),"40 天平均資產",Math.round(R[k].a),"口碑",R[k].rep.toFixed(0),"倒店",R[k].over+"/12","最後一晚客人",R[k].cust);
const start=X.assets(X.newGame(1));
check(R.balanced.a>start*2,"正常經營 40 天要明顯變多");
check(R.balanced.a>R.stingy.a,"爪子超緊不該比正常賺");check(R.stingy.rep<40,"爪子超緊口碑要掉");
check(R.balanced.a>R.generous.a,"爪子超鬆不該比正常賺");check(R.generous.rep>60,"爪子超鬆口碑要高");
check(R.balanced.a>R.lazy.a,"擴店要比不擴賺");check(R.budsNoGuard.a<R.budsGuard.a,"耳機不保夾不該比保夾好賺");
// 排行榜上限：SQL 的 cw_sane 要放得下最猛的玩法
{let worst=0;for(let sd=1;sd<=6;sd++)for(const k of["balanced","greedy"]){const r=play(sd*31,P[k],200);r.log.forEach((x,d)=>worst=Math.max(worst,x.assets/(d+1+1)))}
 console.log("  最猛每天資產/天數",Math.round(worst));check(worst<4000,"資產成長太快，SQL 上限要調 "+worst)}
const sql=fs.readFileSync(path.join(dir,"_dev/supabase/cw_board.sql"),"utf8");check(/assets <= 20000 \+ day \* 8000/.test(sql),"SQL 上限公式跟測試不一致");
// 阿伯的台：對準比亂夾好，保夾一定出
{let hit=0,off=0,n=0;for(let sd=1;sd<=300;sd++){const s=X.newGame(sd),u=X.uncle(s),it=u.items[1];s.cash=1e6;const a=clone(s),b=clone(s);
  const ra=X.clawTry(a,it.x),rb=X.clawTry(b,it.x+it.r*.7);n++;if(ra.kind==="win"||ra.kind==="chute")hit++;if(rb.kind==="win"||rb.kind==="chute")off++}
 console.log("  阿伯的台 對準命中",(hit/n*100).toFixed(0)+"%","偏一邊",(off/n*100).toFixed(0)+"%");check(hit/n>.15&&hit/n<.4,"對準命中率不對 "+hit/n);check(off<hit,"偏一邊要比較難")}
{const s=X.newGame(5),u=X.uncle(s);let got=0,k=0;while(k++<X.UG/X.PRICE&&!got){const it=u.items[0];const r=X.clawTry(s,it.x+it.r*.8);if(r.kind==="win"||r.kind==="chute")got=1}check(got,"保夾 $"+X.UG+" 內一定夾得到")}
{const s=X.newGame(9),u=X.uncle(s);check(u.items.every((a,i)=>a.x-a.r>=X.CHUTE&&a.x+a.r<=1&&u.items.every((b,j)=>i===j||Math.abs(a.x-b.x)>=a.r+b.r-1e-9)),"阿伯台娃娃不能重疊或掉出");
 const m=X.clawTry(s,.12);check(m.kind==="miss","空處下爪要沒抓到");s.cash=5;check(X.clawTry(s,.5)===null,"沒錢不能夾")}
{const s=X.newGame(7);s.cash=50;s.machines.push({toy:"chick",pow:3,guard:0,acc:0});s.stock.chick=0;s.stock.bear=0;const r=X.runNight(s);check(r.served===0&&s.cash<0&&s.over,"沒貨付不出租金要倒店")}
if(fails.length){console.error("✗ "+fails.slice(0,20).join("\n✗ "));process.exit(1)}console.log("✓ 夾娃娃機台主全部通過");
