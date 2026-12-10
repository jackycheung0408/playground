// 解耳機線檢查：node wire/_dev/test.mjs
import fs from "fs";import path from "path";import vm from "vm";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),rd=f=>fs.readFileSync(path.join(dir,f),"utf8"),html=rd("index.html"),core=rd("core.js");
const fails=[],check=(ok,m)=>{if(!ok)fails.push(m)},J=JSON.stringify;
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))try{new vm.Script(m[1])}catch(e){check(false,"語法錯誤："+e.message)}
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
JSON.parse(rd("manifest.webmanifest"));check(!/supabase|rpc\(/i.test(html),"不連 Supabase");
for(const k of html.matchAll(/ls\.(?:get|set)\('([^']+)'/g))check(k[1].startsWith("wr."),"前綴要是 wr.："+k[1]);
check(!/document\.|window\.|localStorage|Math\.random/.test(core),"核心不能碰 DOM 或 Math.random");
const ctx={};vm.createContext(ctx);vm.runInContext(core+rd("levels.js")+";this.X={Game,solve,dailyOf,dayKeyAt,starsOf,segX,LAYOUTS,LEVELS,POOL}",ctx);const X=ctx.X;
// 每一題：有解、最少步數正確、照解法走會過關；一開始每條線都有交叉
const t0=Date.now();function verify(lv,n){
  const r=X.solve(lv,X.LAYOUTS,1e6);check(r.m===lv.m&&lv.m>0,n+" 最少步數 "+lv.m+" 但算出 "+r.m);if(!(r.m>0))return;
  const g=new X.Game(lv,X.LAYOUTS);for(const i of g.order)check(g.order.some(j=>j!==i&&g.x(i,j)),n+" 一開始就有沒交叉的線");
  check(new Set(lv.c.flatMap(c=>c.slice(0,2))).size===lv.c.length*2,n+" 兩個插頭同一孔");
  r.path.forEach(([a,b],k)=>{check(!!g.move(a,b),n+" 解法第 "+(k+1)+" 步走不了")});check(g.won&&g.moves===lv.m,n+" 照解法沒過關");
  while(g.undo());check(g.moves===0&&J(g.order)===J(lv.c.map((_,i)=>i))&&!g.gone.length,n+" 復原回不到開頭")}
X.LEVELS.forEach((l,i)=>verify(l,"第 "+(i+1)+" 關"));X.POOL.forEach((p,d)=>p.forEach((l,i)=>verify(l,"每日 "+d+"-"+i)));
check(X.LEVELS.length===40,"要 40 關，現在 "+X.LEVELS.length);check(X.POOL.length===7&&X.POOL.every(p=>p.length===52),"每日要 7×52 題");
check(X.POOL.map(p=>p[0].m).every((m,i,a)=>!i||m>=a[i-1]),"每日要越來越難");
// 翻面不改變最少步數
for(const f of [1,2,3]){const lv=X.POOL[3][f],g=new X.Game(lv,X.LAYOUTS,f);for(const[a,b]of X.solve(lv,X.LAYOUTS).path)g.move(a,b);check(g.won,"翻面後解法失效")}
// 每日種子
const days=Array.from({length:364},(_,i)=>X.dayKeyAt(Date.UTC(2026,11,7,4)+i*864e5)),D=days.map(d=>X.dailyOf(d,X.POOL));
days.forEach((d,i)=>{check(J(X.dailyOf(d,X.POOL))===J(D[i]),"同一天要同一團線");check(D[i].d===(new Date(d+"T00:00:00Z").getUTCDay()+6)%7,"星期算錯 "+d)});
check(new Set(D.map(x=>J(x.lv))).size===364,"一年內不該重複 "+new Set(D.map(x=>J(x.lv))).size);check(D[0].d===0&&D[0].lv.m<D[6].lv.m,"星期一要比星期日簡單");
check(X.dayKeyAt(Date.UTC(2026,11,9,15,59))==="2026-12-09"&&X.dayKeyAt(Date.UTC(2026,11,9,16))==="2026-12-10","台灣午夜換日");
// 規則細節
{let u=0,fx=0,sh=0,lk=0;for(const p of X.POOL)for(const lv of p){const g=new X.Game(lv,X.LAYOUTS);const E=g.pts.map((_,h)=>h).filter(h=>!g.plugAt(h));
  for(const id of g.order)if(g.above(id).length){u++;check(E.every(h=>!g.can(g.cords[id].a,h)),"壓住的線不該能動")}
  for(const h of lv.f||[]){fx++;check(E.every(t=>!g.can(h,t)),"鎖死的插頭不該能動")}
  for(const[h]of lv.k||[]){lk++;check(g.pts.every((_,f)=>!g.can(f,h)),"鎖住的孔不該能插")}
  for(const c of g.cords)if(c.max)for(const h of E)if(Math.hypot(g.pts[h][0]-g.pts[c.b][0],g.pts[h][1]-g.pts[c.b][1])>c.max){sh++;check(!g.can(c.a,h),"短線不該拉得到")}}
 check(u&&fx&&sh&&lk,"有規則沒測到")}
check(X.starsOf(4,4)===3&&X.starsOf(6,4)===2&&X.starsOf(7,4)===1,"星星算錯");
if(fails.length){console.error("✗ "+fails.slice(0,20).join("\n✗ "));process.exit(1)}console.log("✓ 解耳機線全部通過（"+(X.LEVELS.length+364)+" 題重新求解，"+((Date.now()-t0)/1000).toFixed(1)+" 秒）");
