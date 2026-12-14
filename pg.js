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
async function del(){const r=await rpc('pg_delete_account');save(null);['pg.claimed','pg.merge','pg.tl','pg.me'].forEach(k=>lsSet(k,null));return r}
async function linkTown(rid,pin){if(!rid||!pin)return;const k=String(rid);let m={};try{m=JSON.parse(lsGet('pg.tl')||'{}')}catch(e){}
  const s=await sess();if(!s||m[k]===s.uid)return;try{const r=await rpc('pg_town_link',{rid:+rid,pin});if(r==='ok'||r==='other'){m[k]=s.uid;lsSet('pg.tl',JSON.stringify(m))}return r}catch(e){}}
// ── 玩家卡（階段二）：頭像對照（id 清單要和 SQL pg_avatars() 一致）、改資料、彈出卡片 ──
const AVATARS={pig:'🐷',cat:'🐱',dog:'🐶',fox:'🦊',bear:'🐻',panda:'🐼',frog:'🐸',chick:'🐥',rabbit:'🐰',tiger:'🐯',koala:'🐨',monkey:'🐵',octopus:'🐙',ghost:'👻',robot:'🤖',alien:'👾'};
// 商店頭像（SQL pg_shop kind=avatar）
const SHOP_AV={av_unicorn:'🦄',av_dragon:'🐲',av_whale:'🐳',av_dino:'🦖',av_penguin:'🐧',av_owl:'🦉',av_boba:'🧋',av_crown:'👑'};
const av=id=>AVATARS[id]||SHOP_AV[id]||AVATARS.pig;
async function setProfile(o){const c=await rpc('pg_profile_set',{p_nick:o.nick??null,p_avatar:o.avatar??null,p_title:o.title??null});
  if(o.nick)lsSet('pg.nick',JSON.stringify(o.nick));lsSet('pg.me',JSON.stringify({nick:c.nick,avatar:c.avatar,tag:c.tag}));return c}
// 排行榜點名字：用 pg_board 回的 k 查玩家卡（沒登入也能看）
async function card(game,key){let r;try{r=await fetch(RPC+'pg_card',{method:'POST',headers:{apikey:K,Authorization:'Bearer '+K,'Content-Type':'application/json'},body:JSON.stringify({p_game:game,p_key:key})})}catch(e){return null}return r.ok?r.json():null}
const gcf=g=>{const B=window.PGBoard;return B?(B.conf?B.conf(g):B.GAMES&&B.GAMES[g]):null},   // conf 認得 <id>_d 今日題小榜
  gname=g=>{const G=gcf(g);return G?G.n+(G.base?'・今日題':''):g},gfmt=(g,v)=>{const G=gcf(g);try{return G?G.f(v):String(v)}catch(e){return String(v)}};
// 卡片內容（回傳元素；名字一律 textContent）
function cardEl(c){const E=(t,css,txt)=>{const e=document.createElement(t);if(css)e.style.cssText=css;if(txt!=null)e.textContent=txt;return e};
  const box=E('div','display:grid;gap:10px');
  const top=E('div','display:flex;gap:12px;align-items:center');top.append(E('div','font-size:44px;line-height:1',av(c.avatar)));
  const nm=E('div');nm.append(E('div','font-size:20px;font-weight:700;overflow-wrap:anywhere',(c.nick||'還沒取暱稱')+(c.tag?' #'+c.tag:'')));
  if(c.guest)nm.append(E('div','font-size:13px;opacity:.7','訪客（沒有玩家卡）'));
  else{if(c.title)nm.append(E('div','font-size:13px;color:#e0528a',c.title));nm.append(E('div','font-size:12px;opacity:.7',`${c.since?c.since.replace(/-/g,'/')+' 加入 · ':''}玩過 ${(c.games||[]).length} 款${c.towns?' · 小豬鎮民':''}`))}
  top.append(nm);box.append(top);
  const gs=c.games||[];if(gs.length){const ul=E('ul','list-style:none;margin:0;padding:0;display:grid;gap:4px;max-height:46vh;overflow:auto');
    gs.forEach(g=>{const li=E('li','display:flex;justify-content:space-between;gap:8px;border-top:1px solid rgba(128,128,128,.25);padding-top:4px');li.append(E('span','',gname(g.game)),E('span','font-variant-numeric:tabular-nums;opacity:.85','最佳 '+gfmt(g.game,g.best)));ul.append(li)});box.append(ul)}
  return box}
function showCard(c){if(!c)return;const old=document.getElementById('pg-card');if(old)old.remove();
  const ov=document.createElement('div');ov.id='pg-card';ov.style.cssText='position:fixed;inset:0;z-index:100000;background:rgba(10,8,20,.6);display:flex;align-items:center;justify-content:center;padding:16px;font:15px/1.5 system-ui,-apple-system,"PingFang TC","Noto Sans TC",sans-serif';
  const cd=document.createElement('div');cd.style.cssText='background:#fffaf3;color:#2a2320;width:100%;max-width:360px;padding:18px;border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.3)';
  const x=document.createElement('button');x.textContent='關閉';x.style.cssText='margin-top:12px;width:100%;min-height:44px;border:0;border-radius:10px;background:#2a2320;color:#fff;font:inherit;cursor:pointer';
  cd.append(cardEl(c),x);ov.append(cd);ov.onclick=e=>{if(e.target===ov||e.target===x)ov.remove()};document.body.append(ov)}
// 彩蛋：本機記在 pg.eggs（小豬鎮等別款遊戲直接讀），有帳號再存到伺服器解鎖稱號
function eggs(add){let a=[];try{a=JSON.parse(localStorage.getItem('pg.eggs')||'[]')}catch(e){}if(add){for(const k of add)if(!a.includes(k))a.push(k);lsSet('pg.eggs',JSON.stringify(a))}return a}
function egg(code){const had=eggs().includes(code);eggs([code]);rpc('pg_egg',{p_code:code}).catch(()=>{});return !had}
window.PG={jwt,rpc,sess,whoami:()=>rpc('pg_whoami').then(w=>{if(w&&w.card)lsSet('pg.me',JSON.stringify({nick:w.card.nick,avatar:w.card.avatar,tag:w.card.tag}));if(w&&w.eggs)eggs(w.eggs);return w}),egg,eggs,setProfile,card,cardEl,showCard,av,AVATARS,SHOP_AV,wallet:()=>rpc('pg_wallet'),buy:item=>rpc('pg_buy',{p_item:item}),sendBind,verifyBind,sendLogin,verifyLogin,logout,del,linkTown,
  get user(){return S},emailOn:EMAIL_ON||/[?&]email=1/.test(location.search)};
// 第一次開站就匿名登入（閒置時做，不擋畫面）
window.requestIdleCallback?requestIdleCallback(()=>{jwt()},{timeout:2000}):setTimeout(()=>{jwt()},1200);
})();
