// 一筆畫台灣檢查：node onestroke/_dev/test.mjs
// 語法、排行榜只走 RPC、PWA 齊全；產生器：幾千題都保證有解（解答是走遍所有景點的合法一筆畫）、每日同題、機器人照解答走會過關。
import fs from "fs";import path from "path";import os from "os";import vm from "vm";import {spawnSync} from "child_process";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8"),sql=fs.readFileSync(path.join(dir,"_dev/supabase/stroke_daily.sql"),"utf8");
const fails=[],check=(ok,msg)=>{if(!ok)fails.push(msg)};
const js=[...html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join("\n;\n"),tmp=path.join(os.tmpdir(),"onestroke-check.js");fs.writeFileSync(tmp,js);
const r=spawnSync("node",["--check",tmp],{encoding:"utf8"});check(r.status===0,"程式語法錯誤：\n"+r.stderr);
check(!/debugger|DBG/.test(html),"有殘留的除錯碼");
check(/rpc\('stroke_submit'/.test(html)&&/rpc\('stroke_board'/.test(html)&&/rpc\('stroke_report'/.test(html),"排行榜要走 stroke_submit／board／report");
check(/Date\.now\(\)\+8\*3600e3/.test(html)&&/Asia\/Taipei/.test(sql),"每日要用台灣時間");
check(/maxlength="12"/.test(html)&&/char_length\(name\) between 1 and 12/.test(sql),"暱稱上限要前後端都是 12 字");
check(/pg\.nick/.test(html)&&/pg\.dev/.test(html),"要用全站共用的 pg.nick／pg.dev");
const sw=fs.readFileSync(path.join(dir,"sw.js"),"utf8");check(/supabase/.test(sw)&&/onestroke-v/.test(sw),"sw.js 不能快取排行榜");
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
const core=(html.match(/<script id="core">([\s\S]*?)<\/script>/)||[])[1];
check(!!core&&!/document|window|localStorage/.test(core),"核心不能碰 DOM");
const ctx={};vm.createContext(ctx);vm.runInContext(core+";this.generate=generate;this.Puzzle=Puzzle;this.nbrs=nbrs;this.dailySeed=dailySeed;this.OS=OS;this.mask=mask;",ctx);
const {generate,Puzzle,nbrs,dailySeed,OS,mask}=ctx;
const cov=[0,0,0],minc=[1e9,1e9,1e9];let n=0;
for(let s=1;s<=1500;s++){const lv=s%3,p=generate(s*2654435761>>>0,lv),sol=p.sol,land=mask(...OS.SIZES[lv]).filter(Boolean).length;
  let ok=sol[0]===p.start&&new Set(sol).size===sol.length&&sol.length===p.count&&sol.every(i=>p.land[i]&&p.nodes[i]);
  for(let k=1;k<sol.length&&ok;k++)ok=nbrs(sol[k-1],p.W,p.H).includes(sol[k]);
  if(!ok){check(false,`第 ${s} 題解答不合法`);break}
  const pz=new Puzzle(p);let last;for(const i of sol.slice(1))last=pz.go(i);if(last!=='win'||!pz.done){check(false,`第 ${s} 題照解答走沒過關`);break}
  cov[lv]+=p.count/land;minc[lv]=Math.min(minc[lv],p.count/land);n++}
console.log("  覆蓋率（景點/陸地）平均",cov.map(c=>(c/500).toFixed(2)).join(" "),"最低",minc.map(c=>c.toFixed(2)).join(" "));
check(minc.every(c=>c>=.6),"有題目山太多");
// 規則
const p=generate(7,0),pz=new Puzzle(p);const far=p.sol[p.sol.length-1];check(pz.go(far)==='no'||nbrs(p.start,p.W,p.H).includes(far),"不能跳格");
pz.go(p.sol[1]);pz.go(p.sol[2]);check(pz.go(p.sol[1])==='back'&&pz.path.length===2,"往回走一格要退回");
const mt=p.land.findIndex((v,i)=>v&&!p.nodes[i]);if(mt>=0)check(pz.go(mt)==='no',"山不能走");
// 每日同題、不同天不同題
const a=generate(dailySeed("2026-12-13",2),2),b=generate(dailySeed("2026-12-13",2),2),c=generate(dailySeed("2026-12-14",2),2);
check(a.sol.join()===b.sol.join(),"同一天要同題");check(a.sol.join()!==c.sol.join(),"不同天要不同題");
const tot=[0,1,2].map(l=>generate(dailySeed("2026-12-13",l),l).count).reduce((x,y)=>x+y);check(tot*50>=5000||tot>=60,"SQL 下限 5 秒對三關太嚴：共 "+tot+" 格");
if(fails.length){console.log("❌ 測試失敗：\n- "+fails.join("\n- "));process.exit(1)}console.log(`✅ 全部通過（${n} 題）`);
