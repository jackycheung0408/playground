// 拆快遞箱檢查：node unbox/_dev/test.mjs
import fs from "fs";import path from "path";import os from "os";import vm from "vm";import {spawnSync} from "child_process";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8"),fails=[],check=(ok,m)=>{if(!ok)fails.push(m)};
const js=[...html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join("\n;\n"),tmp=path.join(os.tmpdir(),`unbox-check-${process.pid}.js`);fs.writeFileSync(tmp,js);
const r=spawnSync("node",["--check",tmp],{encoding:"utf8"});fs.unlinkSync(tmp);check(r.status===0,"語法錯誤：\n"+r.stderr);
check(!/debugger|supabase/i.test(html),"不該有除錯碼或 Supabase");
for(const m of html.matchAll(/ls\.[gs]et\('([^']+)'/g))check(m[1].startsWith("ub."),"localStorage 前綴錯："+m[1]);
for(const f of ["manifest.webmanifest","sw.js","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","_dev/games-entry.json"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
for(const f of ["manifest.webmanifest","_dev/games-entry.json"])JSON.parse(fs.readFileSync(path.join(dir,f),"utf8"));
const core=html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];check(!/document\.|window\.|localStorage/.test(core),"核心不能碰 DOM");
const c={};vm.createContext(c);vm.runInContext(core+";Object.assign(this,{ITEMS,ODDS,SERIES,makeBox,collect,Wrap,bubbles,dailySeed,twDay,svgOf,PITY,DUP})",c);
const {ITEMS,ODDS,makeBox,collect,Wrap,bubbles,dailySeed,twDay,svgOf,PITY}=c;
// 圖鑑資料
check(ITEMS.length===30&&new Set(ITEMS.map(i=>i.id)).size===30&&new Set(ITEMS.map(i=>i.name)).size===30,"要 30 種、代號名稱不重複");
for(const i of ITEMS){check(ODDS[i.r]!==undefined&&c.SERIES[i.s]&&i.hint&&i.desc,"資料不全："+i.id);check(!/undefined|NaN/.test(svgOf(i)),"圖有問題："+i.id)}
check(Math.abs(ODDS.reduce((a,b)=>a+b)-1)<1e-9,"機率加總要是 1");
// 每日：同一天一樣、跟個人狀態無關、稀有以上、各天有變化
const sig=b=>JSON.stringify(b),seen=new Set();
for(let d=0;d<365;d++){const day=twDay(Date.UTC(2026,11,10)+d*864e5),a=makeBox(dailySeed(day),null,true);check(sig(a)===sig(makeBox(dailySeed(day),{got:{star:9},dry:99,dup:99},true)),day+" 每日不可重現");check(a.item.r>=2,day+" 每日要稀有以上");seen.add(a.item.id)}
check(seen.size===8,"一年的每日要輪到全部 8 種稀有以上，實際 "+seen.size);
check(twDay(Date.UTC(2026,11,9,15,59))==="2026-12-09"&&twDay(Date.UTC(2026,11,9,16))==="2026-12-10","每日以台灣午夜換箱");
// 機率
const cnt=[0,0,0,0];for(let i=0;i<40000;i++)cnt[makeBox(i*2654435761>>>0,null,false).item.r]++;
ODDS.forEach((o,i)=>check(Math.abs(cnt[i]/40000-o)<.012,`稀有度 ${i} 機率 ${cnt[i]/40000}，應為 ${o}`));
// 保底：連續 10 箱必有稀有以上；連 4 次重複後必出新的；集滿也不壞
let tot=0,mx=0;for(let k=0;k<200;k++){const s={got:{},dry:0,dup:0};let run=0,n=0;
  while(Object.keys(s.got).length<30&&n<2000){const dupBefore=s.dup,dryBefore=s.dry,x=makeBox((k*99991+n*7919+3)*2654435761>>>0,s,false),left=ITEMS.filter(i=>!s.got[i.id]),res=collect(s,x.item);n++;run=x.item.r>=2?0:run+1;check(run<PITY,"保底失效");
    if(dupBefore>=c.DUP&&left.some(i=>i.r>=(dryBefore>=PITY-1?2:0)))check(res.isNew,"重複保底失效")}
  check(n<2000,"收不齊");tot+=n;mx=Math.max(mx,n);for(let i=0;i<30;i++)check(makeBox(i,s,false).item,"集滿後出錯")}
console.log(`  收齊 30 種：平均 ${Math.round(tot/200)} 箱、最多 ${mx} 箱`);
// 泡泡
for(const [x,y] of [[3,5],[4,5],[4,6],[5,7]]){const b=bubbles(x,y);b.list.forEach((p,i)=>{check(p.x-b.r>=-1e-9&&p.x+b.r<=1+1e-9&&p.y+b.r<=b.h+1e-9,"泡泡出界");b.list.forEach((q,j)=>{if(j>i)check(Math.hypot(p.x-q.x,p.y-q.y)>=2*b.r*.999,"泡泡重疊")})})}
const w=new Wrap(3);check(w.hit(0,0)===1&&w.hit(0,10)===0&&w.hit(1,600)===2&&!w.done&&w.hit(2,2000)===1&&w.done&&w.best===2,"連捏規則錯");
check(w.score(2000)===11+12+11+200+360,"計分錯 "+w.score(2000));check(w.hit(9,0)===0&&new Wrap(3).score(5)===0,"邊界錯");
if(fails.length){console.log("❌ 測試失敗：\n- "+[...new Set(fails)].slice(0,20).join("\n- "));process.exit(1)}console.log("✅ 全部通過");
