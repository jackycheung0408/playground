// 撞球間：物理、8 號球規則、電腦對手。不碰 DOM，瀏覽器用 <script src>、測試用 require。
(function(root){
"use strict";
// ---- 球桌（單位：桌面長 100）----
const L=100,W=50,R=1.3,CORNER=3.9,SIDE=2.5,HEAD=L/4,FOOT={x:L*.75,y:W/2};
const POCKETS=[{x:0,y:0,r:2.75},{x:L/2,y:-1.05,r:2.05},{x:L,y:0,r:2.75},{x:0,y:W,r:2.75},{x:L/2,y:W+1.05,r:2.05},{x:L,y:W,r:2.75}];
// 庫邊（球心不能越過的線段，兩端是圓角）
const RAILS=[[CORNER,0,L/2-SIDE,0],[L/2+SIDE,0,L-CORNER,0],[CORNER,W,L/2-SIDE,W],[L/2+SIDE,W,L-CORNER,W],[0,CORNER,0,W-CORNER],[L,CORNER,L,W-CORNER]];
const VMAX=220,FRIC_A=13,FRIC_K=.22,E_BALL=.96,E_RAIL=.8;
const TYPE=n=>n===0?'cue':n===8?'eight':n<8?'solid':'stripe';

// ---- 亂數 ----
function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296}}

// ---- 擺球 ----
function rack(seed){
  const r=rng(seed),solids=[1,2,3,4,5,6,7],stripes=[9,10,11,12,13,14,15];
  const sh=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  sh(solids);sh(stripes);
  // 15 個位置（第 0 排 1 顆 … 第 4 排 5 顆），8 號放中間（index 4），兩個後角一實一花
  const order=new Array(15);order[4]=8;
  const cs=r()<.5;order[10]=cs?solids.pop():stripes.pop();order[14]=cs?stripes.pop():solids.pop();
  const rest=sh([...solids,...stripes]);for(let i=0;i<15;i++)if(order[i]==null)order[i]=rest.pop();
  const balls=[{n:0,x:HEAD-6,y:W/2,in:false}];let k=0;
  const dx=Math.sqrt(3)*R+.02,dy=R*2+.02;
  for(let row=0;row<5;row++)for(let j=0;j<=row;j++){balls.push({n:order[k++],x:FOOT.x+row*dx,y:FOOT.y+(j-row/2)*dy,in:false})}
  balls.sort((a,b)=>a.n-b.n);return balls}

function newGame(seed,breaker){return{balls:rack(seed),turn:breaker||0,groups:[null,null],open:true,breakShot:true,inHand:true,kitchen:true,winner:null,reason:'',shots:0,msg:'開球！手持母球，放在開球線（虛線）後面',ver:0,seed}}
const clone=s=>JSON.parse(JSON.stringify(s));

