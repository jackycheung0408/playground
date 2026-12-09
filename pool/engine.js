// 撞球間：物理、8 號球規則、電腦對手。不碰 DOM，瀏覽器用 <script src>、測試用 require。
(function(root){
"use strict";
// ---- 球桌（單位：桌面長 100）----
const L=100,W=50,R=1.3,CORNER=3.9,SIDE=2.5,HEAD=L/4,FOOT={x:L*.75,y:W/2};
const POCKETS=[{x:0,y:0,r:2.75},{x:L/2,y:-1.05,r:2.05},{x:L,y:0,r:2.75},{x:0,y:W,r:2.75},{x:L/2,y:W+1.05,r:2.05},{x:L,y:W,r:2.75}];
// 庫邊（球心不能越過的線段，兩端是圓角）
const RAILS=[[CORNER,0,L/2-SIDE,0],[L/2+SIDE,0,L-CORNER,0],[CORNER,W,L/2-SIDE,W],[L/2+SIDE,W,L-CORNER,W],[0,CORNER,0,W-CORNER],[L,CORNER,L,W-CORNER]];
const VMAX=340,E_BALL=.95,E_RAIL=.8,SIDE_SIGN=1;
const TYPE=n=>n===0?'cue':n===8?'eight':n<8?'solid':'stripe';

// ---- 亂數 ----
function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296}}

// ---- 玩法 ----
const MODES={'8':{name:'8 號球',balls:15},'9':{name:'9 號球',balls:9},'uk':{name:'英式撞球',balls:15},'141':{name:'14-1 連續撞',balls:15,goal:50}};
// ---- 擺球 ----
const DXR=Math.sqrt(3)*R+.02,DYR=R*2+.02;
// 三角框的 15 個位置（第 0 排 1 顆 … 第 4 排 5 顆），第 0 個是置球點
const TRI=[];for(let row=0;row<5;row++)for(let j=0;j<=row;j++)TRI.push({x:FOOT.x+row*DXR,y:FOOT.y+(j-row/2)*DYR});
const DIA=[];for(const [row,c] of [[0,1],[1,2],[2,3],[3,2],[4,1]].map(a=>a))for(let j=0;j<c;j++)DIA.push({x:FOOT.x+row*DXR,y:FOOT.y+(j-(c-1)/2)*DYR});
function shuffler(r){return a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}}
function rack(seed,mode){
  const r=rng(seed),sh=shuffler(r),balls=[{n:0,x:HEAD-6,y:W/2,in:false}];
  if(mode==='9'){ // 菱形：1 號在最前、9 號在正中間
    const rest=sh([2,3,4,5,6,7,8]),order=[1,rest[0],rest[1],rest[2],9,rest[3],rest[4],rest[5],rest[6]];
    order.forEach((n,i)=>balls.push({n,x:DIA[i].x,y:DIA[i].y,in:false}))}
  else{ // 8 號（黑球）放中間，兩個後角一邊一種
    const solids=sh([1,2,3,4,5,6,7]),stripes=sh([9,10,11,12,13,14,15]);
    const order=new Array(15);order[4]=8;
    const cs=r()<.5;order[10]=cs?solids.pop():stripes.pop();order[14]=cs?stripes.pop():solids.pop();
    const rest=sh([...solids,...stripes]);for(let i=0;i<15;i++)if(order[i]==null)order[i]=rest.pop();
    order.forEach((n,i)=>balls.push({n,x:TRI[i].x,y:TRI[i].y,in:false}))}
  balls.sort((a,b)=>a.n-b.n);return balls}

function newGame(seed,breaker,mode){mode=MODES[mode]?mode:'8';
  return{mode,balls:rack(seed,mode),turn:breaker||0,groups:[null,null],open:true,breakShot:true,inHand:true,kitchen:true,free:false,score:[0,0],fouls:[0,0],goal:MODES[mode].goal||0,
    winner:null,reason:'',shots:0,msg:'開球！手持母球，放在開球線（虛線）後面',ver:0,seed}}
const clone=s=>JSON.parse(JSON.stringify(s));

