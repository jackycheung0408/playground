// 自由模式機器人（測試和 twist-sim 共用）：新手手抖得多、高手手抖得少；每桿從一組候選裡挑離洞（繞路）最近的，再加手抖實打
import fs from "fs";import vm from "vm";import {fileURLToPath} from "url";
export function loadGC(file){const html=fs.readFileSync(file||fileURLToPath(new URL("../index.html",import.meta.url)),"utf8");const c=html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];const x={};vm.createContext(x);vm.runInContext(c+";this.GC=GC;",x);return x.GC}
export const BOTS={novice:{sa:.12,sp:.16},skilled:{sa:.02,sp:.025}};
export function playHole(GC,H,bot,r){const L=GC.build(H,'normal'),F=GC.distField(L);let x=L.tee[0],z=L.tee[1],t=0;const g=()=>{let u=0;for(let i=0;i<4;i++)u+=r();return(u-2)/1.15};
 for(let n=1;n<=GC.MAXSTROKE;n++){const ca=Math.atan2(L.cup[1]-z,L.cup[0]-x);let best=null;
  for(const c of ['putt','iron','wedge'])for(let a=-6;a<=6;a++){const an=a<=-5||a>=5?ca+(a>0?1:-1)*Math.PI*(a%2?.5:.25):ca+a*.08;for(const p of [.25,.4,.55,.7,.85,1]){
    const s=GC.simShot(L,x,z,t,an,p,c),v=s.res==='sink'?-1:s.res==='stop'?F.at(s.x,s.z):1e9;if(!best||v<best.v)best={v,c,an,p}}}
  const s=GC.simShot(L,x,z,t,best.an+g()*bot.sa,Math.max(.05,Math.min(1,best.p*(1+g()*bot.sp))),best.c);t=s.t;if(s.res==='sink')return n;if(s.res==='stop'){x=s.x;z=s.z}}
 return GC.MAXSTROKE}
// 一整局：直到三次失手（超過標準桿 +2）或打滿 cap 洞；用驗過的洞
const cache=new Map();
export function holeFor(GC,seed,lv,tw){const key=seed+'|'+lv+'|'+tw;if(cache.has(key))return cache.get(key);let H,tries=0;for(;;){H=GC.genFree(seed,lv,tw,tries);const o=GC.solver(H,H.par+2);while(!o.done)o.run(1e9);if(o.n<=H.par+2||tries>=8)break;tries++}cache.set(key,H);return H}
export function playRun(GC,seed,tw,bot,cap=6){const r=GC.rng(GC.hashStr('bot'+seed+tw));let pts=0,miss=0,holes=0;
 for(let lv=0;lv<cap&&miss<3;lv++){const H=holeFor(GC,seed,lv,tw);
  const n=playHole(GC,H,BOTS[bot],r),p=GC.freePts(n,H.par);holes++;if(p===0)miss++;pts+=p}
 return{pts,holes,score:GC.freeScore?GC.freeScore(pts,tw):pts}}
