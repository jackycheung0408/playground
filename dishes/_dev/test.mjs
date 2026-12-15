// 洗碗槽大作戰檢查：node dishes/_dev/test.mjs
// 檢查：語法、計分和 SQL 一致、排行榜只走 RPC、PWA 檔案齊全；再用機器人跑幾百局：時間到會結束、分數在 SQL 允許範圍、疊歪／疊太高會倒。
import fs from "fs";import path from "path";import os from "os";import vm from "vm";import {spawnSync} from "child_process";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8"),sql=fs.readFileSync(path.join(dir,"_dev/supabase/dish_daily.sql"),"utf8");
const fails=[],check=(ok,msg)=>{if(!ok)fails.push(msg)};
const js=[...html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join("\n;\n"),tmp=path.join(os.tmpdir(),"dishes-check.js");fs.writeFileSync(tmp,js);
const r=spawnSync("node",["--check",tmp],{encoding:"utf8"});check(r.status===0,"程式語法錯誤：\n"+r.stderr);
check(!/claude\.use|__t=|DBG|debugger/.test(html),"有殘留的除錯碼");
check(/function multOf\(n\)\{return 1\+\.25\*\(Math\.min\(n,DS\.MAXH\)-1\)\}/.test(html)&&/MAXH:10,/.test(html),"倍率改了：要一起改 SQL 的 dish_sane");
check(/function scoreOf\(sum,n\)\{return Math\.round\(sum\*multOf\(n\)\)\}/.test(html),"計分公式改了：要一起改 SQL 的 dish_sane");
check(/score\*4 <= dishes\*325 \+ dishes\*4 and score >= dishes\*10/.test(sql),"SQL 的 dish_sane 和前端計分對不上");
check(/PGBoard\.submit\('dishes',/.test(html)&&/PGBoard\.submitDaily\('dishes',/.test(html)&&/PGBoard\.open\('dishes'\)/.test(html)&&!/PGBoard\.legacy|rpc\(/.test(html),"雙榜：自由模式 PGBoard.submit、今日題 submitDaily、看榜 PGBoard.open，不再走舊 rpc");
check(/id="bStart">[^<]*自由/.test(html)&&/id="bDaily"/.test(html)&&/hashStr\('dishes-'\+dayKey\(\)\)/.test(html),"主按鈕要是自由模式、第二顆是今日題（台灣日期種子）");
check(/Date\.now\(\)\+8\*3600e3/.test(html)&&/Asia\/Taipei/.test(sql),"每日排行要用台灣時間");
const sw=fs.readFileSync(path.join(dir,"sw.js"),"utf8");check(/supabase/.test(sw)&&/dishes-v/.test(sw),"sw.js 不能快取排行榜、快取名要是 dishes-");
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);

const core=(html.match(/<script id="core">([\s\S]*?)<\/script>/)||[])[1];
check(!!core&&!/document|window|localStorage/.test(core),"遊戲核心（script#core）不能碰 DOM");
if(core){
  const ctx={};vm.createContext(ctx);vm.runInContext(core+";this.Game=Game;this.DS=DS;this.KINDS=KINDS;",ctx);
  const {Game,DS,KINDS}=ctx;
  // 機器人：手指在最髒的那塊來回搓；乾淨就沖水；晃到中間附近就放；疊到目標高度就收
  function play(seed,skill,target){const g=new Game(seed),dt=1/60;let frames=0,ph=0;
    while(!g.over&&frames<(DS.DUR+DS.BONUS)*60+600){frames++;
      if(g.phase==='scrub'){if(g.clean())g.rinse();else{const s=g.dish.spots.filter(x=>x.hp>0).sort((a,b)=>b.hp-a.hp)[0];ph+=.4;g.scrub(s.x+Math.cos(ph)*.05,s.y+Math.sin(ph)*.05,.04*(.6+skill))}}
      else if(g.phase==='swing'){const top=g.stack.length?g.stack[g.stack.length-1].o:0;if(Math.abs(g.swingX()-top)<.05+(1-skill)*.5)g.drop()}
      if(g.stack.length>=target&&g.phase==='scrub')g.bank();
      g.step(dt);g.ev.length=0}
    return g}
  const sane=s=>s.score*4<=s.dishes*325+s.dishes*4&&s.score>=s.dishes*10&&s.best<=s.dishes&&s.best<=10&&s.dishes<=120&&s.falls<=200&&(s.dishes===0||s.best>=1);
  let tot=0,falls=0,mx=0;
  for(let i=0;i<300;i++){const g=play(i*7919+1,[0,.5,1][i%3],[3,6,10][(i/3|0)%3]),s=g.summary();
    check(g.over&&Math.abs(g.t-g.limit())<1e-9&&g.extra<=DS.BONUS,`第 ${i} 局時間到沒有結束`);
    if(!sane(s)){check(false,`第 ${i} 局分數超出 SQL 允許範圍：${JSON.stringify(s)}`);break}
    tot+=s.score;falls+=s.falls;mx=Math.max(mx,s.score)}
  console.log(`  機器人 300 局：平均 ${Math.round(tot/300)} 分、最高 ${mx}、共倒 ${falls} 次`);
  check(tot/300>100,"機器人平均分太低："+Math.round(tot/300));
  check(falls>0,"機器人從來沒倒過，疊歪沒效果？");
  // 極限：每個都是大碗公、一次 10 個，分數要在 SQL 範圍內
  const g=new Game(1);g.stack=Array.from({length:10},()=>({k:'big',o:0}));check(g.bankValue()===813&&sane({score:813,dishes:10,best:10,falls:0}),"10 個大碗公應得 813 分並通過 dish_sane");
  // 疊第 11 個會倒
  const h=new Game(2);h.stack=Array.from({length:10},()=>({k:'plate',o:0}));h.phase='swing';h.pt=0;check(h.drop()==='high'&&h.stack.length===0&&h.falls===1,"疊超過 10 個要倒");
  // 放歪會倒
  const m=new Game(3);m.stack=[{k:'plate',o:0}];m.phase="swing";m.pt=0;m.ph=Math.PI/2;check(m.drop()==='miss',"放歪要倒");
  // 連三個完美 +2 秒、金邊碗 +4 秒，總共最多 +20 秒
  const q=new Game(5);for(let i=0;i<30;i++){q.phase='swing';q.pt=0;q.ph=0;q.dish.k=i%2?'gold':'plate';q.stack=[];q.drop()}check(q.extra===DS.BONUS,'加秒要封頂 20 秒：'+q.extra);
  // 沒洗乾淨不能沖水
  const c=new Game(4);check(!c.rinse(),"沒洗乾淨不能沖水");
}
if(fails.length){console.log("❌ 測試失敗：\n- "+fails.join("\n- "));process.exit(1)}console.log("✅ 全部通過");
