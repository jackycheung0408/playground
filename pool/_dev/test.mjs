// 撞球間檢查：node pool/_dev/test.mjs
// 檢查：程式語法、PWA 檔案齊全、線上對戰只走 Realtime（不快取）；
// 物理：球不會穿出桌面、能量不會變多、直球打得進；規則：犯規／花色／8 號輸贏；電腦五個難度互打幾十局都打得完、越難越強。
import fs from "fs";import path from "path";import os from "os";import {spawnSync} from "child_process";import {fileURLToPath} from "url";import {createRequire} from "module";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8");
const fails=[],check=(ok,msg)=>{if(!ok)fails.push(msg)};
const js=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join("\n;\n"),tmp=path.join(os.tmpdir(),"pool-check.js");fs.writeFileSync(tmp,js);
let r=spawnSync("node",["--check",tmp],{encoding:"utf8"});check(r.status===0,"index.html 程式語法錯誤：\n"+r.stderr);
r=spawnSync("node",["--check",path.join(dir,"engine.js")],{encoding:"utf8"});check(r.status===0,"engine.js 語法錯誤：\n"+r.stderr);
check(!/claude\.use|__t=|DBG|debugger/.test(html),"有殘留的 claude.ai 專用碼或除錯碼");
check(/pg\.nick/.test(html)&&/pg\.dev/.test(html),"暱稱／裝置要用全站共用的 pg.nick／pg.dev");
check(/maxlength="12"/.test(html),"暱稱上限 12 字");
check(/supabase-js@2\.\d+\.\d+/.test(html),"supabase-js 要鎖版本");
const sw=fs.readFileSync(path.join(dir,"sw.js"),"utf8");check(/supabase/.test(sw)&&/engine\.js/.test(sw),"sw.js 要快取 engine.js、不能快取 Supabase");
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
const games=JSON.parse(fs.readFileSync(path.join(dir,"../games.json"),"utf8"));check(games.some(g=>g.id==="pool"&&g.href==="pool/"),"games.json 沒有撞球間");

