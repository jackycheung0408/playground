// 貼膜師傅檢查：node film/_dev/test.mjs
import fs from "fs";import path from "path";import vm from "vm";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8");
const fails=[],check=(ok,m)=>{if(!ok)fails.push(m)};
for(const m of html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g))try{new vm.Script(m[1])}catch(e){check(false,"語法錯誤："+e.message)}
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
JSON.parse(fs.readFileSync(path.join(dir,"manifest.webmanifest")));check(!/supabase|rpc\(/i.test(html),"這款不連 Supabase");
for(const k of html.matchAll(/ls\.(?:get|set)\('([^']+)'/g))check(k[1].startsWith("fm."),"localStorage 前綴要是 fm.："+k[1]);
const core=html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];check(!/document\.|window\.|localStorage|Math\.random/.test(core),"核心不能碰 DOM 或 Math.random");
const ctx={};vm.createContext(ctx);vm.runInContext(core+";this.X={Game,LEVELS,PHONES,dailyLevel,dailySeed,dayKeyAt,hashStr,scoreOf,sdf}",ctx);
const {Game,LEVELS,PHONES,dailyLevel,dailySeed,dayKeyAt,hashStr,scoreOf,sdf}=ctx.X,dt=1/60;
const tick=g=>{g.step(dt);g.ev.length=0};
function wipe(g){for(let n=0;n<6&&g.dust.length;n++)for(let y=4;y<g.P.h;y+=9){for(let x=2;x<98;x+=3){g.wipe(x,y,x+3,y);if(x%2)tick(g)}}}
function lay(g,v){for(let i=0;i<9999&&g.phase==="lay";i++){g.lay(v*dt,50,dt);tick(g)}}
// 沿直線刮
function stroke(g,x0,y0,x1,y1,v){g.press(x0,y0);const d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d/(v*dt));for(let i=1;i<=n&&!g.over;i++){g.push(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,dt);tick(g)}g.lift()}
// 找一顆氣泡，往最近的邊推出去（連鏡頭孔也算邊）
function rubAll(g){for(let n=0;n<160&&!g.over;n++){const p=g.air[n*7%g.air.length];let b=null;for(let k=0;k<16;k++){const a=k*Math.PI/8,ux=Math.cos(a),uy=Math.sin(a);let d=0;while(d<220&&sdf(g.P,p.x+ux*d,p.y+uy*d)<-.5)d+=1;if(!b||d<b.d)b={d,ux,uy}}
  stroke(g,p.x-b.ux*9,p.y-b.uy*9,p.x+b.ux*(b.d+2),p.y+b.uy*(b.d+2),55)}}
function bot(g){wipe(g);check(!g.dust.length,"擦不乾淨");g.next();g.moveFilm(-g.dx,-g.dy);g.turnFilm(-g.a);g.next();lay(g,g.lv.vl*.8);rubAll(g);return g}
for(const[l,s,n]of[...LEVELS.map((l,i)=>[l,hashStr("film-lv-"+i),"第 "+(i+1)+" 關"]),...Array.from({length:30},(_,i)=>{const d=dayKeyAt(Date.UTC(2026,11,10+i));return[dailyLevel(d),dailySeed(d),"每日 "+d]})]){
 const g=new Game(l,s);check(g.seeds.length===l.bub,n+" 氣泡沒放滿 "+g.seeds.length);bot(g);check(g.over&&g.air.length===0,n+" 刮不乾淨，剩 "+g.air.length);check(g.total>=15,n+" 氣泡太少 "+g.total);if(g.over){check(g.result.stars===3,n+" 完美貼卻沒三星 "+g.result.total);if(/關/.test(n))console.log("  "+n+" "+PHONES[l.phone].name+"：空氣 "+g.total+"、"+g.t.toFixed(0)+" 秒、"+g.result.total+" 分")}}
// 每日
const snap=d=>{const g=new Game(dailyLevel(d),dailySeed(d));return JSON.stringify([g.lv,g.dust,g.seeds,g.dx,g.dy,g.a])};
check(snap("2026-12-10")===snap("2026-12-10"),"同一天不一樣");check(snap("2026-12-10")!==snap("2026-12-11"),"不同天一樣");
check(new Set(Array.from({length:30},(_,i)=>dailyLevel("2026-12-"+(i+1)).phone)).size>6,"每日機型太少變化");
check(dayKeyAt(Date.UTC(2026,11,9,15,59))==="2026-12-09"&&dayKeyAt(Date.UTC(2026,11,9,16))==="2026-12-10","每日要以台灣午夜換");
// 氣泡：慢推跟著走、太猛分裂、兩顆會合併、膜以外排出
function lab(...cs){const g=new Game({...LEVELS[1],bub:0,dust:0,smu:0},1);g.phase="squeeze";g.started=true;for(const c of cs)g.cluster(...c);for(let i=0;i<60;i++)tick(g);return g}
{const g=lab([50,60,14]);check(g.clusters()===1,"一顆要是一顆");stroke(g,50,45,50,110,60);check(g.air.length===14&&g.clusters()===1&&g.air.every(p=>p.y>105),"慢推要整顆跟著走");stroke(g,50,100,50,180,60);check(g.over&&g.air.length===0,"推到邊要排光")}
{const g=lab([50,60,20]);stroke(g,50,40,50,120,420);check(g.clusters()>1,"太猛要分裂")}
{const g=lab([50,50,8],[50,80,8]);check(g.clusters()===2,"原本兩顆");stroke(g,50,38,50,86,60);check(g.clusters()===1&&g.air.length===16,"推在一起要合併")}
{const g=lab([50,60,14]),a=JSON.stringify(g.air.map(p=>[p.x.toFixed(1),p.y.toFixed(1)]));for(let i=0;i<300;i++)tick(g);check(JSON.stringify(g.air.map(p=>[p.x.toFixed(1),p.y.toFixed(1)])).length===a.length&&g.clusters()===1,"不碰的氣泡不能自己散")}
{const mk=v=>{const g=new Game(LEVELS[3],9);g.phase="lay";lay(g,v);return g.total};check(mk(300)>mk(50)*1.5,"貼太快要多氣泡")}
const S=o=>scoreOf({err:0,dust:0,clusters:0,air:0,t:10,par:60,...o}).total;check(S({})===100,"滿分 100");check(S({air:2,clusters:1})<97&&S({err:5})<95&&S({dust:3})<95&&S({t:200})===90,"四項都要扣得到");
// 結算星星：沒拿到的要是灰星（曾經永遠看起來三顆）
{const h=html,m=h.match(/const starH=(n=>.*?);\n/);check(!!m,"找不到 starH");if(m){const f=(0,eval)(m[1]);for(let n=0;n<=3;n++){const o=f(n);check((o.match(/sx off/g)||[]).length===3-n&&(o.match(/class="sx/g)||[]).length===3,"結算星星 "+n)}}check(h.includes(".sx.off{"),"灰星樣式不見了")}
if(fails.length){console.error("✗ 貼膜師傅\n"+fails.join("\n"));process.exit(1)}console.log("✓ 貼膜師傅：全部通過");