// ---- 物理 ----
// 每顆球有速度 v 與角速度 w（3 軸）。桌布接觸點在 -z。
// 滑動時桌布摩擦同時減速並帶出旋轉，直到「滾動不滑」；滾動時只剩很小的滾動阻力。
// 球碰球：等質量、恢復係數 0.95，只交換法向速度（旋轉留在原球上 → 定桿、跟桿、拉桿自然出現）。
// 碰庫：法向反彈損失＋庫邊摩擦，側旋（左右塞）會改變反彈角度。
// 只要 x,y,vx,vy,in 與 n（可選 wx,wy,wz）；opt.rec>0 時每 1/rec 秒記一次位置與轉動（動畫用）
const G_=386,MU_S=.2,MU_R=.012,DRAG=.22,MU_SP=.044,MU_RAIL=.14;
const qmul=(a,b)=>[a[0]*b[0]-a[1]*b[1]-a[2]*b[2]-a[3]*b[3],a[0]*b[1]+a[1]*b[0]+a[2]*b[3]-a[3]*b[2],a[0]*b[2]-a[1]*b[3]+a[2]*b[0]+a[3]*b[1],a[0]*b[3]+a[1]*b[2]-a[2]*b[1]+a[3]*b[0]];
function simulate(balls,opt){
  opt=opt||{};const rec=opt.rec||0,ev={first:null,pocketed:[],rails:0,cueRails:0,hits:[],time:0,frames:[],rots:[]};
  const bs=balls.map(b=>({n:b.n,x:b.x,y:b.y,vx:b.vx||0,vy:b.vy||0,wx:b.wx||0,wy:b.wy||0,wz:b.wz||0,in:b.in,q:[1,0,0,0]}));
  let t=0,nextRec=0;const recDt=rec?1/rec:0;
  const snap=()=>{const f=new Array(bs.length*2),r=new Array(bs.length*4);for(let i=0;i<bs.length;i++){const b=bs[i];f[i*2]=b.in?NaN:b.x;f[i*2+1]=b.y;r[i*4]=b.q[0];r[i*4+1]=b.q[1];r[i*4+2]=b.q[2];r[i*4+3]=b.q[3]}ev.frames.push(f);ev.rots.push(r)};
  if(rec)snap();
  const slideA=MU_S*G_,rollA=MU_R*G_,spinA=2.5*MU_SP*G_/R;
  for(let guard=0;guard<60000;guard++){
    let vm=0,moving=false;for(const b of bs)if(!b.in){const s=b.vx*b.vx+b.vy*b.vy;if(s>0||b.wx||b.wy){moving=true;if(s>vm)vm=s}}
    if(!moving)break;vm=Math.sqrt(vm);
    const dt=Math.min(1/120,(R*.35)/Math.max(vm,1e-6));
    for(const b of bs){if(b.in)continue;
      b.x+=b.vx*dt;b.y+=b.vy*dt;
      if(rec){const w=Math.sqrt(b.wx*b.wx+b.wy*b.wy+b.wz*b.wz);if(w>1e-6){const h=w*dt/2,s=Math.sin(h)/w;const q=qmul([Math.cos(h),b.wx*s,b.wy*s,b.wz*s],b.q);const l=Math.hypot(q[0],q[1],q[2],q[3]);b.q=[q[0]/l,q[1]/l,q[2]/l,q[3]/l]}}
      // 接觸點滑動速度 u = v + w × (0,0,-R)
      const ux=b.vx-R*b.wy,uy=b.vy+R*b.wx,us=Math.sqrt(ux*ux+uy*uy);
      if(us>.05){ // 滑動：摩擦力反向於 u
        let dv=slideA*dt;const maxdv=us/3.5;if(dv>maxdv)dv=maxdv; // 不要滑過頭
        const ex=ux/us,ey=uy/us;b.vx-=ex*dv;b.vy-=ey*dv;b.wx+=-2.5*ey*dv/R;b.wy+=2.5*ex*dv/R}
      else{ // 滾動：速度、轉速一起慢下來（滾動阻力＋一點與速度成正比的阻力，讓節奏像真的球台）
        const s=Math.sqrt(b.vx*b.vx+b.vy*b.vy);
        if(s>0){let ns=s-(rollA+DRAG*s)*dt;if(ns<.35)ns=0;const k=ns/s;b.vx*=k;b.vy*=k}
        b.wx=-b.vy/R;b.wy=b.vx/R}
      if(b.wz){const d=spinA*dt;b.wz=Math.abs(b.wz)<=d?0:b.wz-Math.sign(b.wz)*d}
      if(b.vx===0&&b.vy===0&&Math.abs(b.wx)+Math.abs(b.wy)<.4){b.wx=b.wy=0;b.wz=0}}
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
        if(u>0&&u<1){const cx=L/2-px,cy=W/2-py;if(nx*cx+ny*cy<0){nx=-nx;ny=-ny;d=-d}}
        b.x+=nx*(R-d);b.y+=ny*(R-d);const vn=b.vx*nx+b.vy*ny;
        if(vn<0){const e=vn<-60?E_RAIL-.08:E_RAIL;b.vx-=(1+e)*vn*nx;b.vy-=(1+e)*vn*ny;
          // 庫邊摩擦：接觸點沿庫邊的滑動 = 切向速度 - R·wz，摩擦把它往 0 推（側旋因此改變反彈角度）
          const tx=-ny,ty=nx,sl=b.vx*tx+b.vy*ty-R*b.wz;const jt=-Math.sign(sl)*Math.min(MU_RAIL*(1+e)*-vn,Math.abs(sl)/3.5);
          b.vx+=jt*tx;b.vy+=jt*ty;b.wz+=-2.5*jt/R;
          // 庫邊比球心高，會把頂旋／底旋大半洗掉：轉速往新方向的自然滾動靠
          b.wx=.3*b.wx+.7*(-b.vy/R);b.wy=.3*b.wy+.7*(b.vx/R);
          ev.rails++;if(b.n===0&&ev.first===null)ev.cueRails++;if(-vn>.3)ev.hits.push({t,s:-vn,k:'r'})}}
      // 進袋：靠近袋口，或從缺口滑進袋口（球心超出庫邊能到的範圍）
      let pk=-1;for(let p=0;p<6;p++){const P=POCKETS[p],dx=b.x-P.x,dy=b.y-P.y;if(dx*dx+dy*dy<P.r*P.r){pk=p;break}}
      if(pk<0&&(b.x<R-.25||b.x>L-R+.25||b.y<R-.25||b.y>W-R+.25)){let bd=1e9;for(let p=0;p<6;p++){const P=POCKETS[p],d=(b.x-P.x)**2+(b.y-P.y)**2;if(d<bd){bd=d;pk=p}}}
      if(pk>=0){b.in=true;b.vx=b.vy=b.wx=b.wy=b.wz=0;b.x=POCKETS[pk].x;b.y=POCKETS[pk].y;ev.pocketed.push({n:b.n,p:pk,t});ev.hits.push({t,s:5,k:'p'})}}
    t+=dt;if(rec&&t>=nextRec){snap();nextRec+=recDt}}
  // 停在袋口邊緣、球心已經懸空的球：掉進去
  for(const b of bs){if(b.in||(b.x>=R-.02&&b.x<=L-R+.02&&b.y>=R-.02&&b.y<=W-R+.02))continue;let pk=0,bd=1e9;for(let p=0;p<6;p++){const P=POCKETS[p],d=(b.x-P.x)**2+(b.y-P.y)**2;if(d<bd){bd=d;pk=p}}
    b.in=true;b.x=POCKETS[pk].x;b.y=POCKETS[pk].y;ev.pocketed.push({n:b.n,p:pk,t});ev.hits.push({t,s:5,k:'p'})}
  if(rec)snap();ev.time=t;
  for(const b of bs){b.vx=b.vy=b.wx=b.wy=b.wz=0}
  ev.balls=bs;return ev}