const P=createRequire(import.meta.url)(path.join(dir,"engine.js"));
const inside=b=>b.in||(b.x>=P.R-.05&&b.x<=P.L-P.R+.05&&b.y>=P.R-.05&&b.y<=P.W-P.R+.05);
// ---- 物理 ----
{ // 直球進角袋、側袋
  let ok=0;for(let a=-2;a<=2;a++){const ang=Math.atan2(-1,-1)+a*Math.PI/180;if(P.simulate([{n:1,x:20,y:20,vx:Math.cos(ang)*60,vy:Math.sin(ang)*60}]).pocketed.length)ok++}
  check(ok===5,"直直打角袋要進（±2 度內）："+ok+"/5");
  check(P.simulate([{n:1,x:50,y:20,vx:0,vy:-50}]).pocketed.length===1,"直直打側袋要進");
  check(P.simulate([{n:1,x:30,y:25,vx:0,vy:-50}]).pocketed.length===0,"打庫邊中間不能進");
  // 正面撞：母球停下、目標球帶走速度
  const ev=P.simulate([{n:0,x:20,y:25,vx:80,vy:0},{n:1,x:40,y:25}],{rec:60});check(ev.first===1,"要記到第一顆碰到的球");
  check(ev.balls[1].x>ev.balls[0].x+10,"正面撞擊後目標球要跑得比母球遠");
  check(ev.time<15,"一般力道 15 秒內要停");
  // 加塞：近距離定桿母球停住、跟桿往前、拉桿往回；右塞碰庫往右彈
  const shotLine=(b,pw)=>{const c={n:0,x:20,y:25};P.strike(c,0,pw,{a:0,b});const ev=P.simulate([c,{n:1,x:30,y:25},{n:2,x:31,y:4},{n:3,x:31,y:46}]);return ev.balls[0].x};
  // 目標球會撞到遠庫彈回，所以只看母球有沒有往前跟／往回拉（撞點在 x≈27.4）
  const stun=shotLine(0,.6),fol=shotLine(.9,.25),drw=shotLine(-1,.25);
  check(fol>32,"高桿（跟桿）母球要往前跟："+fol.toFixed(1));check(drw<20,"低桿（拉桿）母球要往回："+drw.toFixed(1));check(stun>drw&&stun<fol+1,"中桿介於跟拉之間："+stun.toFixed(1));
  const eng=a=>{const c={n:0,x:25,y:25};P.strike(c,-Math.PI/2,.3,{a,b:0});return P.simulate([c]).balls[0].x};
  check(eng(1)>eng(0)+3&&eng(-1)<eng(0)-3,"右塞碰庫往右、左塞往左");
  // 正面撞：等質量、恢復係數 0.95 → 目標球拿到約 97% 的速度
  {const ev2=P.simulate([{n:0,x:20,y:25,vx:60,vy:0},{n:1,x:22.6+1e-3,y:25}]),lone=P.simulate([{n:1,x:22.6,y:25,vx:60*.975,vy:0}]);
   check(Math.abs(ev2.balls[1].x-lone.balls[0].x)<1.5,`等質量正面撞，目標球拿到 97.5% 速度（e=0.95）：${ev2.balls[1].x.toFixed(1)} vs ${lone.balls[0].x.toFixed(1)}`)}
  // 靜止後不轉：模擬結束時每顆球角速度為 0；錄下來的影格裡，位置沒動的球方向也不能變
  {let bad=0,spin=0;for(let seed=1;seed<25;seed++){let s=P.newGame(seed,0,seed%2?'141':'8');
    for(let k=0;k<4&&s.winner==null;k++){const pl=P.aiPlan(s,3,seed*7+k);const res=P.shoot(s,pl,{rec:1});const f=res.ev.frames,ro=res.ev.rots,n=f[0].length/2;
      for(const b of res.ev.balls)if(b.wx||b.wy||b.wz)spin++;
      for(let bi=0;bi<n;bi++)for(let i=1;i<f.length;i++){const dx=Math.hypot(f[i][bi*2]-f[i-1][bi*2],f[i][bi*2+1]-f[i-1][bi*2+1]);if(Number.isNaN(dx))break;
        let dq=0;for(let j=0;j<4;j++)dq+=Math.abs(ro[i][bi*4+j]-ro[i-1][bi*4+j]);if(dx<1e-4&&dq>.02)bad++}
      s=res.state}}
   check(spin===0,"球停下後角速度要是 0："+spin);check(bad===0,"位置不動的球不能一直轉："+bad+" 格")}
  // 滾動距離合理：中等力道（30%）在 2–6 秒停、不會跑超過幾顆庫
  {const c={n:0,x:10,y:25};P.strike(c,0,.3,{a:0,b:.8});const e3=P.simulate([c]);check(e3.time>2&&e3.time<8&&e3.rails<=2,`30% 力道：${e3.time.toFixed(1)} 秒、${e3.rails} 庫`)}
}
// ---- 規則 ----
const base=()=>{const s=P.newGame(1,0);s.breakShot=false;s.inHand=false;s.kitchen=false;for(const b of s.balls){b.in=true}return s};
const put=(s,n,x,y)=>{const b=s.balls[n];b.in=false;b.x=x;b.y=y};
// 未分花色：打進實心 → 分到實心、繼續打
{ const s=base();put(s,0,20,20);put(s,3,10,10);put(s,12,60,30);put(s,8,80,40);
const res=P.shoot(s,{angle:Math.atan2(-1,-1),power:.5});
  check(res.pots.includes(3)&&!res.foul,"打進 3 號不犯規");check(res.state.groups[0]==="solid"&&res.state.groups[1]==="stripe"&&res.state.turn===0,"第一顆進實心 → 打實心、繼續");}
{ const s=base();put(s,0,20,20);put(s,12,10,10);put(s,3,60,30);put(s,8,80,40);s.open=false;s.groups=["solid","stripe"];
  const res=P.shoot(s,{angle:Math.atan2(-1,-1),power:.5});check(res.foul&&res.state.turn===1&&res.state.inHand,"先碰對方的球＝犯規、對方手持母球");}
{ const s=base();put(s,0,20,20);put(s,3,60,30);put(s,8,80,40);s.open=false;s.groups=["solid","stripe"];
  const res=P.shoot(s,{angle:Math.PI,power:.2});check(res.foul==="母球沒碰到任何球"&&res.state.turn===1,"沒碰到球＝犯規");}
{ const s=base();put(s,0,20,20);put(s,8,10,10);put(s,3,60,30);s.open=false;s.groups=["solid","stripe"];
  const res=P.shoot(s,{angle:Math.atan2(-1,-1),power:.5});check(res.state.winner===1,"自己的球還沒清完就打進 8 號 → 輸");}
{ const s=base();put(s,0,20,20);put(s,8,10,10);put(s,12,60,30);s.open=false;s.groups=["solid","stripe"];
  const res=P.shoot(s,{angle:Math.atan2(-1,-1),power:.5});check(res.state.winner===0,"清完後打進 8 號 → 贏");}
{ const s=base();put(s,0,14,14);put(s,8,9,9);put(s,12,60,30);s.open=false;s.groups=["solid","stripe"];
  const res=P.shoot(s,{angle:Math.atan2(-1,-1),power:1});check(res.pots.includes(8)&&(res.pots.includes(0)?res.state.winner===1:res.state.winner===0),"打 8 號時母球也進 → 輸");}
{ const s=base();put(s,0,20,20);put(s,3,10,10);put(s,8,60,30);s.open=false;s.groups=["solid","stripe"];
  check(!P.canPlace(s,10.5,10.5)&&P.canPlace(s,40,40),"手持母球不能疊在別的球上");s.kitchen=true;check(!P.canPlace(s,40,40),"開球時母球要放在開球線後");}
