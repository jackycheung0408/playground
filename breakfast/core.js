// 早餐店老闆娘：規則（純邏輯、固定亂數種子；index.html 與 _dev/test.mjs 共用）
"use strict";
const ROUND=180,DT=1/60,SEATS=3,GRILL=4,CUPS=2,QWAIT=28,POUR=1.2,GREET=6;
const BASE={crepe:"蛋餅皮",bun:"漢堡包",toast:"吐司"};
const ING={egg:"蛋",pork:"豬排",ham:"火腿",cheese:"起司",corn:"玉米",lettuce:"生菜",mayo:"美乃滋",chili:"辣醬"};
// 要上鐵板的料：熟度門檻（秒）。蛋：生→半熟→全熟→焦；豬排：生→熟→焦
const HOT={egg:[2.5,6,10],pork:[4,11]};
const SNAME={egg:["生的","半熟","全熟","焦了"],pork:["生的","熟了","焦了"]};
const stageOf=(k,c)=>{const a=HOT[k];let s=0;while(s<a.length&&c>=a[s])s++;return s};
const burnt=(k,s)=>s===HOT[k].length;
const MENU={
  plain:{n:"原味蛋餅",b:"crepe",i:["egg"],p:30},
  ham:{n:"火腿蛋餅",b:"crepe",i:["egg","ham"],p:40},
  cheese:{n:"起司蛋餅",b:"crepe",i:["egg","cheese"],p:40},
  corn:{n:"玉米蛋餅",b:"crepe",i:["egg","corn"],p:40},
  hamtoast:{n:"火腿蛋吐司",b:"toast",i:["ham","egg","mayo"],p:40},
  cheesetoast:{n:"起司蛋吐司",b:"toast",i:["cheese","egg","mayo"],p:40},
  pork:{n:"豬排堡",b:"bun",i:["pork","lettuce","mayo"],p:55},
  porkegg:{n:"豬排蛋堡",b:"bun",i:["pork","egg","lettuce","mayo"],p:65},
};
// 客製：ok＝哪些餐點可以這樣點
const CUST={
  nomayo:{n:"不要美乃滋",ok:m=>m.i.includes("mayo")},
  nolettuce:{n:"不要生菜",ok:m=>m.i.includes("lettuce")},
  cheese:{n:"加起司",ok:m=>!m.i.includes("cheese"),p:10},
  spicy:{n:"加辣",ok:m=>m.b==="crepe"},
  well:{n:"蛋煎熟一點",ok:m=>m.i.includes("egg")},
  soft:{n:"蛋半熟",ok:m=>m.i.includes("egg")&&m.b!=="crepe"},
};
const CKEYS=Object.keys(CUST);
const DRINK=[{n:"紅茶",s:"紅",p:20},{n:"奶茶",s:"奶",p:25},{n:"豆漿",s:"豆漿",p:20}],BIG=10;
const COINS=[500,100,50,10,5,1];
// 客人長相（畫在 index.html）；call＝老闆娘怎麼叫
const FACES=[
  {call:"帥哥",s:"#f2c497",h:"#2b2b2b",t:"short",c:"#3d7cc9"},
  {call:"美女",s:"#f6d2b0",h:"#3a2a20",t:"long",c:"#e0708a"},
  {call:"帥哥",s:"#e3b07f",h:"#d4d4d4",t:"bald",c:"#6b8e4e"},
  {call:"美女",s:"#f3c9a0",h:"#7a3f2c",t:"perm",c:"#a35fc0"},
  {call:"小帥哥",s:"#f7d6b6",h:"#222",t:"cap",c:"#e0a030"},
  {call:"小美女",s:"#f7d9bb",h:"#2a2018",t:"pig",c:"#3fa39d"},
  {call:"帥哥",s:"#d69c6c",h:"#c8382e",t:"helmet",c:"#f0f0f0"},
  {call:"美女",s:"#f4cfae",h:"#8a4a2c",t:"bun",c:"#5c6b8f"},
  {call:"帥哥",s:"#f2c8a0",h:"#333",t:"glasses",c:"#4a4a4a"},
];
const REGS=[{nick:"眼鏡帥哥",who:8},{nick:"外送帥哥",who:6},{nick:"晨跑阿伯",who:2},{nick:"燙髮美女",who:3},{nick:"國中妹妹",who:5},{nick:"上班美女",who:7}];
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rng(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const dayKeyAt=ms=>new Date(ms+288e5).toISOString().slice(0,10),dailySeed=d=>hashStr("breakfast-"+d);

function needOf(it){const m=MENU[it.m],s=new Set(m.i);let egg=0;
  for(const c of it.cu){if(c==="nomayo")s.delete("mayo");if(c==="nolettuce")s.delete("lettuce");if(c==="cheese")s.add("cheese");if(c==="spicy")s.add("chili");if(c==="well")egg=2;if(c==="soft")egg=1}
  return{b:m.b,set:s,egg}}
const priceOf=it=>it.k==="d"?DRINK[it.t].p+(it.big?BIG:0):MENU[it.m].p+(it.cu.includes("cheese")?CUST.cheese.p:0);
const nameOf=it=>it.k==="d"?(it.big?"大":"中")+(it.ice?"冰":"熱")+DRINK[it.t].s:MENU[it.m].n;
const noteOf=it=>it.k==="d"?"":it.cu.map(c=>CUST[c].n).join("・");
const totalOf=c=>c.items.reduce((a,it)=>a+priceOf(it),0);
// 盤子跟這份餐差在哪（空陣列＝對了）
function foodDiff(p,it){const n=needOf(it),r=[];
  if(p.b!==n.b)return["我要的是"+MENU[it.m].n+"啦"];
  for(const k of n.set)if(!p.i.includes(k))r.push("少了"+ING[k]);
  for(const k of p.i)if(!n.set.has(k))r.push((k==="mayo"&&it.cu.includes("nomayo"))||(k==="lettuce"&&it.cu.includes("nolettuce"))?"不是說不要"+ING[k]+"嗎！":"我沒有要"+ING[k]);
  if(n.set.has("egg")&&p.i.includes("egg")){if(n.egg===2&&p.eg!==2)r.push("蛋要煎熟一點啦");if(n.egg===1&&p.eg!==1)r.push("蛋要半熟的啦")}
  return r}
function drinkDiff(u,it){const r=[];if(u.t!==it.t)r.push("我要"+DRINK[it.t].n);if(u.ice!==it.ice)r.push("我要"+(it.ice?"冰":"熱")+"的");if(u.big!==it.big)r.push("我要"+(it.big?"大":"中")+"杯");return r}
function payOf(T,q){const r=q();if(r<.2)return T;if(r<.32&&T%10===5)return Math.ceil(T/100)*100+5;if(r<.62)return T<=50&&q()<.5?50:Math.ceil(T/100)*100;if(r<.92)return 500;return 1000}

// 一整個早上的客人：到店時間、點什麼、付多少、耐心
// 自由模式的本局狀況（今日客人不用，guests(seed) 不帶 tw 時跟以前一模一樣）。gap 來客間隔、big 都點大杯、two 多點一份、grp 同餐連續來、pat 耐心、cus 客製機率、cook 煎台速度、tip 小費倍率、mul 分數倍率
const TW=[
  {id:"normal",n:"平常日",d:"跟平常一樣",w:8},
  {id:"typhoon",n:"颱風前一天",d:"客人暴增，都點大份",w:4,gap:.78,big:1,two:.3,mul:.9},
  {id:"exam",n:"考試週",d:"學生趕時間，小費多",w:4,pat:.74,tip:2.2},
  {id:"power",n:"停電了",d:"煎台變慢，客人好耐心",w:4,cook:.62,pat:1.4},
  {id:"group",n:"阿姨團購",d:"同一種餐一直來",w:4,grp:1,gap:.9},
  {id:"rain",n:"下大雨",d:"客人少，但點很多",w:4,gap:1.5,two:.55,pat:1.15},
  {id:"vlog",n:"網紅來拍",d:"客人超挑，小費也多",w:4,cus:.4,tip:1.6}];
const freeTw=(seed,last)=>drawTw(rng((seed^0x5bd1e995)>>>0),last);
const twById=id=>TW.find(t=>t.id===id)||null;
function drawTw(q,last){const L=TW.filter(t=>t.id!==last),sum=L.reduce((a,t)=>a+t.w,0);let r=q()*sum;for(const t of L)if((r-=t.w)<0)return t;return L[0]}
function guests(seed,tw){
  const q=rng(seed),pick=a=>a[q()*a.length|0],out=[],keys=Object.keys(MENU);
  const food=d=>{const m=d<.15?pick(["plain","ham","cheese","hamtoast"]):pick(keys),cu=[],opts=CKEYS.filter(c=>CUST[c].ok(MENU[m]));
    if(opts.length&&q()<.2+.45*d+(tw&&tw.cus||0))cu.push(pick(opts));
    if(q()<.25*d){const o=opts.filter(c=>!cu.includes(c)&&!(["well","soft"].includes(c)&&(cu.includes("well")||cu.includes("soft"))));if(o.length)cu.push(pick(o))}
    cu.sort((a,b)=>CKEYS.indexOf(a)-CKEYS.indexOf(b));return{k:"f",m,cu}};
  const drink=()=>{const x={k:"d",t:q()*3|0,ice:q()<.7,big:q()<.5};if(tw&&tw.big)x.big=true;return x};
  let grp=null,gn=0;
  let t=1,i=0;
  while(t<ROUND-12){
    const d=Math.min(1,t/ROUND*1.3);let items;
    if(i===0)items=[{k:"f",m:"plain",cu:[]}];
    else if(i===1)items=[{k:"d",t:1,ice:true,big:true}];
    else if(i===2)items=[{k:"f",m:"hamtoast",cu:["nomayo"]},{k:"d",t:0,ice:true,big:false}];
    else{const r=q();let nf=r<.18?0:r<.84?1:2;if(tw&&tw.two&&nf<2&&q()<tw.two)nf++;items=[];
      if(tw&&tw.grp&&nf){if(!grp||gn<=0){grp=food(d);gn=4+(q()*3|0)}gn--;if(q()<.8){items.push({...grp,cu:[...grp.cu]});nf--}}
      for(let k=0;k<nf;k++)items.push(food(d));if(!items.length||q()<.5)items.push(drink())}
    out.push({id:i,who:q()*FACES.length|0,items,at:+t.toFixed(3),d});
    const rush=t>40&&t<130;t+=(i<3?[10,8,8][i]:rush?3.8+q()*3:5.5+q()*4)*(i<3?1:tw&&tw.gap||1);i++;
  }
  // 熟客：前半段先來一次，後半段說「老樣子」再來
  const regs=[...REGS],first=[4,7,10],again=[17,21,25];
  for(let r=0;r<3;r++){const R=regs.splice(q()*regs.length|0,1)[0];
    if(out[first[r]])Object.assign(out[first[r]],{who:R.who,nick:R.nick});
    if(out[first[r]]&&out[again[r]])Object.assign(out[again[r]],{who:R.who,nick:R.nick,again:true,items:out[first[r]].items.map(it=>({...it,cu:it.cu?[...it.cu]:undefined}))})}
  for(const g of out){g.pay=payOf(totalOf(g),q);g.max=+((46+9*g.items.length-10*g.d+(g.nick?8:0))*(tw&&tw.pat||1)).toFixed(2);delete g.d}
  return out
}

class Game{
  constructor(seed,tw){this.tw=tw||null;this.line=guests(seed,this.tw);this.next=0;this.t=0;this.acc=0;this.q=[];this.seats=Array(SEATS).fill(null);this.grill=Array(GRILL).fill(null);
    this.plate={b:null,i:[],eg:0};this.cups=Array(CUPS).fill(null);this.ice=true;this.big=false;this.reg=null;
    this.rev=0;this.tips=0;this.waste=0;this.overpay=0;this.served=0;this.lost=0;this.wrong=0;this.miss=0;this.log=[];this.ev=[];this.over=false}
  emit(k,o){this.ev.push({...o,k})}
  get score(){return Math.max(0,Math.round((this.rev+this.tips-this.waste-this.overpay)*(this.tw&&this.tw.mul||1)))}
  // 鐵板
  grillAdd(k){if(this.over||!HOT[k])return false;const i=this.grill.indexOf(null);if(i<0){this.emit("no",{why:"鐵板滿了"});return false}this.grill[i]={k,c:0,s:0};this.emit("grill",{i,ing:k});return true}
  grillTake(i){const p=this.grill[i];if(this.over||!p)return false;const s=stageOf(p.k,p.c);
    if(burnt(p.k,s)){this.grill[i]=null;this.waste+=5;this.emit("burnt",{i,ing:p.k});return true}
    if(s===0){this.emit("no",{i,why:ING[p.k]+"還是生的"});return false}
    const P=this.plate;if(!P.b){this.emit("no",{i,why:"先拿餅皮、漢堡包或吐司"});return false}
    if(P.i.includes(p.k)){this.emit("no",{i,why:"盤子上已經有"+ING[p.k]+"了"});return false}
    P.i.push(p.k);if(p.k==="egg")P.eg=s;this.grill[i]=null;this.emit("take",{i,ing:p.k,s});return true}
  // 盤子
  base(b){if(this.over||!BASE[b])return false;if(this.plate.b){this.emit("no",{why:"盤子上有東西了，先送出或清掉"});return false}this.plate.b=b;this.emit("base",{b});return true}
  add(k){if(this.over||!ING[k]||HOT[k])return false;const P=this.plate;if(!P.b){this.emit("no",{why:"先拿餅皮、漢堡包或吐司"});return false}
    if(P.i.includes(k)){this.emit("no",{why:"已經有"+ING[k]+"了"});return false}P.i.push(k);this.emit("add",{ing:k});return true}
  clearPlate(){if(this.over||!this.plate.b)return false;this.waste+=10;this.plate={b:null,i:[],eg:0};this.emit("clear",{});return true}
  // 飲料
  toggle(w){if(this.over)return false;if(w==="ice")this.ice=!this.ice;else if(w==="big")this.big=!this.big;else return false;this.emit("toggle",{w});return true}
  pour(t){if(this.over||!DRINK[t])return false;const i=this.cups.indexOf(null);if(i<0){this.emit("no",{why:"杯架滿了，先送出去"});return false}this.cups[i]={t,ice:this.ice,big:this.big,f:0};this.emit("pour",{i,t});return true}
  dumpCup(i){if(this.over||!this.cups[i])return false;this.cups[i]=null;this.waste+=5;this.emit("dump",{i});return true}
  // 客人
  greet(j){const c=this.seats[j];if(this.over||!c||c.greeted)return false;c.greeted=true;c.warm=c.age<=GREET;if(c.warm)c.left=Math.min(c.max,c.left+6);this.emit("greet",{j,call:c.nick||FACES[c.who].call,warm:c.warm});return true}
  peek(j){const c=this.seats[j];if(this.over||!c||!c.again)return false;c.peek=2.5;if(!c.peeked){c.peeked=true;c.left-=c.max*.15}this.emit("peek",{j});return true}
  outstanding(c){return c.items.map((it,k)=>({it,k})).filter(x=>!c.done[x.k])}
  give(j){const c=this.seats[j];if(this.over||!c)return false;
    if(c.st==="pay")return this.openReg(j);
    const got=[];
    for(const{it,k}of this.outstanding(c)){
      if(it.k==="f"){if(this.plate.b&&!foodDiff(this.plate,it).length){c.done[k]=true;got.push(k);this.plate={b:null,i:[],eg:0}}}
      else{const ci=this.cups.findIndex(u=>u&&u.f>=1&&!drinkDiff(u,it).length);if(ci>=0){c.done[k]=true;got.push(k);this.cups[ci]=null}}}
    if(got.length){const all=c.done.every(Boolean);if(all)c.st="pay";this.emit("give",{j,got,all});return true}
    // 一樣都不對：說出哪裡不對
    const out=this.outstanding(c),foods=out.filter(x=>x.it.k==="f"),drinks=out.filter(x=>x.it.k==="d"),ready=this.cups.filter(u=>u&&u.f>=1);let why="";
    if(this.plate.b)why=foods.length?foods.map(x=>foodDiff(this.plate,x.it)).sort((a,b)=>a.length-b.length)[0][0]:"我沒有點吃的";
    else if(ready.length)why=drinks.length?drinkDiff(ready[0],drinks[0].it)[0]:"我沒有點飲料";
    if(why){c.left-=4;this.miss++;this.emit("wrong",{j,why})}else this.emit("no",{j,why:this.cups.some(u=>u&&u.f<1)?"飲料還在倒":"還沒做好喔"});
    return false}
  // 收銀
  openReg(j){const c=this.seats[j];if(this.over||!c||c.st!=="pay")return false;this.reg={j,given:0};this.emit("reg",{j});return true}
  coin(v){if(this.over||!this.reg||!COINS.includes(v)||this.reg.given+v>5000)return false;this.reg.given+=v;this.emit("coin",{v});return true}
  uncoin(){if(this.over||!this.reg)return false;this.reg.given=0;this.emit("uncoin",{});return true}
  closeReg(){if(!this.reg)return false;this.reg=null;this.emit("close",{});return true}
  payOut(){const r=this.reg;if(this.over||!r)return null;const c=this.seats[r.j];if(!c){this.reg=null;return null}
    const tot=totalOf(c),due=c.pay-tot;
    if(r.given<due){this.wrong++;c.left-=3;this.emit("short",{j:r.j,why:"少找了 $"+(due-r.given)+" 啦"});return null}
    const over=r.given-due;if(over){this.wrong++;this.overpay+=over}
    const remember=!!(c.again&&!c.peeked);let tip=0;if(c.warm)tip+=5;if(c.left/c.max>.5)tip+=10;if(remember)tip+=20;if(this.tw&&this.tw.tip)tip=Math.round(tip*this.tw.tip);
    this.rev+=tot;this.tips+=tip;this.served++;this.seats[r.j]=null;this.reg=null;this.log.push(over?1:tip>=15?3:2);
    const res={j:r.j,tot,tip,over,remember,who:c.who,nick:c.nick};this.emit("paid",res);return res}
  step(dt){this.acc+=Math.min(dt,.1);while(this.acc>=DT-1e-9&&!this.over){this.acc-=DT;this.tick()}}
  tick(){
    this.t+=DT;
    for(let i=0;i<GRILL;i++){const p=this.grill[i];if(!p)continue;p.c+=DT*(this.tw&&this.tw.cook||1);const s=stageOf(p.k,p.c);if(s!==p.s){p.s=s;this.emit("stage",{i,ing:p.k,s})}}
    for(let i=0;i<CUPS;i++){const u=this.cups[i];if(u&&u.f<1){u.f=Math.min(1,u.f+DT/POUR);if(u.f>=1)this.emit("full",{i})}}
    while(this.next<this.line.length&&this.line[this.next].at<=this.t+1e-9){this.q.push({g:this.line[this.next],w:0});this.next++}
    for(const x of this.q)x.w+=DT;
    while(this.q.length&&this.q[0].w>QWAIT){this.q.shift();this.lost++;this.log.push(0);this.emit("walk",{})}
    for(const j of[1,0,2])if(!this.seats[j]&&this.q.length){const g=this.q.shift().g;this.seats[j]={...g,done:g.items.map(()=>false),left:g.max,age:0,st:"order",greeted:false,warm:false,peek:0,peeked:false};this.emit("come",{j})}
    for(let j=0;j<SEATS;j++){const c=this.seats[j];if(!c)continue;c.age+=DT;c.left-=DT*(this.reg&&this.reg.j===j?.4:1);if(c.peek>0)c.peek-=DT;
      if(c.left<=0){this.seats[j]=null;if(this.reg&&this.reg.j===j)this.reg=null;this.lost++;this.log.push(0);this.emit("leave",{j,who:c.who})}}
    if(this.t>=ROUND-1e-6){this.over=true;this.reg=null;this.emit("over",{})}
  }
}
// 下一步該做什麼（教學提示、測試機器人都用這個）
const okStage=(k,s,want)=>k==="egg"?(want?s===want:s===1||s===2):s===1;
const canBe=(k,s,want)=>k==="egg"?s<=(want===1?1:2):s<=1;
function nextFor(g,it,j){
  if(it.k==="d"){
    if(g.cups.some(u=>u&&u.f>=1&&!drinkDiff(u,it).length))return{a:"give",v:j,say:"點客人，把飲料給他"};
    if(g.cups.some(u=>u&&u.f<1&&!drinkDiff(u,it).length))return{a:"wait",say:"飲料倒好就能送"};
    if(g.ice!==it.ice)return{a:"toggle",v:"ice",say:"先切成「"+(it.ice?"冰":"熱")+"」"};
    if(g.big!==it.big)return{a:"toggle",v:"big",say:"先切成「"+(it.big?"大杯":"中杯")+"」"};
    if(!g.cups.includes(null))return{a:"wait",say:"杯架滿了，先送出去"};
    return{a:"pour",v:it.t,say:"點「"+DRINK[it.t].n+"」"}}
  const n=needOf(it),P=g.plate;
  if(P.b){if(P.b!==n.b||P.i.some(k=>!n.set.has(k))||(P.i.includes("egg")&&n.egg&&P.eg!==n.egg))return{a:"clear",say:"盤子做錯了，點盤子的 ✕ 清掉"};
    if(!foodDiff(P,it).length)return{a:"give",v:j,say:"做好了，點客人送餐"}}
  const bi=g.grill.findIndex(p=>p&&burnt(p.k,stageOf(p.k,p.c)));if(bi>=0)return{a:"take",v:bi,say:"焦了！點一下丟掉"};
  const hot=[...n.set].filter(k=>HOT[k]&&!P.i.includes(k));
  for(const k of hot){const want=k==="egg"?n.egg:0;if(!g.grill.some(p=>p&&p.k===k&&canBe(k,stageOf(k,p.c),want)))return g.grill.includes(null)?{a:"grill",v:k,say:"點「"+ING[k]+"」放上鐵板"}:{a:"wait",say:"鐵板滿了"}}
  if(!P.b)return{a:"base",v:n.b,say:"拿「"+BASE[n.b]+"」"};
  const cold=[...n.set].find(k=>!HOT[k]&&!P.i.includes(k));if(cold)return{a:"add",v:cold,say:"加「"+ING[cold]+"」"};
  for(const k of hot){const want=k==="egg"?n.egg:0,i=g.grill.findIndex(p=>p&&p.k===k&&okStage(k,stageOf(k,p.c),want));
    if(i>=0)return{a:"take",v:i,say:"點鐵板上的"+ING[k]+"，放到盤子"};
    return{a:"wait",say:k==="egg"?(want===2?"等蛋煎到全熟…":want===1?"蛋半熟就好，盯著…":"等蛋熟…"):"等豬排煎熟…"}}
  return{a:"give",v:j,say:"點客人送餐"}}
function hint(g){
  if(g.reg)return"算算要找多少，點錢再按「找錢」";
  const s=g.seats.map((c,j)=>c&&{c,j}).filter(Boolean).sort((a,b)=>a.c.id-b.c.id);
  if(!s.length)return"等客人上門…";
  if(s.some(x=>x.c.st==="pay"))return"點客人結帳";
  const x=s[0];if(!x.c.greeted)return"點客人打招呼：帥哥美女早！";
  return nextFor(g,g.outstanding(x.c)[0].it,x.j).say}
const RANKS=[[0,"手忙腳亂"],[400,"暑假工讀生"],[800,"早班幫手"],[1300,"巷口名店"],[1800,"早餐店老闆娘"]];
const rankOf=s=>RANKS.filter(r=>s>=r[0]).pop()[1];
const clockOf=t=>{const m=360+Math.min(ROUND,Math.max(0,t))/ROUND*240|0;return String(m/60|0).padStart(2,"0")+":"+String(m%60).padStart(2,"0")};
