/* 跳跳殭屍攻菜園：遊戲核心（純邏輯，不碰 DOM；瀏覽器 window.ZB，Node require）
   座標：每一路（lane）0～4，由左到右；y＝離醬菜甕的距離（格），0 是甕、越大越靠近墳山。
   菜園 6 排（row 0～5，row 0 緊貼醬菜甕），殭屍從 y=SPAWN 出生往 y=0 跳。 */
(function(root,factory){const M=factory();if(typeof module==='object'&&module.exports)module.exports=M;else root.ZB=M})(this,function(){
'use strict';
const COLS=5,ROWS=6,SPAWN=6.9,VIEW=7.2,REACH=.3;

// ---- 殭屍兵種（玩家出的兵）----
const UNITS={
  hop:  {name:'小跳屍',    cost:50, hp:200, sp:.45,bite:30,unlock:1, desc:'最基本的跳屍，便宜又耐咬。'},
  slip: {name:'藍白拖屍',  cost:75, hp:140, sp:1.0,bite:25,unlock:2, desc:'穿藍白拖，跳超快，但比較不耐打。'},
  wok:  {name:'鐵鍋屍',    cost:100,hp:200, sp:.42,bite:30,armor:350,unlock:3,desc:'頭戴阿嬤的鐵鍋，多擋 350 點傷害。'},
  paper:{name:'紙紮屍',    cost:100,hp:130, sp:.7, bite:0, fly:true,unlock:5,desc:'會飄的紙紮人，飛過所有蔬菜和陷阱直撲醬菜甕。辣椒、絲瓜、玉米、西瓜都打得到它。'},
  umb:  {name:'撐傘屍',    cost:125,hp:260, sp:.4, bite:30,umb:true,unlock:7,desc:'撐大黑傘，自己和前後一格的同伴不會被玉米、西瓜砸到。'},
  crk:  {name:'鞭炮屍',    cost:150,hp:220, sp:.5, bite:0, boom:true,unlock:9,desc:'身上綁滿鞭炮，碰到蔬菜 1 秒後爆炸，炸掉周圍 3×3。'},
  aunt: {name:'廣場舞阿姨屍',cost:150,hp:300,sp:.4, bite:20,heal:true,unlock:11,desc:'邊跳邊補血：自己這路和左右路、前後 1.6 格內的殭屍每秒回 15。'},
  jiao: {name:'神轎屍',    cost:300,hp:1600,sp:.3, bite:80,heavy:true,unlock:13,desc:'一群跳屍扛著神轎，超硬、咬超大力，公雞也嚇不退。'},
};
const UNIT_ORDER=['hop','slip','wok','paper','umb','crk','aunt','jiao'];

// ---- 菜園守軍（阿嬤種的）----
const VEGS={
  C:{name:'高麗菜',    hp:800,bounty:25,desc:'超耐咬的肉盾，什麼都不做，就是擋。'},
  P:{name:'朝天椒',    hp:300,bounty:40,shoot:{cd:1.4,dmg:20},desc:'往前射辣椒籽，打中這路最前面的殭屍。'},
  K:{name:'玉米',      hp:300,bounty:50,lob:{cd:2.2,dmg:30},desc:'把玉米粒拋過前面的菜，砸最近的殭屍。'},
  L:{name:'絲瓜',      hp:300,bounty:40,shoot:{cd:1.6,dmg:12,slow:2.5},desc:'射絲瓜絡，被打到的殭屍 2.5 秒內速度減半。'},
  R:{name:'糯米篩',    hp:300,bounty:30,trap:{dps:25},desc:'地上一篩糯米，跳屍踩到燙腳（每秒 25）。不會擋路，紙紮屍飄過去不怕。'},
  H:{name:'阿嬤的公雞',hp:250,bounty:50,crow:{cd:9,range:3,push:1.2},desc:'每 9 秒啼一聲，把這路前方 3 格內的跳屍嚇退 1.2 格。'},
  M:{name:'八卦鏡稻草人',hp:300,bounty:60,flash:{cd:7,range:2.5,stun:1.5},desc:'每 7 秒反光，定住前方 2.5 格內、左右三路的殭屍 1.5 秒。'},
  W:{name:'西瓜',      hp:300,bounty:75,lob:{cd:3.2,dmg:50,splash:1},desc:'拋大西瓜，砸中的地方周圍 1 格都受傷。'},
  A:{name:'旺來',      hp:1,  bounty:0, mine:{dmg:500},desc:'鳳梨炸彈，殭屍一碰就爆，周圍 3×3 受 500 傷害。'},
};

// ---- 道士符咒（技能，有冷卻）----
const SKILLS={
  freeze: {name:'定身符',cd:25,unlock:4, aim:'tile',desc:'點一格：周圍 3×3 的蔬菜定住 6 秒，不能攻擊。'},
  haste:  {name:'疾行符',cd:25,unlock:6, aim:'lane',desc:'點一路：這路現有的殭屍 6 秒內速度、咬力都加倍。'},
  thunder:{name:'天雷符',cd:40,unlock:10,aim:'tile',desc:'點一格：天雷劈 3×3，每棵蔬菜受 400 傷害。'},
};
const SKILL_ORDER=['freeze','haste','thunder'];

// ---- 15 關（地圖由上到下＝離墳山近到離醬菜甕近；最後一行緊貼醬菜甕）----
const LEVELS=[
  {name:'阿嬤的辣椒',budget:600,tip:'第一次玩？開打後會一步一步教你怎麼派殭屍。',map:[
    '.....','...P.','.....','.P...','.....','.....']},
  {name:'菜園有肉盾',budget:800,tip:'新兵種「藍白拖屍」跑超快。高麗菜很耐咬，先挑弱的路打。',map:[
    '.....','.....','.C.C.','P...P','..P..','.....']},
  {name:'玉米砲台',budget:1000,tip:'「鐵鍋屍」多擋 350 傷害，適合當前鋒。玉米會把子彈拋過前面的菜。',map:[
    '.....','.....','.....','C.C.C','.P.P.','..K..']},
  {name:'絲瓜纏人',budget:1750,tip:'解鎖「定身符」：點一格，周圍 3×3 的蔬菜 6 秒不能攻擊。',map:[
    '.....','.....','C...C','.C.C.','P.L.P','.K.K.']},
  {name:'燙腳的糯米',budget:1950,tip:'新兵種「紙紮屍」會飛，糯米和高麗菜都擋不住它，但怕被射。',map:[
    '.....','.....','C.C.C','.R.R.','K.L.K','.P.P.']},
  {name:'公雞早起',budget:1450,tip:'解鎖「疾行符」：一路殭屍加速、咬力加倍。公雞每 9 秒會把跳屍嚇退。',map:[
    '.....','.....','.C.C.','C.R.C','.HLH.','P.K.P']},
  {name:'西瓜從天降',budget:2050,tip:'新兵種「撐傘屍」：黑傘擋住玉米和西瓜，讓它走在隊伍中間。',map:[
    '.....','.....','R.R.R','C.H.C','PKPKP','.W.W.']},
  {name:'八卦鏡',budget:2200,tip:'稻草人每 7 秒用八卦鏡反光，定住前方三路的殭屍。',map:[
    '.....','C...C','.R.R.','LC.CL','.PMP.','K.W.K']},
  {name:'旺來旺來',budget:2000,tip:'新兵種「鞭炮屍」碰到蔬菜就炸 3×3。小心旺來（鳳梨），一碰就爆！',map:[
    '.....','.....','CRCRC','C.A.C','PK.KP','.WMW.']},
  {name:'天打雷劈',budget:2400,tip:'解鎖「天雷符」：劈 3×3，每棵蔬菜 400 傷害。',map:[
    '.....','C.C.C','.RAR.','LCHCL','.KMK.','WP.PW']},
  {name:'阿姨來跳舞',budget:2550,tip:'新兵種「廣場舞阿姨屍」幫附近的殭屍補血，跟在肉盾後面最好用。',map:[
    '.....','.C.C.','R.A.R','CHCHC','LM.ML','PWKWP']},
  {name:'雙層防線',budget:3800,tip:'兩排高麗菜很硬，用鞭炮屍或天雷符開路。',map:[
    '.....','.....','RARAR','CCHCC','PLMLP','WKWKW']},
  {name:'神轎出巡',budget:3100,tip:'新兵種「神轎屍」：1600 血、咬超大力，公雞嚇不退。',map:[
    '.A.A.','R.R.R','CHCHC','LCLCL','KMKMK','WPWPW']},
  {name:'滿園春色',budget:4100,tip:'快到阿嬤家了，每路都有重兵，記得用符咒。',map:[
    '.C.C.','RRRRR','CCACC','LCHCL','PKPKP','WWMWW']},
  {name:'阿嬤的最後防線',budget:3600,tip:'最後一關！阿嬤把全部家當都種下去了。',map:[
    'CACAC','RRRRR','CCCCC','LHLHL','PKPKP','WMWMW']},
];

// ---- 過關後重玩：同一關換蔬菜陣型、少一種殭屍（第 1 次玩還是原本的關）----
// 每關 REMIX_N 種，陣型由種子決定；預算＝機器人最低過關預算 ×1.25（_dev/tools/tune.mjs --remix 算的，測試會驗證機器人打得過）
const REMIX_N=4;
const REMIX_BUDGET=[[550,550,550,550],[800,800,750,850],[1200,950,1350,1100],[1700,1650,1500,1700],[1400,1000,1650,1700],[1450,1000,1050,1300],[2150,2250,2250,2050],[2050,2250,2250,2050],[2500,1700,1550,2100],[2050,1550,2300,1600],[2750,1850,2850,2650],[3200,3750,3450,3550],[2750,3200,4150,4450],[2950,3500,3300,4400],[3400,4000,3450,4700]];
function remix(lv,k){const L=LEVELS[lv],R=mulberry(hashStr(lv+':'+k)),rows=L.map.map(r=>r.split(''));
  // 每排左右打散（同一排的菜還在同一排）；一半機率整排左右鏡射；兩排前後對調一次
  for(const r of rows)for(let i=4;i>0;i--){const j=Math.floor(R()*(i+1));[r[i],r[j]]=[r[j],r[i]]}
  if(R()<.5)for(const r of rows)r.reverse();
  const a=1+Math.floor(R()*4);if(rows[a].some(c=>c!=='.')||rows[a+1].some(c=>c!=='.'))[rows[a],rows[a+1]]=[rows[a+1],rows[a]];
  let units=unitsFor(lv+1);const top=units[units.length-1],opt=units.filter(u=>u!=='hop'&&u!==top);
  if(units.length>=4&&opt.length){const d=opt[Math.floor(R()*opt.length)];units=units.filter(u=>u!==d)}
  return{map:rows.map(r=>r.join('')),units,budget:(REMIX_BUDGET[lv]||[])[k-1]||L.budget}}
// ---- 無盡模式本局狀況（劇本）：vHp 蔬菜血、vCd 蔬菜出手間隔、zSp 殭屍速度、bite 咬力、add 多種幾棵、money 開局冥紙、pool 換菜色 ----
const TWISTS=[{id:'normal',n:'平常日',d:'',w:2.3},
  {id:'typhoon',n:'颱風天',d:'蔬菜血少，但打得超快',vHp:.85,vCd:.55},
  {id:'spray',n:'農藥噴太多',d:'蔬菜虛弱，殭屍也頭暈',vHp:.92,zSp:.7},
  {id:'harvest',n:'豐收祭',d:'冥紙加碼，菜也種更多',money:1.25,add:4},
  {id:'ghost',n:'中元普渡',d:'冥紙燒不完，菜超硬',money:1.15,vHp:1.35},
  {id:'heat',n:'熱到融化',d:'殭屍跳超快，咬不太動',zSp:1.45,bite:.6},
  {id:'away',n:'阿嬤回娘家',d:'沒公雞稻草人，全種高麗菜',pool:'CCCCCPPKLRWA',vHp:1.2}];
function pickTwist(R,last){const a=TWISTS.filter(t=>t.id!==last),sum=a.reduce((s,t)=>s+(t.w||1),0);let r=R()*sum;for(const t of a)if((r-=t.w||1)<0)return t;return a[0]}
// ---- 無盡模式 ----
const ENDLESS={start:1500,bonus:r=>800+100*r,clear:r=>300*r,jar:100,killMul:2};
// 分數＝100×破甕 + 2×蔬菜賞金 + Σ300×第幾座菜園（改這裡要一起改 SQL 的 zb_sane，測試會抓）
function endlessScore(jars,bountySum,rounds){return ENDLESS.jar*jars+ENDLESS.killMul*bountySum+150*rounds*(rounds+1)}

function hashStr(t){let h=2166136261;for(const ch of String(t)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const unitsFor=n=>UNIT_ORDER.filter(k=>UNITS[k].unlock<=n);
const skillsFor=n=>SKILL_ORDER.filter(k=>SKILLS[k].unlock<=n);
function starsOf(money,budget){const r=money/budget;return r>=.3?3:r>=.15?2:1}

class Game{
  // o={level:0..14} 或 {endless:true,seed}
  constructor(o={}){
    this.endless=!!o.endless;this.rng=mulberry((o.seed>>>0)||7);this.tw=this.endless?(o.twist?TWISTS.find(t=>t.id===o.twist):pickTwist(this.rng,o.last)):TWISTS[0];
    this.t=0;this.state='play';this.ev=[];this.z=[];this.veg=[];this.proj=[];this.lobs=[];this.id=0;
    this.kills=0;this.bountySum=0;this.jarsBroken=0;this.stuckT=0;this.roundT=0;
    this.cd={freeze:0,haste:0,thunder:0};
    if(this.endless){this.round=0;this.cleared=0;this.money=Math.round(ENDLESS.start*(this.tw.money||1));this.units=UNIT_ORDER.slice();this.skills=SKILL_ORDER.slice();this.nextRound()}
    else{const L=LEVELS[o.level|0];this.lv=o.level|0;const X=o.remix?remix(this.lv,o.remix):null;this.remix=o.remix|0;this.budget=this.money=o.budget||(X?X.budget:L.budget);this.units=X?X.units:unitsFor(this.lv+1);this.skills=skillsFor(this.lv+1);this.load(X?X.map:L.map)}
  }
  get minCost(){let m=1e9;for(const k of this.units)m=Math.min(m,UNITS[k].cost);return m}
  get score(){return this.endless?endlessScore(this.jarsBroken,this.bountySum,this.cleared):0}
  load(map){this.veg=[];this.jar=[false,false,false,false,false];this.proj=[];this.lobs=[];
    map.forEach((line,i)=>{const row=ROWS-1-i;for(let l=0;l<COLS;l++){const k=line[l];if(k&&k!=='.')this.addVeg(k,l,row)}})}
  addVeg(k,lane,row){const D=VEGS[k],a=D.shoot||D.lob||D.crow||D.flash;
    const hp=Math.round(D.hp*(D.mine?1:this.tw.vHp||1));this.veg.push({id:++this.id,k,lane,row,hp,max:hp,cd:a?a.cd*(.35+.15*((lane+row)%3)):0,frz:0})}
  nextRound(){this.round++;const r=this.round,R=this.rng;
    const T=this.tw,n=Math.min(29,5+r+(r>>1)+(T.add||0)),pool=T.pool&&r>=3?T.pool:r<2?'CPPKR':r<3?'CCPPKLR':r<4?'CCPPKLRH':r<6?'CCPPKLRHWM':'CCCPPKLRHWMA';
    const cells=[];for(let row=0;row<ROWS;row++)for(let l=0;l<COLS;l++)cells.push([l,row]);
    for(let i=cells.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[cells[i],cells[j]]=[cells[j],cells[i]]}
    // 後排（靠甕）放射手，前排放肉盾
    const pick=cell=>{let k=pool[Math.floor(R()*pool.length)];if(cell[1]>=4&&'WKM'.includes(k)&&R()<.6)k='C';if(cell[1]<=1&&k==='C'&&R()<.5)k='P';return k};
    this.veg=[];this.jar=[false,false,false,false,false];this.proj=[];this.lobs=[];this.z=[];
    for(let i=0;i<n;i++){const c=cells[i];this.addVeg(pick(c),c[0],c[1])}
    this.ev.push({type:'round',round:r})}
  // ---- 玩家操作 ----
  spawn(k,lane){if(this.state!=='play'||this.roundT>0)return'wait';const U=UNITS[k];
    if(!U||!this.units.includes(k))return'locked';if(lane<0||lane>=COLS)return'lane';
    if(this.jar[lane])return'broken';if(this.money<U.cost)return'money';
    this.money-=U.cost;const z={id:++this.id,k,lane,y:SPAWN,hp:U.hp,max:U.hp,armor:U.armor||0,slowT:0,stunT:0,hasteT:0,fuse:-1,ph:0,bite:false};
    this.z.push(z);this.ev.push({type:'spawn',k,lane});return'ok'}
  cast(s,lane,row){if(this.state!=='play'||this.roundT>0)return'wait';const S=SKILLS[s];
    if(!S||!this.skills.includes(s))return'locked';if(this.cd[s]>0)return'cd';if(lane<0||lane>=COLS)return'lane';
    if(S.aim==='tile'){row=Math.max(0,Math.min(ROWS-1,row|0));
      const hit=this.veg.filter(v=>Math.abs(v.lane-lane)<=1&&Math.abs(v.row-row)<=1);
      if(s==='freeze')hit.forEach(v=>v.frz=6);
      else{hit.forEach(v=>{v.hp-=400});this.veg.filter(v=>v.hp<=0).forEach(v=>this.killVeg(v))}}
    else this.z.forEach(z=>{if(z.lane===lane)z.hasteT=6});
    this.cd[s]=S.cd;this.ev.push({type:'cast',s,lane,row});return'ok'}
  // ---- 內部 ----
  front(lane,y0,fly=true){let best=null;for(const z of this.z)if(z.lane===lane&&z.hp>0&&z.y>y0&&z.y<VIEW&&(fly||!UNITS[z.k].fly)&&(!best||z.y<best.y))best=z;return best}
  hurt(z,d){if(z.hp<=0)return;if(z.armor>0){const a=Math.min(z.armor,d);z.armor-=a;d-=a;if(z.armor<=0)this.ev.push({type:'armor',lane:z.lane,y:z.y})}
    z.hp-=d;if(z.hp<=0)this.ev.push({type:'die',k:z.k,lane:z.lane,y:z.y})}
  killVeg(v){if(!this.veg.includes(v))return;this.veg.splice(this.veg.indexOf(v),1);const b=VEGS[v.k].bounty;
    this.money+=b;this.bountySum+=b;if(b)this.kills++;this.ev.push({type:'vegdie',k:v.k,lane:v.lane,row:v.row,bounty:b})}
  blast(lane,y,dmgZ,dmgV){
    if(dmgZ)for(const z of this.z)if(Math.abs(z.lane-lane)<=1&&Math.abs(z.y-y)<=1.5)this.hurt(z,dmgZ);
    if(dmgV){for(const v of this.veg)if(Math.abs(v.lane-lane)<=1&&Math.abs(v.row+.5-y)<=1.5)v.hp-=dmgV;this.veg.filter(v=>v.hp<=0).forEach(v=>this.killVeg(v))}
    this.ev.push({type:'boom',lane,y})}
  step(dt){if(this.state!=='play')return;this.t+=dt;for(const s in this.cd)this.cd[s]=Math.max(0,this.cd[s]-dt);
    if(this.roundT>0){this.roundT-=dt;if(this.roundT<=0)this.nextRound();return}
    // 蔬菜攻擊
    for(const v of this.veg){const D=VEGS[v.k],y0=v.row+.5;if(v.frz>0){v.frz-=dt;continue}
      const A=D.shoot||D.lob;
      if(A){v.cd-=dt;if(v.cd<=0){const t=this.front(v.lane,y0);if(t){v.cd=A.cd*(this.tw.vCd||1);
          if(D.shoot){this.proj.push({lane:v.lane,y:y0,y0,dmg:A.dmg,slow:A.slow||0,k:v.k});this.ev.push({type:'shoot',k:v.k})}
          else{let blk=null;for(const u of this.z)if(u.lane===v.lane&&u.hp>0&&UNITS[u.k].umb&&Math.abs(u.y-t.y)<=1.2)blk=u;
            this.lobs.push({lane:v.lane,y0,ty:t.y,tz:t,blk,t:0,T:.75,dmg:A.dmg,splash:A.splash||0,k:v.k});this.ev.push({type:'lob',k:v.k})}}else v.cd=0}}
      if(D.crow){v.cd-=dt;if(v.cd<=0){const hit=this.z.filter(z=>z.lane===v.lane&&!UNITS[z.k].fly&&!UNITS[z.k].heavy&&z.y>y0&&z.y<=y0+D.crow.range+.5);
        if(hit.length){hit.forEach(z=>{z.y=Math.min(SPAWN,z.y+D.crow.push);z.fuse=-1});v.cd=D.crow.cd;this.ev.push({type:'crow',lane:v.lane,row:v.row})}else v.cd=0}}
      if(D.flash){v.cd-=dt;if(v.cd<=0){const hit=this.z.filter(z=>Math.abs(z.lane-v.lane)<=1&&z.y>y0&&z.y<=y0+D.flash.range+.5);
        if(hit.length){hit.forEach(z=>z.stunT=Math.max(z.stunT,D.flash.stun));v.cd=D.flash.cd;this.ev.push({type:'flash',lane:v.lane,row:v.row})}else v.cd=0}}
      if(D.trap)for(const z of this.z)if(z.lane===v.lane&&!UNITS[z.k].fly&&Math.floor(z.y)===v.row)this.hurt(z,D.trap.dps*dt)}
    // 子彈
    for(let i=this.proj.length-1;i>=0;i--){const p=this.proj[i];p.y+=7*dt;const t=this.front(p.lane,p.y0);
      if(t&&t.y-.35<=p.y){this.hurt(t,p.dmg);if(p.slow)t.slowT=p.slow;this.ev.push({type:'hit',k:p.k,lane:p.lane,y:t.y});this.proj.splice(i,1)}
      else if(p.y>VIEW)this.proj.splice(i,1)}
    for(let i=this.lobs.length-1;i>=0;i--){const b=this.lobs[i];b.t+=dt;if(b.tz.hp>0)b.ty=b.tz.y;if(b.t<b.T)continue;this.lobs.splice(i,1);
      if(b.blk&&b.blk.hp>0){this.ev.push({type:'clang',lane:b.lane,y:b.blk.y});continue}
      if(b.splash){for(const z of this.z)if((z.lane-b.lane)**2+(z.y-b.ty)**2<=b.splash*b.splash+.1)this.hurt(z,b.dmg)}
      else if(b.tz.hp>0)this.hurt(b.tz,b.dmg);
      this.ev.push({type:'hit',k:b.k,lane:b.lane,y:b.ty})}
    // 殭屍
    for(const z of this.z){if(z.hp<=0)continue;const U=UNITS[z.k];
      if(U.heal)for(const o of this.z)if(o!==z&&o.hp>0&&Math.abs(o.lane-z.lane)<=1&&Math.abs(o.y-z.y)<=1.6)o.hp=Math.min(o.max,o.hp+15*dt);
      z.slowT=Math.max(0,z.slowT-dt);z.hasteT=Math.max(0,z.hasteT-dt);z.bite=false;
      if(z.stunT>0){z.stunT-=dt;continue}
      if(z.fuse>=0){z.fuse-=dt;if(z.fuse<0){z.hp=0;this.blast(z.lane,z.y-.6,0,600)}continue}
      const sp=U.sp*(this.tw.zSp||1)*(z.slowT>0?.5:1)*(z.hasteT>0?2:1);let ny=z.y-sp*dt;
      if(!U.fly){let blk=null;for(const v of this.veg)if(v.lane===z.lane&&v.k!=='R'&&v.row<z.y&&(!blk||v.row>blk.row))blk=v;
        if(blk&&ny<=blk.row+1+REACH){ny=Math.max(ny,Math.min(z.y,blk.row+1+REACH));{
            if(blk.k==='A'){this.veg.splice(this.veg.indexOf(blk),1);this.blast(z.lane,blk.row+.5,VEGS.A.mine.dmg,0);continue}
            if(U.boom){z.fuse=1;this.ev.push({type:'fuse',lane:z.lane});continue}
            z.bite=true;blk.hp-=U.bite*(this.tw.bite||1)*(z.hasteT>0?2:1)*dt;if(blk.hp<=0)this.killVeg(blk)}}}
      z.ph+=(z.y-ny);z.y=ny;
      if(z.y<=0){z.hp=0;z.gone=true;if(!this.jar[z.lane]){this.jar[z.lane]=true;this.jarsBroken++;this.ev.push({type:'jar',lane:z.lane,n:this.jarsBroken})}}}
    this.z=this.z.filter(z=>z.hp>0);
    // 勝負
    if(this.jar.every(Boolean)){
      if(this.endless){this.cleared=this.round;this.money+=Math.round(ENDLESS.bonus(this.round)*(this.tw.money||1));this.z=[];this.proj=[];this.lobs=[];this.roundT=2.5;this.ev.push({type:'clear',round:this.round,bonus:ENDLESS.bonus(this.round)})}
      else{this.state='win';this.stars=starsOf(this.money,this.budget);this.ev.push({type:'win',stars:this.stars})}
      return}
    if(!this.z.length&&this.money<this.minCost){this.stuckT+=dt;if(this.stuckT>1.2){this.state='lose';this.ev.push({type:'lose'})}}else this.stuckT=0}
  summary(){return{score:this.score,rounds:this.cleared||0,kills:this.kills,jars:this.jarsBroken}}
}
return{REMIX_N,REMIX_BUDGET,remix,TWISTS,pickTwist,COLS,ROWS,SPAWN,VIEW,UNITS,UNIT_ORDER,VEGS,SKILLS,SKILL_ORDER,LEVELS,ENDLESS,endlessScore,hashStr,mulberry,unitsFor,skillsFor,starsOf,Game};
});
