// 跳房子雞蛋糕檢查：node eggcake/_dev/test.mjs
// 檢查：語法、計分和 SQL 一致、排行榜只走 RPC、PWA 檔案齊全；再用機器人跑幾百局：時間到會結束、分數在 SQL 允許範圍、太早翻／放太久／沒接會失手。
import fs from "fs";import path from "path";import os from "os";import vm from "vm";import {spawnSync} from "child_process";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8"),sql=fs.readFileSync(path.join(dir,"_dev/supabase/egg_daily.sql"),"utf8");
const fails=[],check=(ok,msg)=>{if(!ok)fails.push(msg)};
const js=[...html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join("\n;\n"),tmp=path.join(os.tmpdir(),"eggcake-check.js");fs.writeFileSync(tmp,js);
const r=spawnSync("node",["--check",tmp],{encoding:"utf8"});check(r.status===0,"程式語法錯誤：\n"+r.stderr);
check(!/claude\.use|__t=|DBG|debugger/.test(html),"有殘留的除錯碼");
check(/function cakePts\(gold,perfect,combo\)\{return 10\+\(gold\?5:0\)\+\(perfect\?5:0\)\+Math\.min\(Math\.max\(combo-1,0\),10\)\}/.test(html),"計分公式改了：要一起改 SQL 的 egg_sane");
check(/score <= cakes\*30 and score >= cakes\*10/.test(sql),"SQL 的 egg_sane 和前端計分對不上");
check(/PGBoard\.submit\('eggcake',/.test(html)&&/PGBoard\.submitDaily\('eggcake',/.test(html)&&/PGBoard\.open\('eggcake'\)/.test(html)&&!/PGBoard\.legacy|rpc\(/.test(html),"雙榜：自由模式 PGBoard.submit、今日題 submitDaily、看榜 PGBoard.open，不再走舊 rpc");
check(/id="bStart">[^<]*自由/.test(html)&&/id="bDaily"/.test(html)&&/hashStr\('eggcake-'\+dayKey\(\)\)/.test(html),"主按鈕要是自由模式、第二顆是今日題（台灣日期種子）");
check(/Date\.now\(\)\+8\*3600e3/.test(html)&&/Asia\/Taipei/.test(sql),"每日排行要用台灣時間");
check(/hashStr\('eggcake-'\+dayKey\(\)\)/.test(html),"每日挑戰：種子要用台灣日期");
const sw=fs.readFileSync(path.join(dir,"sw.js"),"utf8");check(/supabase/.test(sw)&&/eggcake-v/.test(sw),"sw.js 不能快取排行榜、快取名要是 eggcake-");
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);

const core=(html.match(/<script id="core">([\s\S]*?)<\/script>/)||[])[1];
check(!!core&&!/document|window|localStorage/.test(core),"遊戲核心（script#core）不能碰 DOM");
if(core){
  const ctx={};vm.createContext(ctx);vm.runInContext(core+";this.Game=Game;this.EC=EC;this.cakePts=cakePts;",ctx);
  const {Game,EC}=ctx;
  // 機器人：空格就倒；火候到 flipAt 就翻；跳到 catchH 高度就接（skill 0 會漏接）
  function play(seed,skill){const g=new Game(seed),dt=1/60,R=Math.random;let frames=0;const flipAt=[.7,.95,1.0][skill],catchH=[.3,.7,.9][skill];
    while(!g.over&&frames<EC.DUR*60+600){frames++;
      for(let i=0;i<EC.N;i++){const m=g.m[i];
        if(m.st==='empty')g.tap(i);
        else if(m.st==='a'&&m.c>=flipAt)g.tap(i);
        else if(m.st==='air'){const p=m.at/m.dur;if(p>.5&&g.height(i)<=catchH+.05&&(skill>0||R()<.6))g.catch(i)}}
      g.step(dt);g.ev.length=0}
    return g}
  const sane=s=>s.score<=s.cakes*30&&s.score>=s.cakes*10&&s.best<=s.cakes&&(s.cakes===0||s.best>=1)&&s.cakes<=300&&s.miss<=300;
  const avg=[0,0,0];
  for(let i=0;i<300;i++){const k=i%3,g=play(i*7919+1,k),s=g.summary();
    check(g.over&&Math.abs(g.t-EC.DUR)<1e-9,`第 ${i} 局時間到沒有結束`);
    if(!sane(s)){check(false,`第 ${i} 局分數超出 SQL 允許範圍：${JSON.stringify(s)}`);break}
    avg[k]+=s.score/100}
  console.log(`  機器人 300 局平均：新手 ${Math.round(avg[0])}、普通 ${Math.round(avg[1])}、高手 ${Math.round(avg[2])}`);
  check(avg[2]>avg[0]&&avg[2]>300,"高手機器人分數應該最高且夠高");
  // 同一天同一個種子 → 同樣節奏
  const a=new Game(123),b=new Game(123);a.tap(0);b.tap(0);check(a.m[0].sp===b.m[0].sp,"同種子節奏要一樣");
  // 太早翻＝沒熟
  const e=new Game(1);e.tap(0);e.step(.2);check(e.tap(0)==='raw'&&e.miss===1&&e.m[0].st==='empty',"太早翻要算沒熟");
  // 放太久＝焦
  const f=new Game(2);f.tap(0);for(let i=0;i<600&&f.miss===0;i++)f.step(1/60);check(f.miss===1&&f.m[0].st==='empty',"放太久要焦掉");
  // 金黃翻、最高點接 → 20 分
  const h=new Game(3);h.tap(0);while(h.m[0].c<.95)h.step(1/120);check(h.tap(0)==='gold',"金黃區翻面要算金黃");
  while(h.m[0].st!=='air')h.step(1/120);while(h.height(0)<.97)h.step(1/240);check(h.catch(0)==='perfect'&&h.score===20,"金黃＋完美接應得 20 分");
  // 沒接到會掉
  const d=new Game(4);d.tap(0);while(d.m[0].c<.9)d.step(1/60);d.tap(0);for(let i=0;i<400&&d.miss===0;i++)d.step(1/60);check(d.miss===1,"沒接到要算掉了");
  check(ctx.cakePts(true,true,99)===30,"單顆最高 30 分");
}
if(fails.length){console.log("❌ 測試失敗：\n- "+fails.join("\n- "));process.exit(1)}console.log("✅ 全部通過");
