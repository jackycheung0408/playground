// 手搖大亨檢查：node boba/_dev/test.mjs
// 檢查：程式語法、隱藏配方都認得出來、一季模擬跑得完且沒有 NaN、排行榜只走 RPC 且和 SQL 上限一致、PWA 檔案齊全
import fs from "fs";import path from "path";import os from "os";import {spawnSync} from "child_process";import {fileURLToPath} from "url";import {createRequire} from "module";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8"),sql=fs.readFileSync(path.join(dir,"_dev/supabase/boba_board.sql"),"utf8");
const fails=[],check=(ok,msg)=>{if(!ok)fails.push(msg)};
const js=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join("\n;\n"),tmp=path.join(os.tmpdir(),"boba-check.js");fs.writeFileSync(tmp,js);
let r=spawnSync("node",["--check",tmp],{encoding:"utf8"});check(r.status===0,"index.html 程式語法錯誤：\n"+r.stderr);
r=spawnSync("node",["--check",path.join(dir,"engine.js")],{encoding:"utf8"});check(r.status===0,"engine.js 語法錯誤：\n"+r.stderr);
check(!/claude\.use|__t=|DBG|debugger/.test(html),"有殘留的 claude.ai 專用碼或除錯碼");

const B=createRequire(import.meta.url)(path.join(dir,"engine.js"));
// 隱藏配方：材料都存在、組合不重複、配出來認得到
const seen=new Set();
for(const [name,a,b] of B.ZODIAC){check(B.ING[a]&&B.ING[b],`${name} 的材料不存在`);const k=[a,b].sort().join(",");check(!seen.has(k),`${name} 和別的配方撞了`);seen.add(k);
  const f=B.findSpecial({ings:[{id:a,r:50},{id:b,r:50}],tea:"green",base:"ice"});check(f&&f.zodiac,`${name} 認不出來`)}
for(const [name,list,tea,base] of B.SPECIALS){check(list.every(i=>B.ING[i]),`${name} 的材料不存在`);check(B.TEAS[tea],`${name} 的茶不存在`);
  const k=[...list].sort().join(",")+"|"+tea;check(!seen.has(k),`${name} 和別的配方撞了`);seen.add(k);
  const ings=list.map(id=>({id,r:Math.floor(100/list.length)}));ings[0].r+=100-ings.reduce((s,i)=>s+i.r,0);
  const f=B.findSpecial({ings,tea,base:base||"ice"});check(f&&f.name===name,`${name} 認不出來（得到 ${f&&f.name}）`)}

// 一季模擬：聰明玩法要賺錢、亂玩要賠，數字不能有 NaN
function sim(area,seed,smart){
  const S=B.newGame({area,name:"測試店",month:5,deadline:"season",seed});
  if(smart)for(const rc of [{ings:[{id:"passion",r:100}],tea:"green",base:"ice",mix:{s:30,t:50,w:20},sugar:8,acid:0},
    {ings:[{id:"kumquat",r:50},{id:"lemon",r:50}],tea:"none",base:"ice",mix:{s:35,t:0,w:65},sugar:14,acid:0},
    {ings:[{id:"yakult",r:100}],tea:"green",base:"ice",mix:{s:35,t:45,w:20},sugar:4,acid:0}]){const id=B.addRecipe(S,rc);B.setOnMenu(S,id,true)}
  for(let d=0;d<95&&!S.ended;d++){
    while(S.staff.length<B.LEVELS[S.level].staff&&S.applicants.length)if(B.hire(S,S.applicants[0].id))break;
    S.staff.forEach((p,i)=>B.assign(S,p.id,p.fat>85?"rest":["shake","order","pack"][i%3]));
    if(smart){if(S.cash>30000)Object.keys(S.mgmt).forEach(k=>S.mgmt[k]=true);
      for(const m of S.menu){const rc=B.recipe(S,m.id),mix=B.AREAS[area].mix;let f=0,n=0;for(const g in mix){f+=B.fairPrice(rc,g)*mix[g];n+=mix[g]}B.setPrice(S,m.id,Math.round(f/n/5)*5)}}
    B.tick(S,1440);S.popups.length=0;
    check(Number.isFinite(S.cash)&&Number.isFinite(S.rating)&&Number.isFinite(S.fame),`${area} 第 ${d+1} 天出現 NaN`);
  }
  return S;
}
for(const a of Object.keys(B.AREAS)){const S=sim(a,42,true);check(S.ended,`${a} 一季跑完沒有結束畫面`);
  if(S.ended){check(S.ended.asset>=-200000&&S.ended.asset<=50000000,`${a} 資產 ${S.ended.asset} 超出 SQL 上限`);check(S.ended.days>=1&&S.ended.days<=95,`${a} 天數 ${S.ended.days} 超出 SQL 範圍`)}
  check(S.totalCups>0,`${a} 一杯都沒賣`);check(S.ended&&S.ended.asset>50000,`${a} 照常理經營一季還是賠錢（${S.ended&&S.ended.asset}）`);if(process.env.V)console.log(a,JSON.stringify(S.ended))}
const dumb=sim("res",7,false);check(!dumb.ended||dumb.ended.asset<50000,"沒有菜單也能賺錢，平衡有問題");

// 排行榜
check(/rpc\('boba_submit'/.test(html)&&/rpc\('boba_board'/.test(html)&&/rpc\('boba_report'/.test(html),"排行榜要走 boba_submit／boba_board／boba_report");
check(/id="nick" maxlength="12"/.test(html)&&/char_length\(name\) between 1 and 12/.test(sql),"暱稱上限要前後端都是 12 字");
check(/id="wName" maxlength="8"/.test(html)&&/char_length\(shop\) between 1 and 8/.test(sql),"店名上限要前後端都是 8 字");
check(/asset between -200000 and 50000000/.test(sql),"SQL 資產上限改了要一起改測試");
const sw=fs.readFileSync(path.join(dir,"sw.js"),"utf8");check(/supabase/.test(sw)&&/engine\.js/.test(sw),"sw.js 要快取 engine.js、不能快取排行榜");
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
if(fails.length){console.log("❌ 測試失敗：\n- "+fails.join("\n- "));process.exit(1)}console.log("✅ 全部通過");
