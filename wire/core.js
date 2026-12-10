"use strict";
// 解耳機線的規則。不能碰 DOM 或 Math.random。檯面 340×500。
const BW=340,BH=500;
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rng(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const dayKeyAt=ms=>new Date(ms+288e5).toISOString().slice(0,10);
function segX(a,b,c,d){const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0}
const distP=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
// 關卡 {L 檯面, c:[[孔,孔,最長?]...]（後面的壓在前面上）, f:[鎖死的插頭在哪孔], k:[[鎖住的孔,收走幾條才開]], m 最少步數}
// flip：1 左右翻、2 上下翻。翻了之後交叉關係不變，所以最少步數也不變。
function boardPts(layouts,L,flip=0){return layouts[L].map(([x,y])=>[flip&1?BW-x:x,flip&2?BH-y:y])}
class Game{
  constructor(lv,layouts,flip=0){this.lv=lv;this.pts=boardPts(layouts,lv.L,flip);this.cords=lv.c.map(([a,b,max],id)=>({id,a,b,max:max||0}));this.order=this.cords.map(c=>c.id);this.gone=[];this.moves=0;this.hist=[]}
  live(id){return !this.gone.includes(id)}
  x(i,j){const p=this.pts,A=this.cords[i],B=this.cords[j];return segX(p[A.a],p[A.b],p[B.a],p[B.b])}
  above(id){const o=this.order;return o.slice(o.indexOf(id)+1).filter(j=>this.x(id,j))} // 壓在上面的線
  crossings(){let n=0;const o=this.order;for(let i=0;i<o.length;i++)for(let j=i+1;j<o.length;j++)if(this.x(o[i],o[j]))n++;return n}
  plugAt(h){for(const id of this.order){const c=this.cords[id];if(c.a===h)return{id,end:"a"};if(c.b===h)return{id,end:"b"}}return null}
  fixed(h){if(!(this.lv.f||[]).includes(h))return false;const p=this.plugAt(h);return !!p&&this.lv.c[p.id].slice(0,2).includes(h)}
  lockLeft(h){const k=(this.lv.k||[]).find(k=>k[0]===h);return k?Math.max(0,k[1]-this.gone.length):0}
  reach(id,end,h){const c=this.cords[id];return !c.max||distP(this.pts[h],this.pts[end==="a"?c.b:c.a])<=c.max}
  why(from){const p=this.plugAt(from);if(!p)return"none";if(this.fixed(from))return"fixed";if(this.above(p.id).length)return"under";return""}
  can(from,to){if(from===to||this.why(from)||to<0||to>=this.pts.length||this.plugAt(to)||this.lockLeft(to))return false;const p=this.plugAt(from);return this.reach(p.id,p.end,to)}
  move(from,to){if(!this.can(from,to))return null;const p=this.plugAt(from);
    this.hist.push({cords:this.cords.map(c=>({...c})),order:[...this.order],gone:[...this.gone],moves:this.moves});
    this.cords[p.id][p.end]=to;this.order=this.order.filter(i=>i!==p.id);this.order.push(p.id);this.moves++;
    const free=this.order.filter(i=>!this.order.some(j=>j!==i&&this.x(i,j)));this.order=this.order.filter(i=>!free.includes(i));this.gone.push(...free);return{id:p.id,end:p.end,free}}
  undo(){const h=this.hist.pop();if(!h)return false;Object.assign(this,h);return true}
  get won(){return !this.order.length}
  stuck(){if(this.won)return false;for(const id of this.order)for(const e of["a","b"])for(let h=0;h<this.pts.length;h++)if(this.can(this.cords[id][e],h))return false;return true}
}
const starsOf=(moves,m)=>moves<=m?3:moves<=m+2?2:1;
// 每日：星期一＝0 最簡單、星期日＝6 最難。每個星期換一題，用完一輪就翻面
function dailyOf(day,pool){const n=Math.round(Date.parse(day+"T00:00:00Z")/864e5),d=(n+3)%7,w=Math.floor((n+3)/7),P=pool[d];const i=((w*17+d*5)%P.length+P.length)%P.length;return{lv:P[i],flip:Math.floor(w/P.length)%4,d,seed:hashStr("wire-"+day)}}
// 求最少步數（廣度優先）。cap：最多看幾個狀態，超過回 -1；無解回 0
function solve(lv,layouts,cap=3e5){
  const pts=boardPts(layouts,lv.L),N=pts.length,memo=new Int8Array(N**4),total=lv.c.length;
  const X=(a,b,c,d)=>{const k=((a*N+b)*N+c)*N+d;let v=memo[k];if(!v){v=memo[k]=segX(pts[a],pts[b],pts[c],pts[d])?1:2}return v===1};
  const fix={},lock={};for(const h of lv.f||[])fix[h]=lv.c.findIndex(c=>c[0]===h||c[1]===h);for(const[h,n]of lv.k||[])lock[h]=n;
  const canon=s=>{const n=s.length/3,used=new Array(n).fill(false),out=[];for(let t=0;t<n;t++){let best=-1;for(let i=0;i<n;i++){if(used[i]||best>=0&&s[i*3]>s[best*3])continue;let ok=true;for(let j=0;j<i&&ok;j++)if(!used[j]&&X(s[i*3+1],s[i*3+2],s[j*3+1],s[j*3+2]))ok=false;if(ok)best=i}used[best]=true;out.push(s[best*3],s[best*3+1],s[best*3+2])}return out};
  const st=canon(lv.c.flatMap(([a,b],i)=>[i,Math.min(a,b),Math.max(a,b)]));
  let front=[st];const seen=new Map([[String.fromCharCode(...st),null]]);let depth=0;
  while(front.length){depth++;const next=[];for(const s of front){const n=s.length/3,occ=new Uint8Array(N);for(let i=0;i<n;i++)occ[s[i*3+1]]=occ[s[i*3+2]]=1;
    for(let i=0;i<n;i++){const id=s[i*3];let under=false;for(let j=i+1;j<n&&!under;j++)under=X(s[i*3+1],s[i*3+2],s[j*3+1],s[j*3+2]);if(under)continue;
      for(let e=1;e<3;e++){const from=s[i*3+e],keep=s[i*3+3-e];if(fix[from]===id)continue;
        for(let h=0;h<N;h++){if(occ[h]||lock[h]>total-n)continue;const mx=lv.c[id][2];if(mx&&distP(pts[h],pts[keep])>mx)continue;
          const a=Math.min(h,keep),b=Math.max(h,keep),r=[];for(let j=0;j<n;j++)if(j!==i)r.push(s[j*3],s[j*3+1],s[j*3+2]);r.push(id,a,b);
          const u=[];for(let j=0;j<n;j++){let x=false;for(let k=0;k<n&&!x;k++)x=k!==j&&X(r[j*3+1],r[j*3+2],r[k*3+1],r[k*3+2]);if(x)u.push(r[j*3],r[j*3+1],r[j*3+2])}
          const q=canon(u),key=String.fromCharCode(...q);if(seen.has(key))continue;seen.set(key,[String.fromCharCode(...s),id,from,h]);
          if(!q.length){const path=[];let k=key;while(seen.get(k)){const v=seen.get(k);path.unshift([v[2],v[3]]);k=v[0]}return{m:depth,path,seen:seen.size}}
          if(seen.size>cap)return{m:-1};next.push(q)}}}}front=next}
  return{m:0}}
