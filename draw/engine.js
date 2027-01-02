// 你畫我猜：房間狀態與規則（不碰 DOM；只有房主跑這些函式，算完把整個狀態廣播出去）
// 瀏覽器用 <script src>，測試用 require。時間一律用房主的毫秒時鐘（now 由外面傳進來）。
(function(root){
const W=(typeof module!=='undefined')?require('./words.js'):root.DrawWords;
const MAX=8,CHOOSE=15000,REVEAL=6000,TIMES=[60,80,100],ROUNDS=[1,2,3,5,8,10],DRAWER_PTS=25;

const clone=o=>JSON.parse(JSON.stringify(o));
// 題目在狀態裡編碼一下（不是加密，只是不讓題目直接出現在畫面／訊息裡）
const enc=o=>{const s=JSON.stringify(o);let r='';for(let i=0;i<s.length;i++)r+=String.fromCharCode(s.charCodeAt(i)^23);return r};
const dec=s=>{if(!s)return null;let r='';for(let i=0;i<s.length;i++)r+=String.fromCharCode(s.charCodeAt(i)^23);try{return JSON.parse(r)}catch(e){return null}};

// 比對用：去空白、標點、全形轉半形、英文小寫、臺→台
function norm(t){
  t=String(t||'').normalize('NFKC').toLowerCase().replace(/臺/g,'台');
  return t.replace(/[\s\p{P}\p{S}]/gu,'');
}
function lev(a,b){a=[...a];b=[...b];const d=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=1;j<=b.length;j++)d[0][j]=j;
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[a.length][b.length]}
// 回傳 'hit'（猜中）、'close'（差一點）、'miss'
function judge(word,text){
  const t=norm(text);if(!t||!word)return 'miss';
  const keys=[word.w,...(word.alt||[])].map(norm).filter(Boolean);
  for(const k of keys){if(t===k)return 'hit';
    // 「是珍奶嗎」這種多兩三個字的也算，但不能整串亂打
    if(t.includes(k)&&[...t].length<=[...k].length+3)return 'hit'}
  for(const k of keys){const n=[...k].length;if(n>=2&&lev(t,k)===1&&[...t].length>=2)return 'close';if(n>=4&&lev(t,k)===2)return 'close'}
  return 'miss';
}

function create(hostId,nick,opts){
  opts=opts||{};
  return {v:1,ver:1,game:0,host:hostId,opts:{time:TIMES.includes(opts.time)?opts.time:80,rounds:ROUNDS.includes(opts.rounds)?opts.rounds:1},
    phase:'lobby',players:[{id:hostId,nick:nick||'房主',score:0}],order:[],round:0,idx:-1,drawer:null,
    choices:[],word:null,used:[],guessed:{},gain:{},t0:0,until:0,turnId:0,msg:''};
}
const bump=S=>{S.ver++;return S};
const pl=(S,id)=>S.players.find(p=>p.id===id);

// 加人（滿 8 人回傳 null）。遊戲中加入的人排到畫圖順序最後面。
function join(S,id,nick){
  const p=pl(S,id);
  if(p){if(nick&&p.nick!==nick){S=clone(S);pl(S,id).nick=nick;return bump(S)}return S}
  if(S.players.length>=MAX)return null;
  S=clone(S);S.players.push({id,nick:nick||'朋友',score:0});
  if(S.phase!=='lobby'&&S.phase!=='end'&&!S.order.includes(id))S.order.push(id);
  return bump(S);
}
// 從房間移掉（自己按離開）。分數清單裡也拿掉；輪到他畫就跳過（tick 處理）。
function leave(S,id){if(!pl(S,id))return S;S=clone(S);S.players=S.players.filter(p=>p.id!==id);S.order=S.order.filter(x=>x!==id);return bump(S)}
function setOpts(S,o){S=clone(S);if(TIMES.includes(o.time))S.opts.time=o.time;if(ROUNDS.includes(o.rounds))S.opts.rounds=o.rounds;return bump(S)}

function start(S,now,rand,online){
  S=clone(S);S.game++;S.used=[];S.round=1;S.idx=-1;S.turnId=0;
  for(const p of S.players)p.score=0;
  S.order=S.players.filter(p=>!online||online.has(p.id)).map(p=>p.id);
  return next(S,now,rand,online,true);
}
// 挑 3 個題目：不同分類、這局沒出過
function pickChoices(S,rand){
  const L=W.LIST,out=[],cats=new Set();
  let pool=L.map((x,i)=>i).filter(i=>!S.used.includes(enc(L[i].w)));
  if(pool.length<3){S.used=[];pool=L.map((x,i)=>i)}
  for(let tries=0;out.length<3&&tries<200;tries++){const i=pool[Math.floor(rand()*pool.length)];const x=L[i];
    if(out.some(o=>o.w===x.w))continue;if(cats.has(x.cat)&&tries<100)continue;cats.add(x.cat);out.push({w:x.w,alt:x.alt})}
  return out.map(enc);
}
// 換下一個人畫（跳過離線、已離開的人）；全部畫完就結束
function next(S,now,rand,online,fresh){
  if(!fresh)S=clone(S);
  const isOn=id=>pl(S,id)&&(!online||online.has(id));
  const total=S.order.length*S.opts.rounds+1;
  for(let k=0;k<total;k++){
    S.idx++;if(S.idx>=S.order.length){S.idx=0;S.round++}
    if(S.round>S.opts.rounds||!S.order.length)break;
    const id=S.order[S.idx];
    if(isOn(id)){
      S.phase='choose';S.drawer=id;S.choices=pickChoices(S,rand);S.word=null;S.guessed={};S.gain={};S.turnId++;
      S.t0=now;S.until=now+CHOOSE;S.msg='';return bump(S)}
  }
  S.phase='end';S.drawer=null;S.choices=[];S.until=0;S.msg='';return bump(S);
}
function pick(S,id,i,now){
  if(S.phase!=='choose'||id!==S.drawer||!S.choices[i])return S;
  S=clone(S);S.word=S.choices[i];S.used.push(enc(dec(S.word).w));S.choices=[];S.phase='draw';S.t0=now;S.until=now+S.opts.time*1000;return bump(S);
}
// 猜中得分：50～100 分看剩多少時間（5 分一級），畫的人每有一個人猜中 +25
function score(S,now){const tot=S.opts.time*1000,left=Math.max(0,S.until-now);return 50+Math.round(10*left/tot)*5}
function guess(S,id,text,now){
  if(S.phase!=='draw'||id===S.drawer||S.guessed[id]!=null||!pl(S,id))return {S,res:'none'};
  const res=judge(dec(S.word),text);
  if(res!=='hit')return {S,res};
  S=clone(S);const pts=score(S,now);S.guessed[id]=pts;S.gain[id]=pts;pl(S,id).score+=pts;
  const d=pl(S,S.drawer);if(d){d.score+=DRAWER_PTS;S.gain[S.drawer]=(S.gain[S.drawer]||0)+DRAWER_PTS}
  return {S:bump(S),res,pts};
}
function reveal(S,now,msg){S=clone(S);S.phase='reveal';S.t0=now;S.until=now+REVEAL;S.msg=msg;S.choices=[];return bump(S)}
// 房主每半秒跑一次：到時間、大家都猜中、畫的人斷線 → 換階段。沒事回傳原本的 S。
function tick(S,now,online,rand){
  const isOn=id=>!online||online.has(id);
  if(S.phase==='choose'){
    if(!pl(S,S.drawer)||!isOn(S.drawer))return next(S,now,rand,online);
    if(now>=S.until)return pick(S,S.drawer,Math.floor(rand()*S.choices.length),now);
  }else if(S.phase==='draw'){
    if(!pl(S,S.drawer)||!isOn(S.drawer))return reveal(S,now,'畫的人斷線了');
    const gs=S.players.filter(p=>p.id!==S.drawer&&isOn(p.id));
    if(!gs.length)return reveal(S,now,'沒有人可以猜了');
    if(gs.every(p=>S.guessed[p.id]!=null))return reveal(S,now,'大家都猜中了！');
    if(now>=S.until)return reveal(S,now,'時間到');
  }else if(S.phase==='reveal'){
    if(now>=S.until)return next(S,now,rand,online);
  }
  return S;
}
// 提示：題目字數；3 字以上過一半時間露 1 個字，4 字以上剩 1/4 再露 1 個字
function hint(S,now){
  const w=dec(S.word);if(!w)return '';const ch=[...w.w];const tot=S.opts.time*1000,el=now-S.t0;
  let n=0;if(el>tot*.5&&ch.length>=3)n=1;if(el>tot*.75&&ch.length>=4)n=2;
  const order=ch.map((c,i)=>i).sort((a,b)=>((a*7+S.turnId*13)%11)-((b*7+S.turnId*13)%11));
  const show=new Set(order.slice(0,n));
  return ch.map((c,i)=>show.has(i)?c:'＿').join(' ');
}
function ranking(S){return [...S.players].sort((a,b)=>b.score-a.score)}

const api={MAX,CHOOSE,REVEAL,TIMES,ROUNDS,DRAWER_PTS,clone,enc,dec,norm,judge,create,join,leave,setOpts,start,next,pick,guess,reveal,tick,hint,score,ranking,W};
if(typeof module!=='undefined')module.exports=api;else root.Draw=api;
})(this);
