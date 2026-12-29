// 產生圖示：node _dev/tools/icons.mjs <id> <port>（先在專案根目錄開本機伺服器；app.js 要有 window.__icon(ctx, 是否maskable)，512×512）
import{open}from'../covers/cdp.mjs';import fs from'node:fs';import{fileURLToPath}from'node:url';
const id=process.argv[2],port=process.argv[3],root=fileURLToPath(new URL('../../',import.meta.url)),b=await open(500,500,9600+process.pid%300);await b.go(`http://127.0.0.1:${port}/${id}/`);await b.sl(1800);
for(const[n,s,m]of[['icon-512',512,0],['icon-192',192,0],['icon-maskable',512,1],['apple-touch-icon',180,0]]){const u=await b.ev(`(()=>{const a=document.createElement('canvas');a.width=a.height=512;__icon(a.getContext('2d'),${m});const c=document.createElement('canvas');c.width=c.height=${s};const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(a,0,0,${s},${s});return c.toDataURL()})()`);fs.writeFileSync(`${root}${id}/${n}.png`,Buffer.from(u.split(',')[1],'base64'))}
console.log(id,'圖示好了',b.errs);b.end();process.exit();
