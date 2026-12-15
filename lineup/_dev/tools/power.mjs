// 球員戰力與身價：node lineup/_dev/tools/power.mjs（ESPN 本季聯賽數據 → lineup/power.json）
// 只存原始數據；戰力 40～99 與身價（萬歐）的公式在 lineup/logic.js 的 power()，調公式不用重抓。
// 抓不到的球員照球隊強度給基本分，不猜個人數據。
import fs from"node:fs";import{fileURLToPath}from"node:url";
const D=fileURLToPath(new URL("../../",import.meta.url)),DB=JSON.parse(fs.readFileSync(D+"players.json"));
const LG={premierLeague:"eng.1",laLiga:"esp.1",serieA:"ita.1",bundesliga:"ger.1",ligue1:"fra.1"};
const NAME={"eng.1":"English Premier League","esp.1":"LALIGA","ita.1":"Italian Serie A","ger.1":"German Bundesliga","fra.1":"French Ligue 1"};
const get=async u=>{for(let i=0;;i++)try{const r=await fetch(u,{signal:AbortSignal.timeout(20000)});if(r.status==404)return null;if(!r.ok)throw Error(r.status);return await r.json()}catch(e){if(i>2)return null;await new Promise(z=>setTimeout(z,1500*(i+1)))}};
const norm=s=>s.normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
const out={season:DB.season,updated:new Date().toISOString().slice(0,10),t:{},p:{}};   // t：隊 id→[積分/場, 已賽場數]；p：隊id|名字→[先發,進球,助攻,零封] 或 0（沒數據）。戰力和身價在 logic.js 的 power() 算let ok=0,all=0;
for(const lg of DB.leagues){const slug=LG[lg.id],st=await get(`https://site.api.espn.com/apis/v2/sports/soccer/${slug}/standings`),ppg={},gp={};
 for(const e of st.children[0].standings.entries){const v=k=>e.stats.find(s=>s.name==k)?.value||0;gp[e.team.id]=v("gamesPlayed");ppg[e.team.id]=v("points")/Math.max(1,v("gamesPlayed"))}
 for(const t of lg.teams){const ros=await get(`https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/teams/${t.id}/roster`),ids={};
  for(const a of ros?.athletes||[])ids[norm(a.displayName)]=a.id;
  out.t[t.id]=[+(ppg[t.id]??1.3).toFixed(2),gp[t.id]||0];
  const jobs=t.p.map(p=>async()=>{all++;const id=ids[norm(p[0])];let s=null;
   if(id){const o=await get(`https://site.web.api.espn.com/apis/common/v3/sports/soccer/athletes/${id}/overview`),S=o?.statistics;
    const sp=S?.splits?.find(x=>x.displayName?.includes(NAME[slug])&&x.displayName.includes(DB.season.slice(0,4)));
    if(sp){const v=n=>+sp.stats[S.names.indexOf(n)]||0;s={st:v("starts"),g:v("totalGoals"),a:v("goalAssists"),cs:v("cleanSheet")};ok++}}
   out.p[t.id+"|"+p[0]]=s?[s.st,s.g,s.a,s.cs]:0});
  for(let i=0;i<jobs.length;i+=8)await Promise.all(jobs.slice(i,i+8).map(f=>f()));
  process.stdout.write(t.zh+" ")}}
console.log("\n有本季數據",ok,"/",all);if(ok<all*.5)throw Error("數據太少，不覆蓋");
fs.writeFileSync(D+"power.json",JSON.stringify(out));