// 出桿：力道 → 速度；spin {a:左右(-1..1), b:高低(-1..1)} → 撞點偏離中心最多半徑的一半
function strike(cue,angle,power,spin){const v=Math.max(0,Math.min(1,power))*VMAX,dx=Math.cos(angle),dy=Math.sin(angle);
  const a=spin?Math.max(-1,Math.min(1,spin.a||0)):0,b=spin?Math.max(-1,Math.min(1,spin.b||0)):0,w=1.25*v*b/R;
  cue.vx=dx*v;cue.vy=dy*v;cue.wx=-dy*w;cue.wy=dx*w;cue.wz=-1.25*v*a/R*SIDE_SIGN}

// ---- 規則 ----
const group=(s,p)=>s.groups[p];
function remaining(s,g){return s.balls.filter(b=>!b.in&&TYPE(b.n)===g).length}
const lowest=s=>{let m=99;for(const b of s.balls)if(!b.in&&b.n>0&&b.n<m)m=b.n;return m};
// 8 號／英式：這一桿應該先打到什麼
function targetOf(s,p){if(s.mode==='9')return 'low';if(s.mode==='141')return 'any';if(s.open)return 'open';const g=group(s,p);return remaining(s,g)===0?'eight':g}
// 可以先碰的球
function legalSet(s,p){const t=targetOf(s,p),out=[];
  for(const b of s.balls){if(b.in||b.n===0)continue;const n=b.n;let ok;
    if(t==='low')ok=n===lowest(s);else if(t==='any')ok=true;
    else if(s.free)ok=t==='eight'||n!==8; // 英式自由球：任何球都能先打（還沒輪到黑球時黑球除外）
    else if(t==='open')ok=n!==8||s.breakShot;else if(t==='eight')ok=n===8;else ok=TYPE(n)===t;
    if(ok)out.push(n)}return out}
