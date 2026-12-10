// 更新球員名單：node lineup/_dev/tools/refresh.mjs（抓 ESPN 現季五大聯賽名單 → lineup/players.json）
import fs from"node:fs";import{fileURLToPath}from"node:url";
const D=fileURLToPath(new URL("../",import.meta.url)),M=JSON.parse(fs.readFileSync(D+"names.json"));
const LG=[["premierLeague","eng.1","英超",20],["laLiga","esp.1","西甲",20],["serieA","ita.1","義甲",20],["bundesliga","ger.1","德甲",18],["ligue1","fra.1","法甲",18]];
const B="https://site.api.espn.com/apis/site/v2/sports/soccer/";
const get=async u=>{for(let i=0;;i++)try{const r=await fetch(u,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error(r.status+" "+u);return await r.json()}catch(e){if(i>2)throw e;await new Promise(z=>setTimeout(z,1500))}};
const norm=s=>s.normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
const C={G:"GK",D:"D",M:"M",F:"F"},miss=new Set(),out={leagues:[]};
for(const[id,slug,name,n]of LG){
 const r=await get(B+slug+"/teams"),ts=r.sports[0].leagues[0].teams.map(t=>t.team);
 if(ts.length!=n)throw Error(slug+" 隊數不對 "+ts.length);
 const teams=[];
 for(const t of ts){
  const d=await get(`${B}${slug}/teams/${t.id}/roster`);out.season=d.season?.displayName?.slice(0,7)||out.season;
  const k=M.teams[t.id]||{};if(!k.zh)miss.add(t.id+" "+t.displayName);
  const players=(d.athletes||[]).map(a=>[a.displayName,M.pos[norm(a.displayName)]||C[a.position?.abbreviation]||"M",a.jersey?+a.jersey:null,M.nat[a.citizenship]||a.citizenship||""]);
  teams.push({id:t.id,zh:k.zh||t.displayName,en:t.displayName,abbr:t.abbreviation,color:t.color||"444444",f:k.f||"4-2-3-1",p:players});
  await new Promise(z=>setTimeout(z,60));
 }
 out.leagues.push({id,name,teams});
}
out.updated=new Date().toISOString().slice(0,10);
const all=out.leagues.flatMap(l=>l.teams),tot=all.reduce((s,t)=>s+t.p.length,0);
console.log(out.season,all.length,"隊",tot,"人；人數過少：",all.filter(t=>t.p.length<16).map(t=>t.zh+t.p.length).join(" ")||"無");
if(miss.size)console.log("缺中文隊名：",[...miss].join("、"));
if(tot<1800||all.some(t=>t.p.length<11))throw Error("資料不完整，不覆蓋");
fs.writeFileSync(D+"../players.json",JSON.stringify(out));
