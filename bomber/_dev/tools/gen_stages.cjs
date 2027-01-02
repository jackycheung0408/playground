const BM=require('../../core.js');
const R=BM.rng(20270102),pick=a=>a[Math.floor(R()*a.length)];
const FOE={none:null,pow:{pow:4},spd:{spd:1},shield:{shield:true}};
const seen=new Set(),C=[];
while(C.length<130){const s={ai:pick([1,1,2,2,3,3]),lv:pick([0,1,2,3,4,5,6]),brick:pick([0.3,0.74,0.74,0.95]),items:R()<0.85,foe:pick(['none','none','pow','spd','shield'])};const k=JSON.stringify(s);if(seen.has(k))continue;seen.add(k);C.push(s)}
for(const s of C){let w=0;const t=[],N=60;for(let r=0;r<N;r++){const S=BM.newRound({brick:s.brick,items:s.items,foe:FOE[s.foe],seed:9000+r,n:s.ai+1}),m=S.players.map(()=>({}));while(!S.over&&S.players[0].alive)BM.step(S,S.players.map((p,i)=>BM.aiThink(S,i,m[i],i?s.lv:4)));if(S.over&&S.winner===0){w++;t.push(S.t/60)}}
 t.sort((a,b)=>a-b);s.p=Math.round(w/N*100);s.t50=Math.round(t[t.length>>1]||90);s.t20=Math.round(t[Math.floor(t.length*.2)]||60)}
const T=[88,80,72,66,45,76,62,55,50,34, 72,62,55,48,28,62,45,40,34,20, 56,46,40,33,18,46,30,24,18,8];
// 依目標過關率挑最接近的（不重複）；同章內盡量換花樣
const used=new Set(),out=[];
T.forEach((target,i)=>{let best=null,bs=1e9;for(const c of C){if(used.has(c))continue;const prev=out[i-1];let sc=Math.abs(c.p-target);if(i<5&&(c.brick!==0.74||c.foe!=='none'||!c.items))sc+=25;if(prev&&prev.foe===c.foe&&prev.brick===c.brick&&prev.ai===c.ai)sc+=6;if(sc<bs){bs=sc;best=c}}used.add(best);out.push(best)});
require('fs').writeFileSync(__dirname+'/levels.json',JSON.stringify(out));
console.log(out.map((s,i)=>`${i+1}:${s.p}/${T[i]} ai${s.ai} lv${s.lv} b${s.brick}${s.items?'':' 無道具'} ${s.foe} ★t${s.t50}/${s.t20}`).join('\n'));
