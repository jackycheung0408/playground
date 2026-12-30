// 蔥抓餅快手檢查：node pancake/_dev/test.mjs
import fs from "fs";import path from "path";import vm from "vm";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8");
const fails=[],check=(ok,m)=>{if(!ok)fails.push(m)};
for(const m of html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g))try{new vm.Script(m[1])}catch(e){check(false,"語法錯誤："+e.message)}
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
JSON.parse(fs.readFileSync(path.join(dir,"manifest.webmanifest")));
check(/pancake-v/.test(fs.readFileSync(path.join(dir,"sw.js"),"utf8")),"sw 快取名不對");
check(!/supabase|rpc\(/i.test(html),"不連 Supabase");
for(const k of html.matchAll(/ls\.(?:get|set)\('([^']+)'/g))check(k[1].startsWith("pc."),"前綴要是 pc.："+k[1]);
const core=html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];check(!/document\.|window\.|localStorage|Math\.random/.test(core),"核心不能碰 DOM 或 Math.random");
const ctx={};vm.createContext(ctx);vm.runInContext(core+";this.X={Game,guests,dailySeed,dayKeyAt,hashStr,TWISTS,pickTwist,stage,TOPS,OPEN,RATE,RAW,GOLD,OVER,BURN,FLUFF,ROUND,PANS}",ctx);
const X=ctx.X,J=JSON.stringify,days=Array.from({length:30},(_,i)=>X.dayKeyAt(Date.UTC(2026,11,10+i)));
check(J(X.guests(X.dailySeed(days[0])))===J(X.guests(X.dailySeed(days[0]))),"同一天要同一批客人");
check(new Set(days.map(d=>J(X.guests(X.dailySeed(d))))).size===30,"不同天要不同客人");
check(X.dayKeyAt(Date.UTC(2026,11,9,15,59))==="2026-12-09"&&X.dayKeyAt(Date.UTC(2026,11,9,16))==="2026-12-10","台灣午夜換日");
// 規則
const mk=()=>{const g=new X.Game(1);g.run=s=>{for(let n=Math.round(s*60);n-->0;)g.step(1/60)};g.seat=w=>{g.seats=[null,{id:0,who:0,want:w,left:30,max:30},null];g.wait=99};return g};
{const g=mk();g.seat([]);check(!g.place(0),"沒開火不能下餅");check(g.place(2)&&!g.place(2),"一爐一張");check(!g.serve(2),"生的不能送");check(!g.fluff(2),"生的不能抓");
 const a=.9/X.RATE[2];g.run(a);g.flip(2);check(!g.serve(2),"一面生不能送");g.run(a);for(let i=0;i<X.FLUFF;i++)check(g.fluff(2),"抓鬆");check(!g.fluff(2),"抓滿為止");
 check(!g.serve(2)===false&&g.combo===1&&g.perfect===1,"兩面金黃＋抓鬆＝完美");check(g.pans[2]===null&&g.seats[1]===null,"送完清空")}
{const g=mk();g.seat(["egg","bacon"]);g.place(2);g.pans[2].h=[.9,.9];check(!g.serve(2),"料不對不能送");g.add(2,"bacon");check(!g.add(2,"bacon"),"料不重複");g.add(2,"egg");const r=g.serve(2);check(r&&!r.perfect&&r.gold===2,"順序不影響；沒抓鬆不算完美")}
{const g=mk();g.seat([]);g.place(2);g.run(X.BURN/X.RATE[2]+.2);check(X.stage(g.pans[2].h[0])===4&&!g.serve(2),"會焦，焦了不能送");check(g.toss(2)&&!g.pans[2],"可以丟")}
{const g=mk();g.seat([]);g.combo=3;g.run(31);check(g.lost===1&&g.combo===0,"客人走掉斷連擊")}
{const g=mk();g.pans[2]={h:[.9,.9],down:0,fl:0,top:[],age:0};g.seats=[{id:0,who:0,want:[],left:9,max:30},{id:1,who:1,want:[],left:3,max:30},null];check(g.serve(2).j===1,"先給最急的")}
// 機器人：每個動作要花 act 秒，熟度判斷有誤差
function bot(seed,act,err,hz=60,useAll=true,tw){
 const g=new X.Game(seed,tw);let z=seed|1,busy=0;const rnd=()=>{z=Math.imul(z^z>>>15,z|1)+0x9e3779b9|0;return(z>>>0)/4294967296};const aim=[[],[],[],[]],plan=[null,null,null,null];
 let n=0;while(!g.over&&n++<1e5){g.step(1/hz);if(g.t<busy)continue;busy=g.t+act;
  const ready=i=>{const p=g.pans[i];return p&&p.h[p.down]>=.9+err*aim[i][p.down]};
  const idx=[2,3,0,1].filter(i=>useAll||i>1);
  const claimed=()=>plan.filter((x,i)=>x!=null&&g.pans[i]);
  let done=false;
  for(const i of idx){const p=g.pans[i];if(p&&ready(i)&&p.h[p.down^1]<X.RAW){g.flip(i);done=true;break}}
  if(!done)for(const i of idx){const p=g.pans[i];if(p&&ready(i)&&p.h[p.down^1]>=X.RAW){const c=g.seats.find(c=>c&&c.id===plan[i])||g.seats.find(c=>c&&p.top.every(k=>c.want.includes(k))&&!claimed().includes(c.id));
    if(p.fl<X.FLUFF){while(g.fluff(i));}else if(c&&c.want.some(k=>!p.top.includes(k)))g.add(i,c.want.find(k=>!p.top.includes(k)));else if(!g.serve(i)&&p.h[p.down]>1.15)g.toss(i);done=true;break}}
  if(!done)for(const i of idx){const p=g.pans[i];if(!p)continue;const c=g.seats.find(c=>c&&c.id===plan[i]);if(p.h[p.down^1]>=X.RAW&&p.fl<X.FLUFF){while(g.fluff(i));done=true;break}if(c&&c.want.some(k=>!p.top.includes(k))&&c.want.length&&p.top.every(k=>c.want.includes(k))){g.add(i,c.want.find(k=>!p.top.includes(k)));done=true;break}}
  if(!done)for(const i of idx)if(!g.pans[i]&&g.open(i)){const c=g.seats.find(c=>c&&!claimed().includes(c.id));if(c){g.place(i);plan[i]=c.id;aim[i]=[rnd()*2-1,rnd()*2-1];break}}
 }
 return g}
for(const [n,a,e] of [["高手",.4,.1],["普通",.75,.3],["新手",1.3,.5]]){const gs=days.map(d=>bot(X.dailySeed(d),a,e)),s=gs.map(g=>g.score),av=k=>(gs.reduce((x,g)=>x+g[k],0)/30).toFixed(1);console.log(" ",n,"平均",av("score"),"範圍",Math.min(...s),Math.max(...s),"送出",av("served"),"完美",av("perfect"),"走掉",av("lost"),"連擊",av("bestCombo"));
 check(Math.abs(gs[0].t-90)<.05,"一局 90 秒");if(n==="高手")check(gs.every(g=>g.served>=8),"高手至少要送 8 張");if(n==="新手")check(gs.every(g=>g.served>=1),"新手也要送得出去")}
check(J(bot(5,.5,.2).log)===J(bot(5,.5,.2).log),"同樣操作同結果");
{const r=hz=>{const g=new X.Game(9);while(!g.over)g.step(1/hz);return [g.lost,g.next,+g.t.toFixed(6)]};check(J(r(60))===J(r(120)),"更新率不影響客人 "+J(r(60))+J(r(120)))}
// 隨機劇本（2026-12-30）：今日題和 main 一模一樣（20 天客人＋固定操作結果的雜湊）
{const d20=Array.from({length:20},(_,i)=>X.dayKeyAt(Date.UTC(2026,11,20+i)));
 const sig=d20.map(d=>{const s=X.dailySeed(d),g=new X.Game(s);g.seats=[null,null,null];for(let i=0;i<5400;i++){g.step(1/60);if(i%300===0){g.place(2);g.place(3)}if(i%300===150){g.flip(2);g.flip(3)}if(i%300===290){g.serve(2);g.serve(3)}}return J(X.guests(s))+g.score+g.lost+g.served}).join("|");
 check(X.hashStr(sig)===3849873347,"今日客人跟 main 不一樣了："+X.hashStr(sig));
 const K=Object.keys(X.TWISTS);check(K.length>=7,"劇本至少 6 種＋平常日");for(const k of K){const T=X.TWISTS[k];check(T.n.length<=5&&T.d.length<=14,"名稱說明太長 "+k)}
 check(J(X.guests(7,"normal"))===J(X.guests(7)),"平常日＝原本客人");check(J(X.guests(7,"egg"))===J(X.guests(7,"egg")),"同種子同客人");
 const cnt={};let last="";for(let i=0;i<4000;i++){const k=X.pickTwist(i,last);check(k!==last,"不連續同一種");cnt[k]=(cnt[k]||0)+1;last=k}check(cnt.normal>700&&cnt.normal<1400&&K.every(k=>cnt[k]),"平常日約四分之一 "+J(cnt));
 const open=new Set(Array.from({length:10},(_,i)=>{const s=i*7919+3,k=X.pickTwist(s,"");return k+J(X.guests(s,k).slice(0,4).map(g=>g.want))}));check(open.size>=8,"10 局開局不同 "+open.size);
 check(X.guests(5,"egg").filter(g=>g.want.includes("egg")).length>=40,"加蛋免費幾乎都加蛋");
 const med=a=>a.sort((x,y)=>x-y)[a.length>>1],M={};for(const k of K)M[k]=[[.4,.1],[1.3,.5]].map(([a,e])=>med(Array.from({length:20},(_,i)=>bot(i*131+17,a,e,60,true,k).score)));
 console.log("  劇本中位分（高手/新手）",J(M));for(const k of K)for(const b of [0,1]){const r=M[k][b]/M.normal[b];check(r>=.75&&r<=1.3,k+" 比例 "+r.toFixed(2))}
 for(const k of K){const g=bot(3,.4,.1,60,true,k);check(g.over&&g.score<20000,"劇本打得完 "+k)}}
if(fails.length){console.error("✗ "+fails.slice(0,20).join("\n✗ "));process.exit(1)}console.log("✓ 蔥抓餅快手全部通過");
