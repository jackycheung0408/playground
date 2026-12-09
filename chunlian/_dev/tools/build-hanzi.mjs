// 產生 chunlian/hanzi.json：從 hanzi-writer-data（衍生自 Make Me a Hanzi，Arphic Public License）抓字
// 用法：node chunlian/_dev/tools/build-hanzi.mjs   （字清單從 index.html 的 CHARSET 讀）
import fs from "fs";import path from "path";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8");
const set=[...new Set([...(html.match(/const CHARSET=`([^`]*)`/)[1])].filter(c=>/\p{Script=Han}/u.test(c)))];
const out={},miss=[];
for(const c of set){const r=await fetch("https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/"+encodeURIComponent(c)+".json");
  if(!r.ok){miss.push(c);continue}const j=await r.json();
  // 座標四捨五入到整數，省空間
  out[c]={s:j.strokes.map(s=>s.replace(/(\d+\.\d+)/g,m=>Math.round(+m))),m:j.medians}}
fs.writeFileSync(path.join(dir,"hanzi.json"),JSON.stringify(out));
const lic=await (await fetch("https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/ARPHICPL.TXT")).text();
fs.writeFileSync(path.join(dir,"ARPHICPL.TXT"),lic);
console.log(Object.keys(out).length+" 字", miss.length?"缺："+miss.join(""):"", (fs.statSync(path.join(dir,"hanzi.json")).size/1024|0)+" KB");
