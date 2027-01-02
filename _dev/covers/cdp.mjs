// 無頭 Chrome 小工具（build.mjs、icons.mjs、各款截圖共用；shot 給絕對路徑或檔名，不含 .png；用完要 process.exit() 才會清暫存）
import {spawn} from 'child_process';import fs from 'fs';import os from 'os';
const S=os.tmpdir()+'/',sl=t=>new Promise(r=>setTimeout(r,t));
export async function open(w,h,port=9337){
 const prof=fs.mkdtempSync(os.tmpdir()+'/pgshot-'),wipe=()=>{try{p.kill('SIGKILL')}catch(e){}try{fs.rmSync(prof,{recursive:true,force:true,maxRetries:5,retryDelay:100})}catch(e){}};process.on('exit',wipe);
 const p=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--mute-audio','--remote-debugging-port='+port,'--user-data-dir='+prof,'--no-first-run','about:blank'],{stdio:'ignore'});
 let t;for(let i=0;i<60&&!t;i++){await sl(200);try{t=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type==='page')}catch(e){}}
 const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const m={},errs=[];
 ws.onmessage=e=>{const d=JSON.parse(e.data);if(d.id)m[d.id](d);else if(d.method==='Runtime.exceptionThrown')errs.push(d.params.exceptionDetails.exception?.description)};
 const c=(method,params={})=>new Promise(r=>{m[++id]=r;ws.send(JSON.stringify({id,method,params}))});
 await c('Runtime.enable');await c('Page.enable');const size=(w,h)=>c('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:2,mobile:true});await size(w,h);
 const ev=async x=>{const r=await c('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true});if(r.result.exceptionDetails)throw Error(x+' '+r.result.exceptionDetails.exception.description);return r.result.result.value};
 return{c,ev,size,errs,sl,shot:async n=>fs.writeFileSync((n[0]==='/'?'':S)+n+'.png',Buffer.from((await c('Page.captureScreenshot')).result.data,'base64')),go:async u=>{await c('Page.navigate',{url:u});await sl(1500)},end:()=>{ws.close();p.kill()}}
}
