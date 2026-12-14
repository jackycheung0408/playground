// Playground 全站帳號（_dev/supabase/pg_account.sql）。各遊戲用 <script src="../pg.js?v=N" defer></script> 載入，小豬鎮由 town.js 動態載入。
// 不用 supabase-js：直接打 /auth/v1。第一次開站自動匿名登入；登入資料存 localStorage pg.auth，另備份到 IndexedDB pg-bk（iOS 會清主畫面 app 的 localStorage）。
// 對外：PG.jwt()（拿不到就回公開金鑰，遊戲照常能玩）、PG.rpc(fn,body)、PG.whoami()、信箱綁定／登入、PG.logout()、PG.del()、PG.linkTown(rid,pin)。
(()=>{
if(window.PG)return;
const HOST='https://gerqdagicybtyilihvvm.supabase.co',K='sb_publishable_bPvbJFXUM_Ax2iPLeTS5zw_foV60x5y',AUTH=HOST+'/auth/v1/',RPC=HOST+'/rest/v1/rpc/';
const EMAIL_ON=false; // 信箱綁定入口（真實寄信驗證過才對外開；?email=1 強制顯示）
const now=()=>Math.floor(Date.now()/1000);
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}},lsSet=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}};
const val=k=>{const v=lsGet(k);if(v==null)return null;try{const j=JSON.parse(v);return typeof j==='string'?j:v}catch(e){return v}};
// IndexedDB 備份（最多等 700ms）
const idb=(mode,fn)=>new Promise(res=>{let done=0;const t=setTimeout(()=>{if(!done){done=1;res(null)}},700);
  try{const o=indexedDB.open('pg-bk',1);o.onupgradeneeded=()=>o.result.createObjectStore('k');
    o.onsuccess=()=>{try{const tx=o.result.transaction('k',mode),st=tx.objectStore('k'),r=fn(st);
      tx.oncomplete=()=>{if(!done){done=1;clearTimeout(t);res(r&&r.result!==undefined?r.result:null)}};tx.onerror=()=>{if(!done){done=1;clearTimeout(t);res(null)}}}catch(e){done=1;clearTimeout(t);res(null)}};
    o.onerror=()=>{if(!done){done=1;clearTimeout(t);res(null)}}}catch(e){done=1;clearTimeout(t);res(null)}});
let S=null;try{S=JSON.parse(lsGet('pg.auth')||'null')}catch(e){}
const save=s=>{S=s;lsSet('pg.auth',s?JSON.stringify(s):null);idb('readwrite',st=>s?st.put(JSON.stringify(s),'auth'):st.delete('auth'));if(s)try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}};
const keep=j=>({at:j.access_token,rt:j.refresh_token,exp:j.expires_at||now()+(j.expires_in||3600),uid:j.user&&j.user.id,anon:!!(j.user&&j.user.is_anonymous),email:(j.user&&(j.user.email||j.user.new_email))||''});
async function authPost(path,body,tok,method){let r;
  try{r=await fetch(AUTH+path,{method:method||'POST',headers:{apikey:K,'Content-Type':'application/json',Authorization:'Bearer '+(tok||K)},body:JSON.stringify(body||{})})}catch(e){const x=new Error('連不上伺服器，檢查網路後再試');x.net=1;throw x}
  const j=await r.json().catch(()=>({}));if(!r.ok){const x=new Error(j.msg||j.message||j.error_description||j.error||('HTTP '+r.status));x.st=r.status;x.code=j.error_code||j.code||'';throw x}return j}
let busy=null;
async function ensure(){
  if(!S){const b=await idb('readonly',st=>st.get('auth'));if(b)try{S=JSON.parse(b);lsSet('pg.auth',b)}catch(e){}}
  if(S&&S.exp-60>now())return S;
  if(S&&S.rt){try{save(keep(await authPost('token?grant_type=refresh_token',{refresh_token:S.rt})))}
    catch(e){if(e.net)return null;if(e.st>=400&&e.st<500)save(null);else return null}}
  if(!S){try{save(keep(await authPost('signup',{data:{}})))}catch(e){return null}}
  return S}
