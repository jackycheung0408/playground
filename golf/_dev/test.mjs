// 糖果高爾夫檢查：node golf/_dev/test.mjs
// 檢查：程式語法、排行榜只走 RPC、PWA 檔案齊全、SQL 範圍和前端一致；
// 再用機器人實際打：9 洞主線每洞都打得進（不超過標準桿 +2）、每日一洞 15 個種子都打得進、球不會穿牆、每日種子可重現。
import fs from "fs";import path from "path";import os from "os";import vm from "vm";import {spawnSync} from "child_process";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8"),sql=fs.readFileSync(path.join(dir,"_dev/supabase/golf_daily.sql"),"utf8");
const fails=[],check=(ok,msg)=>{if(!ok)fails.push(msg)};
const js=[...html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join("\n;\n"),tmp=path.join(os.tmpdir(),"golf-check.js");fs.writeFileSync(tmp,js);
const r=spawnSync("node",["--check",tmp],{encoding:"utf8"});check(r.status===0,"程式語法錯誤：\n"+r.stderr);
check(!/claude\.use|__t=|DBG|debugger/.test(html),"有殘留的 claude.ai 專用碼或除錯碼");
check(/rpc\('golf_submit'/.test(html)&&/rpc\('golf_board'/.test(html)&&/rpc\('golf_report'/.test(html),"排行榜要走 golf_submit／golf_board／golf_report");
check(/Date\.now\(\)\+8\*3600e3/.test(html)&&/Asia\/Taipei/.test(sql),"每日換洞要用台灣時間（前端和 SQL 都是）");
check(/maxlength="12"/.test(html)&&/char_length\(name\) between 1 and 12/.test(sql),"暱稱上限要前後端都是 12 字");
check(/pg\.nick/.test(html)&&/pg\.dev/.test(html),"暱稱／裝置要用全站共用的 pg.nick／pg.dev");
check(/strokes between 1 and 10/.test(sql)&&/MAXSTROKE=10/.test(html),"一洞最多 10 桿：前端 MAXSTROKE 和 SQL 要一致");
check(/hashStr\('golf-'\+GC\.dayKey\(\)\)/.test(html),"每日種子要是 hashStr('golf-'+台灣日期)");
const sw=fs.readFileSync(path.join(dir,"sw.js"),"utf8");check(/supabase/.test(sw),"sw.js 不能快取排行榜");
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);

// ---- 跑遊戲核心 ----
const core=(html.match(/<script id="core">([\s\S]*?)<\/script>/)||[])[1];
check(!!core&&!/document|window|localStorage/.test(core),"遊戲核心（script#core）不能碰 DOM");
if(core){
  const ctx={};vm.createContext(ctx);vm.runInContext(core+";this.GC=GC;",ctx);const GC=ctx.GC;
  // 機器人：每桿試 72 個方向 × 9 種力道＋直接瞄洞，留最接近洞（繞牆距離）的 4 個位置往下找
  function solve(H){const L=GC.build(H),F=GC.distField(L);let beam=[{x:L.tee[0],z:L.tee[1],t:0}];
    for(let d=1;d<=H.par+2;d++){const cand=[];
      for(const n of beam){const ca=Math.atan2(L.cup[1]-n.z,L.cup[0]-n.x),angs=[];for(let a=0;a<72;a++)angs.push(a*Math.PI/36);for(let k=-3;k<=3;k++)angs.push(ca+k*.02);
        for(const a of angs)for(const p of [.2,.3,.4,.5,.6,.7,.8,.9,1]){const s=GC.simShot(L,n.x,n.z,n.t,a,p);if(s.res==='sink')return d;if(s.res==='water')continue;
          if(!GC.inside(L,s.x,s.z)){check(false,`「${H.name}」球穿牆跑出球場：(${s.x.toFixed(2)},${s.z.toFixed(2)})`);return -1}
          cand.push({x:s.x,z:s.z,t:s.t,s:F.at(s.x,s.z)})}}
      cand.sort((a,b)=>a.s-b.s);beam=[];for(const c of cand){if(beam.every(b=>Math.hypot(b.x-c.x,b.z-c.z)>.4))beam.push(c);if(beam.length>=4)break}}
    return Infinity}
  const t0=Date.now();
  check(GC.HOLES.length===9,"主線要 9 洞");
  const res=GC.HOLES.map(H=>{const n=solve(H);check(n<=H.par+2,`第 ${GC.HOLES.indexOf(H)+1} 洞「${H.name}」機器人打不進（標準桿 ${H.par}）`);
    const L=GC.build(H);check(GC.inside(L,...H.tee)&&GC.inside(L,...H.cup),`「${H.name}」發球台或洞不在球場內`);return n});
  console.log("  主線機器人桿數："+res.join(" ")+`（${Date.now()-t0}ms）`);
  let worst=0;const t1=Date.now();
  for(let i=0;i<15;i++){const day=new Date(Date.UTC(2026,11,1)+i*864e5).toISOString().slice(0,10),H=GC.genDaily(GC.hashStr('golf-'+day));
    const L=GC.build(H);if(!GC.inside(L,...H.tee)||!GC.inside(L,...H.cup)){check(false,`${day} 每日洞的發球台或洞不在球場內`);continue}
    const n=solve(H);if(!(n<=H.par+2))check(false,`${day} 每日洞「${H.name}」機器人打不進`);worst=Math.max(worst,n-H.par)}
  console.log(`  每日一洞 15 天都打得進，最差比標準桿多 ${worst} 桿（${Date.now()-t1}ms）`);
  const a=JSON.stringify(GC.genDaily(GC.hashStr("golf-2026-12-09"))),b=JSON.stringify(GC.genDaily(GC.hashStr("golf-2026-12-09")));check(a===b,"同一天的每日洞要一樣");
  check(a!==JSON.stringify(GC.genDaily(GC.hashStr("golf-2026-12-10"))),"不同天的每日洞要不一樣");
  // 水池：球掉進去要回報 water
  const L6=GC.build(GC.HOLES[5]),w=GC.simShot(L6,2,1.5,0,Math.PI/2,.55);check(w.res==='water'&&w.x===2&&w.z===1.5,"打進水池要算落水、球回原位");
  // 太快的球不會進洞
  const L1=GC.build({name:'t',par:2,tee:[1,1],cup:[1,4],rects:[[0,0,2,12]]}),f=GC.simShot(L1,1,1,0,Math.PI/2,1);check(f.res!=='sink',"全力直衝應該會飛過洞");
}
if(fails.length){console.log("❌ 測試失敗：\n- "+fails.join("\n- "));process.exit(1)}console.log("✅ 全部通過");