// 電腦想打進的球
function wantPot(s,p){const t=targetOf(s,p);if(s.mode==='uk'&&s.free&&t!=='eight'&&t!=='open')return s.balls.filter(b=>!b.in&&TYPE(b.n)===t).map(b=>b.n);return legalSet(s,p)}
function freeSpot(balls,x,y,skip){
  const ok=(tx,ty)=>balls.every(b=>b.in||b.n===skip||(b.x-tx)**2+(b.y-ty)**2>=4*R*R);
  for(let k=0;k<200;k++){const tx=x+k*.5*R;if(tx>L-R)break;if(ok(tx,y))return{x:tx,y}}
  for(let k=0;k<200;k++){const tx=x-k*.5*R;if(ok(tx,y))return{x:tx,y}}
  return{x,y}}
const spot=(s,n)=>{const b=s.balls[n],sp=freeSpot(s.balls,FOOT.x,FOOT.y,n);b.in=false;b.x=sp.x;b.y=sp.y};
const GNAME={'8':{solid:'實心球（1–7）',stripe:'花色球（9–15）'},uk:{solid:'紅球',stripe:'黃球'}};
// shot:{angle,power(0..1),cue:{x,y}?}；回傳 {state, ev, foul, pots}
function shoot(s0,shot,opt){
  const s=clone(s0),p=s.turn,o=1-p;
  if(s.winner!=null)throw new Error('game over');
  const cue=s.balls[0];
  if(shot.cue&&s.inHand){if(!canPlace(s,shot.cue.x,shot.cue.y))throw new Error('bad cue place');cue.x=shot.cue.x;cue.y=shot.cue.y;cue.in=false}
  strike(cue,shot.angle,shot.power,shot.spin);
  const ev=simulate(s.balls,opt);
  s.balls=ev.balls.map(b=>({n:b.n,x:+b.x.toFixed(4),y:+b.y.toFixed(4),in:b.in}));
  s.shots++;s.ver++;
  const pots=ev.pocketed.map(q=>q.n),scratch=pots.includes(0);
  const name=i=>opt&&opt.names?opt.names[i]:(i?'玩家 2':'玩家 1');
  let foul='';
  if(ev.first===null)foul='母球沒碰到任何球';
  else if(!legalSet(s0,p).includes(ev.first))foul=firstMsg(s0,p);
  if(scratch)foul=foul?foul+'、母球進袋':'母球進袋';
  const R_=RULES[s.mode]||RULES['8'];
  R_(s0,s,{p,o,pots,scratch,foul,name,ev});
  s.breakShot=false;
  if(s.balls[0].in){s.balls[0].in=false;const c=freeSpot(s.balls,HEAD-6,W/2,0);s.balls[0].x=Math.min(c.x,HEAD-R);s.balls[0].y=c.y;s.inHand=true}
  return{state:s,ev,foul,pots}}
