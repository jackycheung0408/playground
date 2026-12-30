// 夜市撈撈樂檢查：node goldfish/_dev/test.mjs
// 檢查：程式語法、計分公式和 SQL 合理性檢查一致、排行榜走全站 pg-board（主榜自由玩＋今日題小榜）、PWA 檔案齊全；
// 再用機器人把遊戲核心實際跑幾百局：時間到會結束、每日同一池魚結果一樣、分數永遠在 SQL 允許的範圍內、正常玩得到分。
import fs from "fs";import path from "path";import os from "os";import vm from "vm";import {spawnSync} from "child_process";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8"),sql=fs.readFileSync(path.join(dir,"_dev/supabase/gf_daily.sql"),"utf8");
const fails=[],check=(ok,msg)=>{if(!ok)fails.push(msg)};
const js=[...html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join("\n;\n"),tmp=path.join(os.tmpdir(),"goldfish-check.js");fs.writeFileSync(tmp,js);
const r=spawnSync("node",["--check",tmp],{encoding:"utf8"});check(r.status===0,"程式語法錯誤：\n"+r.stderr);
check(!/claude\.use|__t=|DBG|debugger/.test(html),"有殘留的 claude.ai 專用碼或除錯碼");
check(/function scoreOf\(n,sum,mult\)\{return Math\.round\(\(sum\+5\*n\*\(n-1\)\)\*mult\)\}/.test(html),"計分公式改了：要一起改 SQL 的 gf_sane");
check(/Math\.min\(3,Math\.round\(\(1\+\.15\*\(combo-1\)\)\*100\)\/100\)/.test(html),"倍率公式改了（上限 3）：要一起改 SQL 的 gf_sane");
check(/score <= 3\*\(fish\*40 \+ gold\*60 \+ fish\*5\*greatest\(big-1,0\)\) \+ fish and score >= fish\*10/.test(sql),"SQL 的 gf_sane 和前端計分公式對不上");
check(/PGBoard\.submit\('goldfish',/.test(html)&&/PGBoard\.submitDaily\('goldfish',/.test(html)&&/PGBoard\.open\('goldfish'\)/.test(html),"排行榜走全站 pg-board：自由玩 submit('goldfish')、今日挑戰 submitDaily('goldfish')");
check(!/gf_submit|gf_board|fetch\(/.test(html),"不要再直接打 Supabase／舊 gf_ RPC，一律走 pg-board.js");
check(/Date\.now\(\)\+8\*3600e3/.test(html)&&/Asia\/Taipei/.test(sql),"每日換題要用台灣時間（前端和 SQL 都是）");

const sw=fs.readFileSync(path.join(dir,"sw.js"),"utf8");check(/supabase/.test(sw),"sw.js 不能快取排行榜");
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);

// ---- 跑遊戲核心 ----
const core=(html.match(/<script id="core">([\s\S]*?)<\/script>/)||[])[1];
check(!!core&&!/document|window|localStorage/.test(core),"遊戲核心（script#core）不能碰 DOM");
if(core){
  const ctx={};vm.createContext(ctx);vm.runInContext(core+";this.Game=Game;this.GF=GF;this.KINDS=KINDS;this.hashStr=hashStr;this.TWISTS=TWISTS;this.pickTwist=pickTwist;",ctx);
  const {Game,GF,KINDS}=ctx;
  vm.runInContext(fs.readFileSync(path.join(dir,"_dev/bot.js"),"utf8"),ctx);const play=ctx.play;
  const sane=s=>s.score<=3*(s.fish*40+s.gold*60+s.fish*5*Math.max(s.big-1,0))+s.fish&&s.score>=s.fish*10&&s.gold<=s.fish&&s.big<=s.fish&&s.combo<=s.fish&&s.score<=60000&&s.fish<=300&&s.gold<=40&&s.big<=20;
  let tot=0,minScore=1e9,maxScore=0;
  for(let i=0;i<36;i++){const g=play(i*7919+1,[0,.5,1][i%3]),s=g.summary();
    check(g.over&&Math.abs(g.t-GF.DUR)<1e-9,`第 ${i} 局時間到沒有結束`);
    if(!sane(s)){check(false,`第 ${i} 局分數超出 SQL 允許範圍：${JSON.stringify(s)}`);break}
    tot+=s.score;minScore=Math.min(minScore,s.score);maxScore=Math.max(maxScore,s.score)}
  const avg=tot/36;console.log(`  機器人 36 局（另有狀況 280 局也檢查範圍）：平均 ${Math.round(avg)}、最低 ${minScore}、最高 ${maxScore}`);
  check(avg>150,"機器人平均分太低（玩不到分？）："+Math.round(avg));
  const a=play(ctx.hashStr("goldfish-2026-12-09"),1).summary(),b=play(ctx.hashStr("goldfish-2026-12-09"),1).summary();
  check(JSON.stringify(a)===JSON.stringify(b),"同一個每日種子、同樣操作，結果要一樣");
  // 空網會斷連擊、網破會換網 2 秒
  const g=new Game(5);g.dip(.5,.05);g.lift();check(g.combo===0,"空網要斷連擊");
  g.step(.1);g.dip(.5,.7);g.hp=.2;g.step(.1);check(!g.net.down&&g.brokenT>0&&g.nets===2,"紙網耐久用完要破、換新網");
  check(!g.dip(.5,.7),"換網中不能下網");
  // ---- 本局狀況（自由模式） ----
  const {TWISTS,pickTwist}=ctx,med=a=>a.sort((x,y)=>x-y)[a.length>>1];
  // 今日挑戰完全不變：和 main 版（_dev/main-core.js 由 git 取出）比 20 天
  const old=spawnSync("git",["show","origin/main:goldfish/index.html"],{cwd:dir,encoding:"utf8"});
  if(old.status===0&&!/TWISTS/.test(old.stdout.match(/<script id="core">([\s\S]*?)<\/script>/)[1])){const oc={};vm.createContext(oc);vm.runInContext(old.stdout.match(/<script id="core">([\s\S]*?)<\/script>/)[1]+";this.Game=Game;this.hashStr=hashStr;",oc);
    for(let d=0;d<20;d++){const key="goldfish-2027-01-"+String(d+1).padStart(2,"0"),seed=ctx.hashStr(key);
      const a=new oc.Game(seed),b=new Game(seed);check(JSON.stringify(a.fish)===JSON.stringify(b.fish)&&JSON.stringify(a.sched)===JSON.stringify(b.sched),"今日題魚池和 main 不同："+key);
      for(let i=0;i<600;i++){a.step(1/60);b.step(1/60);if(i%120===0){a.dip(.5,.7);b.dip(.5,.7)}if(i%120===60){a.lift();b.lift()}}check(JSON.stringify(a.summary())===JSON.stringify(b.summary())&&JSON.stringify(a.fish)===JSON.stringify(b.fish),"今日題玩起來和 main 不同："+key)}}
  else console.log("  （main 已含狀況，略過與 main 比對）");
  {let all="";for(let d=0;d<20;d++){const g=new Game(ctx.hashStr("goldfish-2027-01-"+String(d+1).padStart(2,"0")));for(let i=0;i<600;i++){g.step(1/60);if(i%120===0)g.dip(.5,.7);if(i%120===60)g.lift()}all+=JSON.stringify(g.summary())+JSON.stringify(g.fish)}
    check(ctx.hashStr(all)===3635706594,"今日挑戰的魚池或玩法變了（指紋取自加狀況前的版本）")}
  // 同種子相同、10 個種子至少 8 種開局、不連續重複、平常日約四分之一
  const open=new Set();for(let k=1;k<=10;k++){const tw=pickTwist(k*97,''),a=new Game(k*97,false,tw),b=new Game(k*97,false,pickTwist(k*97,''));check(a.tw.id===b.tw.id&&JSON.stringify(a.fish)===JSON.stringify(b.fish),"同種子要相同");open.add(tw.id+a.fish.map(f=>f.k).join())}
  check(open.size>=8,"開局太像："+open.size);
  for(let k=1;k<=50;k++)check(pickTwist(k,'move').id!=='move',"連兩局同狀況");
  const cnt={};for(let k=1;k<=800;k++){const id=pickTwist(k,'').id;cnt[id]=(cnt[id]||0)+1}check(cnt.normal>140&&cnt.normal<260&&Object.keys(cnt).length===TWISTS.length,"狀況比例不對："+JSON.stringify(cnt));
  // 每種都打得完、新手／熟手中位數在平常日 0.75～1.3 倍、不超過範圍
  const {Worker}=await import("worker_threads"),jobs=TWISTS.flatMap(tw=>[.5,1].map(sk=>({id:tw.id,sk}))),res={};
  await Promise.all([0,1,2].map(w=>new Promise((ok,no)=>{const my=jobs.filter((_,i)=>i%3===w),wk=new Worker(new URL("./twist-worker.mjs",import.meta.url),{workerData:my});wk.on("message",m=>Object.assign(res,m));wk.on("error",no);wk.on("exit",ok)})));
  const rows=TWISTS.map(tw=>{for(const sk of [.5,1])for(const s of res[tw.id+sk].bad)check(false,tw.n+" 沒打完或超出範圍："+s);return {tw,lo:res[tw.id+.5].med,hi:res[tw.id+1].med}});
  for(const r of rows){r.rlo=r.lo/rows[0].lo;r.rhi=r.hi/rows[0].hi;check(r.rlo>=.75&&r.rlo<=1.3&&r.rhi>=.75&&r.rhi<=1.3,`${r.tw.n} 分數比例 ${r.rlo.toFixed(2)}／${r.rhi.toFixed(2)}`)}
  console.log("  本局狀況："+rows.map(r=>`${r.tw.n} ${r.lo}(${r.rlo.toFixed(2)})/${r.hi}(${r.rhi.toFixed(2)})`).join("、"));
}
if(fails.length){console.log("❌ 測試失敗：\n- "+fails.join("\n- "));process.exit(1)}console.log("✅ 全部通過");
