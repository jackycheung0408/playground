/* 今日便當：出題、計分、分享文字（瀏覽器和測試共用，改這裡要跑 node bento/_dev/test.mjs） */
(function(root){
'use strict';
const FOODS=[
  {n:'玉子燒',e:'🍳',c:'#ffd84d'},{n:'花椰菜',e:'🥦',c:'#7cc46a'},{n:'炸蝦',e:'🍤',c:'#f3a14a'},
  {n:'飯糰',e:'🍙',c:'#efe9d8'},{n:'紅蘿蔔',e:'🥕',c:'#ff8a4c'},{n:'小番茄',e:'🍅',c:'#ff6b63'},
  {n:'玉米',e:'🌽',c:'#ffe27a'},{n:'香菇',e:'🍄',c:'#c49a7a'},{n:'鮭魚',e:'🐟',c:'#ffa08c'},
  {n:'茄子',e:'🍆',c:'#a585d6'},{n:'炸雞',e:'🍗',c:'#d99a52'},{n:'香腸',e:'🌭',c:'#e57a62'},
  {n:'魚板',e:'🍥',c:'#ffd0dc'}];
// 每日難度：星期一最簡單，星期日最難（key = 星期幾，0 是星期日）
const LEVELS={
  1:{d:1,w:5,h:4,obs:1,min:3,max:4},
  2:{d:2,w:5,h:5,obs:1,min:3,max:4},
  3:{d:3,w:6,h:5,obs:2,min:3,max:5},
  4:{d:4,w:6,h:5,obs:2,min:4,max:5},
  5:{d:5,w:6,h:6,obs:2,min:3,max:5},
  6:{d:6,w:7,h:5,obs:2,min:4,max:5},
  0:{d:7,w:7,h:6,obs:3,min:4,max:5}};
const PRACTICE={easy:LEVELS[1],normal:LEVELS[3],hard:LEVELS[0]};
const WD=['日','一','二','三','四','五','六'];
const EPOCH='2026-12-09',URL='https://jackycheung0408.github.io/playground/bento/';

function hashStr(t){let h=2166136261;for(const ch of t){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// 台灣時間（UTC+8）午夜換題
const twNow=(ms)=>new Date((ms==null?Date.now():ms)+8*3600e3);
const dayKey=(ms)=>twNow(ms).toISOString().slice(0,10);
const weekday=key=>new Date(key+'T00:00:00Z').getUTCDay();
const dayNo=key=>Math.round((Date.parse(key)-Date.parse(EPOCH))/864e5)+1;
const levelOf=key=>LEVELS[weekday(key)];
const dailySeed=key=>hashStr('bento-'+key);

// 形狀：[[x,y],...]，順序固定（旋轉後第 k 格還是同一格）
function norm(c){const mx=Math.min(...c.map(p=>p[0])),my=Math.min(...c.map(p=>p[1]));return c.map(([x,y])=>[x-mx,y-my])}
function rot(c,n){n=((n||0)%4+4)%4;for(let i=0;i<n;i++){const h=Math.max(...c.map(p=>p[1]));c=norm(c.map(([x,y])=>[h-y,x]))}return c}
const shapeKey=c=>norm(c).map(p=>p.join(',')).sort().join(';');
const dims=c=>[Math.max(...c.map(p=>p[0]))+1,Math.max(...c.map(p=>p[1]))+1];

// 出題：先放梅子，再從「最難填的空格」開始長出一塊塊菜，保證有解
function generate(seed,lv){
  const rng=mulberry(seed),{w,h}=lv,N=w*h,pick=a=>a[Math.floor(rng()*a.length)];
  const nb=i=>{const x=i%w,y=(i/w)|0,r=[];if(x>0)r.push(i-1);if(x<w-1)r.push(i+1);if(y>0)r.push(i-w);if(y<h-1)r.push(i+w);return r};
  for(let t=0;t<3000;t++){
    const min=t>=2000?2:lv.min,max=lv.max,g=new Array(N).fill(-1),obs=[];
    while(obs.length<lv.obs){const i=Math.floor(rng()*N);if(g[i]===-1){g[i]=-2;obs.push(i)}}
    const free=i=>nb(i).filter(j=>g[j]===-1).length,tight=a=>{let b=9,cc=[];for(const k of a){const f=free(k);if(f<b){b=f;cc=[k]}else if(f===b)cc.push(k)}return pick(cc)};
    const pieces=[];let ok=true;
    for(;;){
      const empty=[];for(let i=0;i<N;i++)if(g[i]===-1)empty.push(i);
      if(!empty.length)break;
      const id=pieces.length,start=tight(empty),cells=[start],target=min+Math.floor(rng()*(max-min+1));g[start]=id;
      while(cells.length<target){
        const fr=[...new Set(cells.flatMap(nb))].filter(j=>g[j]===-1);if(!fr.length)break;
        const j=rng()<.6?tight(fr):pick(fr);g[j]=id;cells.push(j)}
      if(cells.length<min){ok=false;break}
      pieces.push(cells)}
    if(!ok||pieces.length>FOODS.length)continue;
    // 太多一模一樣的形狀很無聊：同形狀最多 2 塊
    const cnt={};if(pieces.some(cs=>{const k=shapeKey(cs.map(c=>[c%w,(c/w)|0]));return (cnt[k]=(cnt[k]||0)+1)>2})&&t<2000)continue;
    const foods=FOODS.map((_,i)=>i);for(let i=foods.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[foods[i],foods[j]]=[foods[j],foods[i]]}
    return {w,h,obs,pieces:pieces.map((cs,i)=>{const pts=cs.map(c=>[c%w,(c/w)|0]);
      return {food:foods[i],base:norm(pts),sol:{x:Math.min(...pts.map(p=>p[0])),y:Math.min(...pts.map(p=>p[1]))},rot0:Math.floor(rng()*4)}})};
  }
  throw new Error('出題失敗');
}

// 計分：完成 1000＋速度獎勵（最多 2000，每秒 −10）−提示 300，最少 100。改這裡要一起改 SQL 的 bento_sane
function scoreOf(sec,hints){return Math.max(100,1000+Math.max(0,2000-sec*10)-hints*300)}
const fmtSec=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
function shareText(r){
  const lv=levelOf(r.key),[,m,d]=r.key.split('-').map(Number);
  return `🍱 今日便當 #${dayNo(r.key)} · ${m}/${d}（${WD[weekday(r.key)]}）難度 ${lv.d}/7\n⏱ ${fmtSec(r.sec)}　💡 ${r.hints}　🏅 ${r.score.toLocaleString('en-US')} 分\n${r.order.join('')}\n${URL}`;
}

const api={FOODS,LEVELS,PRACTICE,WD,EPOCH,URL,hashStr,mulberry,twNow,dayKey,weekday,dayNo,levelOf,dailySeed,norm,rot,shapeKey,dims,generate,scoreOf,fmtSec,shareText};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Bento=api;
})(typeof self!=='undefined'?self:this);