// ---- 物理 ----
// 只要 x,y,vx,vy,in 與 n；opt.rec>0 時每 1/rec 秒記一次位置（動畫用）
function simulate(balls,opt){
  opt=opt||{};const rec=opt.rec||0,ev={first:null,pocketed:[],rails:0,cueRails:0,hits:[],time:0,frames:[]};
  const bs=balls.map(b=>({n:b.n,x:b.x,y:b.y,vx:b.vx||0,vy:b.vy||0,in:b.in}));
  let t=0,nextRec=0;const recDt=rec?1/rec:0;
  const snap=()=>{const f=new Array(bs.length*2);for(let i=0;i<bs.length;i++){f[i*2]=bs[i].in?NaN:bs[i].x;f[i*2+1]=bs[i].y}ev.frames.push(f)};
  if(rec)snap();
  for(let guard=0;guard<40000;guard++){
    let vm=0,moving=false;for(const b of bs)if(!b.in){const s=b.vx*b.vx+b.vy*b.vy;if(s>0){moving=true;if(s>vm)vm=s}}
    if(!moving)break;vm=Math.sqrt(vm);
    const dt=Math.min(1/120,(R*.35)/Math.max(vm,1e-6));
    // 移動＋摩擦
    for(const b of bs){if(b.in)continue;const s=Math.sqrt(b.vx*b.vx+b.vy*b.vy);if(s===0)continue;
      b.x+=b.vx*dt;b.y+=b.vy*dt;let ns=s-(FRIC_A+FRIC_K*s)*dt;if(ns<.6)ns=0;b.vx*=ns/s;b.vy*=ns/s}
    // 球碰球（多跑幾輪，讓一整排的力量傳得過去）
    for(let it=0,any=true;any&&it<8;it++){any=false;
    for(let i=0;i<bs.length;i++){const a=bs[i];if(a.in)continue;for(let j=i+1;j<bs.length;j++){const b=bs[j];if(b.in)continue;
      const dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy;if(d2>=4*R*R||d2===0)continue;
      const d=Math.sqrt(d2),nx=dx/d,ny=dy/d,ov=2*R-d;a.x-=nx*ov/2;a.y-=ny*ov/2;b.x+=nx*ov/2;b.y+=ny*ov/2;
      const rv=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(rv<0){any=true;const jv=-(1+E_BALL)*rv/2;a.vx-=jv*nx;a.vy-=jv*ny;b.vx+=jv*nx;b.vy+=jv*ny;
        if(rv<-.3)ev.hits.push({t,s:-rv,k:'b'});
        if(ev.first===null&&(a.n===0||b.n===0))ev.first=a.n===0?b.n:a.n}}}}
    // 球碰庫
    for(const b of bs){if(b.in)continue;
      for(const s of RAILS){const ex=s[2]-s[0],ey=s[3]-s[1],len2=ex*ex+ey*ey;let u=((b.x-s[0])*ex+(b.y-s[1])*ey)/len2;u=u<0?0:u>1?1:u;
        const px=s[0]+ex*u,py=s[1]+ey*u,dx=b.x-px,dy=b.y-py,d2=dx*dx+dy*dy;if(d2>=R*R)continue;
        let d=Math.sqrt(d2),nx,ny;if(d<1e-9){nx=-ey;ny=ex;const l=Math.sqrt(nx*nx+ny*ny);nx/=l;ny/=l;if((b.x-px)*nx+(b.y-py)*ny<0){nx=-nx;ny=-ny}d=0}else{nx=dx/d;ny=dy/d}
        // 一律推回桌內那側
        if(u>0&&u<1){const cx=L/2-px,cy=W/2-py;if(nx*cx+ny*cy<0){nx=-nx;ny=-ny;d=-d}}
        b.x+=nx*(R-d);b.y+=ny*(R-d);const vn=b.vx*nx+b.vy*ny;
        if(vn<0){b.vx-=(1+E_RAIL)*vn*nx;b.vy-=(1+E_RAIL)*vn*ny;const tx=-ny,ty=nx,vt=b.vx*tx+b.vy*ty;b.vx-=vt*.05*tx;b.vy-=vt*.05*ty;
          ev.rails++;if(b.n===0&&ev.first===null)ev.cueRails++;if(-vn>.3)ev.hits.push({t,s:-vn,k:'r'})}}
      // 進袋：靠近袋口，或從缺口滑進袋口（球心超出庫邊能到的範圍）
      let pk=-1;for(let p=0;p<6;p++){const P=POCKETS[p],dx=b.x-P.x,dy=b.y-P.y;if(dx*dx+dy*dy<P.r*P.r){pk=p;break}}
      if(pk<0&&(b.x<R-.25||b.x>L-R+.25||b.y<R-.25||b.y>W-R+.25)){let bd=1e9;for(let p=0;p<6;p++){const P=POCKETS[p],d=(b.x-P.x)**2+(b.y-P.y)**2;if(d<bd){bd=d;pk=p}}}
      if(pk>=0){b.in=true;b.vx=b.vy=0;b.x=POCKETS[pk].x;b.y=POCKETS[pk].y;ev.pocketed.push({n:b.n,p:pk,t});ev.hits.push({t,s:5,k:'p'})}}
    t+=dt;if(rec&&t>=nextRec){snap();nextRec+=recDt}}
  if(rec)snap();ev.time=t;
  for(const b of bs){b.vx=b.vy=0}
  ev.balls=bs;return ev}

// ---- 規則（簡化 8 號球）----
const group=(s,p)=>s.groups[p];
function remaining(s,g){return s.balls.filter(b=>!b.in&&TYPE(b.n)===g).length}
// 這一桿應該先打到什麼
function targetOf(s,p){if(s.open)return 'open';const g=group(s,p);return remaining(s,g)===0?'eight':g}
function legalFirst(s,p,n){const t=targetOf(s,p);if(n==null)return false;if(t==='open')return n!==8||s.breakShot;return TYPE(n)===t}
function freeSpot(balls,x,y){
  for(let k=0;k<200;k++){const tx=x+k*.5*R;if(tx>L-R)break;if(balls.every(b=>b.in||b.n===8||(b.x-tx)**2+(b.y-y)**2>=4*R*R))return{x:tx,y}}
  for(let k=0;k<200;k++){const tx=x-k*.5*R;if(balls.every(b=>b.in||b.n===8||(b.x-tx)**2+(b.y-y)**2>=4*R*R))return{x:tx,y}}
  return{x,y}}
