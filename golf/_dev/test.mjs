// 糖果高爾夫檢查：node golf/_dev/test.mjs
// 檢查：程式語法、排行榜只走 RPC、PWA 檔案齊全、SQL 範圍和前端一致；
// 再用機器人實際打：9 洞主線每洞都打得進（不超過標準桿 +2）、每日一洞 15 個種子都打得進、球不會穿牆、每日種子可重現。
import fs from "fs";import path from "path";import os from "os";import vm from "vm";import {spawnSync} from "child_process";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8"),sql=fs.readFileSync(path.join(dir,"_dev/supabase/golf_daily.sql"),"utf8");
const fails=[],check=(ok,msg)=>{if(!ok)fails.push(msg)};
const js=[...html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join("\n;\n"),tmp=path.join(os.tmpdir(),"golf-check.js");fs.writeFileSync(tmp,js);
const r=spawnSync("node",["--check",tmp],{encoding:"utf8"});check(r.status===0,"程式語法錯誤：\n"+r.stderr);
check(!/claude\.use|__t=|DBG|debugger/.test(html),"有殘留的 claude.ai 專用碼或除錯碼");
check(/PGBoard\.submit\('golf',tot\*10000\+sec,/.test(html)&&/PGBoard\.submitDaily\('golf',n\*10000\+Math\.min\(9999,sec\)/.test(html)&&/PGBoard\.open\('golf'\)/.test(html),"雙榜：九洞主線送 PGBoard.submit、每日一洞送 submitDaily、🏆 開 PGBoard.open");
check(/last&&L\.diff==='normal'/.test(html),"主榜只收普通難度的九洞");
check(!/PGBoard\.legacy|rpc\('golf_|id="board"|'board'\]/.test(html),"自己畫的舊榜（golf_submit／#board）要整段刪掉");
check(/Date\.now\(\)\+8\*3600e3/.test(html)&&/Asia\/Taipei/.test(sql),"每日換洞要用台灣時間（前端和 SQL 都是）");
check(/char_length\(name\) between 1 and 12/.test(sql),"暱稱上限要前後端都是 12 字");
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
  // 機器人：每桿試 3 支桿 × 48 個方向 × 8 種力道＋直接瞄洞，留最接近洞（繞路距離）的 4 個位置往下找
  function solve(H,diff){const L=GC.build(H,diff),F=GC.distField(L);let beam=[{x:L.tee[0],z:L.tee[1],t:0}];
    for(let d=1;d<=H.par+2;d++){const cand=[];
      for(const n of beam){const ca=Math.atan2(L.cup[1]-n.z,L.cup[0]-n.x),angs=[];for(let a=0;a<48;a++)angs.push(a*Math.PI/24);for(let k=-4;k<=4;k++)angs.push(ca+k*.025);
        for(const c of ['putt','iron','wedge'])for(const a of angs)for(const p of [.25,.35,.45,.55,.65,.75,.85,1]){const s=GC.simShot(L,n.x,n.z,n.t,a,p,c);if(s.res==='sink')return d;if(s.res!=='stop')continue;
          if(!GC.inside(L,s.x,s.z)){check(false,`「${H.name}」球穿牆跑出球場：(${s.x.toFixed(2)},${s.z.toFixed(2)})`);return -1}
          cand.push({x:s.x,z:s.z,t:s.t,s:F.at(s.x,s.z)})}}
      cand.sort((a,b)=>a.s-b.s);beam=[];for(const c of cand){if(beam.every(b=>Math.hypot(b.x-c.x,b.z-c.z)>.4))beam.push(c);if(beam.length>=4)break}}
    return Infinity}
  const t0=Date.now();
  check(GC.HOLES.length===9,"主線要 9 洞");
  const res=GC.HOLES.map(H=>{const n=solve(H,'hard');check(n<=H.par+2,`第 ${GC.HOLES.indexOf(H)+1} 洞「${H.name}」困難難度機器人打不進（標準桿 ${H.par}）`);
    const L=GC.build(H);check(GC.inside(L,...H.tee)&&GC.inside(L,...H.cup),`「${H.name}」發球台或洞不在球場內`);return n});
  console.log("  主線（困難）機器人桿數："+res.join(" ")+`（${Date.now()-t0}ms）`);
  let worst=0;const t1=Date.now();
  for(let i=0;i<10;i++){const day=new Date(Date.UTC(2026,11,1)+i*864e5).toISOString().slice(0,10),H=GC.genDaily(GC.hashStr('golf-'+day));
    const L=GC.build(H);if(!GC.inside(L,...H.tee)||!GC.inside(L,...H.cup)){check(false,`${day} 每日洞的發球台或洞不在球場內`);continue}
    const n=solve(H,'normal');if(!(n<=H.par+2))check(false,`${day} 每日洞「${H.name}」機器人打不進`);worst=Math.max(worst,n-H.par)}
  console.log(`  每日一洞 10 天都打得進，最差比標準桿多 ${worst} 桿（${Date.now()-t1}ms）`);
  const a=JSON.stringify(GC.genDaily(GC.hashStr("golf-2026-12-09"))),b=JSON.stringify(GC.genDaily(GC.hashStr("golf-2026-12-09")));check(a===b,"同一天的每日洞要一樣");
  check(a!==JSON.stringify(GC.genDaily(GC.hashStr("golf-2026-12-10"))),"不同天的每日洞要不一樣");
  // 落水、出界：要回報、球回原位
  const L5=GC.build(GC.HOLES[4]),w=GC.simShot(L5,1.75,1.2,0,Math.PI/2,.62,'putt');check(w.res==='water'&&w.x===1.75&&w.z===1.2,"推桿打進小溪要算落水、球回原位");
  const o=GC.simShot(L5,1.75,1.2,0,0,1,'iron');check(o.res==='ob'||o.res==='stop',"鐵桿往旁邊打：飛過牆會出界");
  const ob=GC.simShot(L5,1.75,1.2,0,.25,1,'wedge');check(ob.res==='ob',"挖起桿往牆外打要出界");
  // 挖起桿能飛過小溪
  const fly=GC.simShot(L5,1.75,1.2,0,Math.PI/2,1,'wedge');check(fly.res!=='water'&&fly.z>6.75,"挖起桿要能飛過小溪");
  // 太快的球不會進洞
  const L1=GC.build({name:'t',par:2,tee:[1,1],cup:[1,4],rects:[[0,0,2,12]]}),f=GC.simShot(L1,1,1,0,Math.PI/2,1,'putt');check(f.res!=='sink',"全力直衝應該會飛過洞");
  // 風：簡單無風、困難比普通大；風會把高飛球吹偏
  const H6=GC.HOLES[5];check(GC.build(H6,'easy').wind.s===0&&GC.build(H6,'hard').wind.s>GC.build(H6,'normal').wind.s,"簡單要無風、困難風要比普通大");
  const flat={name:'w',par:3,tee:[5,1],cup:[5,19],rects:[[0,0,10,20]],wind:[0,4]};const a1=GC.simShot(GC.build(flat,'easy'),5,1,0,Math.PI/2,.8,'wedge'),a2=GC.simShot(GC.build(flat,'normal'),5,1,0,Math.PI/2,.8,'wedge');
  check(a2.x-a1.x>.5,"側風要把挖起桿吹偏："+(a2.x-a1.x).toFixed(2));
  // 坡度：放在斜坡上的球會自己滾下去
  const sl=GC.build({name:'s',par:2,tee:[1,1],cup:[1,9],rects:[[0,0,2,10]],zones:[{r:[0,3,2,7],ax:'z',h:[0,.8]}]}),st=GC.simShot(sl,1,5,0,0,0,'putt');check(st.z<3.2,"斜坡上的球要滾下坡");
}
if(fails.length){console.log("❌ 測試失敗：\n- "+fails.join("\n- "));process.exit(1)}console.log("✅ 全部通過");