function firstMsg(s,p){const t=targetOf(s,p);if(t==='low')return `要先打 ${lowest(s)} 號`;
  if(t==='open')return s.mode==='uk'?'不能先打黑球':'不能先打 8 號';if(t==='eight')return s.mode==='uk'?'要先打黑球':'要先打 8 號';
  return `要先打${s.mode==='uk'?(t==='solid'?'紅球':'黃球'):(t==='solid'?'實心球':'花色球')}`}
// 8 號球與英式撞球（差別：英式犯規後對手多一杆自由球、顏色叫法）
function groupRules(s0,s,c){
  const {p,o,pots,scratch,name}=c;let foul=c.foul;const uk=s.mode==='uk',BK=uk?'黑球':' 8 號 ',before=targetOf(s0,p),wasBreak=s0.breakShot;
  s.inHand=false;s.kitchen=false;s.free=false;
  if(pots.includes(8)){
    if(wasBreak){spot(s,8)}
    else{const ok=before==='eight'&&!foul;s.winner=ok?p:o;s.reason=ok?`${name(p)} 打進${BK.trimEnd()}！`:(before!=='eight'?`${name(p)} 太早打進${BK.trimEnd()}`:`${name(p)} 打${BK}時犯規（${foul}）`);s.msg=s.reason;return}}
  if(scratch)s.balls[0].in=true;
  const mine=pots.filter(n=>n!==0&&n!==8);let keep;
  if(!wasBreak&&s.open&&!foul&&mine.length){const g=TYPE(mine[0]);s.groups[p]=g;s.groups[o]=g==='solid'?'stripe':'solid';s.open=false}
  if(foul)keep=false;else if(wasBreak)keep=mine.length>0;else if(s.open)keep=false;else keep=mine.some(n=>TYPE(n)===s.groups[p]);
  const G=GNAME[uk?'uk':'8'];
  if(foul){s.turn=o;s.inHand=true;s.free=uk;s.msg=`犯規：${foul}。${name(o)} 手持母球`+(uk?'＋自由球（這桿可先打任何球）':'，可放任何位置')}
  else if(keep)s.msg=(s0.open&&!s.open?`${name(p)} 打${G[s.groups[p]]}。`:'')+`進了！${name(p)} 繼續`;
  else{s.turn=o;s.msg=(wasBreak&&pots.includes(8)?`${BK.trim()}開球進袋，放回置球點。`:'')+(mine.length?'沒進自己的球，':'')+`輪到 ${name(o)}`}}
const RULES={'8':groupRules,uk:groupRules,
  '9'(s0,s,c){const {p,o,pots,scratch,foul,name}=c;s.inHand=false;s.kitchen=false;
    if(pots.includes(9)){if(!foul){s.winner=p;s.reason=`${name(p)} 打進 9 號！`;s.msg=s.reason;return}spot(s,9)}
    if(scratch)s.balls[0].in=true;
    if(foul){s.turn=o;s.inHand=true;s.msg=`犯規：${foul}。${name(o)} 手持母球，可放任何位置`+(pots.includes(9)?'（9 號放回置球點）':'')}
    else if(pots.some(n=>n>0))s.msg=`進了！${name(p)} 繼續，下一顆打 ${lowest(s)} 號`;
    else{s.turn=o;s.msg=`輪到 ${name(o)}，打 ${lowest(s)} 號`}},
  '141'(s0,s,c){const {p,o,pots,scratch,foul,name}=c;s.inHand=false;s.kitchen=false;
    const obj=pots.filter(n=>n>0);
    if(foul){ // 扣 1 分；連續 3 次犯規再扣 15；犯規時進的球放回
      s.score[p]-=1;s.fouls[p]++;let extra='';if(s.fouls[p]>=3){s.score[p]-=15;s.fouls[p]=0;extra='（連續 3 次犯規再扣 15）'}
      for(const n of obj)spot(s,n);
      s.turn=o;if(scratch){s.balls[0].in=true}
      s.msg=`犯規：${foul}，${name(p)} 扣 1 分${extra}。輪到 ${name(o)}`+(scratch?'，手持母球放開球線後':'');
      if(scratch){s.balls[0].in=false;s.balls[0].x=HEAD-6;s.balls[0].y=W/2;s.inHand=true;s.kitchen=true}
      rerack(s);return}
    s.fouls[p]=0;s.score[p]+=obj.length;
    if(s.score[p]>=s.goal){s.winner=p;s.reason=`${name(p)} 先拿到 ${s.goal} 分！`;s.msg=s.reason;return}
    if(obj.length){s.msg=`進 ${obj.length} 顆！${name(p)} ${s.score[p]} 分，繼續`}else{s.turn=o;s.msg=`輪到 ${name(o)}`}
    if(rerack(s))s.msg+='。重新擺 14 顆球';}};
