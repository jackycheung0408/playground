// 畫封面：node _dev/covers/build.mjs [id…]（不給 id＝全部）→ covers/<id>.webp。需要 Google Chrome。
import http from 'node:http';import fs from 'node:fs';import{fileURLToPath}from'node:url';import{open}from'./cdp.mjs';
const here=fileURLToPath(new URL('.',import.meta.url)),root=here+'../../',port=8900+process.pid%90,T={js:'text/javascript',css:'text/css',html:'text/html'};
const sv=http.createServer((q,r)=>{const f=root+decodeURIComponent(q.url.split('?')[0]).replace(/\.\./g,'').replace(/\/$/,'/index.html');fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':T[f.split('.').pop()]||'application/octet-stream'});r.end(d)})}).listen(port,'127.0.0.1');
const src='(()=>{'+['lib.js','kit.js',...fs.readdirSync(here).filter(f=>/^[a-z0-9]+\.js$/.test(f)&&f!=='lib.js'&&f!=='kit.js').sort()].map(f=>fs.readFileSync(here+f,'utf8')).join('\n')+`;window.COV=COV;window.mkCover=id=>{const c=mk(360,360),x=c.getContext('2d');x.imageSmoothingEnabled=false;for(const l of COV[id]())x.drawImage(l,0,0,360,360);return c}})();0`;
const b=await open(400,400,9500+process.pid%90);await b.go(`http://127.0.0.1:${port}/joss/`);const all=JSON.stringify([...new Set(src)].filter(c=>c>'\u2e80').join(''));await b.ev(`document.fonts.load('36px Cubic11',${all}).then(()=>0)`);await b.sl(300);await b.ev(src);
const ids=process.argv.slice(2).length?process.argv.slice(2):await b.ev('Object.keys(COV)');
for(const id of ids){try{const u=await b.ev(`mkCover('${id}').toDataURL('image/webp',1)`);const d=Buffer.from(u.split(',')[1],'base64');fs.writeFileSync(root+'covers/'+id+'.webp',d);console.log(id,(d.length/1024).toFixed(0)+'KB')}catch(e){console.log('錯誤',id,String(e.message).slice(0,300))}}
if(b.errs.length)console.log(b.errs);b.end();sv.close();process.exit();
