// 一刀削蘋果檢查：node apple/_dev/test.mjs
import fs from "fs";import vm from "vm";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(dir+"index.html","utf8");
const fails=[],check=(ok,m)=>{if(!ok)fails.push(m)},J=JSON.stringify;
for(const m of html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g))try{new vm.Script(m[1])}catch(e){check(false,"語法錯誤："+e)}
check(!/supabase|debugger/i.test(html),"不該有 Supabase 或除錯碼");
for(const i of JSON.parse(fs.readFileSync(dir+"manifest.webmanifest")).icons){const b=fs.readFileSync(dir+i.src);check(b.readUInt32BE(16)+"x"+b.readUInt32BE(20)===i.sizes,"圖示尺寸不對 "+i.src)}
for(const m of fs.readFileSync(dir+"sw.js","utf8").match(/SHELL=\[(.*?)\]/)[1].matchAll(/"([^"]+)"/g))check(fs.existsSync(dir+m[1]),"sw 快取的檔案不存在 "+m[1]);
const x={Math,Date};vm.createContext(x);vm.runInContext(html.match(/<script id="core">([\s\S]*?)<\/script>/)[1]+";Object.assign(globalThis,{AP,FRUITS,Peel,rng,dayKey})",x);
const{FRUITS,Peel,dailyFruit,buildTrack,dayKey,rng}=x;
// 機器人：以固定速度沿刀路走，可加手抖
function run(f,speed,jit=0,fps=60){const g=new Peel(f),r=rng(7);let s=0,n=0,nx=0,ny=0;
 while(!g.over&&n<fps*60){n++;s+=(typeof speed=="function"?speed(g):speed)/fps;let k=g.i;while(k<g.pts.length-1&&g.pts[k].s<s)k++;if(g.pts[k].s-g.s>60)s=g.s+60;
  nx+=(r()-.5)*jit-nx*.1;ny+=(r()-.5)*jit-ny*.1;const p=g.pts[k];g.step(1/fps,p.x+nx-g.b.x,p.y+ny-g.b.y)}
 return g}
const good=g=>{const l=g.lim();return(l.lo+l.hi)/2};
check(dayKey(Date.UTC(2026,11,9,15,59))==="2026-12-09"&&dayKey(Date.UTC(2026,11,9,16))==="2026-12-10","換日要以台灣午夜為準");
const uniq=new Set();for(let i=0;i<60;i++){const f=dailyFruit("d"+i);check(J(f)===J(dailyFruit("d"+i))&&J(buildTrack(f))===J(buildTrack(f)),"每日種子要可重現");uniq.add(J(f))}check(uniq.size===60,"每天要不同顆");
const all=[...FRUITS,...Array.from({length:60},(_,i)=>dailyFruit("d"+i))];let tm=[],jq=[];
for(const f of all){const T=buildTrack(f);check(T.pts.every(p=>Number.isFinite(p.x+p.y)&&Math.hypot(p.x,p.y)<150),"刀路超出水果 "+f.n);
 for(const b of T.bruises)check(Math.min(...T.pts.filter(p=>Math.abs(p.a-b.a)<.6).map(p=>Math.hypot(p.x-b.x,p.y-b.y)))>b.r+2,"碰傷擋住刀路 "+f.n);
 const a=run(f,good),r=a.result();tm.push(a.t);check(r.done&&r.stars===3,"穩穩削要三星 "+f.id+J(r)+a.T);check(J(r)===J(run(f,good).result()),"同操作要同結果");
 const b=run(f,good,6).result();jq.push(b.q);check(b.done,"手抖一點也要削得完 "+f.id+J(b));
 check(run(f,good,0,30).result().done&&run(f,good,0,120).result().done,"不同幀率都要能完成 "+f.id);
 const q=run(f,1100);check(q.over==="snap","太快要斷 "+f.id);check(run(f,g=>g.started?30:60).over==="snap","太慢要斷 "+f.id);
 const z=new Peel(f);for(let i=0;i<900&&!z.over;i++)z.step(1/60,4,4);check(z.over==="snap","走直線要斷");
 const w=new Peel(f);for(let i=0;i<600;i++)w.step(1/60,0,0);check(!w.over&&w.T===0,"還沒開始不能斷");
 const t=new Peel(f);for(let i=0;i<60;i++)t.step(1/60,NaN,Infinity);check(Number.isFinite(t.b.x+t.T),"壞輸入")}
{const g=new Peel(FRUITS[3]),b=g.bruises[0];g.started=true;g.i=g.pts.findIndex(p=>p.a>=b.a);g.b={x:b.x,y:b.y};g.step(1/60,0,0);check(g.hit&&g.T>0,"碰到碰傷要增加張力")}
console.log(`  完成 ${Math.min(...tm).toFixed(1)}～${Math.max(...tm).toFixed(1)} 秒｜手抖完整度 ${Math.min(...jq)}～${Math.max(...jq)}%`);
if(fails.length){console.log("❌ 測試失敗：\n- "+[...new Set(fails)].slice(0,12).join("\n- "));process.exit(1)}console.log("✅ 全部通過");