// 14-1：桌上只剩 1 顆（或 0 顆）時重擺；剩下那顆或母球擋到三角框就移開
function rerack(s){const left=s.balls.filter(b=>b.n>0&&!b.in);if(left.length>1)return false;
  const inTri=b=>b.x>FOOT.x-2*R&&b.x<FOOT.x+4*DXR+2*R&&Math.abs(b.y-FOOT.y)<3*DYR;
  const lone=left[0];const slots=lone?TRI.slice(1):TRI;
  if(lone&&inTri(lone)){const sp=freeSpot(s.balls.filter(b=>b.n===0),HEAD,W/2,lone.n);lone.x=sp.x;lone.y=sp.y}
  const down=s.balls.filter(b=>b.n>0&&b.in);down.forEach((b,i)=>{b.in=false;b.x=slots[i].x;b.y=slots[i].y});
  const cue=s.balls[0];if(cue.in||inTri(cue)||s.balls.some(b=>b.n>0&&(b.x-cue.x)**2+(b.y-cue.y)**2<4*R*R)){cue.in=false;cue.x=HEAD-6;cue.y=W/2;s.inHand=true;s.kitchen=true}
  return true}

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
  const want=wantPot(s,p),out=[];
  for(const b of s.balls){if(b.in||b.n===0||!want.includes(b.n))continue;
    for(let k=0;k<6;k++){const P=aimPt(POCKETS[k]);let px=P.x-b.x,py=P.y-b.y;const pd=Math.sqrt(px*px+py*py);px/=pd;py/=pd;
      // 側袋角度太斜進不去
      if(k===1||k===4){if(Math.abs(py)<.45)continue}
      const gx=b.x-px*2*R,gy=b.y-py*2*R;let ax=gx-cx,ay=gy-cy;const ad=Math.sqrt(ax*ax+ay*ay);if(ad<.01)continue;ax/=ad;ay/=ad;
      const cut=ax*px+ay*py;if(cut<.2)continue;
      if(!clear(s.balls,cx,cy,gx,gy,[0,b.n]))continue;if(!clear(s.balls,b.x,b.y,P.x,P.y,[0,b.n]))continue;
      const score=cut*cut*cut*(60/(60+ad+pd*1.4));
      // 需要的力：讓目標球滾到袋口外一點
      const need=Math.min(1,((22+pd*.9)/cut+ad*.35)/VMAX);
      out.push({ball:b.n,pocket:k,angle:Math.atan2(ay,ax),power:need,score,cut,ad,pd})}}
  return out.sort((a,b)=>b.score-a.score)}
// 局面好不好（給「下一桿」用）
function evalState(s,p){if(s.winner!=null)return s.winner===p?1e6:-1e6;
  const cue=s.balls[0];if(s.turn!==p)return -500-candidates(s,cue.x,cue.y,1-p).slice(0,1).reduce((a,c)=>a+c.score*200,0);
  const c=candidates(s,cue.x,cue.y,p);return 300+(c[0]?c[0].score*400:0)+(c[1]?c[1].score*80:0)}
