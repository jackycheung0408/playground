// 機器人玩家：測試和調平衡共用。策略很普通（挑最弱的一路、肉盾帶頭、符咒冷卻好就丟），
// 用來確認「正常人玩得過」，不是最佳解。
import {createRequire} from "module";const require=createRequire(import.meta.url);
export const Z=require("../engine.js");
const {UNITS,VEGS}=Z;
function laneThreat(g,l){let t=0;for(const v of g.veg){const d=Math.abs(v.lane-l);if(d===0)t+=v.hp/100+(VEGS[v.k].shoot||VEGS[v.k].lob?4:0)+(v.k==='M'||v.k==='H'?3:0);else if(d===1&&v.k==='M')t+=2}return t}
// react：幾秒想一次（新手 1、熟手 0.5）
export function play(g,maxT=900,react=.5){const dt=1/30;let next=0,target=-1;
  const has=k=>g.units.includes(k),cost=k=>UNITS[k].cost;
  while(g.state==='play'&&g.t<maxT){
    if(g.t>=next&&!(g.roundT>0)){next=g.t+react;
      const open=[0,1,2,3,4].filter(l=>!g.jar[l]);
      if(target<0||g.jar[target]){target=open.sort((a,b)=>laneThreat(g,a)-laneThreat(g,b))[0]}
      const inLane=g.z.filter(z=>z.lane===target),lv=g.veg.filter(v=>v.lane===target),th=laneThreat(g,target);
      const shooters=lv.filter(v=>VEGS[v.k].shoot||VEGS[v.k].lob).length,lobbers=lv.filter(v=>VEGS[v.k].lob).length;
      // 沒人擋的路：派最快的
      for(const l of open)if(!g.veg.some(v=>v.lane===l)&&!g.z.some(z=>z.lane===l)){g.spawn(has('slip')?'slip':'hop',l)}
      // 符咒
      const near=inLane.filter(z=>lv.some(v=>z.y-v.row<3.5)).length;
      if(has('thunder')&&g.cd.thunder<=0&&lv.length){let best=null,bv=0;for(let r=0;r<6;r++){let s=0;for(const v of g.veg)if(Math.abs(v.lane-target)<=1&&Math.abs(v.row-r)<=1)s+=Math.min(400,v.hp)*(v.lane===target?2:1);if(s>bv){bv=s;best=r}}if(bv>=700)g.cast('thunder',target,best)}
      if(has('freeze')&&g.cd.freeze<=0&&near){const s=lv.filter(v=>VEGS[v.k].shoot||VEGS[v.k].lob||v.k==='M').sort((a,b)=>b.row-a.row)[0];if(s)g.cast('freeze',target,s.row)}
      if(has('haste')&&g.cd.haste<=0&&near>=2)g.cast('haste',target);
      // 組隊：前鋒（肉盾/鞭炮）＋後排
      const want=Math.min(6,2+Math.ceil(th/8));
      const passed=inLane.some(z=>!lv.some(v=>v.row<z.y&&v.k!=='R')||UNITS[z.k].fly&&!shooters);
      if(shooters===0&&!lv.some(v=>v.k==='A'||v.k==='M'||v.k==='H')){if(!inLane.length){const k=[has('paper')&&'paper',has('slip')&&'slip','hop'].find(k=>k&&g.money>=cost(k))||'hop';g.spawn(k,target)}}
      else if(!passed&&inLane.length<want){let k='hop';
        const alive=k=>inLane.some(z=>z.k===k);
        if(shooters===0&&has('paper')&&!lv.some(v=>v.k==='A'))k='paper';
        else if(lv.some(v=>v.k==='A')&&!inLane.length)k='hop';
        else if(has('jiao')&&th>25&&!alive('jiao'))k='jiao';
        else if(has('crk')&&lv.some(v=>v.k==='C')&&!alive('crk'))k='crk';
        else if(has('umb')&&lobbers&&!alive('umb'))k='umb';
        else if(has('aunt')&&inLane.length>=3&&th>15&&!alive('aunt'))k='aunt';
        else if(has('wok'))k='wok';
        if(g.money<cost(k))k=has('wok')&&g.money>=cost('wok')?'wok':'hop';
        g.spawn(k,target)}}
    g.step(dt);g.ev.length=0}
  return g}
// 用二分搜尋找機器人剛好能過關的最低預算
export function minBudget(lv){let lo=50,hi=20000;
  const ok=b=>play(new Z.Game({level:lv,budget:b})).state==='win';
  if(!ok(hi))return Infinity;while(hi-lo>25){const m=Math.round((lo+hi)/2/25)*25;if(ok(m))hi=m;else lo=m}return hi}
