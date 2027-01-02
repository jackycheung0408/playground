// 春聯小舖檢查：node chunlian/_dev/test.mjs
// 檢查：程式語法、計分公式和 SQL 合理性檢查一致、排行榜只走 RPC、PWA 檔案與授權檔齊全、字形資料涵蓋所有內建字；
// 再用字形資料實際跑評分核心：照中線描＝高分、反方向／筆順錯／亂畫會被抓、分數永遠在 SQL 允許的範圍內、每日字帖可重現。
import fs from "fs";import path from "path";import os from "os";import vm from "vm";import {spawnSync} from "child_process";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8"),sql=fs.readFileSync(path.join(dir,"_dev/supabase/cl_daily.sql"),"utf8");
const fails=[],check=(ok,msg)=>{if(!ok)fails.push(msg)};
const js=[...html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join("\n;\n"),tmp=path.join(os.tmpdir(),"chunlian-check.js");fs.writeFileSync(tmp,js);
const r=spawnSync("node",["--check",tmp],{encoding:"utf8"});check(r.status===0,"程式語法錯誤：\n"+r.stderr);
check(!/claude\.use|DBG|debugger|console\.log/.test(html),"有殘留的除錯碼");
check(/function charScore\(miss,qs\)\{const order=Math\.max\(0,40-10\*miss\),acc=Math\.round\(60\*/.test(html),"每字計分公式改了：要一起改 SQL 的 cl_sane");
check(/constraint cl_sane check \(score <= 400 - least\(40, miss\*10\)\)/.test(sql)&&/score between 0 and 400/.test(sql),"SQL 的 cl_sane 和前端計分公式對不上");
check(/PGBoard\.submit\('chunlian',score,/.test(html)&&/PGBoard\.submitDaily\('chunlian',score,/.test(html)&&/PGBoard\.open\('chunlian'\)/.test(html),"雙榜：自由寫送 PGBoard.submit、今日字帖送 submitDaily、🏆 開 PGBoard.open");
check(!/PGBoard\.legacy|rpc\('cl_|id="boardOv"/.test(html),"自己畫的舊榜（cl_submit／boardOv）要整段刪掉");
check(/revoke all on public\.cl_daily/.test(sql)&&/security definer/.test(sql),"SQL 要擋前端直接碰資料表");
check(/8\*3600e3/.test(html)&&/Asia\/Taipei/.test(sql),"每日換字帖要用台灣時間（前端和 SQL 都是）");
check(/char_length\(name\) between 1 and 12/.test(sql),"舊 SQL 暱稱上限 12 字（暱稱框改由 pg-board.js 處理）");
check(/'pg\.nick'/.test(html)&&/'pg\.dev'/.test(html),"暱稱／裝置要用全站共用的 pg.nick／pg.dev");
const sw=fs.readFileSync(path.join(dir,"sw.js"),"utf8");check(/supabase/.test(sw)&&/hanzi\.json/.test(sw),"sw.js 不能快取排行榜，且要快取 hanzi.json");
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js","hanzi.json","ARPHICPL.TXT"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
check(/ARPHICPL\.TXT/.test(html),"授權頁要連到 ARPHICPL.TXT");
check(/const viewLeave=to=>\{[^}]*m1Reset\(\);/.test(html)&&/\$\('#m1Start'\)\.onclick=\(\)=>\{ls\.set\('cl\.m1',W1\);draftClear\(\);/.test(html),"離開成品頁要清空手寫狀態、開始寫新的要清掉草稿");

// ---- 跑核心 ----
const core=(html.match(/<script id="core">([\s\S]*?)<\/script>/)||[])[1];
check(!!core&&!/document|window|localStorage/.test(core),"遊戲核心（script#core）不能碰 DOM");
const HZ=JSON.parse(fs.readFileSync(path.join(dir,"hanzi.json"),"utf8"));
if(core){
  const ctx={};vm.createContext(ctx);vm.runInContext(core+";Object.assign(this,{CHARSET,POOL,PHRASES,PRESETS,PRESETS5,Tracer,charScore,sumScore,dailyPhrase,dayKey,judge,grade,PRINT_SIZES,printPlan,crc32,pngWithDpi,MAXPX});",ctx);
  const {CHARSET,POOL,PHRASES,PRESETS,PRESETS5,Tracer,charScore,sumScore,dailyPhrase,dayKey}=ctx;
  const han=s=>[...s].filter(c=>/\p{Script=Han}/u.test(c));
  // 內建的字都要有字形
  const need=new Set([...han(CHARSET),...han(POOL),...PHRASES.flatMap(han),...PRESETS.flatMap(p=>han(p.up+p.down+p.top+p.fu)),...PRESETS5.flatMap(p=>han(p.up+p.down+p.top))]);
  const miss=[...need].filter(c=>!HZ[c]);check(!miss.length,"hanzi.json 缺字（跑 node chunlian/_dev/tools/build-hanzi.mjs）："+miss.join(""));
  const extra=Object.keys(HZ).filter(c=>!han(CHARSET).includes(c));check(!extra.length,"hanzi.json 有 CHARSET 沒列的字（重跑 build-hanzi）："+extra.join(""));
  // 字帖只能用安全字；每句 4 字；上下聯字數相同
  for(const p of PHRASES){check([...p].length===4,"字帖要 4 個字："+p);for(const c of p)check(POOL.includes(c),`字帖「${p}」的「${c}」不在兩岸筆順相同的字池`)}
  for(const p of [...PRESETS,...PRESETS5])check([...p.up].length===[...p.down].length&&[...p.top].length===4,"春聯上下聯字數要一樣、橫批 4 字："+p.top);
  // 字帖池避開有爭議的部件
  for(const c of "艹必火成門長馬興右有布左")check(!POOL.includes(c),"字池不該有筆順有爭議的「"+c+"」");
  // 每日字帖：同一天一樣、13 天內不重複、換日在台灣午夜
  const base=Date.UTC(2026,11,9,0,0,0)-8*3600e3;// 台灣 12/9 00:00
  check(dailyPhrase(base)===dailyPhrase(base+86399e3),"同一天（台灣時間）字帖要一樣");
  check(dayKey(base)==="2026-12-09"&&dayKey(base-1)==="2026-12-08","dayKey 要用台灣時間");
  for(let c=0;c<4;c++){const seen=new Set();for(let d=0;d<PHRASES.length;d++){const day0=Math.floor((base+8*3600e3)/86400e3);const cycStart=(Math.floor(day0/PHRASES.length)+c)*PHRASES.length;seen.add(dailyPhrase(cycStart*86400e3-8*3600e3+d*86400e3+3600e3))}check(seen.size===PHRASES.length,"每輪 13 天字帖要都不重複")}
  // 評分機器人
  const flip=m=>m.map(([x,y])=>[x,900-y]);
  const R=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(42),jit=(P,a)=>P.map(([x,y])=>[x+(R()-.5)*a,y+(R()-.5)*a]);
  const dense=P=>{const o=[];for(let i=1;i<P.length;i++)for(let k=0;k<6;k++){const t=k/6;o.push([P[i-1][0]+(P[i][0]-P[i-1][0])*t,P[i-1][1]+(P[i][1]-P[i-1][1])*t])}o.push(P[P.length-1]);return o};
  let perfect=[],sloppy=[];
  for(const ch of new Set(POOL)){const g=HZ[ch];
    // 照中線（小抖動）→ 每筆都過、高分
    let t=new Tracer(ch,g);for(const m of g.m){const r=t.add(jit(dense(flip(m)),20));if(r.r!=='ok'){check(false,`「${ch}」照字帖描卻被判 ${r.r}`);break}}
    check(t.done&&t.miss===0,`「${ch}」照描要寫完且不扣筆順分`);perfect.push(t.score().total);
    // 寫歪（整個字轉 7 度、放大 12%、偏一點）→ 仍過，但分數較低
    t=new Tracer(ch,g);let guard=0;while(!t.done&&guard++<200){t.add(jit(dense(flip(g.m[t.i])).map(([x,y])=>{const dx=x-512,dy=y-450,c=Math.cos(.12),n=Math.sin(.12);return [512+1.12*(dx*c-dy*n)+30,450+1.12*(dx*n+dy*c)-25]}),10))}sloppy.push(t.score().total);
    // 反方向寫長筆畫 → reverse
    const li=g.m.findIndex(m=>{let L=0;for(let i=1;i<m.length;i++)L+=Math.hypot(m[i][0]-m[i-1][0],m[i][1]-m[i-1][1]);return L>300});
    if(li>=0){t=new Tracer(ch,g);for(let i=0;i<li;i++)t.add(dense(flip(g.m[i])));const r=t.add(dense(flip(g.m[li])).reverse());check(r.r==='reverse',`「${ch}」第 ${li+1} 筆反著寫要判方向反了（得到 ${r.r}）`)}
    // 亂畫（畫在角落）→ miss，3 次自動補上且該筆 0 分
    t=new Tracer(ch,g);const z=[[20,20],[60,40],[90,30]];const a=t.add(z),b=t.add(z),c=t.add(z);check(a.r==='miss'&&!a.auto&&c.auto&&t.i===1&&t.q[0]===0,`「${ch}」亂畫要算錯、第 3 次幫忙補上`)}
  const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
  check(Math.min(...perfect)>=88,"照中線描的字至少要 88 分，最低 "+Math.min(...perfect));
  check(avg(sloppy)<avg(perfect)-5&&avg(sloppy)>45,`寫歪的平均（${avg(sloppy).toFixed(1)}）要明顯低於照描（${avg(perfect).toFixed(1)}）`);
  // 筆順錯：「天」先寫第二橫
  {const g=HZ['天'],t=new Tracer('天',g),r=t.add(dense(flip(g.m[1])));check(r.r==='order'&&r.j===1,"「天」先寫第二筆要判筆順錯（得到 "+r.r+"）")}
  // 隨機玩法 2000 次：分數永遠過得了 SQL 的 cl_sane
  const sane=(s,m)=>s>=0&&s<=400&&m>=0&&m<=400&&s<=400-Math.min(40,m*10);
  for(let k=0;k<2000;k++){const ph=PHRASES[k%PHRASES.length],ts=[...ph].map(c=>new Tracer(c,HZ[c]));
    for(const t of ts){let g=0;while(!t.done&&g++<300){const m=flip(HZ[t.ch].m[t.i]),u=R();if(u<.15)t.add([[R()*1000,R()*1000],[R()*1000,R()*1000]]);else if(u<.2)t.hint();else t.add(jit(dense(m),u*120))}}
    const s=sumScore(ts);if(!sane(s.score,s.miss)){check(false,`分數 ${s.score}／錯 ${s.miss} 過不了 SQL 的 cl_sane`);break}}
  check(charScore(0,[1,1,1]).total===100&&charScore(9,[0]).total===0,"每字滿分 100、最低 0");
  // 列印版：每張都不超過手機畫布上限、解析度至少 120 dpi、像素和公分對得上
  {const {PRINT_SIZES,printPlan,crc32,pngWithDpi,MAXPX}=ctx;
    for(const z of PRINT_SIZES)for(const [dir,ns] of [['v',[5,7,9]],['h',[4,5]],['fu',[1]]])for(const n of ns){const [q]=printPlan(z.id,[{key:'x',label:'x',dir,n}]);
      check(q.W*q.H<=MAXPX*1.01,`列印 ${z.id}/${dir}/${n} 字 ${q.W}×${q.H} 超過畫布上限`);check(q.dpi>=120,`列印 ${z.id}/${dir} 解析度太低：${q.dpi}`);
      check(Math.abs(q.W/q.dpi*2.54-q.wcm)<.1&&Math.abs(q.H/q.dpi*2.54-q.hcm)<.1,"列印像素和公分對不上")}
    const zlib=await import("zlib");if(zlib.crc32)check(crc32(Buffer.from("pHYs-test"))===zlib.crc32(Buffer.from("pHYs-test")),"crc32 算錯");
    // 用 node 產一張最小 PNG，插入 pHYs 後要能被解析且 dpi 正確
    const chunk=(t,d)=>{const b=Buffer.alloc(12+d.length);b.writeUInt32BE(d.length,0);b.write(t,4,"latin1");d.copy(b,8);b.writeUInt32BE(crc32(b.subarray(4,8+d.length)),8+d.length);return b};
    const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(1,0);ihdr.writeUInt32BE(1,4);ihdr[8]=8;ihdr[9]=2;
    const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",ihdr),chunk("IDAT",zlib.deflateSync(Buffer.from([0,255,0,0]))),chunk("IEND",Buffer.alloc(0))]);
    const out=Buffer.from(pngWithDpi(new Uint8Array(png),300)),i=out.indexOf("pHYs");
    check(i===37&&out.readUInt32BE(41)===11811&&out.readUInt32BE(50)===crc32(out.subarray(37,50))&&out.length===png.length+21,"pHYs 插入位置或內容不對");
    check(Buffer.from(pngWithDpi(new Uint8Array(out),150)).length===out.length,"已有 pHYs 不該再插一次")}
}
if(fails.length){console.error("✗ 春聯小舖檢查失敗：\n- "+fails.join("\n- "));process.exit(1)}
console.log("✓ 春聯小舖檢查通過");
