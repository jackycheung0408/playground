// 追垃圾車檢查：node trash/_dev/test.mjs
import fs from "fs";import path from "path";import vm from "vm";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(dir+"index.html","utf8"),core=fs.readFileSync(dir+"core.js","utf8");
const fails=new Set(),check=(ok,m)=>{if(!ok)fails.add(m)},J=JSON.stringify;
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))try{new vm.Script(m[1])}catch(e){check(false,"語法錯誤："+e)}
check(!/supabase|debugger/i.test(html+core),"不該有 Supabase 或除錯碼");
for(const i of JSON.parse(fs.readFileSync(dir+"manifest.webmanifest")).icons){const b=fs.readFileSync(dir+i.src);check(b.readUInt32BE(16)+"x"+b.readUInt32BE(20)===i.sizes,"圖示尺寸不對 "+i.src)}
for(const m of fs.readFileSync(dir+"sw.js","utf8").match(/SHELL=\[(.*?)\]/)[1].matchAll(/"([^"]+)"/g))check(fs.existsSync(path.join(dir,m[1])),"sw 檔案不存在 "+m[1]);
const x={Math};x.Date=Date;vm.createContext(x);vm.runInContext(core+";Object.assign(globalThis,{TR,Alley,Game,dayKey,dailySeed})",x);
const {TR,Alley,Game,dayKey,dailySeed,hashStr,binsFor}=x;
check(dayKey(Date.UTC(2026,11,9,15,59))==="2026-12-09"&&dayKey(Date.UTC(2026,11,9,16,0))==="2026-12-10","換日要以台灣午夜為準");
const road=s=>{const a=new Alley(s);a.extend(1500);return a},sig=s=>{const a=road(s);return J([a.rows,a.bags])};
check(sig(dailySeed("a"))===sig(dailySeed("a")),"同一天要同一條巷子");check(new Set([...Array(40)].map((_,i)=>sig(dailySeed("d"+i)))).size===40,"不同天要不同");
// 每排都要過得去，且排與排之間夠時間
for(let i=0;i<300;i++){const a=road(hashStr("r"+i));a.rows.forEach((r,n)=>{const blocked=[0,1,2].filter(l=>r.ob.some(o=>o.k==="scooter"?o.lane===l:o.k==="rack"&&Math.abs(o.lane-l)<.98));check(blocked.length<3,"整排被擋死");if(r.k==="ditch")check(r.ob.length===1,"水溝不能再疊別的");if(n)check((r.d-a.rows[n-1].d)/12>.65,"兩排太近")});
  check(new Set(a.rows.slice(0,60).map(r=>r.k)).size===4,"障礙種類不全")}
for(let c=0;c<50;c++)check([...binsFor(7,c)].sort().join()==="0,1,2","桶子要三種各一");
// 自動玩家：delay＝看到障礙多久後才反應
function play(seed,{aim=1,delay=0,dumb=false}={}){const g=new Game(seed);let wait=0;const seen=new Map();let n=0;
  const rnd=((s)=>()=>(s=(s*16807)%2147483647)/2147483647)(seed%9999+1);
  while(!g.over&&n++<9000){wait-=TR.DT;
    if(!dumb&&g.phase==='run'&&wait<=0){const row=g.al.rows.find(r=>{if(r.on&&!seen.has(r))seen.set(r,g.t);return r.on&&r.d>g.d-.6&&g.t-seen.get(r)>=delay});
      if(row){const z=row.d-g.d;if(row.k==="ditch"){if(z<g.v*.3&&z>0&&!g.j)g.act("u")}
        else{const bad=l=>row.ob.some(o=>Math.abs(l-(o.k==="dog"?o.lane:o.lane))<(o.k==="rack"?.98:.56));
          if(bad(g.lane)){const t=[0,1,2].filter(l=>!bad(l)).sort((a,b)=>Math.abs(a-g.lane)-Math.abs(b-g.lane))[0];g.act(t<g.lane?"l":"r");wait=.1}
          if(row.ob.some(o=>o.k==="dog")&&z<g.v*.3&&z>.2&&!g.j)g.act("u")}}
      if(g.gap>0&&(!row||row.d-g.d>4)){const b=g.al.bags.find(b=>!b.got&&b.d>g.d+.3&&b.d<g.d+4);if(b&&b.lane!==g.lane&&g.bags.length<3){g.act(b.lane<g.lane?"l":"r");wait=.1}}}
    if(g.phase==="throw"&&g.pt<g.throwTime-.5){const want=[...g.bins].indexOf(g.bags[0]),i=rnd()<aim?want:(want+1)%3;g.act("lur"[i])}
    g.step()}
  check(g.over,"沒有結束");check(Number.isFinite(g.score)&&g.score>=0&&g.gap>0,"狀態壞掉");return g}
const avg=(o,n=200)=>{let s={score:0,catches:0,hits:0,lost:0,sec:0};for(let i=0;i<n;i++){const r=play(hashStr("p"+i),o).result();for(const k of["score","catches","hits","sec"])s[k]+=r[k]/n;s.lost+=(r.why==="lost")/n}return s};
const A=avg(),B=avg({aim:.6}),C=avg({delay:.3}),D=avg({dumb:true});
for(const[k,s]of Object.entries({完美:A,亂丟:B,慢半拍:C,不動:D}))console.log(" ",k,J(s,(k,v)=>typeof v==="number"?+v.toFixed(1):v));
check(A.hits<.02,"完美玩家不該撞到（代表有過不去的地方）"+A.hits);check(C.hits<.3,"反應 0.3 秒也要過得去 "+C.hits);check(A.lost===0&&A.catches>=7&&A.catches<=14,"節奏不對");check(A.score>B.score*1.3,"丟對要明顯高分");check(D.lost>.9&&D.sec<60,"不動要追丟");
check(J(play(5).result())===J(play(5).result()),"同種子同操作要同結果");
{const g=new Game(1);g.catches=1;g.cn=1;g.cr=0;g.phase="throw";g.pt=.5;g.bins=[2,0,1];g.bags=[2];g.act("l");check(g.score===100&&g.right===1&&g.phase==="run"&&g.bags.length===1,"丟對計分");
 g.phase="throw";g.pt=.5;g.cn=1;g.cr=0;g.bags=[2];g.act("r");check(g.score===50&&g.wrong===1,"丟錯扣分")}
{const g=new Game(1);g.bags=[0,1];g.d=19.9;g.truck=35;g.al.rows[0]={i:0,d:20,k:"ditch",ob:[{k:"ditch",lane:-1}],on:true};g.step();check(g.hits===1&&g.bags.length===1&&g.slow>0,"撞到要慢下來掉袋子")
 const h=new Game(1);h.d=19.9;h.truck=35;h.j=.3;h.al.rows[0]={i:0,d:20,k:"ditch",ob:[{k:"ditch",lane:-1}],on:true};for(let i=0;i<8;i++)h.step();check(h.hits===0,"跳起來要過水溝")}
if(fails.size){console.error("追垃圾車 失敗：\n"+[...fails].join("\n"));process.exit(1)}console.log("追垃圾車 通過");
