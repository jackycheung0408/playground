// 猜多少錢檢查：node price/_dev/test.mjs
import fs from "fs";import path from "path";import vm from "vm";import {fileURLToPath} from "url";
import {text,rows} from "./tools/build.mjs";
const dir=fileURLToPath(new URL("../",import.meta.url)),rd=f=>fs.readFileSync(path.join(dir,f),"utf8"),html=rd("index.html");
const fails=[],check=(ok,m)=>{if(!ok)fails.push(m)};
for(const m of html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g))try{new vm.Script(m[1])}catch(e){check(false,"語法錯誤："+e.message)}
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js","questions.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
JSON.parse(rd("manifest.webmanifest"));check(!/supabase|rpc\(/i.test(html),"不連 Supabase");
for(const k of html.matchAll(/ls\.(?:get|set)\('([^']+)'/g))check(k[1].startsWith("pr."),"前綴要是 pr.："+k[1]);
check(rd("questions.js")===text,"questions.js 不是最新，跑 _dev/tools/build.mjs");
const core=html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];check(!/document\.|window\.|localStorage|Math\.random/.test(core),"核心不能碰 DOM 或 Math.random");
const ctx={};vm.createContext(ctx);vm.runInContext(rd("questions.js")+core+";this.X={BANK,daily,dayKeyAt,range,toPrice,toT,score,grade,shareText,fine}",ctx);const X=ctx.X,B=X.BANK;
// 題庫
const src=JSON.parse(rd("_dev/sources.json")),used=new Set;
check(B.length>=120,"至少 120 題，現在 "+B.length);check(new Set(B.map(q=>q.id)).size===B.length,"題號重複");check(new Set(B.map(q=>q.n)).size===B.length,"題目重複");
for(const r of rows){check(r.length===9&&r.every(Boolean),r[0]+" 欄位不齊");const s=src[r[7]];used.add(r[7]);check(s&&/^https:\/\/.+\..+/.test(s.url)&&/^\d{4}-\d\d-\d\d$/.test(s.checked),r[0]+" 沒有來源");check(Number.isInteger(+r[5])&&+r[5]>0,r[0]+" 價格不對");check("FDTL".includes(r[1]),r[0]+" 分類不對")}
for(const k in src)check(used.has(k),"來源沒人用："+k);
for(const q of B){const R=X.range(q),t=X.toT(R,q.p);check(q.p>R.lo&&q.p<R.hi,q.id+" 價格超出滑桿");check(t>.1&&t<.9,q.id+" 太靠邊 "+t.toFixed(2));
 let best=0;for(let i=0;i<=1000;i++)best=Math.max(best,X.score(q,X.toPrice(R,i/1000)));let g=X.toPrice(R,t);for(let i=0;i<40&&g!==q.p;i++){best=Math.max(best,X.score(q,g));g+=Math.sign(q.p-g)*X.fine(g)}check(best>=95||X.score(q,g)===100,q.id+" 滑不到滿分 "+best);
 check(X.score(q,q.p)===100,q.id+" 猜中要 100");check(X.score(q,q.p*2)<45&&X.score(q,q.p*2)>5,q.id+" 兩倍分數怪");check(X.score(q,q.p*1.5)>X.score(q,q.p*2)&&X.score(q,q.p*.7)>X.score(q,q.p*.4),q.id+" 越近要越高分")}
// 每日
const J=JSON.stringify,ids=k=>X.daily(k).map(q=>q.id),days=Array.from({length:800},(_,i)=>X.dayKeyAt(Date.UTC(2026,11,10+i)));
check(J(ids(days[0]))===J(ids(days[0])),"同一天要同一組");check(X.dayKeyAt(Date.UTC(2026,11,9,15,59))==="2026-12-09"&&X.dayKeyAt(Date.UTC(2026,11,9,16))==="2026-12-10","台灣午夜換日");
const last={};let gap=999,mx=0;days.forEach((d,i)=>{const a=ids(d);check(a.length===5&&new Set(a).size===5,d+" 要 5 題不重複");for(const x of a){if(x in last)gap=Math.min(gap,i-last[x]);last[x]=i}});
for(let s=0;s+60<=days.length;s+=7){const c={};days.slice(s,s+60).flatMap(ids).forEach(x=>c[x]=(c[x]||0)+1);mx=Math.max(mx,...Object.values(c))}
check(gap>=10,"同一題至少隔 10 天，現在 "+gap);check(mx<=3,"60 天內同一題最多 3 次，現在 "+mx);
const st=X.shareText("2026-12-10",[100,80,50,10,99]);check(st.includes("🟩🟨🟥⬛🟩")&&st.includes("339/500"),"分享格式");for(const q of X.daily("2026-12-10"))check(!st.includes(q.n),"分享爆雷");
if(fails.length){console.error("✗ "+fails.slice(0,20).join("\n✗ "));process.exit(1)}console.log(`✓ 猜多少錢全部通過（${B.length} 題，同題最少隔 ${gap} 天，60 天內最多 ${mx} 次）`);
