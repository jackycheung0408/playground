// 你畫我猜檢查：node draw/_dev/test.mjs
// 程式語法、PWA 檔案、題庫（數量、重複、別名衝突）、規則（猜題比對、計分、提示、換人、斷線跳過、中途加入、滿房、一整局跑得完）。
import fs from "fs";import path from "path";import os from "os";import {spawnSync} from "child_process";import {fileURLToPath} from "url";import {createRequire} from "module";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8");
const fails=[],check=(ok,msg)=>{if(!ok)fails.push(msg)};
const js=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join("\n;\n"),tmp=path.join(os.tmpdir(),"draw-check.js");fs.writeFileSync(tmp,js);
let r=spawnSync("node",["--check",tmp],{encoding:"utf8"});check(r.status===0,"index.html 程式語法錯誤：\n"+r.stderr);
for(const f of ["engine.js","words.js","sw.js"]){r=spawnSync("node",["--check",path.join(dir,f)],{encoding:"utf8"});check(r.status===0,f+" 語法錯誤：\n"+r.stderr)}
check(!/claude\.use|DBG|debugger/.test(html),"有殘留的除錯碼");
check(/pg\.nick/.test(html)&&/pg\.dev/.test(html),"暱稱／裝置要用全站共用的 pg.nick／pg.dev");
check(/maxlength="12"/.test(html),"暱稱上限 12 字");
check(/supabase-js@2\.\d+\.\d+/.test(html),"supabase-js 要鎖版本");
check(!/innerHTML\s*=\s*[^'"`]/.test(html)&&!/innerHTML/.test(html),"暱稱、聊天都要用 textContent（不要 innerHTML）");
const sw=fs.readFileSync(path.join(dir,"sw.js"),"utf8");check(/supabase/.test(sw)&&/engine\.js/.test(sw)&&/words\.js/.test(sw),"sw.js 要快取 engine.js／words.js、不能快取 Supabase");
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
JSON.parse(fs.readFileSync(path.join(dir,"manifest.webmanifest"),"utf8"));
const games=JSON.parse(fs.readFileSync(path.join(dir,"../games.json"),"utf8"));const g=games.find(x=>x.id==="draw");
check(g&&g.href==="draw/","games.json 沒有你畫我猜");if(g){check([...g.line].length<=12,"line 要 12 字內");check(g.code.length<=5,"code 5 字母內")}

const req=createRequire(import.meta.url),W=req(path.join(dir,"words.js")),D=req(path.join(dir,"engine.js"));
// ---- 題庫 ----
check(W.LIST.length>=300,"題庫至少 300 題："+W.LIST.length);
{const keys=new Map();for(const x of W.LIST)keys.set(D.norm(x.w),x.w);
 for(const x of W.LIST){check(x.w&&[...x.w].length<=8,"題目太長："+x.w);for(const a of x.alt){const o=keys.get(D.norm(a));check(!o||o===x.w,`別名「${a}」跟別的題目「${o}」撞到`)}}
 check(Object.keys(W.WORDS).length>=8,"分類至少 8 種")}
// ---- 比對 ----
const w=(s,...alt)=>({w:s,alt});
check(D.judge(w("珍珠奶茶","珍奶"),"珍奶")==="hit","別名要算對");
check(D.judge(w("台北101","101"),"臺北 101")==="hit","臺／台、空白要算對");
check(D.judge(w("Ubike","YouBike"),"ｕｂｉｋｅ")==="hit","全形、大小寫要算對");
check(D.judge(w("雞排"),"是雞排嗎？")==="hit","多兩三個字也算對");
check(D.judge(w("雞排"),"雞排臭豆腐珍奶鹽酥雞")==="miss","一長串亂打不算");
check(D.judge(w("珍珠奶茶"),"珍珠紅茶")==="close","差一個字＝差一點");
check(D.judge(w("雞排"),"牛排")==="close"&&D.judge(w("雞排"),"火鍋")==="miss","兩字題錯一字是差一點、全錯是 miss");
// ---- 一局 ----
let seed=7;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647;
let S=D.create("a","阿明",{time:80,rounds:1});
check(D.join(S,"a","阿明")===S,"同一個人再進來不算新的人");
S=D.join(S,"b","小美");S=D.join(S,"c","大雄");check(S.players.length===3,"加人");
{let T=S;for(let i=0;i<5;i++)T=D.join(T,"x"+i,"x");check(T.players.length===8&&D.join(T,"y","y")===null,"最多 8 人，第 9 人進不來")}
const all=new Set(["a","b","c"]);
S=D.start(S,0,rand,all);check(S.phase==="choose"&&S.drawer==="a"&&S.choices.length===3,"開始：第一個人選題");
check(new Set(S.choices.map(c=>D.dec(c).w)).size===3,"3 個選項不重複");
check(D.pick(S,"b",0,0)===S,"不是畫的人不能選題");
check(D.tick(S,14000,all,rand)===S,"選題 15 秒內不動");
S=D.tick(S,15000,all,rand);check(S.phase==="draw","選題超時自動選");
const ans=D.dec(S.word).w;check(!JSON.stringify(S).includes(ans),"狀態裡題目要編碼過，不能直接看到");
check(D.guess(S,"a",ans,16000).res==="none","畫的人不能猜");
let g1=D.guess(S,"b",ans,15000+40000);check(g1.res==="hit"&&g1.pts===75,"一半時間猜中 75 分："+g1.pts);S=g1.S;
check(S.players.find(p=>p.id==="a").score===25,"畫的人 +25");
check(D.guess(S,"b",ans,60000).res==="none","猜中後不能再猜");
check(D.tick(S,60000,all,rand)===S,"還有人沒猜中就繼續");
S=D.guess(S,"c",ans,15000+70000).S;check(S.guessed.c===55,"快結束才猜中 55 分："+S.guessed.c);
S=D.tick(S,95000,all,rand);check(S.phase==="reveal"&&/大家都猜中/.test(S.msg),"大家都猜中就提早公布");
S=D.tick(S,95000+6000,all,rand);check(S.phase==="choose"&&S.drawer==="b","換下一個人畫");
// 輪到的人斷線：選題中斷線 → 直接換人
S=D.tick(S,102000,new Set(["a","c"]),rand);check(S.phase==="choose"&&S.drawer==="c","選題中斷線就跳過");
S=D.pick(S,"c",1,103000);check(S.phase==="draw","選題");
// 中途加入：排到最後
S=D.join(S,"d","阿德");check(S.order.at(-1)==="d","中途加入排到最後畫");
// 畫的人斷線 → 公布
S=D.tick(S,104000,new Set(["a","b","d"]),rand);check(S.phase==="reveal"&&/斷線/.test(S.msg),"畫的人斷線就公布答案");
S=D.tick(S,111000,new Set(["a","b","c","d"]),rand);check(S.phase==="choose"&&S.drawer==="d","中途加入的人也輪得到");
S=D.leave(S,"d");S=D.tick(S,112000,new Set(["a","b","c"]),rand);check(S.phase==="end","離開房間的人跳過，畫完一圈就結束");
check(D.ranking(S)[0].id==="b","排名：小美第一");
// 沒有人可以猜
{let T=D.start(D.join(D.create("a","A"),"b","B"),0,rand,new Set(["a","b"]));T=D.pick(T,"a",0,0);T=D.tick(T,1000,new Set(["a"]),rand);check(T.phase==="reveal","只剩畫的人就公布")}
// 提示：長題目才露字
{let T=D.create("a","A");T=D.join(T,"b","B");T=D.start(T,0,rand,new Set(["a","b"]));T.choices=[D.enc({w:"珍珠奶茶",alt:[]}),D.enc({w:"雞排",alt:[]})];
 let T1=D.pick(T,"a",0,0);check(D.hint(T1,1000)==="＿ ＿ ＿ ＿"&&(D.hint(T1,41000).match(/＿/g)||[]).length===3&&(D.hint(T1,61000).match(/＿/g)||[]).length===2,"4 字題：一半露 1 字、剩 1/4 露 2 字");
 let T2=D.pick(T,"a",1,0);check(D.hint(T2,79000)==="＿ ＿","2 字題不露字")}
// 多圈、版本號一直往上
{let T=D.create("a","A",{time:60,rounds:2});T=D.join(T,"b","B");T=D.join(T,"c","C");let v=T.ver,turns=0;const on=new Set(["a","b","c"]);T=D.start(T,0,rand,on);let t=0;
 for(let k=0;k<200&&T.phase!=="end";k++){check(T.ver>=v,"版本號不能倒退");v=T.ver;if(T.phase==="choose"){turns++;T=D.pick(T,T.drawer,0,t)}else{t+=61000;T=D.tick(T,t,on,rand)}}
 check(T.phase==="end"&&turns===6,"3 人 2 圈＝畫 6 次："+turns);
 const T2=D.start(T,t,rand,on);check(T2.players.every(p=>p.score===0)&&T2.game===2&&T2.phase==="choose","再來一局分數歸零")}
check(D.setOpts(D.create("a","A"),{time:100,rounds:3}).opts.time===100&&D.setOpts(D.create("a","A"),{time:7}).opts.time===80,"設定只接受 60/80/100 秒、1～10 圈");

if(fails.length){console.error("你畫我猜：失敗 "+fails.length+" 項\n- "+fails.join("\n- "));process.exit(1)}
console.log("你畫我猜：全部通過（題庫 "+W.LIST.length+" 題）");
