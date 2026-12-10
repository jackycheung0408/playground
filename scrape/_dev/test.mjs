// 黏地板除膠檢查：node scrape/_dev/test.mjs
import fs from "fs";import path from "path";import vm from "vm";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8");
const fails=[],check=(ok,m)=>{if(!ok)fails.push(m)};
for(const m of html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g))try{new vm.Script(m[1])}catch(e){check(false,"語法錯誤："+e.message)}
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
JSON.parse(fs.readFileSync(path.join(dir,"manifest.webmanifest")));JSON.parse(fs.readFileSync(path.join(dir,"_dev/games-entry.json")));
check(!/supabase|rpc\(/i.test(html),"這款不連 Supabase");
for(const k of html.matchAll(/ls\.(?:get|set)\('([^']+)'/g))check(k[1].startsWith("sg."),"localStorage 前綴要是 sg.："+k[1]);
const core=html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];check(!/document\.|window\.|localStorage|Math\.random/.test(core),"核心不能碰 DOM 或 Math.random");
const ctx={};vm.createContext(ctx);vm.runInContext(core+";this.X={Game,LEVELS,dailyLevel,dailySeed,dayKeyAt,hashStr,scoreOf,GW,GH,N,GUM,STK,TAPE}",ctx);
const {Game,LEVELS,dailyLevel,dailySeed,dayKeyAt,hashStr,scoreOf,GUM,STK,TAPE,N}=ctx.X,dt=1/60;
// 沿著點走
function path_(g,tool,pts,v){g.tool=tool;let[x,y]=pts[0];g.begin(x,y);for(const[a,b]of pts.slice(1)){let d;while((d=Math.hypot(a-x,b-y))>1e-6&&!g.over){const s=Math.min(d,v*dt);x+=(a-x)/d*s;y+=(b-y)/d*s;g.move(x,y,dt);g.step(dt);g.ev.length=0}}g.end()}
const wait=(g,t)=>{for(let i=0;i<t*60&&!g.over;i++)g.step(dt)};
function raster(x0,y0,x1,y1,st){const p=[];let f=0;for(let y=y0;y<=y1+st/2;y+=st){p.push(f?[x1,y]:[x0,y],f?[x0,y]:[x1,y]);f^=1}return p}
function box(o){const m=1;if(o.kind===GUM)return[o.x-o.r-m,o.y-o.r-m,o.x+o.r+m,o.y+o.r+m];const c=Math.abs(Math.cos(o.a)),s=Math.abs(Math.sin(o.a)),w=(o.w*c+o.h*s)/2+m,h=(o.w*s+o.h*c)/2+m;return[o.x-w,o.y-h,o.x+w,o.y+h]}
function along(o,k){const u=[Math.cos(o.a),Math.sin(o.a)],L=o.w/2+2;return Array.from({length:k},(_,i)=>{const s=i%2?-1:1;return[o.x+u[0]*L*s,o.y+u[1]*L*s]})}
function bot(g){for(const o of g.objs){let n=0;while(!o.done&&n++<6&&!g.over){
    if(o.kind===STK){path_(g,1,raster(...box(o),9),90);wait(g,1.1)}
    if(o.kind===TAPE){path_(g,2,along(o,3),30);path_(g,0,along(o,5),80)}else path_(g,0,raster(...box(o),5),70)}}
  for(let i=0;i<3&&!g.over;i++)path_(g,3,raster(4,5,96,147,11),130);return g}
const runs=[...LEVELS.map((l,i)=>[l,hashStr("scrape-lv-"+i),"第 "+(i+1)+" 關"]),...Array.from({length:30},(_,i)=>{const d=dayKeyAt(Date.UTC(2026,11,10+i));return[dailyLevel(d),dailySeed(d),"每日 "+d]})];
for(const[l,s,n]of runs){const g=new Game(l,s),cnt=k=>g.objs.filter(o=>o.kind===k).length;check(cnt(GUM)===l.gum&&cnt(STK)===l.stk&&cnt(TAPE)===l.tape,n+" 沒放滿髒污");bot(g);
  check(g.over&&g.result.pct===1,n+" 機器人刮不完："+(g.pct*100).toFixed(1));check(g.scars===0,n+" 正常速度卻刮傷 "+g.scars);if(/關|12-1[01]/.test(n))console.log("  "+n+" 機器人 "+g.t.toFixed(0)+" 秒，標準 "+g.par)}
// 每日可重現、不同天不同
const snap=d=>{const g=new Game(dailyLevel(d),dailySeed(d));return JSON.stringify([g.lv,g.objs,hashStr([...g.A,...g.G].map(v=>v.toFixed(4)).join())])};
check(snap("2026-12-10")===snap("2026-12-10"),"同一天地板不一樣");check(snap("2026-12-10")!==snap("2026-12-11"),"不同天地板一樣");
check(dayKeyAt(Date.UTC(2026,11,9,15,59))==="2026-12-09"&&dayKeyAt(Date.UTC(2026,11,9,16))==="2026-12-10","每日要以台灣午夜換");
// 工具：對的比錯的有效
const lone={floor:"tile",gum:0,stk:0,tape:0,dust:0,goal:90};
function eff(kind,seq){const g=new Game({...lone,[kind]:1},5),o=g.objs[0];for(const t of seq)if(t==="w")wait(g,1.2);else path_(g,t,o.kind===GUM?raster(...box(o),5):along(o,4),t===2?25:60);return 1-o.rem/o.n}
check(eff("gum",[0])>.8&&eff("gum",[3])===0,"口香糖：刮刀有效、抹布無效");
check(eff("stk",[1,"w",0])>2.5*eff("stk",[0])&&eff("stk",[1,"w",0])>2*eff("stk",[2,"w",0]),"貼紙：要先噴除膠劑");
check(eff("tape",[2,0])>2.5*eff("tape",[0])&&eff("tape",[2,0])>2*eff("tape",[1,"w",0]),"膠帶：要先熱風");
// 刮傷：快速反覆會、慢慢刮不會、抹布不會
const rub=(t,v)=>{const g=new Game({...lone,gum:1},5),p=[];for(let i=0;i<30;i++)p.push([i%2?30:65,140]);path_(g,t,p,v);return g.scars};
check(rub(0,350)>0,"快速反覆刮要刮傷");check(rub(0,90)===0,"慢慢刮不該刮傷");check(rub(3,350)===0,"抹布不該刮傷");
// 完工門檻與評分
{const g=new Game(LEVELS[0],1);check(g.finish()===false&&!g.over,"沒達標不能完工")}
check(scoreOf(1,0,10,30).total===100&&scoreOf(1,0,10,30).stars===3,"滿分 100");check(scoreOf(1,2,10,30).total===90,"一道刮痕扣 5");check(scoreOf(.9,0,90,30).clean===36&&scoreOf(1,0,60,30).speed===0,"乾淨與時間評分");
if(fails.length){console.error("✗ 黏地板除膠\n"+fails.join("\n"));process.exit(1)}console.log("✓ 黏地板除膠：全部通過");
