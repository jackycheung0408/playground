// 剝蝦達人檢查：node shrimp/_dev/test.mjs
import fs from "fs";import path from "path";import vm from "vm";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8");
const fails=[],check=(ok,m)=>{if(!ok)fails.push(m)};
for(const m of html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g))try{new vm.Script(m[1])}catch(e){check(false,"語法錯誤："+e.message)}
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
JSON.parse(fs.readFileSync(path.join(dir,"manifest.webmanifest")));JSON.parse(fs.readFileSync(path.join(dir,"_dev/games-entry.json")));
check(!/supabase/i.test(html),"不能碰 Supabase");
const core=html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];check(!/document|window|localStorage/.test(core),"核心不能碰 DOM");
const c={};vm.createContext(c);vm.runInContext(core+";Object.assign(this,{Game,SP,KINDS,shrimpAt,scoreOf,grade,dayKey,hashStr,spine})",c);
const {Game,SP,KINDS,shrimpAt,scoreOf,dayKey,spine}=c,DT=1/60,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// 每日種子
const plate=s=>Array.from({length:40},(_,i)=>shrimpAt(s,i));
check(eq(plate("shrimp-2026-12-10"),plate("shrimp-2026-12-10")),"同一天要同一盤蝦");
check(!eq(plate("shrimp-2026-12-10"),plate("shrimp-2026-12-11")),"不同天要不同盤");
check(dayKey(Date.UTC(2026,11,10,15,59))==="2026-12-10"&&dayKey(Date.UTC(2026,11,10,16,0))==="2026-12-11","每日要在台灣午夜換");
check(new Set(Array.from({length:400},(_,i)=>shrimpAt("k",i).kind)).size===4,"4 種蝦都要會出現");
// 機器人：f＝手速佔上限的比例
function drag(g,x,y,dx,dy,v,stop){const l=Math.hypot(dx,dy);g.down(x,y);for(let n=0;n<400&&!g.over;n++){x+=dx/l*v*DT;y+=dy/l*v*DT;g.move(x,y);g.step(DT);if(stop())break}g.up();for(let i=0;i<9;i++)g.step(DT)}
function one(g,f,vf=f){const s=g.cur,id=s.i;drag(g,188,190,0,-1,g.limit()*f,()=>s.head!==null);
 for(let i=0;i<5&&!g.over;i++){const q=spine((i+.5)/5,s.m);drag(g,q.x,q.y,1,.05,g.limit()*f,()=>s.segs[i]!==null)}
 if(!g.over&&s.phase==="vein")drag(g,188,240,0,-1,g.limit()*vf,()=>g.cur.i!==id);return s}
const play=(seed,f,vf)=>{const g=new Game(seed);while(!g.over)one(g,f,vf);return g.summary()};
let g=new Game("a"),s=one(g,.8);check(g.n===1&&g.perfect===1&&g.score===KINDS[s.kind].base,"溫柔剝一隻要是完美 100 分："+JSON.stringify([g.summary(),s]));
g=new Game("a");s=one(g,1.5,.8);check(s.segs.every(x=>x===.25)&&g.perfect===0&&g.score===63,"有點粗魯要碎殼："+JSON.stringify(s));
g=new Game("a");s=one(g,6,.8);check(s.segs.every(x=>x===0)&&g.score===0,"太粗魯要扯肉扣分："+JSON.stringify(s));
g=new Game("a");s=one(g,.8,4);check(s.broken&&s.prog<1&&g.score<100&&g.combo===0,"抽太快腸泥要斷");
g=new Game("a");g.down(188,190);g.move(188,160);g.step(DT);g.up();check(g.cur.head===null,"沒拔到底放手要彈回去");
g.down(188,200);g.move(188,100);g.up();check(g.cur.head===0,'一幀內快甩也要算（扯肉）');g=new Game('a');g.down(188,300);g.move(300,300);g.step(DT);check(g.cur.segs.every(x=>x===null),"沒拔頭不能撥殼");
g=new Game("a");g.step(5);check(g.t===0,"還沒碰螢幕不倒數");g.down(0,0);g.step(61);check(g.over&&g.t===60,"60 秒要結束");
// 一筆往下滑不能把殼整排剝掉（要橫向撥）
g=new Game("a");drag(g,188,190,0,-1,400,()=>g.cur.head!==null);{const q=spine(.1,g.cur.m);drag(g,q.x,q.y,0,1,400,()=>g.p.y>520)}check(g.cur.segs.every(x=>x===null),"直直滑不能剝殼");
const ok=play("shrimp-2026-12-10",.8),rough=play("shrimp-2026-12-10",6);check(eq(ok,play("shrimp-2026-12-10",.8)),"同種子同操作結果要一樣");
console.log("  溫柔",ok,"粗魯",rough);check(ok.n>=8&&ok.score>rough.score*3,"溫柔要遠勝粗魯");
const pf={kind:"white",head:1,segs:[1,1,1,1,1],prog:1,broken:false};check(scoreOf(pf,1)===100&&scoreOf(pf,6)===150&&scoreOf(pf,50)===150,"連續完美加成上限 50%");
if(fails.length){console.log("❌ 測試失敗：\n- "+fails.join("\n- "));process.exit(1)}console.log("✅ 全部通過");