const sess=()=>busy||(busy=ensure().finally(()=>{busy=null}));
async function jwt(){const s=await sess();if(s)claim(s);return s?s.at:K}
async function rpc(fn,body){const t=await jwt();let r;
  try{r=await fetch(RPC+fn,{method:'POST',headers:{apikey:K,Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify(body||{})})}catch(e){throw new Error('連不上伺服器，檢查網路後再試')}
  const j=await r.json().catch(()=>null);if(!r.ok){const x=new Error((j&&j.message)||('HTTP '+r.status));x.st=r.status;throw x}return j}
// 把這台裝置的舊排行榜紀錄搬到帳號（裝置編號有變或隔天才再送一次：舊榜之後搬進 pg_scores 的列也會被補搬）
let claiming=0;
function devices(){const s=new Set();['pg.dev','fb-dev'].forEach(k=>{const v=val(k);if(v)s.add(v)});
  try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^[a-z]{2,6}\.dev$/.test(k)){const v=val(k);if(v)s.add(v)}}}catch(e){}
  return[...s].filter(d=>d.length>=8&&d.length<=40).slice(0,6)}
function claim(s){if(claiming||!s||!s.uid)return;const ds=devices(),sig=s.uid+'|'+ds.join(',')+'|'+new Date().toDateString();if(lsGet('pg.claimed')===sig)return;claiming=1;
  fetch(RPC+'pg_claim',{method:'POST',headers:{apikey:K,Authorization:'Bearer '+s.at,'Content-Type':'application/json'},body:JSON.stringify({p_devices:ds,p_nick:val('pg.nick')||null})})
    .then(r=>{if(r.ok)lsSet('pg.claimed',sig)}).catch(()=>{}).finally(()=>{claiming=0})}
// 信箱：訪客綁信箱（同一個帳號、紀錄不動）；信箱已有帳號 → 用信箱登入並把這台的訪客紀錄併過去
async function sendBind(email){const s=await sess();if(!s)throw new Error('連不上伺服器，檢查網路後再試');
  try{await authPost('user',{email},s.at,'PUT');return{mode:'bind'}}
  catch(e){if(e.code==='email_exists'||/already/i.test(e.message)){await sendLogin(email);return{mode:'login'}}throw nice(e)}}
async function verifyBind(email,token){const s=await sess();const j=await authPost('verify',{type:'email_change',email,token},s&&s.at).catch(e=>{throw nice(e)});
  if(j.access_token)save(keep(j));else{S.exp=0;await sess()}return S}
async function sendLogin(email){const s=await sess();
  if(s&&s.anon){try{lsSet('pg.merge',JSON.stringify({c:await rpc('pg_merge_start'),t:Date.now()}))}catch(e){}}
  await authPost('otp',{email,create_user:false}).catch(e=>{throw nice(e)})}
async function verifyLogin(email,token){const j=await authPost('verify',{type:'email',email,token}).catch(e=>{throw nice(e)});save(keep(j));lsSet('pg.claimed',null);
  let m=null;try{m=JSON.parse(lsGet('pg.merge')||'null')}catch(e){}lsSet('pg.merge',null);
  let r=null;if(m&&Date.now()-m.t<30*60e3){try{r=await rpc('pg_merge',{p_code:m.c})}catch(e){}}
  claim(S);return r}
function nice(e){if(e.net)return e;const m=e.message||'';
  if(e.st===429||/rate|seconds/i.test(m))return new Error('寄太多次了，請過一陣子再試');
  if(/expired|invalid|token/i.test(m))return new Error('驗證碼不對或過期了，再檢查一次或重寄');
  if(/signups not allowed|not found/i.test(m))return new Error('這個信箱還沒有帳號');
  if(/email/i.test(m)&&/valid/i.test(m))return new Error('信箱格式不對');return new Error('沒成功：'+m)}
async function logout(){const s=S;save(null);lsSet('pg.claimed',null);if(s&&!s.anon)try{await authPost('logout',{},s.at)}catch(e){}}
async function del(){const r=await rpc('pg_delete_account');save(null);['pg.claimed','pg.merge','pg.tl'].forEach(k=>lsSet(k,null));return r}
async function linkTown(rid,pin){if(!rid||!pin)return;const k=String(rid);let m={};try{m=JSON.parse(lsGet('pg.tl')||'{}')}catch(e){}
  const s=await sess();if(!s||m[k]===s.uid)return;try{const r=await rpc('pg_town_link',{rid:+rid,pin});if(r==='ok'||r==='other'){m[k]=s.uid;lsSet('pg.tl',JSON.stringify(m))}return r}catch(e){}}
window.PG={jwt,rpc,sess,whoami:()=>rpc('pg_whoami'),sendBind,verifyBind,sendLogin,verifyLogin,logout,del,linkTown,
  get user(){return S},emailOn:EMAIL_ON||/[?&]email=1/.test(location.search)};
// 第一次開站就匿名登入（閒置時做，不擋畫面）
window.requestIdleCallback?requestIdleCallback(()=>{jwt()},{timeout:2000}):setTimeout(()=>{jwt()},1200);
})();
