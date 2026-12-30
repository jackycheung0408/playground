// 本局狀況公平性：每個工作跑 20 局，回傳分數中位數（test.mjs 開 3 個執行緒分攤）
import fs from "fs";import path from "path";import vm from "vm";import {workerData,parentPort} from "worker_threads";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8"),core=html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];
const ctx={};vm.createContext(ctx);vm.runInContext(core+";this.Game=Game;this.GF=GF;this.TWISTS=TWISTS;",ctx);vm.runInContext(fs.readFileSync(path.join(dir,"_dev/bot.js"),"utf8"),ctx);
const sane=s=>s.score<=3*(s.fish*40+s.gold*60+s.fish*5*Math.max(s.big-1,0))+s.fish&&s.score>=s.fish*10&&s.gold<=s.fish&&s.big<=s.fish&&s.combo<=s.fish&&s.score<=60000;
const out={};for(const {id,sk} of workerData){const tw=ctx.TWISTS.find(t=>t.id===id),sc=[],bad=[];
  for(let i=0;i<20;i++){const g=ctx.play(i*131+7,sk,tw),s=g.summary();if(!g.over||!sane(s))bad.push(JSON.stringify(s));sc.push(s.score)}
  sc.sort((a,b)=>a-b);out[id+sk]={med:sc[10],bad}}
parentPort.postMessage(out);
