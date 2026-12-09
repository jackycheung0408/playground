// 小豬鎮前端測試：node town/_dev/tools/town-test.mjs（在 playground 根目錄或任何地方跑都可以）
// 結構：網頁程式在 town/，測試要的 supabase／tools／docs 在 town/_dev/。test.js 讀的是「../supabase」，
// 所以在暫存資料夾裡放「town 網頁檔的複本（不含 _dev）」＋ _dev 底下各資料夾的連結，再跑複本裡的 test.js。
// 可用 TOWN_DIR 指定要測的 town 資料夾。
import fs from "fs";import os from "os";import path from "path";import {spawnSync} from "child_process";import {fileURLToPath} from "url";
const dev=fileURLToPath(new URL("../",import.meta.url)),src=process.env.TOWN_DIR||path.join(dev,"..");
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"town-test-"));
let code=1;
try{
  fs.cpSync(src,path.join(tmp,"town"),{recursive:true,filter:p=>path.basename(p)!=="_dev"});
  for(const f of fs.readdirSync(dev)){if(f=="node_modules")continue;try{fs.symlinkSync(path.join(dev,f),path.join(tmp,f))}catch(e){}}
  console.log("測試對象："+src);
  code=spawnSync("node",[path.join(tmp,"town/test.js")],{stdio:"inherit"}).status??1;
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
process.exit(code);
