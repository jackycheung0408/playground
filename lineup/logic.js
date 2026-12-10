// 純邏輯（網頁與測試共用）
(function(g){
const FORM={
"4-3-3":"GK|LB CB CB RB|CM DM CM|LW ST RW","4-2-3-1":"GK|LB CB CB RB|DM DM|LW AM RW|ST","4-4-2":"GK|LB CB CB RB|LW CM CM RW|ST ST",
"3-5-2":"GK|CB CB CB|LB CM DM CM RB|ST ST","3-4-3":"GK|CB CB CB|LB CM CM RB|LW ST RW","3-4-2-1":"GK|CB CB CB|LB CM CM RB|AM AM|ST",
"4-1-4-1":"GK|LB CB CB RB|DM|LW CM CM RW|ST","4-3-1-2":"GK|LB CB CB RB|CM DM CM|AM|ST ST","5-3-2":"GK|LB CB CB CB RB|CM DM CM|ST ST","5-4-1":"GK|LB CB CB CB RB|LW CM CM RW|ST"};
const ZH={GK:"門將",CB:"中衛",LB:"左後衛",RB:"右後衛",DM:"防中",CM:"中場",AM:"攻中",LW:"左翼",RW:"右翼",ST:"前鋒",D:"後衛",M:"中場",F:"前鋒"};
const NEAR={LB:["CB","RB","LW"],RB:["CB","LB","RW"],CB:["DM","LB","RB"],DM:["CM","CB"],CM:["DM","AM"],AM:["CM","LW","RW"],LW:["RW","AM","ST","LB"],RW:["LW","AM","ST","RB"],ST:["LW","RW","AM"],GK:[]};
const GROUP={LB:"D",RB:"D",CB:"D",DM:"M",CM:"M",AM:"M",LW:"F",RW:"F",ST:"F"};
// 位置合適度：3 本職、2.5 只知道大類且相符、1.5 可客串、0 不合
function fit(slot,pos){if(slot==pos)return 3;if(slot=="GK"||pos=="GK")return -5;if(GROUP[slot]==pos)return 2.5;if(/^[LR]W$/.test(slot)&&pos=="M")return 1.5;if((NEAR[slot]||[]).includes(pos))return 1.5;return 0}
function slots(f){const rows=(FORM[f]||FORM["4-3-3"]).split("|").map(r=>r.split(" ")),o=[];
 rows.forEach((r,i)=>r.forEach((pos,j)=>{const n=r.length,gap=Math.min(32,80/Math.max(1,n-1));o.push({pos,x:50+(j-(n-1)/2)*gap,y:90-i*77/(rows.length-1)})}));return o}
// 球員格式 [名字,位置,背號,國籍,隊id]
const same=(a,b)=>!!a&&!!b&&a[0]==b[0]&&a[4]==b[4];
// 自動排：GK 先，再從最合適的配；同分背號小的先
function auto(f,pl){const S=slots(f),res=Array(11).fill(null),used=new Set(),c=[];
 S.forEach((s,i)=>pl.forEach((p,j)=>c.push([fit(s.pos,p[1]),i,j])));const no=j=>pl[j][2]??999;c.sort((a,b)=>b[0]-a[0]||no(a[2])-no(b[2])||a[1]-b[1]);
 for(const[v,i,j]of c)if(!res[i]&&!used.has(j)){res[i]=pl[j];used.add(j)}return res}
// 換陣型：人留著，重新配到最合適的位置
function reform(to,ps){const keep=ps.filter(Boolean),S=slots(to),res=Array(11).fill(null),u=new Set(),c=[];
 S.forEach((s,i)=>keep.forEach((p,j)=>c.push([fit(s.pos,p[1]),i,j])));c.sort((a,b)=>b[0]-a[0]||a[2]-b[2]);
 for(const[v,i,j]of c)if(!res[i]&&!u.has(j)){res[i]=keep[j];u.add(j)}return res}
// 放人：已在場上就跟那格互換
function place(ps,i,p){const r=ps.slice(),k=r.findIndex(q=>same(q,p));if(k>=0)r[k]=r[i];r[i]=p;return r}
function swap(ps,a,b){const r=ps.slice();[r[a],r[b]]=[r[b],r[a]];return r}
const b64=s=>btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const un=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0)));
// 連結外面來的資料一律檢查
function clean(o){if(!o||typeof o!="object"||!FORM[o.f]||!Array.isArray(o.p)||o.p.length!=11)return null;const seen=new Set();
 const p=o.p.map(q=>{if(!Array.isArray(q)||typeof q[0]!="string"||!q[0]||!ZH[q[1]])return null;const id=String(q[4]||"").slice(0,12),k=q[0]+"|"+id;if(seen.has(k))return null;seen.add(k);const n=Number(q[2]);return[q[0].slice(0,40),q[1],q[2]!=null&&Number.isInteger(n)&&n>=0&&n<1000?n:null,String(q[3]||"").slice(0,20),id]});
 return{t:String(o.t||"").slice(0,12),n:String(o.n||"").slice(0,24),f:o.f,p}}
const encode=s=>b64(JSON.stringify([s.t,s.n,s.f,s.p]));
function decode(h){try{if(h.length>6000)return null;const[t,n,f,p]=JSON.parse(un(h));return clean({t,n,f,p})}catch(e){return null}}
const last=n=>{const a=n.split(" ");return a.length>1?a.slice(1).join(" "):n};
const norm=s=>s.normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/ø/g,"o").replace(/ł/g,"l").replace(/ı/g,"i");
g.LU={FORM,ZH,fit,slots,auto,reform,place,swap,same,encode,decode,clean,last,norm};
})(globalThis);
