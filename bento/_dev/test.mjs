// 今日便當檢查：node bento/_dev/test.mjs
// 檢查：程式語法、出題（每天都有解、形狀合法、同一天同一題）、計分公式和 SQL 一致、排行榜只走 RPC、台灣時間、PWA 檔案
import fs from "fs";import path from "path";import os from "os";import {spawnSync} from "child_process";import {fileURLToPath} from "url";import {createRequire} from "module";
const dir=fileURLToPath(new URL("../",import.meta.url)),rd=f=>fs.readFileSync(path.join(dir,f),"utf8");
const html=rd("index.html"),core=rd("core.js"),sql=rd("_dev/supabase/bento_daily.sql"),sw=rd("sw.js");
const fails=[],check=(ok,msg)=>{if(!ok)fails.push(msg)};
const js=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join("\n;\n"),tmp=path.join(os.tmpdir(),"bento-check.js");fs.writeFileSync(tmp,js);
const r=spawnSync("node",["--check",tmp],{encoding:"utf8"});check(r.status===0,"index.html 程式語法錯誤：\n"+r.stderr);
const B=createRequire(import.meta.url)(path.join(dir,"core.js"));

// 出題：抽 400 天 + 每種練習難度 300 題
const keyOf=n=>new Date(Date.parse("2026-12-09")+n*864e5).toISOString().slice(0,10);
function verify(p,lv,tag){
  const N=p.w*p.h,cover=new Array(N).fill(0);p.obs.forEach(i=>cover[i]++);
  check(p.w===lv.w&&p.h===lv.h&&p.obs.length===lv.obs,tag+"：盒子大小或梅子數不對");
  check(p.pieces.length<=B.FOODS.length,tag+"：菜比食材種類還多");
  check(new Set(p.pieces.map(q=>q.food)).size===p.pieces.length,tag+"：兩道菜用了同一種食材");
  for(const q of p.pieces){
    check(q.base.length>=2&&q.base.length<=lv.max,tag+"：菜塊大小不對");
    const s=new Set(q.base.map(c=>c+"")),seen=new Set([q.base[0]+""]),st=[q.base[0]];
    while(st.length){const [x,y]=st.pop();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=(x+a)+","+(y+b);if(s.has(k)&&!seen.has(k)){seen.add(k);st.push([x+a,y+b])}}}
    check(seen.size===s.size,tag+"：菜塊沒有連在一起");
    for(const [a,b] of q.base){const X=q.sol.x+a,Y=q.sol.y+b;check(X>=0&&Y>=0&&X<p.w&&Y<p.h,tag+"：解答超出盒子");cover[Y*p.w+X]++}
    for(let n=0;n<4;n++)check(B.shapeKey(B.rot(q.base,n))===B.shapeKey(B.rot(B.rot(q.base,n),4)),tag+"：旋轉不一致");
  }
  check(cover.every(c=>c===1),tag+"：解答沒有剛好塞滿（有重疊或空格）");
}
let relaxed=0;
for(let n=0;n<400;n++){const k=keyOf(n),lv=B.levelOf(k),p=B.generate(B.dailySeed(k),lv);verify(p,lv,"每日 "+k);if(p.pieces.some(q=>q.base.length<lv.min))relaxed++;
  if(n<30)check(JSON.stringify(p)===JSON.stringify(B.generate(B.dailySeed(k),lv)),"同一天出的題目要一樣："+k)}
check(relaxed<8,`太多天出題退到小菜塊（${relaxed}/400）`);
for(const [nm,lv] of Object.entries(B.PRACTICE))for(let s=0;s<300;s++)verify(B.generate(s*2654435761>>>0,lv),lv,"練習 "+nm);
// 難度：星期一最簡單 → 星期日最難
check(B.levelOf("2026-12-14").d===1&&B.levelOf("2026-12-20").d===7,"星期一要最簡單、星期日要最難");
// 台灣時間換日：UTC 15:59 還是同一天，16:00 換下一天
check(B.dayKey(Date.parse("2026-12-09T15:59:00Z"))==="2026-12-09"&&B.dayKey(Date.parse("2026-12-09T16:00:00Z"))==="2026-12-10","每日換題要用台灣時間午夜");
check(/Asia\/Taipei/.test(sql),"SQL 的日期要用台灣時間");
// 計分：前端和 SQL 的 bento_sane 一致
check(/function scoreOf\(sec,hints\)\{return Math\.max\(100,1000\+Math\.max\(0,2000-sec\*10\)-hints\*300\)\}/.test(core),"計分公式改了：要一起改 SQL 的 bento_sane 和這個測試");
check(/score = greatest\(100, 1000 \+ greatest\(0, 2000 - sec\*10\) - hints\*300\)/.test(sql),"SQL 的 bento_sane 和前端計分公式對不上");
check(B.scoreOf(0,0)===3000&&B.scoreOf(200,0)===1000&&B.scoreOf(999,9)===100,"計分範圍要在 100～3000（SQL 的 check 也是）");
// 分享文字不能洩漏解答（只有順序 emoji，沒有位置）
const t=B.shareText({key:"2026-12-09",sec:83,hints:1,score:B.scoreOf(83,1),order:["🍳","💡"]});
check(/#1 /.test(t)&&/1:23/.test(t)&&/1,870/.test(t)&&t.includes(B.URL),"分享文字格式不對");
// 排行榜只走 RPC、不快取
check(/rpc\('bento_submit'/.test(html)&&/rpc\('bento_board'/.test(html)&&/rpc\('bento_report'/.test(html),"排行榜要走 bento_submit／bento_board／bento_report");
check(!/rest\/v1\/bento_daily/.test(html),"前端不能直接讀寫資料表");
check(/maxlength="12"/.test(html)&&/char_length\(name\) between 1 and 12/.test(sql),"暱稱上限要前後端都是 12 字");
check(/supabase/.test(sw)&&/"core\.js"/.test(sw),"sw.js 要快取 core.js、不能快取排行榜");
check(!/claude\.use|__t=|DBG|debugger/.test(html+core),"有殘留的除錯碼");
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","core.js","sw.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
if(fails.length){console.log("❌ 今日便當測試失敗：\n- "+[...new Set(fails)].join("\n- "));process.exit(1)}console.log("✅ 今日便當全部通過");
