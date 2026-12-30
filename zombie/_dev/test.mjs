// 跳跳殭屍攻菜園檢查：node zombie/_dev/test.mjs
// 語法、像素圖格式、PWA 檔案、排行榜只走 RPC、前端計分和 SQL 合理性檢查一致；
// 再讓機器人實際打 15 關（每關都要打得贏）和無盡模式（分數永遠在 SQL 允許範圍內）。
import fs from "fs";import path from "path";import os from "os";import {spawnSync} from "child_process";import {fileURLToPath} from "url";
import {Z,play} from "./bot.mjs";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8"),eng=fs.readFileSync(path.join(dir,"engine.js"),"utf8"),sql=fs.readFileSync(path.join(dir,"_dev/supabase/zb_endless.sql"),"utf8");
const fails=[],check=(ok,msg)=>{if(!ok)fails.push(msg)};
const js=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join("\n;\n"),tmp=path.join(os.tmpdir(),"zombie-check.js");fs.writeFileSync(tmp,js);
for(const f of [tmp,path.join(dir,"engine.js")]){const r=spawnSync("node",["--check",f],{encoding:"utf8"});check(r.status===0,"程式語法錯誤：\n"+r.stderr)}
check(!/claude\.use|debugger|console\.log/.test(html+eng),"有殘留的除錯碼");
check(!/document\.|localStorage|addEventListener/.test(eng),"engine.js 不能碰 DOM");
check(!/植物大戰|Plants vs|PvZ|Zombies/i.test(html+eng),"不能出現原作名稱");
// 像素圖：每張 16×16、顏色都在調色盤裡、每個兵種／蔬菜／符咒都有圖
const pal=new Set([...html.match(/const PAL=\{(.*?)\};/)[1].matchAll(/(\w):'#/g)].map(m=>m[1]));
const sprBlock=html.match(/const SPR=\{([\s\S]*?)\n\};/)[1];
const sprs={};for(const m of sprBlock.matchAll(/^(\w+):\[(.*?)\],?$/gm))sprs[m[1]]=[...m[2].matchAll(/'([^']*)'/g)].map(x=>x[1]);
for(const [k,rows] of Object.entries(sprs)){check(rows.length===16,`像素圖 ${k} 要 16 列（現在 ${rows.length}）`);rows.forEach((r,j)=>{check(r.length===16,`像素圖 ${k} 第 ${j} 列要 16 格`);for(const ch of r)if(ch!=='.')check(pal.has(ch),`像素圖 ${k} 用了調色盤沒有的顏色 ${ch}`)})}
for(const k of [...Z.UNIT_ORDER,...Object.keys(Z.VEGS),...Z.SKILL_ORDER,'jar','jarb'])check(sprs[k],"少了像素圖 "+k);
// PWA
const sw=fs.readFileSync(path.join(dir,"sw.js"),"utf8");check(/supabase/.test(sw)&&/engine\.js/.test(sw),"sw.js 要快取 engine.js、不能快取排行榜");
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
// 排行榜
check(/rpc\('zb_submit'/.test(html)&&/rpc\('zb_board'/.test(html)&&/rpc\('zb_report'/.test(html),"排行榜要走 zb_submit／zb_board／zb_report");
check(/'pg\.nick'/.test(html)&&/'pg\.dev'/.test(html),"暱稱／裝置要用全站共用的 pg.nick／pg.dev");
check(/maxlength="12"/.test(html)&&/char_length\(name\) between 1 and 12/.test(sql),"暱稱上限要前後端都是 12 字");
check(/return ENDLESS\.jar\*jars\+ENDLESS\.killMul\*bountySum\+150\*rounds\*\(rounds\+1\)/.test(eng)&&/clear:r=>300\*r,jar:100,killMul:2/.test(eng),"無盡計分公式改了：要一起改 SQL 的 zb_sane");
check(/score <= 100\*jars \+ 150\*kills \+ 150\*rounds\*\(rounds\+1\)/.test(sql),"SQL 的 zb_sane 和前端計分對不上");
check(Math.max(...Object.values(Z.VEGS).map(v=>v.bounty))<=75,"蔬菜賞金上限是 75（SQL 用 150×kills）");
// 關卡資料
check(Z.LEVELS.length===15,"要 15 關");
Z.LEVELS.forEach((L,i)=>{check(L.map.length===6&&L.map.every(r=>r.length===5&&/^[.CPKLRHMWA]+$/.test(r)),`第 ${i+1} 關地圖格式錯`)});
check(Z.UNIT_ORDER.length>=8,"殭屍兵種要 8 種以上");check(Z.SKILL_ORDER.length===3,"符咒要 3 張");
// ---- 機器人實打 15 關 ----
Z.LEVELS.forEach((L,i)=>{const g=play(new Z.Game({level:i}));check(g.state==='win',`機器人打不過第 ${i+1} 關（${g.state}，剩 ${g.money}）`);check(g.t<400,`第 ${i+1} 關打太久：${g.t|0} 秒`)});
const g1=play(new Z.Game({level:0})),g2=play(new Z.Game({level:0}));check(g1.money===g2.money&&g1.t===g2.t,"同一關同樣操作結果要一樣");
// 沒出兵、冥紙又不夠會輸
{const g=new Z.Game({level:0});g.money=10;for(let i=0;i<200;i++)g.step(1/60);check(g.state==='lose',"冥紙不夠又沒殭屍要判輸")}
// 破掉的甕不能再出兵、符咒冷卻
{const g=new Z.Game({level:0});g.jar[2]=true;check(g.spawn('hop',2)==='broken',"破掉的甕那路不能出兵");check(g.spawn('wok',0)==='locked',"還沒解鎖的兵種不能出");}
{const g=new Z.Game({level:9});check(g.cast('thunder',2,2)==='ok'&&g.cast('thunder',2,2)==='cd',"天雷符要有冷卻");}
// 旺來、鞭炮、公雞
{const g=new Z.Game({level:0,budget:5000});g.veg=[];g.addVeg('A',0,3);g.spawn('hop',0);for(let i=0;i<60*12&&g.veg.length;i++)g.step(1/60);check(!g.veg.length&&!g.z.length,"旺來要炸掉碰到的殭屍")}
// ---- 無盡模式 ----
let maxR=0;for(let s=1;s<=20;s++){const g=play(new Z.Game({endless:true,seed:s*7919}),3000),m=g.summary();maxR=Math.max(maxR,m.rounds);
  const sane=m.score<=100*m.jars+150*m.kills+150*m.rounds*(m.rounds+1)&&m.jars<=5*(m.rounds+1)&&m.kills<=30*(m.rounds+1)&&m.jars>=5*m.rounds;
  check(sane,`無盡第 ${s} 局分數超出 SQL 允許範圍：${JSON.stringify(m)}`)}
check(maxR>=1,"機器人無盡模式一座菜園都攻不破");
console.log(`  15 關機器人全過；無盡模式最多攻破 ${maxR} 座`);
// ---- 重玩陣型：每種都和原本不同、同種子一樣、機器人用該預算打得過、預算在最低 ×1.15～1.4 ----
Z.LEVELS.forEach((L,i)=>{const seen=new Set();for(let k=1;k<=Z.REMIX_N;k++){const X=Z.remix(i,k),Y=Z.remix(i,k);check(JSON.stringify(X)===JSON.stringify(Y),`第 ${i+1} 關陣型 ${k} 不固定`);
  check(X.map.length===6&&X.map.every(r=>r.length===5),`第 ${i+1} 關陣型 ${k} 格式錯`);check([...X.map.join('')].sort().join()===[...L.map.join('')].sort().join(),`第 ${i+1} 關陣型 ${k} 菜的數量變了`);
  check(X.units.includes('hop')&&X.units.includes(Z.UNIT_ORDER.filter(u=>Z.UNITS[u].unlock<=i+1).pop()),`第 ${i+1} 關陣型 ${k} 少了基本兵或新兵`);seen.add(X.map.join('/'));
  const g=play(new Z.Game({level:i,remix:k}));check(g.state==='win',`機器人打不過第 ${i+1} 關陣型 ${k}（剩 ${g.money}）`)}
  check(seen.size>=3,`第 ${i+1} 關陣型太少變化`)});
// ---- 無盡本局狀況：同種子一樣、10 個種子 8 種以上開局、不連續同一種、約 1/4 平常日、各狀況分數中位在平常日 0.75～1.3 倍 ----
{const sig=g=>g.tw.id+g.veg.map(v=>v.k+v.lane+v.row).join('');check(sig(new Z.Game({endless:true,seed:99}))===sig(new Z.Game({endless:true,seed:99})),"同種子開局要一樣");
 check(new Set(Array.from({length:10},(_,i)=>sig(new Z.Game({endless:true,seed:300+i})))).size>=8,"10 個種子要 8 種以上開局");
 let last=null;for(let i=0;i<60;i++){const g=new Z.Game({endless:true,seed:700+i,last});check(g.tw.id!==last,"狀況不能連續兩局一樣");last=g.tw.id}
 const c={};for(let i=0;i<400;i++){const id=new Z.Game({endless:true,seed:5000+i}).tw.id;c[id]=(c[id]||0)+1}check(c.normal>60&&c.normal<140,"平常日要約 1/4："+c.normal);check(Object.keys(c).length===Z.TWISTS.length,"每種狀況都抽得到");
 const tab=[];for(const [nm,r] of [['新手',1],['熟手',.5]]){const med={};for(const t of Z.TWISTS){const a=Array.from({length:20},(_,i)=>{const g=play(new Z.Game({endless:true,seed:i*7919+1,twist:t.id}),3000,r),m=g.summary();
   check(g.state==='lose',`${t.n} 沒打完`);check(m.score<=100*m.jars+150*m.kills+150*m.rounds*(m.rounds+1)&&m.jars<=5*(m.rounds+1)&&m.kills<=30*(m.rounds+1)&&m.jars>=5*m.rounds,`${t.n} 分數超出 SQL 範圍`);return m.score}).sort((x,y)=>x-y);med[t.id]=a[10]}
  for(const t of Z.TWISTS){const q=med[t.id]/med.normal;check(q>=.75&&q<=1.3,`${nm} ${t.n} 分數比 ${q.toFixed(2)}`)}tab.push(nm+' '+Z.TWISTS.map(t=>t.n+' '+(med[t.id]/med.normal).toFixed(2)).join('、'))}
 console.log('  '+tab.join('\n  '))}
{const pm=html.match(/const PIG=\{name:'[^']+',lv:(\d+),map:(\[[^\]]+\])\}/);check(!!pm,"找不到小豬鎮菜園隱藏關 PIG");
 if(pm){const g=new Z.Game({level:+pm[1]});g.load(eval(pm[2]));play(g);check(g.state==='win',"機器人打不贏小豬鎮菜園隱藏關")}}
if(fails.length){console.log("❌ 測試失敗：\n- "+fails.join("\n- "));process.exit(1)}console.log("✅ 全部通過");
