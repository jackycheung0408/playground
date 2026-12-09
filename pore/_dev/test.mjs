// 毛孔小診所檢查：node pore/_dev/test.mjs
// 檢查：程式語法、計分公式和 SQL 合理性檢查一致、排行榜只走 RPC、沒有殘留的 claude.ai 專用碼或除錯碼
import fs from "fs";import path from "path";import os from "os";import {spawnSync} from "child_process";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),html=fs.readFileSync(path.join(dir,"index.html"),"utf8"),sql=fs.readFileSync(path.join(dir,"_dev/supabase/pore_daily.sql"),"utf8");
const fails=[],check=(ok,msg)=>{if(!ok)fails.push(msg)};
const js=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join("\n;\n"),tmp=path.join(os.tmpdir(),"pore-check.js");fs.writeFileSync(tmp,js);
const r=spawnSync("node",["--check",tmp],{encoding:"utf8"});check(r.status===0,"程式語法錯誤：\n"+r.stderr);
check(!/claude\.use|__t=|DBG/.test(html),"有殘留的 claude.ai 專用碼或除錯碼");
check(/function scoreOf\(pct,sec\)\{const a=pct\*10,b=st\.rare\*150,c=Math\.round\(st\.longest\*30\),d=pct===100\?Math\.max\(0,600-sec\*2\):0/.test(html),"計分公式改了：要一起改 SQL 的 pore_sane");
check(/pct\*10 \+ rare\*150 \+ ceil\(longest\*30\) \+ 602/.test(sql),"SQL 的 pore_sane 和前端計分公式對不上");
check(/rpc\('pore_submit'/.test(html)&&/rpc\('pore_board'/.test(html)&&/rpc\('pore_report'/.test(html),"排行榜要走 pore_submit／pore_board／pore_report");
check(/Date\.now\(\)\+8\*3600e3/.test(html)&&/Asia\/Taipei/.test(sql),"每日換題要用台灣時間（前端和 SQL 都是）");
check(/maxlength="12"/.test(html)&&/char_length\(name\) between 1 and 12/.test(sql),"暱稱上限要前後端都是 12 字");
const sw=fs.readFileSync(path.join(dir,"sw.js"),"utf8");check(/supabase/.test(sw),"sw.js 不能快取排行榜");
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
if(fails.length){console.log("❌ 測試失敗：\n- "+fails.join("\n- "));process.exit(1)}console.log("✅ 全部通過");
