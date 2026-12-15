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
const FLAG_ISO={"西班牙":"ES","法國":"FR","德國":"DE","義大利":"IT","英格蘭":"ENG","巴西":"BR","荷蘭":"NL","阿根廷":"AR","葡萄牙":"PT","比利時":"BE","摩洛哥":"MA","塞內加爾":"SN","丹麥":"DK","瑞士":"CH","奧地利":"AT","瑞典":"SE","日本":"JP","克羅埃西亞":"HR","美國":"US","奈及利亞":"NG","阿爾及利亞":"DZ","波蘭":"PL","迦納":"GH","象牙海岸":"CI","塞爾維亞":"RS","挪威":"NO","蘇格蘭":"SCT","馬利":"ML","土耳其":"TR","喀麥隆":"CM","烏拉圭":"UY","威爾斯":"WLS","加拿大":"CA","希臘":"GR","哥倫比亞":"CO","喬治亞":"GE","厄瓜多":"EC","烏克蘭":"UA","阿爾巴尼亞":"AL","捷克":"CZ","科索沃":"XK","斯洛維尼亞":"SI","北愛爾蘭":"GB","民主剛果":"CD","愛爾蘭":"IE","冰島":"IS","韓國":"KR","波士尼亞":"BA","幾內亞":"GN","匈牙利":"HU","澳洲":"AU","保加利亞":"BG","斯洛伐克":"SK","羅馬尼亞":"RO","布吉納法索":"BF","墨西哥":"MX","幾內亞比索":"GW","蒙特內哥羅":"ME","突尼西亞":"TN","牙買加":"JM","巴拉圭":"PY","甘比亞":"GM","以色列":"IL","智利":"CL","埃及":"EG","芬蘭":"FI","印尼":"ID","安哥拉":"AO","委內瑞拉":"VE","加彭":"GA","多哥":"TG","俄羅斯":"RU","剛果":"CG","茅利塔尼亞":"MR","蘇利南":"SR","中非共和國":"CF","海地":"HT","多明尼加":"DO","玻利維亞":"BO","北馬其頓":"MK","瓜地洛普":"GP","尚比亞":"ZM","立陶宛":"LT","貝南":"BJ","烏茲別克":"UZ","紐西蘭":"NZ","莫三比克":"MZ","馬來西亞":"MY","肯亞":"KE","維德角":"CV","尼日":"NE","拉脫維亞":"LV","亞美尼亞":"AM","赤道幾內亞":"GQ","盧森堡":"LU","獅子山":"SL","秘魯":"PE","菲律賓":"PH","泰國":"TH","愛沙尼亞":"EE","坦尚尼亞":"TZ","馬丁尼克":"MQ","沙烏地阿拉伯":"SA","蒲隆地":"BI","約旦":"JO","哥斯大黎加":"CR"};
const SUB={ENG:"gbeng",SCT:"gbsct",WLS:"gbwls"};function flag(n){const c=FLAG_ISO[n];if(!c)return"";if(SUB[c])return"\u{1F3F4}"+[...SUB[c]].map(x=>String.fromCodePoint(0xE0000+x.charCodeAt(0))).join("")+"\u{E007F}";return[...c].map(x=>String.fromCodePoint(0x1F1E6+x.charCodeAt(0)-65)).join("")}
// ── 挑戰模式：戰力、身價、陣容分 ──
// raw＝[先發,進球,助攻,零封] 或 0；tm＝[積分/場, 已賽場數]（power.json）
function power(pos,raw,tm){const ppg=tm?tm[0]:1.3,G=Math.max(1,tm?tm[1]:1),ts=Math.max(0,Math.min(1,ppg/2.4));
 if(!raw)return Math.round(42+ts*8);const[st,g,a,cs]=raw,sh=Math.min(1,st/G),F=/^(ST|LW|RW|F|AM)$/.test(pos),Dd=/^(CB|LB|RB|D)$/.test(pos);
 const con=!st?0:pos=="GK"?cs/st:F?(g+.6*a)/st*1.6:Dd?cs/st*.8+(g+a)/st:(g*.8+a)/st*2;
 return Math.round(Math.max(40,Math.min(99,42+ts*(10+14*sh)+sh*20+Math.min(1,con)*12)))}
const price=pw=>Math.max(50,Math.round(Math.pow(Math.max(0,pw-40)/59,2.6)*1800/50)*50);   // 萬歐：40→50、80→約 650、99→1800
const BUDGET=8000,PER_CLUB=3;
const MUL=f=>f>=3?1:f>=2.5?.95:f>=1.5?.8:f>=0?.5:.2;   // 站錯位置打折
// ps：11 格球員（含 [5]=戰力）；回傳總分、花費、每格分數、違規
function judge(f,ps){const S=slots(f),each=S.map((s,i)=>ps[i]?Math.round(ps[i][5]*MUL(fit(s.pos,ps[i][1]))):0);
 const cost=ps.reduce((a,p)=>a+(p?price(p[5]):0),0),club={};ps.forEach(p=>{if(p)club[p[4]]=(club[p[4]]||0)+1});
 const over=Object.keys(club).filter(k=>club[k]>PER_CLUB),full=ps.filter(Boolean).length==11;
 return{score:each.reduce((a,b)=>a+b,0),each,cost,left:BUDGET-cost,over,full,ok:full&&cost<=BUDGET&&!over.length}}
g.LU={flag,power,price,judge,MUL,BUDGET,PER_CLUB,FORM,ZH,fit,slots,auto,reform,place,swap,same,encode,decode,clean,last,norm};
})(globalThis);
