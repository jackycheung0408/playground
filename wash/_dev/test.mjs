// 高壓洗騎樓檢查：node wash/_dev/test.mjs
import fs from "fs";import path from "path";import vm from "vm";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8");
const fails=[],check=(ok,m)=>{if(!ok)fails.push(m)};
for(const m of html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g))try{new vm.Script(m[1])}catch(e){check(false,"語法錯誤："+e.message)}
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
JSON.parse(fs.readFileSync(path.join(dir,"manifest.webmanifest")));
check(!/supabase|rpc\(/i.test(html),"這款不連 Supabase");
for(const k of html.matchAll(/ls\.(?:get|set)\('([^']+)'/g))check(k[1].startsWith("ws."),"localStorage 前綴要是 ws.："+k[1]);
const core=html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];check(!/document\.|window\.|localStorage|Math\.random/.test(core),"核心不能碰 DOM 或 Math.random");
const ctx={};vm.createContext(ctx);vm.runInContext(core+";this.X={Game,LEVELS,dailyLevel,dailySeed,dayKeyAt,hashStr,starsOf,GW,GH,N,NPAT}",ctx);
const {Game,LEVELS,dailyLevel,dailySeed,dayKeyAt,hashStr,starsOf,GW,GH,N,NPAT}=ctx.X,dt=1/60;
check((html.match(/^\['[^']+','#/gm)||[]).length===NPAT,"圖案數要是 "+NPAT);
function go(g,pts,v){g.begin(...pts[0]);let[x,y]=pts[0];for(const[a,b]of pts){let d;while((d=Math.hypot(a-x,b-y))>1e-6&&!g.over){const s=Math.min(d,v*dt);x+=(a-x)/d*s;y+=(b-y)/d*s;g.move(x,y);g.step(dt)}}}
// 機器人：寬噴頭掃一遍，再用窄噴頭找最近的殘留
function bot(g){const p=[];for(let i=0;i<6;i++){const x=7+i*15.2;p.push(...(i%2?[[x,146],[x,4]]:[[x,4],[x,146]]))}g.noz=0;go(g,p,48);g.noz=1;
 for(let k=0;k<600&&!g.over;k++){let bi=-1,bd=1e9;for(let i=0;i<N;i++)if(g.A[i]+g.K[i]>.1){const d=Math.hypot(i%GW-g.x,(i/GW|0)-g.y);if(d<bd){bd=d;bi=i}}if(bi<0)break;go(g,[[g.x,g.y],[bi%GW,bi/GW|0]],40);for(let j=0;j<6;j++)g.step(dt)}return g}
const runs=[...LEVELS.map((l,i)=>[l,hashStr("wash-lv-"+i),"第 "+(i+1)+" 塊"]),...Array.from({length:30},(_,i)=>{const d=dayKeyAt(Date.UTC(2026,11,10+i));return[dailyLevel(d),dailySeed(d),"每日 "+d]})];
for(const[l,s,n]of runs){const g=bot(new Game(l,s));check(g.over,n+" 洗不完 "+g.pct);check(l.pat>=0&&l.pat<NPAT,n+" 圖案超出範圍");check(g.over&&g.t<g.par.t*1.35&&g.water<g.par.w*1.2,n+` 標準太嚴：${g.t.toFixed(0)}/${g.par.t}s ${g.water.toFixed(0)}/${g.par.w}L`);if(/塊/.test(n)||process.argv[2])console.log(" ",n,g.t.toFixed(0)+"/"+g.par.t+"s",g.water.toFixed(0)+"/"+g.par.w+"L")}
const snap=d=>{const g=new Game(dailyLevel(d),dailySeed(d));return JSON.stringify([g.lv,hashStr([...g.A,...g.K].join())])};
check(snap("2026-12-10")===snap("2026-12-10"),"同一天不一樣");check(snap("2026-12-10")!==snap("2026-12-11"),"不同天一樣");
check(dayKeyAt(Date.UTC(2026,11,9,15,59))==="2026-12-09"&&dayKeyAt(Date.UTC(2026,11,9,16))==="2026-12-10","台灣午夜換日");
// 寬噴頭沖不掉黑垢，窄的可以
for(const[n,ok]of[[0,false],[1,true]]){const g=new Game(LEVELS[1],1),o=g.blobs[0],i=Math.round(o.y)*GW+Math.round(o.x),k=g.K[i];g.noz=n;g.begin(o.x,o.y);for(let j=0;j<120;j++)g.step(dt);check(g.A[i]===0,"泥要能沖掉");check(ok?g.K[i]===0:g.K[i]===k,"噴頭 "+n+" 對黑垢不對")}
// 貓、沒開始不計時、評星
{const g=new Game({pat:0,dirt:0,hard:0,cat:true},2),c=g.cat;g.step(1);check(g.t===0,"還沒噴不計時");g.started=true;let dash=0,mv=0;for(let i=0;i<600;i++){const x=c.x;g.step(dt);mv+=c.x!==x;dash+=c.dash>0;check(c.x>=9&&c.x<=81&&c.y>=13&&c.y<=137,"貓跑出地板")}check(mv>590&&dash>20,"貓要一直走、會衝刺");c.t=1;g.begin(c.x,c.y);const t0=g.t;g.step(dt);check(g.t-t0>3&&c.dash>0,"噴到貓要 +3 秒並衝走")}
check(starsOf(9,9,{t:9,w:9})===3&&starsOf(10,9,{t:9,w:9})===2&&starsOf(10,10,{t:9,w:9})===1,"評星");
// 結算星星：沒拿到的要是灰星（曾經永遠看起來三顆）
{const h=html,m=h.match(/const starH=(n=>.*?);\n/);check(!!m,"找不到 starH");if(m){const f=(0,eval)(m[1]);for(let n=0;n<=3;n++){const o=f(n);check((o.match(/sx off/g)||[]).length===3-n&&(o.match(/class="sx/g)||[]).length===3,"結算星星 "+n)}}check(h.includes(".sx.off{"),"灰星樣式不見了")}
if(fails.length){console.error("✗ 高壓洗騎樓\n"+fails.join("\n"));process.exit(1)}console.log("✓ 高壓洗騎樓：全部通過");
