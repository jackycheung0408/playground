// 自由模式狀況公平性：node scooter/_dev/twist-sim.mjs [局數=40] → 表貼進 twist.md
import {loadCore,play,BOTS} from "./twist-bot.mjs";
const C=loadCore(),N=+process.argv[2]||40,med=a=>{a=[...a].sort((x,y)=>x-y);return a.length%2?a[a.length>>1]:(a[a.length/2-1]+a[a.length/2])/2},res={};
for(const t of C.TWISTS)for(const b in BOTS){const s=[];for(let i=0;i<N;i++)s.push(play(C,5000+i*101,t.id,BOTS[b]).score);res[t.id+b]={med:med(s),max:Math.max(...s)}}
console.log('| 狀況 | 效果 | 新手中位 | 高手中位 | 新手比 | 高手比 | 最高 |\n|---|---|---|---|---|---|---|');
for(const t of C.TWISTS){const n=res[t.id+'novice'],k=res[t.id+'skilled'];console.log(`| ${t.name} | ${t.desc||'—'} | ${n.med} | ${k.med} | ${(n.med/res.normalnovice.med).toFixed(2)} | ${(k.med/res.normalskilled.med).toFixed(2)} | ${Math.max(n.max,k.max)} |`)}
