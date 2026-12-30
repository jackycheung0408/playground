// 早餐店老闆娘檢查：node breakfast/_dev/test.mjs
import fs from "fs";import crypto from "crypto";import path from "path";import vm from "vm";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8"),core=fs.readFileSync(path.join(dir,"core.js"),"utf8");
const fails=[],check=(ok,m)=>{if(!ok)fails.push(m)};
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))try{new vm.Script(m[1])}catch(e){check(false,"語法錯誤："+e.message)}
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js","core.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
JSON.parse(fs.readFileSync(path.join(dir,"manifest.webmanifest")));
const sw=fs.readFileSync(path.join(dir,"sw.js"),"utf8");check(/breakfast-v\d+/.test(sw)&&/core\.js/.test(sw),"sw 快取名或清單不對");
for(const k of html.matchAll(/ls\.(?:get|set)\('([^']+)'/g))check(/^(bf\.|pg\.)/.test(k[1]),"前綴要是 bf.：" +k[1]);
check(!/document\.|window\.|localStorage|Math\.random/.test(core),"核心不能碰 DOM 或 Math.random");
check(/PGBoard\.submit\('breakfast',/.test(html)&&/PGBoard\.submitDaily\('breakfast',/.test(html)&&/PGBoard\.open\('breakfast'\)/.test(html)&&!/PGBoard\.legacy|rpc\(/.test(html),"雙榜：自由模式 submit、今日客人 submitDaily、看榜 open，不再走舊 rpc");
check(/class="btn main" id="b">自由模式/.test(html),"主按鈕要是自由模式");
const sql=fs.readFileSync(path.join(dir,"_dev/supabase/bf_daily.sql"),"utf8");
check(/score <= served\*220/.test(sql),"SQL 分數上限");

const ctx={};vm.createContext(ctx);vm.runInContext(core+";this.X={TW,freeTw,twById,Game,guests,dailySeed,dayKeyAt,stageOf,needOf,foodDiff,drinkDiff,priceOf,totalOf,nextFor,hint,clockOf,rankOf,HOT,MENU,CUST,DRINK,COINS,ROUND,QWAIT,GREET}",ctx);
const X=ctx.X,J=JSON.stringify,days=Array.from({length:30},(_,i)=>X.dayKeyAt(Date.UTC(2026,11,10+i)));
check(J(X.guests(X.dailySeed(days[0])))===J(X.guests(X.dailySeed(days[0]))),"同一天要同一批客人");
check(new Set(days.map(d=>J(X.guests(X.dailySeed(d))))).size===30,"不同天要不同客人");
check(X.dayKeyAt(Date.UTC(2026,11,9,15,59))==="2026-12-09"&&X.dayKeyAt(Date.UTC(2026,11,9,16))==="2026-12-10","台灣午夜換日");
check(X.clockOf(0)==="06:00"&&X.clockOf(X.ROUND)==="10:00"&&X.clockOf(X.ROUND/2)==="08:00","營業時間 6 點到 10 點");
// 每批客人：價格、付款、熟客
for(const d of days){const L=X.guests(X.dailySeed(d));
  check(L.length>=26&&L.length<=40,"客人數 "+L.length);
  for(const g of L){const T=X.totalOf(g);check(g.pay>=T&&g.items.length>=1&&g.items.length<=3,"付款要夠");check(T<=185,"一位最多 185 元");
    for(const it of g.items)if(it.k==="f"){const n=X.needOf(it);check(!(it.cu.includes("well")&&it.cu.includes("soft")),"不能同時全熟又半熟");check(n.set.size>=1,"空的餐")}}
  const again=L.filter(g=>g.again);check(again.length===3,"三位熟客會回來說老樣子");
  for(const a of again){const f=L.find(g=>g.nick===a.nick&&!g.again);check(f&&f.at<a.at&&J(f.items)===J(a.items),"老樣子要跟上次一樣")}}
// 規則
const run=(g,s)=>{for(let n=Math.round(s*60);n-->0;)g.step(1/60)};
const mk=(items,pay)=>{const g=new X.Game(1);g.line=[];g.next=0;const c={id:99,who:0,items,pay:pay??X.totalOf({items}),max:60};g.seats=[null,{...c,done:items.map(()=>false),left:60,age:0,st:"order",greeted:false,warm:false,peek:0,peeked:false},null];return g};
{const g=mk([{k:"f",m:"ham",cu:["spicy"]}]);
  check(!g.add("ham"),"沒底不能加料");check(g.grillAdd("egg"),"煎蛋");check(!g.grillTake(0),"生蛋不能拿");run(g,3);
  check(!g.grillTake(0)&&g.grill[0],"沒底不能放蛋");g.base("crepe");check(!g.base("bun"),"一盤一個底");check(g.grillTake(0)&&g.plate.eg===1,"半熟的蛋");
  g.add("ham");check(!g.add("ham"),"料不重複");check(!g.give(1)&&g.miss===1,"少了辣醬不能送");g.add("chili");check(g.give(1)&&g.seats[1].st==="pay","送對了就等結帳");
  check(g.give(1)&&g.reg&&g.reg.j===1,"點客人打開收銀");}
{const g=mk([{k:"f",m:"porkegg",cu:["nomayo","well"]}]);g.base("bun");g.add("lettuce");g.add("mayo");
  check(X.foodDiff(g.plate,g.seats[1].items[0]).some(s=>/不要美乃滋/.test(s)),"多了美乃滋要講");g.clearPlate();check(g.waste===10&&!g.plate.b,"清盤子扣錢");
  g.grillAdd("pork");g.grillAdd("egg");run(g,4.2);g.base("bun");g.add("lettuce");check(g.grillTake(0),"豬排熟了");check(g.grill[1]&&X.stageOf("egg",g.grill[1].c)===1,"蛋還半熟");
  run(g,2);check(g.grillTake(1)&&g.plate.eg===2,"全熟");check(g.give(1),"不要美乃滋＋全熟")}
{const g=mk([{k:"f",m:"plain",cu:[]}]);g.grillAdd("egg");run(g,10.1);check(g.grillTake(0)&&g.waste===5&&!g.grill[0],"焦了點掉扣錢")}
{const g=mk([{k:"d",t:1,ice:true,big:true}],100);g.toggle("big");g.pour(1);check(!g.give(1),"還在倒不能送");run(g,1.3);check(g.give(1),"大冰奶");
  g.openReg(1);check(X.totalOf(g.seats[1])===35,"大冰奶 35");g.coin(50);g.coin(10);check(!g.payOut()&&g.wrong===1,"少找要重來");g.coin(5);const r=g.payOut();check(r&&r.over===0&&g.rev===35&&g.served===1,"找對了");}
{const g=mk([{k:"d",t:0,ice:false,big:false}],100);g.toggle("ice");g.pour(0);run(g,1.3);g.give(1);g.openReg(1);g.coin(100);const r=g.payOut();check(r&&r.over===20&&g.score===20+r.tip-20,"多找的錢自己吸收")}
{const g=mk([{k:"d",t:2,ice:true,big:false}]);g.pour(1);run(g,1.3);check(!g.give(1)&&/豆漿/.test(g.ev.filter(e=>e.k==="wrong").pop().why),"拿錯飲料要講")}
{const g=mk([{k:"f",m:"plain",cu:[]}]);run(g,X.GREET+.5);g.greet(1);check(!g.seats[1].warm,"太晚打招呼沒加分");const h=mk([{k:"f",m:"plain",cu:[]}]);h.greet(1);check(h.seats[1].warm,"馬上打招呼")}
{const g=mk([{k:"f",m:"plain",cu:[]}]);run(g,61);check(g.lost===1&&!g.seats[1],"等太久走掉")}
{const g=new X.Game(3);run(g,X.ROUND+1);check(g.over&&Math.abs(g.t-X.ROUND)<.02,"一局 180 秒");check(g.lost>5,"沒人顧客人會走")}
{const g=new X.Game(3);run(g,1.1);check(g.seats[1]&&g.seats[1].id===0&&/打招呼/.test(X.hint(g)),"第一位客人＋教學");g.greet(1);check(/蛋/.test(X.hint(g)),"教學先煎蛋")}
// 機器人：每下動作要 act 秒；mem＝記得老樣子的機率；slip＝找錯錢的機率
function bot(seed,act,mem,slip,tw){
  const g=new X.Game(seed,tw);let z=seed|1,busy=0;const rnd=()=>{z=Math.imul(z^z>>>15,z|1)+0x9e3779b9|0;return(z>>>0)/4294967296},forgot=new Map();
  const doIt=a=>{switch(a.a){case"give":return g.give(a.v);case"toggle":return g.toggle(a.v);case"pour":return g.pour(a.v);case"clear":return g.clearPlate();case"take":return g.grillTake(a.v);case"grill":return g.grillAdd(a.v);case"base":return g.base(a.v);case"add":return g.add(a.v)}};
  while(!g.over){g.step(1/60);if(g.t<busy)continue;busy=g.t+act;
    if(g.reg){const c=g.seats[g.reg.j],rest=c.pay-X.totalOf(c)-g.reg.given;if(rest<=0)g.payOut();else{const v=X.COINS.find(v=>v<=rest);g.coin(rnd()<slip?(v===1?5:Math.max(1,v/5|0)):v)}busy=g.t+act*.6;continue}
    const S=g.seats.map((c,j)=>c&&{c,j}).filter(Boolean).sort((a,b)=>a.c.id-b.c.id);
    let x=S.find(x=>x.c.st==="pay");if(x){g.give(x.j);continue}
    x=S.find(x=>!x.c.greeted);if(x){g.greet(x.j);continue}
    x=S.find(x=>x.c.again&&!x.c.peeked&&(forgot.has(x.c.id)?forgot.get(x.c.id):(forgot.set(x.c.id,rnd()>mem),forgot.get(x.c.id))));if(x){g.peek(x.j);continue}
    const acts=[];let tgt=true;
    for(const{c,j}of S)for(const{it}of g.outstanding(c)){const a=X.nextFor(g,it,j),w=a.a==="wait";if(it.k==="f"){if(!w&&(tgt||a.a==="grill"))acts.push(a);tgt=false}else if(!w)acts.push(a)}
    const a=acts.find(a=>a.a==="give")||acts[0];if(a)doIt(a);else busy=g.t+.1}
  return g}
const stats=[];
for(const [n,a,mem,slip] of [["高手",.35,.9,0],["普通",.6,.6,.05],["新手",1,.3,.12]]){const gs=days.map(d=>bot(X.dailySeed(d),a,mem,slip)),s=gs.map(g=>g.score),av=k=>(gs.reduce((x,g)=>x+g[k],0)/30).toFixed(1);
  console.log(" ",n,"平均",av("score"),"範圍",Math.min(...s),Math.max(...s),"服務",av("served"),"走掉",av("lost"),"找錯",av("wrong"),"浪費",av("waste"),"小費",av("tips"));stats.push(gs);
  for(const g of gs)check(g.score<=g.served*220,"分數合理性（SQL）"+g.score+"/"+g.served);}
check(stats[0].every(g=>g.served>=15),"高手至少 15 位");check(stats[2].every(g=>g.served>=4),"新手也要做得出來");
check(stats[0].reduce((a,g)=>a+g.score,0)>stats[1].reduce((a,g)=>a+g.score,0),"高手分數要比普通高");
check(J(bot(5,.5,.5,.1).log)===J(bot(5,.5,.5,.1).log),"同樣操作同結果");
{const r=hz=>{const g=new X.Game(9);while(!g.over)g.step(1/hz);return [g.lost,g.next,+g.t.toFixed(6)]};check(J(r(60))===J(r(120)),"更新率不影響客人 "+J(r(60))+J(r(120)))}
// 隨機劇本
{const fx=JSON.parse(fs.readFileSync(path.join(dir,"_dev/daily-main.json"),"utf8")),h=x=>crypto.createHash("sha1").update(J(x)).digest("hex").slice(0,16);
  for(const d in fx)check(h(X.guests(X.dailySeed(d)))===fx[d],"今日客人要跟改版前一樣 "+d);check(Object.keys(fx).length===40,"40 天");
  const t1=X.freeTw(77,""),t2=X.freeTw(77,"");check(t1.id===t2.id&&J(X.guests(77,t1))===J(X.guests(77,t2)),"同種子同結果");
  const op=new Set();for(let k=1;k<=10;k++){const tw=X.freeTw(k*7919,"");op.add(tw.id+J(X.guests(k*7919,tw).slice(3,6).map(g=>g.items)))}check(op.size>=8,"開局種類 "+op.size);
  for(let k=0;k<30;k++){const l=X.freeTw(k,"").id;check(X.freeTw(k+999,l).id!==l,"不連續同一種")}
  const nTw=X.TW.filter(t=>t.id==="normal").length;check(X.TW.length>=7&&nTw===1,"至少 6 種劇本＋平常日");
  let nn=0;for(let k=0;k<400;k++)if(X.freeTw(k*31,"x").id==="normal")nn++;check(nn>60&&nn<150,"平常日約四分之一 "+nn);
  const med=a=>a.sort((x,y)=>x-y)[a.length>>1],base={};
  for(const tw of X.TW){const r=[];for(const [a,mem,slip] of [[.35,.9,0],[1,.3,.12]]){const gs=Array.from({length:20},(_,k)=>bot(k*104729+11,a,mem,slip,tw));check(gs.every(g=>g.over),"打得完 "+tw.n);check(gs.every(g=>g.score<12000),"不超過上限");r.push(med(gs.map(g=>g.score)))}
    if(tw.id==="normal")Object.assign(base,{p:r[0],n:r[1]});const rp=r[0]/base.p,rn=r[1]/base.n;console.log("  ",tw.n.padEnd(5,"　"),"高手",r[0],rp.toFixed(2),"新手",r[1],rn.toFixed(2));
    check(rp>=.75&&rp<=1.3&&rn>=.75&&rn<=1.3,"分數比例 "+tw.n+" "+rp.toFixed(2)+"/"+rn.toFixed(2));check(tw.n.length<=5&&tw.d.length<=14,"名稱說明長度 "+tw.n)}}
if(fails.length){console.error("✗ "+[...new Set(fails)].slice(0,20).join("\n✗ "));process.exit(1)}console.log("✓ 早餐店老闆娘全部通過");
