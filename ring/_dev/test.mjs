// 夜市套圈圈檢查：node ring/_dev/test.mjs
import fs from "fs";import path from "path";import vm from "vm";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8");
const fails=[],check=(ok,m)=>{if(!ok)fails.push(m)};
for(const m of html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g))try{new vm.Script(m[1])}catch(e){check(false,"語法錯誤："+e.message)}
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
JSON.parse(fs.readFileSync(path.join(dir,"manifest.webmanifest")));
check(!/supabase|rpc\(/i.test(html),"不連 Supabase");
for(const k of html.matchAll(/ls\.(?:get|set)\('([^']+)'/g))check(k[1].startsWith("rg."),"前綴要是 rg.："+k[1]);
const core=html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];check(!/document\.|window\.|localStorage|Math\.random/.test(core),"核心不能碰 DOM 或 Math.random");
const ctx={};vm.createContext(ctx);vm.runInContext(core+";this.X={Game,layout,dailySeed,dayKeyAt,camera,aimOf,gesture,powerOf,PRIZES,shapeOf,START,distOf,RINGS}",ctx);
const X=ctx.X,play=(g,p,a)=>{const n=g.log.length;g.throw_(p,a);let i=0;while(g.ring&&i++<600)g.step(1/60);return g.log[n]};
const J=JSON.stringify,days=Array.from({length:30},(_,i)=>X.dayKeyAt(Date.UTC(2026,11,10+i)));
check(J(X.layout(X.dailySeed(days[0])))===J(X.layout(X.dailySeed(days[0]))),"同一天要同一攤");
check(new Set(days.map(d=>J(X.layout(X.dailySeed(d))))).size===30,"不同天要不同攤");
check(X.dayKeyAt(Date.UTC(2026,11,9,15,59))==="2026-12-09"&&X.dayKeyAt(Date.UTC(2026,11,9,16))==="2026-12-10","台灣午夜換日");
// 同樣出手、不同更新率，結果一樣
for(let k=0;k<40;k++){const p=k/40,a=(k%7-3)*.08,s=X.dailySeed(days[k%30]),r=dt=>{const g=new X.Game(s);g.throw_(p,a);let i=0;while(g.ring&&i++<2000)g.step(dt);const e=g.ev.find(e=>e.ring).ring;return J([g.log,+e.x.toFixed(9),+e.z.toFixed(9)])};check(r(1/60)===r(1/60)&&r(1/60)===r(1/120),"出手結果不固定 p="+p)}
// 手感：輕重單調、小抖動落點差不多
for(let p=0;p<1;p+=.05)check(X.distOf(p+.05)-X.distOf(p)<.2,"力道跳太大");
const cam=X.camera(375,812);check(Math.abs(X.aimOf(cam,0,-100))<1e-9,"直甩要直飛");check(X.aimOf(cam,30,-100)>.05&&Math.abs(X.aimOf(cam,30,-100)+X.aimOf(cam,-30,-100))<1e-9,"左右要對稱");
const sw=(v,n)=>X.gesture(Array.from({length:n+1},(_,i)=>({x:0,y:-v*200*i/n,t:200*i/n})));check(Math.abs(sw(1.5,12).p-sw(1.5,24).p)<1e-9,"取樣率不該影響力道");check(sw(.1,12).ok===false&&sw(1.5,12).ok,"太慢不算出手");
// 每個獎品都套得到，而且手可以抖
let w={},all=0,ok=0;
for(const d of days.slice(0,6)){const s=X.dailySeed(d),L=X.layout(s);check(L.filter(p=>p.star).length===1,"要有一個 ×2");
 for(let i=0;i<L.length;i++){const a=Math.atan2(L[i].x,L[i].z-X.START.z);let n=0,bp=0,br=0;for(let p=0;p<=1.15;p+=.01){const g=new X.Game(s),r=play(g,p,a);if(r.i===i){n++;br++;if(br>bp)bp=br}else br=0}
  const k=X.PRIZES[L[i].t].k;(w[k]||=[]).push(n);all++;if(n>0)ok++;check(n>=3,d+" 第 "+i+" 個（"+k+"）力道窗太窄 "+n+"%")}}
for(const k in w)console.log(" ",k,"力道容許範圍 平均",(w[k].reduce((a,b)=>a+b)/w[k].length).toFixed(1)+"%","最小",Math.min(...w[k])+"%");
// 模擬真人：力道誤差 8%、方向誤差 2 度
let z=7;const rnd=()=>{z=Math.imul(z^z>>>15,z|1)+0x9e3779b9|0;return(z>>>0)/4294967296},nrm=()=>Math.sqrt(-2*Math.log(rnd()+1e-9))*Math.cos(6.283*rnd());
let hit=0,tot=0,sc=[],kinds={};for(const d of days){const s=X.dailySeed(d),g=new X.Game(s);while(!g.over){const i=g.prizes.findIndex((p,j)=>!p.got&&j>=(g.log.length*1.6|0)),t=g.prizes[i<0?g.prizes.findIndex(p=>!p.got):i],a=Math.atan2(t.x,t.z-.2+.4),dist=Math.hypot(t.x,t.z+.2)+X.shapeOf(t).h*.5-.1,p0=(dist-.4)/3.35;const v=(p0*2.6+.3)*(1+nrm()*.06);const r=play(g,X.powerOf(v),a+nrm()*.035);tot++;if(r.i>=0)hit++;for(const e of g.ev.splice(0))kinds[e.k]=(kinds[e.k]||0)+1}sc.push(g.score)}
console.log("  模擬真人命中",(hit/tot*100).toFixed(0)+"%","平均",(sc.reduce((a,b)=>a+b)/sc.length).toFixed(0),"最高",Math.max(...sc),kinds);check(hit/tot>.2&&hit/tot<.85,"命中率離譜 "+hit/tot);
check(kinds.teeter>3&&kinds.slip>0,"卡住滑掉的情況不見了");
{const g=new X.Game(1);let n=0;while(!g.over&&n++<20)play(g,.3,.7);check(g.log.length===X.RINGS&&!g.throw_(.5,0),"一局要剛好 10 圈")}
if(fails.length){console.error("✗ "+fails.slice(0,20).join("\n✗ "));process.exit(1)}console.log("✓ 夜市套圈圈全部通過");
