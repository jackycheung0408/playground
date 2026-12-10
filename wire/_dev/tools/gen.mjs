// 產生檯面與所有關卡 → wire/levels.js。重跑會把每日題目全部換掉，平常不要跑。
import fs from "fs";import vm from "vm";
const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync(new URL("../../core.js",import.meta.url),"utf8")+";this.X={rng,solve,segX,distP}",ctx);const{rng,solve,segX,distP}=ctx.X;
const q=rng(20261210);
const near=(a,b,c)=>{const L=distP(a,b),u=((c[0]-a[0])*(b[0]-a[0])+(c[1]-a[1])*(b[1]-a[1]))/L/L;return u<0||u>1?99:Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/L};
function mk(n,minD){let best,bs=-1;for(let t=0;t<4000;t++){const p=[];let tries=0;while(p.length<n&&tries++<400){const c=[28+q()*284,28+q()*444].map(Math.round);if(p.every(o=>distP(o,c)>=minD))p.push(c)}if(p.length<n)continue;
  let s=99;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)for(let k=0;k<n;k++){if(k===i||k===j)continue;const[a,b,c]=[p[i],p[j],p[k]],L=distP(a,b),u=((c[0]-a[0])*(b[0]-a[0])+(c[1]-a[1])*(b[1]-a[1]))/L/L;if(u<0||u>1)continue;s=Math.min(s,Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/L)}
  if(s>bs){bs=s;best=p}}console.error("檯面",n,"最近",bs.toFixed(1));return best.sort((a,b)=>a[1]-b[1])}
const LA=[mk(7,95),mk(8,95),mk(10,85),mk(10,85),mk(12,78),mk(12,78),mk(14,70),mk(14,70)];
// [檯面們, 線數, 鎖死插頭, 短線, 鎖孔]
function cand([Ls,n,nf,ns,nk]){const L=Ls[q()*Ls.length|0],pts=LA[L],N=pts.length,h=[...Array(N).keys()];for(let i=N-1;i>0;i--){const j=q()*(i+1)|0;[h[i],h[j]]=[h[j],h[i]]}
  const c=[];for(let i=0;i<n;i++)c.push([h[2*i],h[2*i+1]]);if(c.some(([a,b])=>pts.some((p,k)=>k!==a&&k!==b&&near(pts[a],pts[b],p)<9)))return;for(const A of c){if(distP(pts[A[0]],pts[A[1]])<120)return;if(!c.some(B=>B!==A&&segX(pts[A[0]],pts[A[1]],pts[B[0]],pts[B[1]])))return}
  const lv={L,c},ids=[...Array(n).keys()].sort(()=>q()-.5);if(nf)lv.f=ids.slice(0,nf).map(i=>c[i][q()<.5?0:1]);
  for(const i of ids.slice(-ns||n))c[i][2]=Math.ceil(distP(pts[c[i][0]],pts[c[i][1]])*(1.05+q()*.15));
  if(nk)lv.k=h.slice(2*n,2*n+nk).map(x=>[x,2]);return lv}
const seenAll=new Set();
function batch(cfg,m,count){const out=[];let t=0,t0=Date.now(),hist={};while(out.length<count&&Date.now()-t0<(process.argv[2]==="try"?12e3:400e3)){const lv=cand(cfg);if(!lv)continue;t++;const r=solve(lv,LA,150000);hist[r.m]=(hist[r.m]||0)+1;if(!m.includes(r.m))continue;lv.m=r.m;const k=JSON.stringify(lv);if(seenAll.has(k))continue;seenAll.add(k);out.push(lv)}console.error(JSON.stringify(cfg),m,out.length,JSON.stringify(hist),Date.now()-t0);return out}
const DAY=[[[[1],3,0,0,0],[2]],[[[2,3],4,0,0,0],[3]],[[[2,3],4,1,0,0],[4]],[[[4,5],5,1,1,0],[4]],[[[4,5],5,1,1,1],[5]],[[[6,7],6,1,1,1],[6]],[[[6,7],6,2,2,1],[7]]];
if(process.argv[2]==="try"){for(const[c]of DAY)batch(c,[99],1);process.exit()}
const pool=DAY.map(([c,m])=>batch(c,m,52));
const ST=[[[[0],2,0,0,0],[1],2],[[[1],3,0,0,0],[2],3],[[[2,3],4,0,0,0],[2],1],[[[2,3],4,0,0,0],[3],4],[[[2],4,1,0,0],[3],2],[[[3],4,1,0,0],[4],3],[[[4,5],5,0,1,0],[3],2],[[[4,5],5,0,2,0],[4],4],[[[4,5],5,0,0,1],[4],2],[[[4,5],5,1,1,1],[5],7],[[[6,7],6,1,1,1],[5],3],[[[6,7],6,1,1,1],[6],4],[[[6,7],6,2,2,1],[7],3]];
const levels=ST.flatMap(([c,m,n])=>batch(c,m,n));
fs.writeFileSync(new URL("../../levels.js",import.meta.url),"// 由 _dev/tools/gen.mjs 產生，格式見 core.js\nconst LAYOUTS="+JSON.stringify(LA)+";\nconst LEVELS=[\n"+levels.map(l=>JSON.stringify(l)).join(",\n")+"];\nconst POOL=[\n"+pool.map(p=>"["+p.map(l=>JSON.stringify(l)).join(",\n")+"]").join(",\n")+"];\n");
