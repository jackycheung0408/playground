// 綁粽子檢查：node zongzi/_dev/test.mjs
import fs from "fs";import path from "path";import vm from "vm";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8");
const fails=[],check=(ok,m)=>{if(!ok)fails.push(m)};
for(const m of html.matchAll(/<script(?: id="core")?>([\s\S]*?)<\/script>/g))try{new vm.Script(m[1])}catch(e){check(false,"語法錯誤："+e.message)}
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
JSON.parse(fs.readFileSync(path.join(dir,"manifest.webmanifest")));
for(const k of html.matchAll(/ls\.(?:get|set)\('([^']+)'/g))check(/^(zz|pg)\./.test(k[1]),"localStorage 前綴要是 zz. 或 pg.："+k[1]);
const core=html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];check(!/document\.|window\.|localStorage|Math\.random/.test(core),"核心不能碰 DOM 或 Math.random");
const ctx={};vm.createContext(ctx);vm.runInContext(core+";this.X={sFold,sRice1,sRice2,sFill,sWrap,sLoops,sTie,total,grade,hangs,ropeScore,STYLES,TRAY,T,W,PER}",ctx);
const X=ctx.X;
check(Math.abs(Object.values(X.W).reduce((a,b)=>a+b,0)-1)<1e-9,"權重加總要 1");
const perfect={fold:X.sFold(X.T.fold),rice1:X.sRice1(X.T.rice1),fill:X.sFill("south",X.STYLES.south.fill),rice2:X.sRice2(X.T.rice2),wrap:X.sWrap(0),loops:X.sLoops(3),tie:X.sTie(X.T.tie)};
check(X.total(perfect)===100,"全部剛好要 100 分，實際 "+X.total(perfect));
check(X.sFold(1)===0&&X.sTie(1.01)===0&&X.sRice2(1)===0,"捲過頭／拉斷／倒滿要 0 分");
check(X.sFold(.2)===0&&X.sTie(.3)===0,"差很遠要 0 分");
check(X.sFold(X.T.fold+.06)>50&&X.sFold(X.T.fold+.06)<100,"差一點要中間分數");
check(X.sFill("north",X.STYLES.south.fill)<50,"北部粽放南部料要低分");
check(X.sFill("south",["peanut","peanut","peanut","peanut","peanut"])===20,"重複點只算一次");
for(const st of ["south","north"])for(const f of X.STYLES[st].fill)check(X.TRAY.includes(f),"料盤少了 "+f);
check(X.sLoops(3)>X.sLoops(2)&&X.sLoops(3)>X.sLoops(6),"3 圈最好");
check(X.grade(95)[0]==="完美"&&!X.hangs(40)&&X.hangs(60),"評等門檻");
check(X.ropeScore(Array(X.PER).fill(100))===1000,"一串滿分 1000（SQL 上限）");
check(X.ropeScore([100,40,80])===180,"散掉的不算分");
check(/PG\.submit\('zongzi'/.test(html),"結算要留 pg-board 送分位置");
if(fails.length){console.log("❌ 綁粽子："+fails.length+" 項失敗");fails.forEach(f=>console.log("  - "+f));process.exit(1)}
console.log("✅ 綁粽子：全部通過");
