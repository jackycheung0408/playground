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
  const ctx={};vm.createContext(ctx);vm.runInContext(core+";this.Game=Game;this.GF=GF;this.KINDS=KINDS;this.hashStr=hashStr;",ctx);
  const {Game,GF,KINDS}=ctx;
  // 機器人：在最近的魚前方下網，等魚進網再撈；網快破就先撈
  function play(seed,skill){const g=new Game(seed),dt=1/60;let wait=0,frames=0;
    while(!g.over&&frames<GF.DUR*60+600){frames++;
      if(!g.net.down){if(g.brokenT<=0){let best=null,bd=9;for(const f of g.fish){if(f.k==='turtle'||f.in<1)continue;const d=Math.hypot(f.x-g.net.x,f.y-g.net.y)+(f.k==='gold'?-.5:0);if(d<bd){bd=d;best=f}}
          if(best&&wait<=0){g.dip(best.x+Math.cos(best.a)*.22*skill,best.y+Math.sin(best.a)*.22*skill);wait=0}else wait-=dt}}
      else{wait+=dt;const p=g.inNet();if((p.fish.length>=(skill>.7?2:1)&&wait>.4)||p.load>=g.hp*.85||wait>(skill>.7?3:2)){g.lift();wait=.15}}
      g.step(dt);g.ev.length=0}
    return g}
  const sane=s=>s.score<=3*(s.fish*40+s.gold*60+s.fish*5*Math.max(s.big-1,0))+s.fish&&s.score>=s.fish*10&&s.gold<=s.fish&&s.big<=s.fish&&s.combo<=s.fish&&s.score<=60000&&s.fish<=300&&s.gold<=40&&s.big<=20;
  let tot=0,minScore=1e9,maxScore=0;
  for(let i=0;i<300;i++){const g=play(i*7919+1,[0,.5,1][i%3]),s=g.summary();
    check(g.over&&Math.abs(g.t-GF.DUR)<1e-9,`第 ${i} 局時間到沒有結束`);
    if(!sane(s)){check(false,`第 ${i} 局分數超出 SQL 允許範圍：${JSON.stringify(s)}`);break}
    tot+=s.score;minScore=Math.min(minScore,s.score);maxScore=Math.max(maxScore,s.score)}
  const avg=tot/300;console.log(`  機器人 300 局：平均 ${Math.round(avg)}、最低 ${minScore}、最高 ${maxScore}`);
  check(avg>150,"機器人平均分太低（玩不到分？）："+Math.round(avg));
  const a=play(ctx.hashStr("goldfish-2026-12-09"),1).summary(),b=play(ctx.hashStr("goldfish-2026-12-09"),1).summary();
  check(JSON.stringify(a)===JSON.stringify(b),"同一個每日種子、同樣操作，結果要一樣");
  // 空網會斷連擊、網破會換網 2 秒
  const g=new Game(5);g.dip(.5,.05);g.lift();check(g.combo===0,"空網要斷連擊");
  g.step(.1);g.dip(.5,.7);g.hp=.2;g.step(.1);check(!g.net.down&&g.brokenT>0&&g.nets===2,"紙網耐久用完要破、換新網");
  check(!g.dip(.5,.7),"換網中不能下網");
}
if(fails.length){console.log("❌ 測試失敗：\n- "+fails.join("\n- "));process.exit(1)}console.log("✅ 全部通過");