// ---- 9 號球 ----
const base9=()=>{const s=P.newGame(1,0,"9");s.breakShot=false;s.inHand=false;s.kitchen=false;for(const b of s.balls)b.in=true;return s};
{ const s=base9();put(s,0,20,20);put(s,3,10,10);put(s,9,60,30);
  const r=P.shoot(s,{angle:Math.atan2(-1,-1),power:.5});check(r.pots.includes(3)&&!r.foul&&r.state.turn===0,"9 號球：打進最小號繼續");}
{ const s=base9();put(s,0,20,20);put(s,9,10,10);put(s,3,60,30);
  const r=P.shoot(s,{angle:Math.atan2(-1,-1),power:.5});check(r.foul&&r.state.winner==null&&!r.state.balls[9].in&&r.state.inHand&&r.state.turn===1,"9 號球：先碰 9 號（不是最小號）＝犯規、9 號放回、對手手持母球");}
{ const s=base9();put(s,0,20,20);put(s,9,10,10);
  const r=P.shoot(s,{angle:Math.atan2(-1,-1),power:.5});check(r.state.winner===0,"9 號球：合法打進 9 號就贏");}
{ const g=P.newGame(3,0,"9");check(g.balls.length===10&&P.legalSet(g,0).join()==="1","9 號球：只有 1–9 號、開球先打 1 號");}
// ---- 英式 ----
{ const s=base();s.mode="uk";put(s,0,20,20);put(s,12,10,10);put(s,3,60,30);put(s,13,70,10);put(s,8,80,40);s.open=false;s.groups=["solid","stripe"];
  const r=P.shoot(s,{angle:Math.atan2(-1,-1),power:.5});check(r.foul&&r.state.inHand&&r.state.free&&r.state.turn===1,"英式：犯規 → 對手手持母球＋自由球");
  const s2=r.state;check(P.legalSet(s2,1).includes(3)&&!P.legalSet(s2,1).includes(8),"英式自由球：任何球都能先打（黑球除外）");}
{ const s=base();s.mode="uk";s.free=true;s.turn=1;put(s,0,20,20);put(s,3,10,10);put(s,12,60,30);put(s,8,80,40);s.open=false;s.groups=["solid","stripe"];
  const r=P.shoot(s,{angle:Math.atan2(-1,-1),power:.5});check(!r.foul&&r.state.turn===0&&!r.state.free,"英式自由球：先打對方球不犯規，沒進自己的球就換人");}
