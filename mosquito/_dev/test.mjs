// 半夜打蚊子檢查：node mosquito/_dev/test.mjs
import fs from "fs";import path from "path";import vm from "vm";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8");
const fails=[],check=(ok,m)=>{if(!ok)fails.push(m)};
for(const m of html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g))try{new vm.Script(m[1])}catch(e){check(false,"語法錯誤："+e.message)}
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
JSON.parse(fs.readFileSync(path.join(dir,"manifest.webmanifest")));
check(!/supabase|rpc\(/i.test(html),"不連 Supabase");
for(const k of html.matchAll(/ls\.(?:get|set)\('([^']+)'/g))check(k[1].startsWith("mq."),"前綴要是 mq.："+k[1]);
const core=html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];check(!/document\.|window\.|localStorage|Math\.random/.test(core),"核心不能碰 DOM 或 Math.random");
const ctx={};vm.createContext(ctx);vm.runInContext(core+";this.X={Night,DAILY,cfgOf,dailySeed,dayKeyAt,SPOTS,levels,panOf,HIT,RW,RH,MAXBITE}",ctx);const X=ctx.X;
const days=Array.from({length:30},(_,i)=>X.dayKeyAt(Date.UTC(2026,11,10+i)));
check(X.dayKeyAt(Date.UTC(2026,11,9,15,59))==="2026-12-09"&&X.dayKeyAt(Date.UTC(2026,11,9,16))==="2026-12-10","台灣午夜換日");
for(const s of X.SPOTS)check(s.x>30&&s.x<X.RW-30&&s.y<X.RH-20,"點位太靠邊");
for(let i=0;i<X.SPOTS.length;i++)for(let j=0;j<i;j++)check(Math.hypot(X.SPOTS[i].x-X.SPOTS[j].x,X.SPOTS[i].y-X.SPOTS[j].y)>42,"點位太近");
const trace=(seed,dt)=>{const g=new X.Night(seed,X.DAILY),o=[];while(!g.over){g.step(dt);for(const e of g.ev.splice(0))if(e.k==="land")o.push(X.SPOTS.indexOf(e.m.spot)+"@"+e.m.id)}return o.join()+g.over};
check(trace(X.dailySeed(days[0]),1/60)===trace(X.dailySeed(days[0]),1/60)&&trace(X.dailySeed(days[0]),1/60)===trace(X.dailySeed(days[0]),1/120),"同一天、不同更新率要一樣");
check(new Set(days.map(d=>trace(X.dailySeed(d),1/60))).size>=28,"不同天要不同");
const run=(seed,cfg,bot,b=0)=>{const g=new X.Night(seed,cfg,b);let n=0;while(!g.over&&n++<9000){g.step(1/60);bot(g)}check(!!g.over,"結束不了");return g};
// 放著不玩會被叮滿；亂點會吵醒室友
for(const c of[X.DAILY,...[1,2,5,9].map(X.cfgOf)])for(let s=0;s<10;s++)check(run(s,c,()=>{}).over==="bite","放著不玩應該輸");
{let a=0;for(let s=0;s<20;s++){let k=s*7,n=0;const g=run(s,X.cfgOf(1),g=>{if(n++%30===0){const p=X.SPOTS[k++%10];g.slap(p.x,p.y)}});if(g.over==="wake")a++}check(a>=16,"亂點太容易活 "+a)}
// 左右聲波：在左邊就左邊大、停下來就沒有
{const g=new X.Night(1,X.DAILY);g.ms=[{x:40,y:300,v:1,st:"fly"}];check(X.levels(g,-1,300)>X.levels(g,1,300)*3,"左右要分得出來");g.ms[0].v=0;check(X.levels(g,-1,300)===0,"停下來要安靜")}
// 開燈三次；停著的被嚇飛
{const g=new X.Night(3,X.cfgOf(1));while(!g.ms.some(m=>m.st==="land"))g.step(1/60);check(g.light()&&!g.light(),"開著不能再開");for(let i=0;i<60;i++)g.step(1/60);check(g.ms[0].st==="fly","開燈太久要嚇飛");for(let i=0;i<60;i++)g.step(1/60);g.light();for(let i=0;i<90;i++)g.step(1/60);g.over||g.light();check(g.lights===0&&!g.light(),"只有三次")}
{const g=new X.Night(3,X.cfgOf(1));for(let i=0;i<7;i++)g.slap(180,60);check(g.over==="wake","連打空要吵醒室友")}
// 模擬真人：停下後 1.1±0.4 秒點、手指誤差 13
let z=7;const rnd=()=>{z=Math.imul(z^z>>>15,z|1)+0x9e3779b9|0;return(z>>>0)/4294967296},nrm=()=>Math.sqrt(-2*Math.log(rnd()+1e-9))*Math.cos(6.283*rnd());
const human=skill=>g=>{for(const m of g.active)if(m.st==="land"){if(m.seen!==m.spot||m.t<.03){m.seen=m.spot;m.react=skill+nrm()*.35}if(m.t>=m.react){m.react=99;g.slap(m.x+nrm()*13,m.y+nrm()*13)}}};
for(const[nm,sk]of[["普通",1.2],["生疏",1.9]]){let out={},sc=[];for(const d of days){const g=run(X.dailySeed(d),X.DAILY,human(sk));out[g.over]=(out[g.over]||0)+1;sc.push(g.score)}
 const reach=[];for(let s=0;s<30;s++){let b=0,n=1;for(;n<30;n++){const g=run(s*100+n,X.cfgOf(n),human(sk),b);if(!g.win)break;b=Math.max(0,g.bites-2)}reach.push(n)}reach.sort((a,b)=>a-b);
 console.log(" ",nm,"每日",JSON.stringify(out),"平均",sc.reduce((a,b)=>a+b)/30|0,"守夜中位第",reach[15],"晚，最多",reach[29]);
 if(sk===1.2){check(((out.clear||0)+(out.dawn||0))/30>.5,"每日太難");check(reach[15]>=4&&reach[29]<25,"守夜難度離譜 "+reach)}}
if(fails.length){console.error("✗ "+[...new Set(fails)].slice(0,20).join("\n✗ "));process.exit(1)}console.log("✓ 半夜打蚊子全部通過");