// shot:{angle,power(0..1),cue:{x,y}?}；回傳 {state, ev}
function shoot(s0,shot,opt){
  const s=clone(s0),p=s.turn,o=1-p;
  if(s.winner!=null)throw new Error('game over');
  const cue=s.balls[0];
  if(shot.cue&&s.inHand){if(!canPlace(s,shot.cue.x,shot.cue.y))throw new Error('bad cue place');cue.x=shot.cue.x;cue.y=shot.cue.y;cue.in=false}
  const v=Math.max(0,Math.min(1,shot.power))*VMAX;cue.vx=Math.cos(shot.angle)*v;cue.vy=Math.sin(shot.angle)*v;
  const before=targetOf(s,p),wasBreak=s.breakShot;
  const ev=simulate(s.balls,opt);
  s.balls=ev.balls.map(b=>({n:b.n,x:+b.x.toFixed(4),y:+b.y.toFixed(4),in:b.in}));
  s.shots++;s.ver++;
  const pots=ev.pocketed.map(q=>q.n),scratch=pots.includes(0),eightIn=pots.includes(8);
  let foul='';
  if(ev.first===null)foul='母球沒碰到任何球';
  else if(!legalFirst(s0,p,ev.first))foul=before==='open'?'不能先打 8 號':before==='eight'?'要先打 8 號':`要先打${before==='solid'?'實心':'花色'}球`;
  if(scratch)foul=foul?foul+'、母球進袋':'母球進袋';
  const name=i=>opt&&opt.names?opt.names[i]:(i?'玩家 2':'玩家 1');
  s.inHand=false;s.kitchen=false;
  // 8 號
  if(eightIn){
    if(wasBreak){const sp=freeSpot(s.balls,FOOT.x,FOOT.y);const e=s.balls[8];e.in=false;e.x=sp.x;e.y=sp.y}
    else{const ok=before==='eight'&&!foul;s.winner=ok?p:o;s.reason=ok?`${name(p)} 打進 8 號！`:(before!=='eight'?`${name(p)} 太早打進 8 號`:`${name(p)} 打 8 號時犯規（${foul}）`);
      s.msg=s.reason;s.breakShot=false;return{state:s,ev,foul,pots}}}
  if(scratch){s.balls[0].in=true}
  // 決定花色：開球之後、沒犯規、第一顆進的球
  let keep=false;
  const mine=pots.filter(n=>n!==0&&n!==8);
  if(!wasBreak&&s.open&&!foul&&mine.length){const g=TYPE(mine[0]);s.groups[p]=g;s.groups[o]=g==='solid'?'stripe':'solid';s.open=false}
  if(foul)keep=false;
  else if(wasBreak)keep=mine.length>0;
  else if(s.open)keep=false;
  else keep=mine.some(n=>TYPE(n)===s.groups[p]);
  s.breakShot=false;
  const gName=g=>g==='solid'?'實心球（1–7）':'花色球（9–15）';
  if(foul){s.turn=o;s.inHand=true;s.msg=`犯規：${foul}。${name(o)} 手持母球，可放任何位置`}
  else if(keep){s.msg=(s0.open&&!s.open?`${name(p)} 打${gName(s.groups[p])}。`:'')+`進了！${name(p)} 繼續`}
  else{s.turn=o;s.msg=(wasBreak&&eightIn?'8 號開球進袋，放回置球點。':'')+(pots.length&&!s.open&&s0.open?'':'')+(mine.length?'沒進自己的球，':'')+`輪到 ${name(o)}`}
  if(s.balls[0].in){s.balls[0].in=false;s.balls[0].x=HEAD-6;s.balls[0].y=W/2;s.inHand=true}
  return{state:s,ev,foul,pots}}

function canPlace(s,x,y){
  if(x<R||x>L-R||y<R||y>W-R)return false;if(s.kitchen&&x>HEAD)return false;
  return s.balls.every(b=>b.n===0||b.in||(b.x-x)**2+(b.y-y)**2>=4*R*R*1.0001)}