// ---- 14-1 ----
{ const s=P.newGame(2,0,"141");s.breakShot=false;s.inHand=false;s.kitchen=false;for(const b of s.balls)b.in=true;put(s,0,20,20);put(s,5,10,10);put(s,7,60,30);s.score=[10,0];
  const r=P.shoot(s,{angle:Math.atan2(-1,-1),power:.5});check(r.state.score[0]===11&&r.state.turn===0,"14-1：進球 +1 分、繼續");
  check(r.state.balls.filter(b=>b.n>0&&!b.in).length===15&&/重新擺/.test(r.state.msg),"14-1：剩 1 顆時重擺 14 顆");
  const t=P.clone(s);t.score=[49,0];check(P.shoot(t,{angle:Math.atan2(-1,-1),power:.5}).state.winner===0,"14-1：到 50 分贏");
  const f=P.clone(s);f.fouls=[2,0];const rf=P.shoot(f,{angle:Math.PI,power:.2});check(rf.foul&&rf.state.score[0]===10-1-15&&rf.state.fouls[0]===0,"14-1：犯規扣 1、連 3 次再扣 15");}
// ---- 開球、電腦對打 ----
{ let pk=0;for(let i=1;i<=40;i++){const g=P.newGame(i);const res=P.shoot(g,{angle:Math.atan2((i%5-2)*.2,56),power:1,cue:{x:19,y:25}});pk+=res.pots.length;
    check(res.state.balls.every(inside),`第 ${i} 次開球有球跑出桌面`);check(!res.state.winner,"開球不會直接分勝負")}
  check(pk/40>.2,"開球平均進球太少："+pk/40)}
function play(seed,la,lb,mode){let s=P.newGame(seed,seed%2,mode),n=0;
  while(s.winner==null&&n<700){const pl=P.aiPlan(s,s.turn?lb:la,seed*31+n);const res=P.shoot(s,pl);
    if(!res.state.balls.every(inside)){check(false,`第 ${seed} 局有球跑出桌面`);break}
    if(res.state.balls.some(b=>!Number.isFinite(b.x)||!Number.isFinite(b.y))){check(false,`第 ${seed} 局座標變 NaN`);break}
    s=res.state;n++}
  return{w:s.winner,n}}
const t0=Date.now();const wins={};
for(const [a,b] of [[1,1],[3,3],[5,5],[1,5],[2,4]]){let wa=0,un=0;for(let i=1;i<=10;i++){const r=play(i*977+a*13,a,b);if(r.w==null)un++;if(r.w===0)wa++}
  check(un===0,`L${a} 對 L${b} 有 ${un} 局打不完`);wins[a+"v"+b]=wa}
check(wins["1v5"]<=2,"職業應該幾乎都贏入門："+wins["1v5"]+"/10 被入門贏");
check(wins["2v4"]<=4,"高手應該贏普通多一點："+wins["2v4"]+"/10 被普通贏");
for(const mode of ["9","uk","141"]){let wa=0,un=0;for(let i=1;i<=(mode==="141"?4:8);i++){const r=play(i*577,mode==="141"?3:1,mode==="141"?3:5,mode);if(r.w==null)un++;if(r.w===0)wa++}
  check(un===0,`${mode} 有 ${un} 局打不完`);if(mode!=="141")check(wa<=3,`${mode}：入門贏職業太多（${wa}/8）`)}
console.log(`  電腦對打 50 局：${Date.now()-t0} ms，入門贏職業 ${wins["1v5"]}/10，普通贏高手 ${wins["2v4"]}/10`);
if(fails.length){console.log("❌ 測試失敗：\n- "+fails.join("\n- "));process.exit(1)}console.log("✅ 全部通過");
