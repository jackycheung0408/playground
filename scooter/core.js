// 騎車鑽車陣：規則核心（不碰 DOM，_dev/test.mjs 直接拿來跑）
// 座標：x 0～4 共 4 線道；D＝已騎距離。路上一切都是 D 的函數，所以同種子同一段路，跟煞停幾次無關。
const SC={LANES:4,HW:.11,HL:.22,SLOW:.72,NEAR:.26,LAT:8,RUSH:100,TICKET:200};
const KINDS={car:{hw:.31,len:1.35},taxi:{hw:.31,len:1.35},truck:{hw:.33,len:1.6},bus:{hw:.37,len:3.4},hole:{hw:.27,len:.55,still:1},cone:{hw:.3,len:.4,still:1}};
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function mulberry(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const speedAt=D=>Math.min(19,9+Math.max(0,D)*.0075);
const dayKey=now=>new Date((now===undefined?Date.now():now)+8*3600e3).toISOString().slice(0,10);
const dailySeed=day=>hashStr('scooter-'+day);
// 自由模式「本局狀況」：每局一種（約 1/4 平常日、不連兩局一樣；上一局由畫面傳進來）。今日挑戰不給 tw＝平常日，路段一模一樣
// sk 速度、lk 橫移、gk 排距、d3/d2 三台／兩台一排的機率加減、kinds 車種門檻（car,taxi,truck,bus,hole）、nk 擦身分、lights 有沒有紅綠燈、mul 計分倍率（twist.md 實測）
const BASE={sk:1,lk:1,gk:1,d3:0,d2:0,kinds:[.4,.54,.67,.78,.92],nk:1,lights:true,mul:1};
const TWISTS=[
 {id:'normal',name:'平常日',desc:''},
 {id:'rain',name:'下雨天',desc:'路滑難轉，車少擦身多分',lk:.7,gk:1.05,d3:-.04,d2:-.1,nk:1.2,mul:1},
 {id:'rush',name:'上班尖峰',desc:'車超多，但大家都很慢',sk:.7,d3:.1,d2:.05,mul:1.3},
 {id:'trash',name:'垃圾車來了',desc:'大車一堆，但縫比較寬',gk:1.1,kinds:[.2,.28,.62,.85,.94],mul:1},
 {id:'night',name:'半夜兜風',desc:'路上沒車，但速度超快',sk:1.25,d3:-.02,d2:-.05,mul:.8},
 {id:'cone',name:'修路中',desc:'坑洞和三角錐變超多',kinds:[.26,.36,.44,.5,.78],mul:1},
 {id:'light',name:'號誌故障',desc:'沒紅綠燈，也沒衝燈分',lights:false,mul:1.2}];
const twistOf=id=>{const t=TWISTS.find(t=>t.id===id)||TWISTS[0];return Object.assign({},BASE,t)};
function pickTwist(seed,last){const r=mulberry(hashStr('tw'+seed));let t=r()<.25?TWISTS[0]:TWISTS[1+Math.floor(r()*(TWISTS.length-1))];
  if(t.id===last){const rest=TWISTS.filter(x=>x.id!==last&&x.id!=='normal');t=rest[Math.floor(r()*rest.length)]}return t.id}
// 一個障礙物擋住的 D 範圍（車子自己也在往前慢慢開，所以擋比較久）
const spanOf=o=>{const k=KINDS[o.k];return k.still?k.len:k.len/SC.SLOW};
// 生成路段：每排先決定「安全車道」再放障礙，排與排之間留足換道距離
class Road{
  constructor(seed,tw){this.tw=twistOf(tw);this.R=mulberry(seed);this.rows=[];this.obs=[];this.lights=[];this.end=22;this.safe=1+Math.floor(this.R()*2);this.nextLight=this.tw.lights?120:Infinity;this.n=0}
  ensure(D){while(this.end<D)this.more()}
  more(){const R=this.R,z=this.end;if(z>=this.nextLight){this.light();return}
    const T=this.tw,v=speedAt(z)*T.sk,hard=Math.min(1,z/1600);
    let s=this.safe;const m=R();if(m<.36)s--;else if(m<.72)s++;
    s=s<0?1:s>3?2:s;
    const pool=[0,1,2,3].filter(l=>l!==s);for(let i=2;i>0;i--){const j=Math.floor(R()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
    const q=R(),cnt=q<.12+hard*.4+T.d3?3:q<.75+T.d2?2:1,take=pool.slice(0,cnt);let end=z;const row={z,safe:s,end:z};
    for(const l of take){const r=R(),K=T.kinds,k=r<K[0]?'car':r<K[1]?'taxi':r<K[2]?'truck':r<K[3]?'bus':r<K[4]?'hole':'cone',o={id:this.n++,k,lane:l,x:l+.5,z:z+R()*1.6,c:Math.floor(R()*6),from:l+.5};
      // 突然切車道：只能從安全車道或空車道切進來，玩家到之前就切完
      if(!KINDS[k].still&&z>160&&R()<.22){const fr=[l-1,l+1].filter(a=>a>=0&&a<4&&!take.includes(a));if(fr.length)o.from=fr[Math.floor(R()*fr.length)]+.5}
      o.end=o.z+spanOf(o);end=Math.max(end,o.end);this.obs.push(o)}
    row.end=end;this.rows.push(row);this.safe=s;
    this.end=end+v*(1.0-.5*hard)*T.gk+.6+R()*2}
  light(){const R=this.R,z=this.end+10,v=speedAt(z)*this.tw.sk,yellow=this.lights.length===0||R()<.72,t=1.2+R()*1.1,red=R()<Math.min(.85,Math.max(.12,(t-1.2)/1.1));
    const g=this.safe;this.lights.push({z,yellow,yAt:v*t,red:yellow&&red,redAt:v*(.6+R()*.3),gap:g,st:'g',res:0});
    this.rows.push({z:z-1,safe:g,end:z+4,light:1});this.end=z+10;this.nextLight=z+130+R()*80}
}
class Game{
  constructor(seed,tw){this.road=new Road(seed,tw);this.tw=this.road.tw;this.D=0;this.x=2;this.tx=2;this.v=0;this.score=0;this.combo=0;this.maxCombo=0;this.near=0;this.rush=0;this.stops=0;this.t=0;this.over=false;this.brake=null;this.wait=0;this.ev=[];this.oi=0;this.lastNear=-9;this.lastSide=0;this.road.ensure(80)}
  get mult(){return Math.min(5,1+Math.floor(this.combo/4)*.5)}
  get lit(){return this.road.lights.find(l=>l.z>this.D&&!l.pass)}
  // 能不能煞：黃燈或紅燈亮著、還沒到停止線
  canBrake(){const l=this.lit;return !!(l&&!this.brake&&(l.st==='y'||l.st==='r')&&!l.res&&l.z-this.D>1.6)}
  doBrake(){if(!this.canBrake())return false;const l=this.lit;this.brake={l,v0:Math.max(this.v,3),d0:l.z-.9-this.D};this.ev.push({t:'brake'});return true}
  steer(x){this.tx=Math.max(.2,Math.min(3.8,x))}
  static xOf(o,D){const r=o.z-D;if(o.from===o.x)return o.x;const u=Math.max(0,Math.min(1,(26-r)/14));return o.from+(o.x-o.from)*(u*u*(3-2*u))}
  step(dt){while(dt>1e-9&&!this.over){const h=Math.min(dt,1/120);this._step(h);dt-=h}}
  _step(dt){this.t+=dt;const dx=this.tx-this.x,mx=SC.LAT*this.tw.lk*dt;this.x+=Math.max(-mx,Math.min(mx,dx));
    const target=speedAt(this.D)*this.tw.sk;
    if(this.brake){const l=this.brake.l,rem=l.z-.9-this.D;
      if(rem<=.02||this.v===0){this.v=0;if(!this.brake.held){this.brake.held=true;this.wait=1.7;l.res='stop';l.st='r';this.combo=Math.floor(this.combo/2);this.stops++;this.ev.push({t:'stop'})}
        this.wait-=dt;if(this.wait<=0){l.st='g';this.brake=null;this.ev.push({t:'green'})}return}
      this.v=Math.max(.6,this.brake.v0*Math.sqrt(Math.max(0,rem/this.brake.d0)))}
    else this.v=Math.min(target,this.v+dt*(this.v<target*.95?13:3));
    const nd=Math.min(this.v*dt,this.brake?Math.max(0,this.brake.l.z-.9-this.D):9);this.D+=nd;this.score+=nd*this.mult;
    this.road.ensure(this.D+80);const D=this.D;
    for(const l of this.road.lights){if(l.pass||l.z-D>60)continue;const r=l.z-D;
      if(l.yellow&&!l.res&&l.st==='g'&&r<=l.yAt){l.st='y';this.ev.push({t:'yellow',l})}
      if(l.st==='y'&&l.red&&!l.res&&!this.brake&&r<=l.redAt){l.st='r';this.ev.push({t:'red',l})}
      if(l.st==='r'&&!l.res&&Math.abs(l.z+1.6-D)<.5&&(this.x<l.gap+.02+SC.HW||this.x>l.gap+.98-SC.HW)){this.die('cross');return}
      if(D>l.z+2.4){l.pass=true;if(l.res)continue;
        if(l.st==='y'){this.rush++;const p=Math.round(SC.RUSH*this.mult);this.score+=p;this.addCombo(2);this.ev.push({t:'rush',p})}
        else if(l.st==='r'){this.score=Math.max(0,this.score-SC.TICKET);this.combo=0;this.ev.push({t:'ticket',p:SC.TICKET})}}}
    const obs=this.road.obs;while(this.oi<obs.length&&obs[this.oi].gone)this.oi++;
    for(let i=this.oi;i<obs.length;i++){const o=obs[i];if(o.z>D+12)break;if(o.gone)continue;const k=KINDS[o.k];
      if(D>=o.z-SC.HL&&D<=o.end+SC.HL){const gap=Math.abs(this.x-Game.xOf(o,D))-k.hw-SC.HW;if(gap<-.02){this.die(o.k);return}
        if(o.min===undefined||gap<o.min){o.min=gap;o.side=Math.sign(this.x-o.x)}}
      else if(D>o.end+SC.HL){o.gone=true;
        if(!k.still&&o.min<SC.NEAR){const sq=D-this.lastNear<6&&this.lastSide&&o.side!==this.lastSide;this.near++;const p=Math.round((sq?30:10)*this.tw.nk*this.mult);this.score+=p;this.addCombo(1);this.lastNear=D;this.lastSide=sq?0:o.side;this.ev.push({t:'near',p,sq,side:o.side})}}}
  }
  addCombo(n){this.combo+=n;this.maxCombo=Math.max(this.maxCombo,this.combo)}
  die(by){this.over=true;this.by=by;this.v=0;this.ev.push({t:'crash',by})}
  summary(){return{score:Math.min(200000,Math.floor(this.score*this.tw.mul)),tw:this.tw.id,dist:Math.floor(this.D*3),near:this.near,rush:this.rush,stops:this.stops,combo:this.maxCombo,by:this.by}}
}
