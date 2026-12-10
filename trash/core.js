// ===== 追垃圾車規則核心：不能碰 DOM，測試會直接拿來跑 =====
const TR={DUR:90,DT:1/60,GAP:15,CATCH:8,NEAR:3.2,LOST:28,MAXBAG:3,JUMP:.62,KINDS:['一般垃圾','回收','廚餘']};
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function mulberry(a){return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
const dayKey=(now=Date.now())=>new Date(now+8*36e5).toISOString().slice(0,10);
const dailySeed=k=>hashStr('trash-'+k);
// 巷子：一切只看距離與種子，跟玩家怎麼跑無關
class Alley{
  constructor(seed){this.seed=seed>>>0;this.r=mulberry(this.seed);this.rows=[];this.bags=[];this.d=20;this.n=0;this.last=''}
  extend(to){while(this.d<to)this.add()}
  add(){
    const r=this.r,hard=Math.min(1,this.d/700),lane=()=>Math.floor(r()*3);let k,p=r();
    k=this.n<1?'scooter':this.n===1?'ditch':p<.36?'scooter':p<.58?'dog':p<.78?'ditch':'rack';
    if(k===this.last&&k!=='scooter')k='scooter';this.last=k;
    const row={i:this.n,d:this.d,k,ob:[],on:null};
    if(k==='scooter'){const free=lane(),two=r()<.3+.45*hard;const a=[0,1,2].filter(l=>l!==free);if(!two)a.splice(Math.floor(r()*2),1);row.ob=a.map(l=>({k,lane:l}))}
    else if(k==='dog'){const from=lane(),to=from===1?(r()<.5?0:2):1;row.ob=[{k,lane:to,from}];if(r()<.4*hard+.2)row.ob.push({k:'scooter',lane:3-from-to})}
    else if(k==='ditch')row.ob=[{k,lane:-1}];
    else{const free=r()<.5?0:2;row.ob=[{k,lane:free===0?1.5:.5}]} // 曬衣架一次擋兩道，只剩靠牆那道
    this.rows.push(row);const gap=10.6-2.2*hard+r()*1.6;
    if(this.n%2===1||r()<.25)this.bags.push({d:this.d+gap*.5,lane:lane(),k:Math.floor(r()*3),got:false});
    this.d+=gap;this.n++;
  }
}
function binsFor(seed,c){const r=mulberry((seed^Math.imul(c,2654435761))>>>0),a=[0,1,2];for(let i=2;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
class Game{
  constructor(seed){this.seed=seed>>>0;this.al=new Alley(seed);this.br=mulberry(hashStr('bag'+this.seed));this.t=0;this.d=0;this.lane=1;this.x=1;this.j=0;this.buf=0;this.inv=0;this.slow=0;this.truck=TR.GAP;this.catches=0;this.score=0;this.right=0;this.wrong=0;this.hits=0;this.dropped=0;this.phase='run';this.pt=0;this.bags=[this.newBag()];this.bins=binsFor(this.seed,0);this.esc=false;this.over=false;this.why='';this.ev=[];this.v=0;this.ri=0;this.al.extend(80)}
  newBag(){return Math.floor(this.br()*3)}
  get gap(){return this.truck-this.d}
  get top(){return Math.min(12,9+.3*this.catches)}
  get closing(){return Math.max(.6,1.6-.14*this.catches)}
  get tv(){return this.top-this.closing}
  get throwTime(){return Math.max(1.15,2.3-.12*this.catches)}
  get air(){return this.j>.07&&this.j<TR.JUMP-.07}
  act(a){ // l r u
    if(this.over)return false;
    if(this.phase==='dash')return false;
    if(this.phase==='throw'){if(this.pt>this.throwTime-.12)return false;return this.toss(a==='l'?0:a==='u'?1:2)}
    if(a==='u'){if(this.j>0)this.buf=.16;else{this.j=1e-6;this.ev.push({k:'jump'})}return true}
    const n=this.lane+(a==='l'?-1:1);if(n<0||n>2)return false;this.lane=n;this.ev.push({k:'lane'});return true}
  toss(i){const bag=this.bags.shift(),ok=i>=0&&this.bins[i]===bag;let pts=0;
    if(ok){pts=100+25*(this.catches-1);this.score+=pts;this.right++;this.cr++}else{this.wrong++;if(i>=0){pts=-Math.min(50,this.score);this.score+=pts}}
    this.ev.push({k:'toss',i,bag,ok,pts});this.pt=this.throwTime;if(!this.bags.length)this.leave();return true}
  leave(){if(this.cr===this.cn&&this.cn>1){const p=50*this.cn;this.score+=p;this.ev.push({k:'perfect',pts:p})}
    this.phase='run';this.esc=true;this.inv=.6;this.bags=[this.newBag()];this.ev.push({k:'leave'})}
  obX(o,row){if(o.k!=='dog')return o.lane;const u=Math.max(0,Math.min(1,(8-(row.d-this.d))/3.2));return o.from+(o.lane-o.from)*u}
  hitTest(row){const z=row.d-this.d;for(const o of row.ob){
    if(o.k==='ditch'){if(Math.abs(z)<.3&&!this.air)return o}
    else{const dx=Math.abs(this.x-this.obX(o,row)),w=o.k==='rack'?.98:.56,dz=o.k==='scooter'?.6:.36;if(dx<w&&Math.abs(z)<dz&&!(o.k==='dog'&&this.air))return o}}
    return null}
  step(){
    if(this.over)return;const dt=TR.DT;this.t+=dt;this.inv=Math.max(0,this.inv-dt);
    const dx=this.lane-this.x,mv=8*dt;this.x=Math.abs(dx)<=mv?this.lane:this.x+Math.sign(dx)*mv;
    if(this.j>0){this.j+=dt;if(this.j>=TR.JUMP){this.j=0;if(this.buf>0){this.j=1e-6;this.ev.push({k:'jump'})}}}this.buf=Math.max(0,this.buf-dt);
    this.slow=Math.max(0,this.slow-dt);this.v=this.top*(1-.7*this.slow/1.4);
    if(this.phase==='run'){
      this.d+=this.v*dt;const tv=this.tv+(this.esc?9:0);this.truck+=tv*dt;
      if(this.esc&&this.gap>=TR.GAP)this.esc=false;
      if(!this.esc&&!this.bags.length)this.truck=Math.max(this.truck,this.d+TR.CATCH+.01);
    }else if(this.phase==='dash'){
      const s=Math.min(this.gap-TR.NEAR,11*dt);this.truck+=this.tv*dt;this.d+=this.tv*dt+s;if(this.gap<=TR.NEAR+.01){this.phase='throw';this.pt=this.throwTime+.25;this.ev.push({k:'ready'})}
    }else{this.d+=this.tv*dt;this.truck+=this.tv*dt;this.pt-=dt;if(this.pt<=0)this.toss(-1)}
    this.al.extend(this.truck+60);
    // 障礙要等垃圾車開過才跑出來；那一刻離玩家太近就不出來（保證有反應時間）
    const rows=this.al.rows;for(let i=this.ri;i<rows.length&&rows[i].d<=this.truck+.5;i++){if(rows[i].on===null)rows[i].on=this.phase==='run'&&this.gap>=TR.CATCH-.5}
    while(this.ri<rows.length&&rows[this.ri].d<this.d-3)this.ri++;
    if(this.phase==='run'){
      for(let i=this.ri;i<rows.length&&rows[i].d<this.d+2;i++)if(rows[i].on&&!rows[i].hit&&!this.inv){const o=this.hitTest(rows[i]);if(o){rows[i].hit=true;this.hits++;this.slow=1.4;this.inv=1.5;const b=this.bags.pop();if(b!==undefined)this.dropped++;this.ev.push({k:'hit',o:o.k,bag:b});break}}
      for(const b of this.al.bags)if(!b.got&&Math.abs(b.d-this.d)<.6&&Math.abs(b.lane-this.x)<.55&&this.bags.length<TR.MAXBAG){b.got=true;this.bags.push(b.k);this.ev.push({k:'pick',bag:b.k})}
      if(!this.esc&&this.bags.length&&this.gap<=TR.CATCH){this.catches++;this.cn=this.bags.length;this.cr=0;this.bins=binsFor(this.seed,this.catches);this.phase='dash';this.slow=0;this.ev.push({k:'catch'})}
      else if(this.gap>=TR.LOST)this.end('lost')}
    if(!this.over&&this.t>=TR.DUR-1e-9)this.end('time');
  }
  end(w){this.over=true;this.why=w;this.ev.push({k:'end',w})}
  result(){return{score:this.score,catches:this.catches,right:this.right,wrong:this.wrong,hits:this.hits,dropped:this.dropped,why:this.why,sec:Math.round(this.t),stars:this.score>=4000?3:this.score>=2000?2:this.score>=500?1:0}}
}
