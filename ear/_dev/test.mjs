// 掏耳朵小舖檢查：node ear/_dev/test.mjs
import fs from "fs";import path from "path";import vm from "vm";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8");
const fails=[],check=(ok,m)=>{if(!ok)fails.push(m)},J=JSON.stringify;
for(const m of html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g))try{new vm.Script(m[1])}catch(e){check(false,"語法錯誤："+e.message)}
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
JSON.parse(fs.readFileSync(path.join(dir,"manifest.webmanifest")));
check(!/supabase|rpc\(/i.test(html),"不連 Supabase");check(html.includes("不要學著深挖"),"選單要有提醒");
for(const k of html.matchAll(/ls\.(?:get|set)\('([^']+)'/g))check(k[1].startsWith("er."),"前綴要是 er.："+k[1]);
const core=html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];check(!/document\.|window\.|localStorage|Math\.random/.test(core),"核心不能碰 DOM 或 Math.random");
const X=vm.runInNewContext(core+";({Game,makeEar,dailySeed,dayKeyAt,centerOf,halfOf,ITEMS,CUSTS,TRAIT,KIND})",{});
for(const i of X.ITEMS)check(new RegExp(`\\n ${i.id}\\(g\\)`).test(html),"沒畫 "+i.id);check(X.CUSTS.every(c=>X.TRAIT[c.t]),"客人少了個性");
const days=Array.from({length:60},(_,i)=>X.dayKeyAt(Date.UTC(2026,11,10+i))),ear=d=>X.makeEar(X.dailySeed(d),3);
check(J(ear(days[0]))===J(ear(days[0])),"同一天要同一位客人");check(new Set(days.map(d=>J(ear(d)))).size===60,"不同天要不同");
check(X.dayKeyAt(Date.UTC(2026,11,9,15,59))==="2026-12-09"&&X.dayKeyAt(Date.UTC(2026,11,9,16))==="2026-12-10","台灣午夜換日");
const ids=new Set(),cs=new Set();for(let s=0;s<600;s++){const e=X.makeEar(s*7919,s%9);cs.add(e.ci);let ly=-99;for(const i of e.items){ids.add(i.id);check(i.y>100&&i.y<e.L-110,"耳屎放太深 "+s);check(i.y-ly>25,"擠在一起 "+s);ly=i.y}check(e.drops>e.items.filter(i=>i.k==="hard").length,"軟化液不夠")}
check(ids.size===X.ITEMS.length,"有耳屎永遠不出現");check(cs.size===X.CUSTS.length,"有客人永遠不來");
// 機器人：spd 手速、push 往牆壁多推多少
function bot(g,spd,push=0,max=400){const dt=1/60;let ph=0;const go=(x,y)=>{let dx=x-g.x,dy=y-g.y;const d=Math.hypot(dx,dy),m=spd*dt;if(d>m){dx*=m/d;dy*=m/d}g.tick(dt,dx,dy,true)};
  while(!g.done&&!g.dead&&g.t<max){g.ev.length=0;if(g.warn||g.shake>0){g.tick(dt,0,0,true);continue}
    if(g.carry){go(g.mid(g.y-12),g.y-spd*dt-.01);continue}
    const it=g.e.items.filter(i=>i.st<2).sort((a,b)=>a.y-b.y)[0],p=g.posOf(it);if(it.k==="hard"&&g.dropTarget()===it)g.drip();
    if(Math.abs(p.y-g.y)>60)go(g.mid(g.y),p.y);
    else if(it.k==="hard"&&it.soft<1&&!push)g.tick(dt,0,0,true);
    else{ph+=dt*6;go(p.x+push*Math.sign(p.x-g.mid(p.y)),p.y+Math.sin(ph)*22)}}return g}
const a=days.map(d=>bot(new X.Game(ear(d)),280));check(a.every(g=>g.done),"溫柔玩法要能過關："+a.filter(g=>!g.done).length+" 天失敗");check(a.filter(g=>g.hurts===0).length>=45,"溫柔玩法不該常痛："+a.filter(g=>g.hurts).length);
const t=a.map(g=>g.t);console.log("  溫柔：平均",(t.reduce((x,y)=>x+y)/60).toFixed(0)+"秒","最久",Math.max(...t).toFixed(0)+"秒","平均分",(a.reduce((x,g)=>x+g.score,0)/60).toFixed(0));
const b=days.map(d=>bot(new X.Game(ear(d)),500,90));check(b.filter(g=>g.dead).length>30,"亂戳應該會失敗："+b.filter(g=>g.dead).length);console.log("  亂戳：失敗",b.filter(g=>g.dead).length,"/ 60");
check(J(bot(new X.Game(ear(days[3])),280).e)===J(a[3].e)&&bot(new X.Game(ear(days[3])),280).score===a[3].score,"同樣操作要同樣結果");
{const g=new X.Game(ear(days[0]));for(let i=0;i<900&&!g.dead;i++)g.tick(1/60,g.mid(g.y+9)-g.x,9,true);check(g.dead,"一直往耳膜戳要失敗")}
{const mk=(k,soft)=>{const e=X.makeEar(5,0);e.ci=1;e.items=[{id:"rock",k,y:200,s:1,r:28,p:0,soft,st:0}];const g=new X.Game(e),p=g.posOf(e.items[0]);g.x=g.tx=p.x-8;g.y=g.ty=200;return g};
 const scrape=(g,v,n=40)=>{for(let i=0;i<n;i++)g.tick(1/60,0,i%2?v:-v,true);return g.e.items[0].p};
 check(scrape(mk("hard",0),4)<.1,"硬塊沒軟化不該挖得動");check(scrape(mk("hard",1),4)>.15,"軟化後要挖得動");check(scrape(mk("wet",0),3)>.2&&scrape(mk("wet",0),9)<scrape(mk("wet",0),3),"濕的要慢慢刮");
 const g=mk("hard",0);check(g.drip()&&g.drip()===null,"同一塊不重複滴");
 const c=mk("dry",0),i=c.e.items[0];i.y=500;c.y=c.ty=500;c.grab(i);for(let n=0;n<20;n++)c.tick(1/60,0,-25,true);check(i.st===1,"拉太快要掉")}
if(fails.length){console.error("✗ "+[...new Set(fails)].slice(0,20).join("\n✗ "));process.exit(1)}console.log("✓ 掏耳朵小舖全部通過");
