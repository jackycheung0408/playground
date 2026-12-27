import "./qian.test.mjs";
// 燒金紙檢查：node joss/_dev/test.mjs
import fs from "fs";import vm from "vm";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(dir+"index.html","utf8");
const fails=[],check=(ok,m)=>{if(!ok)fails.push(m)};
for(const m of html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g))try{new vm.Script(m[1])}catch(e){check(false,"語法錯誤："+e)}
check(!/supabase|debugger/i.test(html),"不該有 Supabase 或除錯碼");
for(const i of JSON.parse(fs.readFileSync(dir+"manifest.webmanifest")).icons){const b=fs.readFileSync(dir+i.src);check(b.readUInt32BE(16)+"x"+b.readUInt32BE(20)===i.sizes,"圖示尺寸不對 "+i.src)}
for(const m of fs.readFileSync(dir+"sw.js","utf8").match(/SHELL=\[(.*?)\]/)[1].matchAll(/"([^"]+)"/g))check(fs.existsSync(dir+m[1].split("?")[0]),"sw 快取的檔案不存在 "+m[1]);
for(const m of html.matchAll(/papers:\[(.*?)\]/g))for(const k of m[1].match(/\w+/g))check(k==='yin'||new RegExp("id:'"+k+"'").test(html),"拜拜用到不存在的金紙 "+k);
check(!/setItem\([^)]*say/.test(html),"心願不能存起來");
const x={Math};vm.createContext(x);vm.runInContext(html.match(/<script id="core">([\s\S]*?)<\/script>/)[1]+";Object.assign(globalThis,{BZ,PAPERS,Burn})",x);
const{BZ,Burn}=x;
// 機器人：每 gap 秒折好丟一張；smart＝只在好火時丟
function run(gap,{seed=1,fps=60,fold=true,smart=false}={}){const g=new Burn(seed);let c=0;
 while(!g.over){g.step(1/fps);c+=1/fps;if(c>=gap&&(!smart||g.F<BZ.HI-6)){c=0;if(fold)while(g.fold());g.toss()}}return g}
const sm=[];for(let s=1;s<=30;s++){const g=run(.8,{seed:s,smart:true}),r=g.result();sm.push(r.score);
 check(g.over==="time","穩穩放要撐滿 60 秒 "+s);check(r.ash===0,"穩穩放不該飛灰 "+s);check(r.stars===3,"穩穩放要三星 "+s+" "+r.score)}
for(const fps of[30,120])check(run(.8,{smart:true,fps}).result().stars===3,"不同幀率都要三星 "+fps);
check(run(99).over==="out","不放火會熄");check(run(99).t<6,"不放幾秒內就熄");
const fast=run(.15).result();check(fast.ash>10,"放太快要飛灰 "+fast.ash);
const flat=run(.8,{fold:false}).result();check(flat.ash===flat.n&&flat.score<50,"沒折就丟要飛灰、沒分");
const slow=run(2.6);check(slow.over==="out"||slow.result().stars<2,"放太慢不能高分");
{const g=new Burn(3);check(!g.toss()||true,"");const h=new Burn(4);h.fold();check(h.sheet.f===1,"折一下要記到");while(h.fold());check(!h.fold()&&h.ready(),"折好不能再折")}
{const g=new Burn(5);g.step(NaN);g.step(-1);g.step(Infinity);check(Number.isFinite(g.F)&&g.t<=.1,"壞輸入")}
{const a=run(.8,{seed:9,smart:true}).result(),b=run(.8,{seed:9,smart:true}).result();check(JSON.stringify(a)===JSON.stringify(b),"同操作要同結果")}
console.log(`  穩穩放 ${Math.min(...sm)}～${Math.max(...sm)} 分｜太快飛灰 ${fast.ash} 次`);
if(fails.length){console.log("❌ 測試失敗：\n- "+[...new Set(fails)].slice(0,12).join("\n- "));process.exit(1)}console.log("✅ 全部通過");
