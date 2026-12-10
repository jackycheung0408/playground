// 題庫：node price/_dev/tools/build.mjs  把 bank.tsv 轉成 price/questions.js
import fs from "fs";
const d=new URL("../",import.meta.url),rows=fs.readFileSync(new URL("bank.tsv",d),"utf8").split("\n").filter(l=>l&&l[0]!="#").map(l=>l.split("|"));
export const text="// 自動產生，別手改：改 _dev/bank.tsv 再跑 _dev/tools/build.mjs\nconst BANK=[\n"+rows.map(r=>JSON.stringify({id:r[0],c:r[1],e:r[2],n:r[3],d:r[4],p:+r[5],q:r[6],x:r[8]=="x"?1:0})).join(",\n")+"\n];\n";
export {rows};
if(process.argv[1]?.endsWith("build.mjs")){fs.writeFileSync(new URL("../questions.js",d),text);console.log(rows.length+" 題")}