// ---- 瞄準預測（輔助線）----
// 回傳母球路徑終點、碰到的球、目標球的去向
function predict(balls,cx,cy,ang){
  const dx=Math.cos(ang),dy=Math.sin(ang);let best=1e9,hit=null;
  for(const b of balls){if(b.n===0||b.in)continue;const ox=b.x-cx,oy=b.y-cy,proj=ox*dx+oy*dy;if(proj<=0)continue;
    const perp2=ox*ox+oy*oy-proj*proj,r2=4*R*R;if(perp2>=r2)continue;const t=proj-Math.sqrt(r2-perp2);if(t<best){best=t;hit=b}}
  // 撞庫
  let tr=1e9;if(dx>0)tr=Math.min(tr,(L-R-cx)/dx);if(dx<0)tr=Math.min(tr,(R-cx)/dx);if(dy>0)tr=Math.min(tr,(W-R-cy)/dy);if(dy<0)tr=Math.min(tr,(R-cy)/dy);
  if(!hit||tr<best)return{x:cx+dx*tr,y:cy+dy*tr,hit:null};
  const gx=cx+dx*best,gy=cy+dy*best,nx=hit.x-gx,ny=hit.y-gy,nl=Math.sqrt(nx*nx+ny*ny);
  const ux=nx/nl,uy=ny/nl,dot=dx*ux+dy*uy;
  return{x:gx,y:gy,hit:hit.n,tx:ux,ty:uy,cut:dot,cvx:dx-dot*ux,cvy:dy-dot*uy}}

// ---- 電腦 ----
const AI=[null,
  {name:'阿伯',noise:3.2,sims:0,pos:false,think:900},
  {name:'學生',noise:1.8,sims:6,pos:false,think:900},
  {name:'熟客',noise:1.0,sims:14,pos:false,think:1000},
  {name:'老闆',noise:.45,sims:28,pos:true,think:1100},
  {name:'職業',noise:.12,sims:48,pos:true,think:1200}];
const LV_NAMES=['','入門','普通','熟手','高手','職業'];
// 從 (ax,ay) 到 (bx,by) 的路線上有沒有其他球擋（寬度 2R）
function clear(balls,ax,ay,bx,by,skip){const ex=bx-ax,ey=by-ay,l2=ex*ex+ey*ey;if(l2<1e-9)return true;
  for(const b of balls){if(b.in||skip.includes(b.n))continue;let u=((b.x-ax)*ex+(b.y-ay)*ey)/l2;if(u<0||u>1)continue;const px=ax+ex*u-b.x,py=ay+ey*u-b.y;if(px*px+py*py<4*R*R*.98)return false}return true}
const aimPt=P=>P.y<0?{x:P.x,y:P.y+.4}:P.y>W?{x:P.x,y:P.y-.4}:{x:P.x+(P.x<1?1.1:-1.1),y:P.y+(P.y<1?1.1:-1.1)};
// 所有直接進袋的候選（只看幾何）
function candidates(s,cx,cy,p){
  const t=targetOf(s,p),out=[];
  for(const b of s.balls){if(b.in||b.n===0)continue;
    const ok=t==='open'?b.n!==8:t==='eight'?b.n===8:TYPE(b.n)===t;if(!ok)continue;
    for(let k=0;k<6;k++){const P=aimPt(POCKETS[k]);let px=P.x-b.x,py=P.y-b.y;const pd=Math.sqrt(px*px+py*py);px/=pd;py/=pd;
      // 側袋角度太斜進不去
      if(k===1||k===4){if(Math.abs(py)<.45)continue}
      const gx=b.x-px*2*R,gy=b.y-py*2*R;let ax=gx-cx,ay=gy-cy;const ad=Math.sqrt(ax*ax+ay*ay);if(ad<.01)continue;ax/=ad;ay/=ad;
      const cut=ax*px+ay*py;if(cut<.2)continue;
      if(!clear(s.balls,cx,cy,gx,gy,[0,b.n]))continue;if(!clear(s.balls,b.x,b.y,P.x,P.y,[0,b.n]))continue;
      const score=cut*cut*cut*(60/(60+ad+pd*1.4));
      // 需要的力：讓目標球滾到袋口外一點
      const need=Math.min(1,.18+(pd+ad*.6)/(cut*95));
      out.push({ball:b.n,pocket:k,angle:Math.atan2(ay,ax),power:need,score,cut,ad,pd})}}
  return out.sort((a,b)=>b.score-a.score)}
// 局面好不好（給「下一桿」用）
function evalState(s,p){if(s.winner!=null)return s.winner===p?1e6:-1e6;
  const cue=s.balls[0];if(s.turn!==p)return -500-candidates(s,cue.x,cue.y,1-p).slice(0,1).reduce((a,c)=>a+c.score*200,0);
  const c=candidates(s,cue.x,cue.y,p);return 300+(c[0]?c[0].score*400:0)+(c[1]?c[1].score*80:0)}
