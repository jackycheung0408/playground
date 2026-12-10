// 珍奶搖搖杯檢查：node shake/_dev/test.mjs
import fs from "fs";import path from "path";import vm from "vm";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8");
const fails=[],check=(ok,m)=>{if(!ok)fails.push(m)};
for(const m of html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g))try{new vm.Script(m[1])}catch(e){check(false,"語法錯誤："+e)}
check(!/supabase|DBG|debugger/i.test(html),"不該有 Supabase 或除錯碼");
const man=JSON.parse(fs.readFileSync(dir+"manifest.webmanifest"));for(const i of man.icons){const b=fs.readFileSync(dir+i.src);check(b.readUInt32BE(16)+"x"+b.readUInt32BE(20)===i.sizes,"圖示尺寸不對 "+i.src)}
for(const m of fs.readFileSync(dir+"sw.js","utf8").match(/SHELL=\[(.*?)\]/)[1].matchAll(/"([^"]+)"/g))check(fs.existsSync(path.join(dir,m[1])),"sw 快取的檔案不存在 "+m[1]);
const en=JSON.parse(fs.readFileSync(dir+"_dev/games-entry.json"));check(en.id==="shake"&&en.added==="2026-12-10"&&en.daily,"games-entry 不完整");
const x={Math,Date,console};vm.createContext(x);vm.runInContext(html.match(/<script id="core">([\s\S]*?)<\/script>/)[1]+";Object.assign(globalThis,{SK,BANDS,Cup,dayKey,dailyOrder,swipeVec})",x);
const {SK,Cup,makeOrder,dailyOrder,dayKey,motionVec,askMotion,swipeVec,hashStr}=x;
const J=JSON.stringify;
function play(o,f){const c=new Cup(o);let n=0;while(!c.over&&n<4000){const v=f(c,n++);c.step(v.x,v.y);if(c.p.some(p=>!Number.isFinite(p.x+p.y)||Math.abs(p.x)>.6||p.y>SK.H+.05||p.y<-.4)||c.f.some(v=>!(v>=0&&v<=1))){check(false,"物理爆掉："+J(o.seed)+" "+J(c.p.find(p=>Math.abs(p.x)>.6||p.y>SK.H||p.y<-.4)));break}}check(c.over,"沒有結束");return c}
const good=(c,n)=>{const b=c.band();return{x:(n%20<10?1:-1)*(b.lo+b.hi)/2,y:0}},none=()=>({x:0,y:0}),wild=(c,n)=>({x:n%20<10?3.4:-3.4,y:0}),weak=(c,n)=>({x:n%20<10?.2:-.2,y:0});
// 每日種子
check(dayKey(Date.UTC(2026,11,9,15,59))==="2026-12-09"&&dayKey(Date.UTC(2026,11,9,16,0))==="2026-12-10","換日要以台灣午夜為準");
check(J(dailyOrder("2026-12-10"))===J(dailyOrder("2026-12-10")),"同一天訂單要一樣");
const days=new Set();for(let i=0;i<60;i++){const o=dailyOrder("d"+i);days.add(J(o));check(o.fill<.9&&o.pearls>=12&&o.phases.every((p,j)=>!j||p.k!==o.phases[j-1].k)&&o.phases.at(-1).t1>=SK.DUR,"訂單不合理")}check(days.size===60,"不同天要不同訂單");
check(J(play(dailyOrder("a"),good).result())===J(play(dailyOrder("a"),good).result()),"同訂單同操作要同結果");
// 計分與結束
let st=[];for(let i=0;i<60;i++){const o=makeOrder(hashStr("t"+i),i%3),G=play(o,good),g=G.result(),b=play(o,none).result(),w=play(o,wild).result(),k=play(o,weak).result();
  check(g.why==="done"&&g.spill===0&&g.stars===3,"跟著綠區搖要拿三星 "+J(g));check(b.score<20&&b.why==="time","不搖不該有分 "+J(b));check(w.score<350&&w.spill>20,"亂搖要溢出且低分 "+J(w));check(k.score<g.score,"太輕要低於剛好");
  for(const r of[g,b,w,k])check(r.score>=0&&r.score<=1000&&r.score===Math.max(0,r.mixPts+r.rhythmPts+r.timePts-r.spillPts),"分數算錯");st.push([g.score,g.sec,w.score,k.score])}
const av=i=>(st.reduce((a,s)=>a+s[i],0)/st.length).toFixed(1);console.log(`  剛好：${av(0)} 分 ${av(1)} 秒｜亂搖 ${av(2)}｜太輕 ${av(3)}`);check(+av(1)>7&&+av(1)<20,"完成時間不合理");
{const c=new Cup(makeOrder(1));for(const v of[NaN,Infinity,1e9])c.step(v,v);check(Number.isFinite(c.E),"壞掉的輸入不能弄壞遊戲")}
// 模擬加速度事件
check(motionVec({acceleration:null,accelerationIncludingGravity:null},{})===null&&motionVec({acceleration:{x:null,y:null,z:null}},{})===null,"空資料要回 null");
check(Math.hypot(...Object.values(motionVec({acceleration:{x:.1,y:.2,z:.1}},{})))===0,"手抖不算搖");
{const s={};let v;for(let i=0;i<200;i++)v=motionVec({accelerationIncludingGravity:{x:0,y:-9.8,z:0}},s);check(Math.hypot(v.x,v.y)<.01,"靜止的重力不能算搖")}
check(Math.abs(motionVec({acceleration:{x:13,y:0,z:0}},{}).x-1)<1e-9&&motionVec({acceleration:{x:13,y:0,z:0}},{},1.4).x>1.3&&motionVec({acceleration:{x:0,y:0,z:13}},{}).y>.9,"搖晃換算或靈敏度錯");
for(const grav of[false,true]){const s={},c=play(makeOrder(42),(c,n)=>{const b=c.band(),a=Math.sin(n/60*2*Math.PI*4)*13*(b.lo+b.hi)/2*Math.PI/2;return motionVec(grav?{accelerationIncludingGravity:{x:a,y:-9.8,z:0}}:{acceleration:{x:a,y:0,z:0}},s)}).result();console.log(`  模擬搖手機${grav?"（含重力）":""}：${c.score} 分`);check(c.why==="done"&&c.score>600,"模擬搖手機要玩得完 "+J(c))}
{const c=play(makeOrder(42),(c,n)=>{const b=c.band(),px=900*(b.lo+b.hi)/2/60;return swipeVec(n%20<10?px:-px,0,1/60)}).result();check(c.stars===3,"手指滑要能拿三星")}
// 權限
const P=r=>askMotion({DeviceMotionEvent:r===undefined?undefined:r===0?{}:{requestPermission:r}});
check(await P()==="none","不支援");check(await P(0)==="granted","Android 不用問");check(await P(async()=>"granted")==="granted","允許");check(await P(async()=>"denied")==="denied","拒絕");check(await P(async()=>{throw 1})==="denied","出錯當拒絕");check(await P(()=>{throw 1})==="denied","同步出錯當拒絕");
{let called=false;askMotion({DeviceMotionEvent:{requestPermission(){called=true;return Promise.resolve("granted")}}});check(called,"權限要在點擊當下同步呼叫")}
if(fails.length){console.log("❌ 測試失敗：\n- "+[...new Set(fails)].slice(0,12).join("\n- "));process.exit(1)}console.log("✅ 全部通過");