const scoreGain=(s,s0,p)=>s.mode==='141'?((s.score[p]-s0.score[p])-(s.score[1-p]-s0.score[1-p]))*250:0;
function ownLeft(s,p){const g=s.groups[p];return g?remaining(s,g):7}
// 決定一桿：回傳 {angle,power,cue?}
function aiPlan(s,level,seed){
  const C=AI[level]||AI[3],r=rng(seed||(s.ver*7919+level*104729+13)),p=s.turn;
  let cue=null;
  if(s.inHand){cue=placeCue(s,p,r,C)}
  const cx=cue?cue.x:s.balls[0].x,cy=cue?cue.y:s.balls[0].y;
  if(s.breakShot)return{angle:Math.atan2(FOOT.y-cy+(r()-.5)*.6,FOOT.x-cx),power:.92+r()*.08,cue,spin:{a:0,b:0}};
  let cands=candidates(s,cx,cy,p);
  let plan=null;
  if(C.sims&&cands.length){
    let best=-1e9;const s2=clone(s);if(cue){s2.balls[0].x=cue.x;s2.balls[0].y=cue.y;s2.balls[0].in=false}
    const tries=[];for(const c of cands.slice(0,Math.max(2,Math.ceil(C.sims/4))))for(const m of C.pos?[.8,1.15,1.6]:[1,1.3])for(const sb of C.pos?[0,.7,-.8]:[0])tries.push({angle:c.angle,power:Math.min(1,c.power*m),spin:{a:0,b:sb}});
    for(const t of tries.slice(0,C.sims)){
      // 兩次帶雜訊的試打，看平均
      let sum=0;for(let k=0;k<2;k++){const a=t.angle+(k?1:-1)*C.noise*.4*Math.PI/180;const res=shoot(s2,{angle:a,power:t.power,spin:t.spin,cue:cue||undefined});
        sum+=scoreGain(res.state,s2,p)+(C.pos?evalState(res.state,p):(res.state.winner===p?1e6:res.state.winner!=null?-1e6:res.state.turn===p?500:res.foul?-300:0))}
      if(sum>best){best=sum;plan=t}}}
  if(!plan&&cands.length)plan={angle:cands[0].angle,power:cands[0].power};
  if(!plan){ // 沒有直接進的：找一顆能碰到的合法球，打厚一點
    const legal=legalSet(s,p);let bb=null,bd=1e9;
    for(const b of s.balls){if(b.in||b.n===0||!legal.includes(b.n))continue;
      const d=Math.hypot(b.x-cx,b.y-cy);if(clear(s.balls,cx,cy,b.x,b.y,[0,b.n])&&d<bd){bd=d;bb=b}}
    if(bb)plan={angle:Math.atan2(bb.y-cy,bb.x-cx)+(r()-.5)*.05,power:.45+r()*.2};
    else{ // 全被擋：試著翻庫（隨機幾個角度挑能先碰到合法球的）
      let found=null;const s2=clone(s);if(cue){s2.balls[0].x=cue.x;s2.balls[0].y=cue.y}
      for(let k=0;k<40&&!found;k++){const a=r()*Math.PI*2,res=shoot(s2,{angle:a,power:.55,cue:cue||undefined});if(!res.foul)found={angle:a,power:.55}}
      plan=found||{angle:r()*Math.PI*2,power:.5}}}
  const n=(r()+r()+r()-1.5)*C.noise*Math.PI/180;
  return{angle:plan.angle+n,power:Math.max(.08,Math.min(1,plan.power*(1+(r()-.5)*C.noise*.04))),cue,spin:plan.spin||{a:0,b:0}}}
function placeCue(s,p,r,C){
  let best=null,bs=-1e9;
  for(let k=0;k<(s.kitchen?40:90);k++){
    const x=s.kitchen?R+r()*(HEAD-2*R):R+r()*(L-2*R),y=R+r()*(W-2*R);if(!canPlace(s,x,y))continue;
    if(s.breakShot){return{x:HEAD-2-r()*8,y:W/2+(r()-.5)*16}}
    const c=candidates(s,x,y,p),sc=c[0]?c[0].score+(c[1]?c[1].score*.2:0):-1;if(sc>bs){bs=sc;best={x,y}}}
  if(!best){for(let k=0;k<500;k++){const x=R+r()*(HEAD-2*R),y=R+r()*(W-2*R);if(canPlace(s,x,y))return{x,y}}}
  return best}

const api={strike,L,W,R,HEAD,FOOT,POCKETS,RAILS,VMAX,TYPE,AI,LV_NAMES,MODES,rng,rack,newGame,legalSet,lowest,simulate,shoot,canPlace,predict,targetOf,remaining,ownLeft,aiPlan,candidates,clone};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Pool=api;
})(this);
