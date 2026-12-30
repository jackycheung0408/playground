// 騎車鑽車陣檢查：node scooter/_dev/test.mjs
// 每日種子可重現、每段路都有可通過的路線、黃燈衝／煞規則、計分、PWA 檔案齊全
import fs from "fs";import path from "path";import vm from "vm";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),rd=f=>fs.readFileSync(path.join(dir,f),"utf8"),html=rd("index.html"),core=rd("core.js");
const fails=[],check=(ok,m)=>{if(!ok)fails.push(m)};
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))try{new vm.Script(m[1])}catch(e){check(false,"index.html 語法錯誤："+e.message)}
check(!/\b(document|window|localStorage)\b/.test(core),"core.js 不能碰 DOM");
check(!/supabase/i.test(html+core),"這款不碰 Supabase");
for(const m of html.matchAll(/ls\.(?:get|set)\('([^']+)'/g))check(m[1].startsWith("sc."),"localStorage 前綴要是 sc.："+m[1]);
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
JSON.parse(rd("manifest.webmanifest"));const ge=JSON.parse(rd("_dev/games-entry.json"));check(ge.id==="scooter"&&ge.added==="2026-12-10","games-entry.json 內容不對");
for(const f of [...rd("sw.js").match(/SHELL=\[(.*?)\]/)[1].matchAll(/"([^"]+)"/g)].map(m=>m[1]))check(f==="./"||fs.existsSync(path.join(dir,f)),"sw.js 快取清單有不存在的檔："+f);
const ctx={};vm.createContext(ctx);vm.runInContext(core+";Object.assign(this,{Game,Road,SC,KINDS,speedAt,dayKey,dailySeed,spanOf,TWISTS,twistOf,pickTwist})",ctx);
const {Game,Road,SC,KINDS,speedAt,dayKey,dailySeed,TWISTS,twistOf,pickTwist}=ctx;

// 每日：台灣時間換日、同一天同一段路、不同天不同；與生成時機無關
check(dayKey(Date.UTC(2026,11,9,15,59))==="2026-12-09"&&dayKey(Date.UTC(2026,11,9,16,0))==="2026-12-10","每日要在台灣時間午夜換");
const mk=(s,n=1)=>{const r=new Road(s);for(let i=1;i<=n;i++)r.ensure(3000*i/n);return JSON.stringify([r.obs,r.lights])};
check(mk(dailySeed("2026-12-10"))===mk(dailySeed("2026-12-10"),97),"同一天的路要一樣");
check(mk(dailySeed("2026-12-10"))!==mk(dailySeed("2026-12-11")),"不同天的路要不同");

// 可通過：不看安全車道標記，獨立用可達區間掃描；玩家橫移只給 4 單位／秒（實際 8），全速不煞車
const LAT=4,ST=.25;
function reach(seed,max,tw){const r=new Road(seed,tw),T=r.tw;r.ensure(max+60);let set=new Array(81).fill(true);const X=i=>i*.05;set=set.map((_,i)=>Math.abs(X(i)-2)<.03);
  let a=0;for(let D=0;D<max;D+=ST){const w=Math.min(LAT*T.lk*ST/(speedAt(D)*T.sk)/.05,40);
    const acc=(reach.c=(reach.c||0)+w),n=Math.floor(acc);reach.c=acc-n;
    const nx=new Array(81).fill(false);for(let i=4;i<=76;i++)for(let j=Math.max(0,i-n);j<=Math.min(80,i+n);j++)if(set[j]){nx[i]=true;break}
    while(a<r.obs.length&&r.obs[a].z<D-20)a++;
    for(let k=a;k<r.obs.length;k++){const o=r.obs[k];if(o.z>D+3)break;if(D>=o.z-SC.HL-ST&&D<=o.end+SC.HL+ST)for(let i=0;i<81;i++)if(Math.abs(X(i)-Game.xOf(o,D))<KINDS[o.k].hw+SC.HW)nx[i]=false}
    for(const l of r.lights)if(l.red&&Math.abs(l.z+1.6-D)<.5+ST)for(let i=0;i<81;i++)if(X(i)<l.gap+.02+SC.HW||X(i)>l.gap+.98-SC.HW)nx[i]=false;
    set=nx;if(!set.some(Boolean))return D}
  return null}
for(let i=0;i<150;i++){const at=reach(i*7919+3,3000);if(at!==null){check(false,`種子 ${i*7919+3} 在距離 ${at} 沒有路可走`);break}}
for(let i=0;i<60;i++){const day=new Date(Date.UTC(2026,11,10+i)).toISOString().slice(0,10),at=reach(dailySeed(day),3000);check(at===null,`${day} 的每日在 ${at} 沒有路`)}

// 機器人照安全車道騎：每個燈都煞／都衝，都能騎過 2000
function bot(seed,brake,dt=1/60,max=2000){const g=new Game(seed);let lost=0;while(!g.over&&g.D<max&&g.t<900){const row=g.road.rows.find(r=>r.end+.4>g.D);if(row)g.steer(row.safe+.5);if(brake&&g.canBrake())g.doBrake();g.step(dt);g.ev.length=0}return g}
let sum=0;for(let i=0;i<60;i++)for(const b of [true,false]){const g=bot(i*31+5,b);check(!g.over,`機器人 種子${i*31+5} ${b?"煞":"衝"} 撞到 ${g.by} @${Math.round(g.D)}`);if(b)check(g.stops>0,"煞車機器人沒停過");else check(g.stops===0,"衝的不該停");sum+=g.score}
const p=bot(77,false).summary(),q=bot(77,false).summary();check(JSON.stringify(p)===JSON.stringify(q),"同種子同操作結果要一樣");
// 煞停前後路一樣
const ga=bot(88,true),gb=bot(88,false);check(JSON.stringify(ga.road.lights.map(l=>[l.z,l.yAt,l.red]).slice(0,8))===JSON.stringify(gb.road.lights.map(l=>[l.z,l.yAt,l.red]).slice(0,8)),"煞停不能改變路段");

// 黃燈／紅燈規則
function lit(red){const g=new Game(1);g.road.rows=[];g.road.obs=[];g.road.end=1e9;g.road.lights=[{z:60,yellow:true,yAt:18,red,redAt:8,gap:1,st:"g",res:0}];g.combo=4;return g}
const run=(g,x,d=80)=>{g.steer(x);while(!g.over&&g.D<d&&g.t<60)g.step(1/60);return g};
let g=run(lit(false),2.5);check(!g.over&&g.rush===1&&g.combo===6,"黃燈衝過去要加分加連擊");
g=run(lit(true),3.5);check(g.over&&g.by==="cross","紅燈沒走空隙要被橫向車撞");
g=run(lit(true),1.5);check(!g.over&&g.combo===0&&g.rush===0,"紅燈鑽空隙活下來要罰單、連擊歸零");
g=lit(true);while(!g.canBrake())g.step(1/60);check(g.lit.z-g.D<=18,"黃燈前不能煞");g.doBrake();run(g,3.5);check(!g.over&&g.stops===1&&g.combo===2,"煞停要安全、連擊減半");
g=lit(true);while(g.D<60-2.2)g.step(1/240);check(g.doBrake(),"停止線前都煞得住");run(g,3.5);check(!g.over&&g.stops===1,"最後一刻煞車也要停住");
// 擦身與撞車
const one=x=>{const g=lit(false);g.road.lights=[];g.road.obs=[{id:0,k:"car",lane:1,x:1.5,from:1.5,z:40,end:40+1.35/SC.SLOW,c:0}];g.combo=0;return run(g,x)};
check(one(1.5).over,"撞車要結束");check(one(2.1).near===1,"貼著過要算擦身");check(one(3).near===0,"離很遠不算擦身");
check(speedAt(0)<speedAt(500)&&speedAt(1e5)===19,"速度要漸增且有上限");
// ---- 自由模式本局狀況 ----
{const crypto=await import("crypto");let a="";for(let i=0;i<20;i++){const d=new Date(Date.UTC(2027,0,1)+i*864e5).toISOString().slice(0,10),r=new Road(dailySeed(d));r.ensure(3000);a+=JSON.stringify([r.obs,r.lights])}
  check(crypto.createHash("sha1").update(a).digest("hex")==="5eccab911ded9c4a02c027296d2b533aecc2e35c","今日挑戰 20 天的路段和原本不同（不准變）");
  check(JSON.stringify(new Game(5).road.obs)===JSON.stringify(new Game(5,'normal').road.obs),"平常日要和沒有狀況一樣");
  check(TWISTS.length>=7&&TWISTS[0].id==='normal'&&TWISTS.every(t=>[...t.name].length<=5&&[...t.desc].length<=14),"狀況至少 6 種＋平常日；名稱 5 字、說明 14 字內");
  let prev='',nn=0,rep=0;for(let i=0;i<400;i++){const t=pickTwist(i,prev);if(t===prev)rep++;if(t==='normal')nn++;prev=t}check(rep===0,"狀況不能連兩局一樣");check(nn>60&&nn<140,"平常日約 1/4："+nn);
  check(mk(123)===mk(123,50)&&JSON.stringify(new Road(9,'rain').obs.slice(0,20))===JSON.stringify(new Road(9,'rain').obs.slice(0,20)),"同種子同狀況要一樣");
  const op=new Set();for(let i=0;i<10;i++){const r=new Road(i*977+1,pickTwist(i*977+1,''));r.ensure(120);op.add(JSON.stringify(r.obs.slice(0,6).map(o=>[o.k,o.lane])))}check(op.size>=8,"10 個種子至少 8 種開局："+op.size);
  // 每種狀況都不會四線全堵（可達區間掃描，每種 40 段路×3000）
  for(const t of TWISTS){for(let i=0;i<40;i++){const at=reach(i*131+7,3000,t.id);if(at!==null){check(false,`「${t.name}」種子 ${i*131+7} 在 ${at} 四線全堵`);break}}
    const r=new Road(3,t.id);r.ensure(3000);if(t.id==='light')check(r.lights.length===0,"號誌故障不該有紅綠燈")}
  // 每種狀況都能打到結束：照安全車道騎 1500 不撞，新手機器人會結束
  const {play,BOTS}=await import("./twist-bot.mjs");
  for(const t of TWISTS){const g=new Game(11,t.id);while(!g.over&&g.D<1500&&g.t<600){const row=g.road.rows.find(r=>r.end+.4>g.D);if(row)g.steer(row.safe+.5);g.step(1/60);g.ev.length=0}check(!g.over,`「${t.name}」照安全車道騎會撞：${g.by}`);
    const s=play(ctx,21,t.id,BOTS.novice);check(s.score>=0&&s.score<=200000&&s.tw===t.id,`「${t.name}」打不完或分數超過上限`)}}
if(fails.length){console.log("❌ 測試失敗：\n- "+fails.slice(0,12).join("\n- "));process.exit(1)}console.log("✅ 全部通過（210 段路可通過、機器人 120 局）");
