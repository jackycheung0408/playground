// 自由模式狀況公平性：node golf/_dev/twist-sim.mjs [局數=20]（幾分鐘，不在 pre-push 跑）→ 把表貼進 twist.md
import {loadGC,playRun} from "./free-bot.mjs";
const GC=loadGC(),N=+process.argv[2]||20,med=a=>{a=[...a].sort((x,y)=>x-y);return a.length%2?a[a.length>>1]:(a[a.length/2-1]+a[a.length/2])/2};
const only=process.argv[3]?process.argv[3].split(','):null,rows={};for(const t of GC.TWISTS.filter(t=>!only||only.includes(t.id)))for(const b of ['novice','skilled']){const s=[];for(let i=0;i<N;i++)s.push(playRun(GC,1000+i,t.id,b).pts);rows[t.id+b]={med:med(s),max:Math.max(...s)};console.error(t.id,b,rows[t.id+b]);console.log('RAW',t.id,b,JSON.stringify(s))}
if(only){process.exit(0)}
console.log('| 狀況 | 倍率 | 新手中位（原始分） | 高手中位 | 新手比 | 高手比 |\n|---|---|---|---|---|---|');
for(const t of GC.TWISTS){const n=rows[t.id+'novice'],k=rows[t.id+'skilled'],n0=rows.normalnovice,k0=rows.normalskilled;console.log(`| ${t.name} | ${t.k} | ${n.med} | ${k.med} | ${(n.med*t.k/n0.med).toFixed(2)} | ${(k.med*t.k/k0.med).toFixed(2)} |`)}