function ownLeft(s,p){const g=s.groups[p];return g?remaining(s,g):7}
// 決定一桿：回傳 {angle,power,cue?}
function aiPlan(s,level,seed){
  const C=AI[level]||AI[3],r=rng(seed||(s.ver*7919+level*104729+13)),p=s.turn;
  let cue=null;
  if(s.inHand){cue=placeCue(s,p,r,C)}
  const cx=cue?cue.x:s.balls[0].x,cy=cue?cue.y:s.balls[0].y;
  if(s.breakShot)return{angle:Math.atan2(FOOT.y-cy+(r()-.5)*.6,FOOT.x-cx),power:.92+r()*.08,cue};
  let cands=candidates(s,cx,cy,p);
  let plan=null;
  if(C.sims&&cands.length){
    let best=-1e9;const s2=clone(s);if(cue){s2.balls[0].x=cue.x;s2.balls[0].y=cue.y;s2.balls[0].in=false}
    const tries=[];for(const c of cands.slice(0,Math.max(2,Math.ceil(C.sims/4))))for(const m of C.pos?[.75,1,1.3,1.7]:[1,1.3])tries.push({angle:c.angle,power:Math.min(1,c.power*m)});
    for(const t of tries.slice(0,C.sims)){
      // 兩次帶雜訊的試打，看平均
      let sum=0;for(let k=0;k<2;k++){const a=t.angle+(k?1:-1)*C.noise*.4*Math.PI/180;const res=shoot(s2,{angle:a,power:t.power,cue:cue||undefined});
        sum+=C.pos?evalState(res.state,p):(res.state.winner===p?1e6:res.state.winner!=null?-1e6:res.state.turn===p?500:res.foul?-300:0)}
      if(sum>best){best=sum;plan=t}}}
  if(!plan&&cands.length)plan={angle:cands[0].angle,power:cands[0].power};
  if(!plan){ // 沒有直接進的：找一顆能碰到的合法球，打厚一點
    const t=targetOf(s,p);let bb=null,bd=1e9;
    for(const b of s.balls){if(b.in||b.n===0)continue;const ok=t==='open'?b.n!==8:t==='eight'?b.n===8:TYPE(b.n)===t;if(!ok)continue;
      const d=Math.hypot(b.x-cx,b.y-cy);if(clear(s.balls,cx,cy,b.x,b.y,[0,b.n])&&d<bd){bd=d;bb=b}}
    if(bb)plan={angle:Math.atan2(bb.y-cy,bb.x-cx)+(r()-.5)*.05,power:.45+r()*.2};
    else{ // 全被擋：試著翻庫（隨機幾個角度挑能先碰到合法球的）
      let found=null;const s2=clone(s);if(cue){s2.balls[0].x=cue.x;s2.balls[0].y=cue.y}
      for(let k=0;k<40&&!found;k++){const a=r()*Math.PI*2,res=shoot(s2,{angle:a,power:.55,cue:cue||undefined});if(!res.foul)found={angle:a,power:.55}}
      plan=found||{angle:r()*Math.PI*2,power:.5}}}
  const n=(r()+r()+r()-1.5)*C.noise*Math.PI/180;
  return{angle:plan.angle+n,power:Math.max(.08,Math.min(1,plan.power*(1+(r()-.5)*C.noise*.04))),cue}}
function placeCue(s,p,r,C){
  let best=null,bs=-1e9;
  for(let k=0;k<(s.kitchen?40:90);k++){
    const x=s.kitchen?R+r()*(HEAD-2*R):R+r()*(L-2*R),y=R+r()*(W-2*R);if(!canPlace(s,x,y))continue;
    if(s.breakShot){return{x:HEAD-2-r()*8,y:W/2+(r()-.5)*16}}
    const c=candidates(s,x,y,p),sc=c[0]?c[0].score+(c[1]?c[1].score*.2:0):-1;if(sc>bs){bs=sc;best={x,y}}}
  if(!best){for(let k=0;k<500;k++){const x=R+r()*(HEAD-2*R),y=R+r()*(W-2*R);if(canPlace(s,x,y))return{x,y}}}
  return best}

const api={L,W,R,HEAD,FOOT,POCKETS,RAILS,VMAX,TYPE,AI,LV_NAMES,rng,rack,newGame,simulate,shoot,canPlace,predict,targetOf,remaining,ownLeft,aiPlan,candidates,clone};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Pool=api;
})(this);
