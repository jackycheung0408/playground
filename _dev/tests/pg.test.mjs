// 全站帳號前端 pg.js 測試（假的 localStorage／fetch，不連網）：node _dev/tests/pg.test.mjs
import fs from 'fs'; import vm from 'vm';
const src=fs.readFileSync(new URL('../../pg.js',import.meta.url),'utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'✓ ':'❌ ')+m);if(!c)fails++};
function env(store={},handler){
  const ls={_:{...store},getItem(k){return k in this._?this._[k]:null},setItem(k,v){this._[k]=String(v)},removeItem(k){delete this._[k]},key(i){return Object.keys(this._)[i]},get length(){return Object.keys(this._).length}};
  const calls=[];
  const fetch=async(url,o={})=>{calls.push({url,body:o.body?JSON.parse(o.body):null,auth:o.headers&&o.headers.Authorization,method:o.method});const [st,j]=await handler(url,o);return{ok:st<300,status:st,json:async()=>j}};
  const w={localStorage:ls,fetch,setTimeout,clearTimeout,location:{search:''},navigator:{},indexedDB:undefined,console};
  w.window=w;w.requestIdleCallback=undefined;vm.createContext(w);vm.runInContext(src,w);return{w,ls,calls}}
const user=(id,anon=true,email='')=>({id,is_anonymous:anon,email});
const tok=(id,anon=true,email='',exp=3600)=>({access_token:'at-'+id,refresh_token:'rt-'+id,expires_in:exp,user:user(id,anon,email)});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// 1. 第一次開：匿名註冊、認領舊裝置（pg.dev JSON、boba 原始字串、fb-dev、xx.dev）、暱稱
{const {w,ls,calls}=env({'pg.dev':'"dev-aaaaaaaa"','fb-dev':'dfootball123','gf.dev':'"dev-aaaaaaaa"','pg.nick':'"小明"'},async(u)=>{
  if(u.endsWith('/auth/v1/signup'))return[200,tok('u1')];if(u.endsWith('/rpc/pg_claim'))return[200,{ok:true}];return[404,{}]});
 const t=await w.PG.jwt();await wait(20);
 ok(t==='at-u1','匿名註冊拿到 JWT');
 const c=calls.find(x=>x.url.endsWith('pg_claim'));
 ok(c&&c.auth==='Bearer at-u1'&&JSON.stringify(c.body.p_devices.sort())===JSON.stringify(['dev-aaaaaaaa','dfootball123'])&&c.body.p_nick==='小明','認領送出去重的裝置編號與暱稱');
 ok(JSON.parse(ls.getItem('pg.auth')).uid==='u1','登入存 localStorage');
 await w.PG.jwt();await wait(20);ok(calls.filter(x=>x.url.endsWith('pg_claim')).length===1,'同樣裝置不重送認領');
 ok(calls.filter(x=>x.url.endsWith('signup')).length===1,'不重複註冊')}
// 2. 過期 → refresh；refresh 被拒 → 重新匿名註冊；網路斷 → 回公開金鑰
{const old={at:'old',rt:'rt-old',exp:1,uid:'u2',anon:true};
 const {w,calls}=env({'pg.auth':JSON.stringify(old),'pg.claimed':'x'},async(u)=>{if(u.includes('grant_type=refresh_token'))return[200,tok('u2')];return[200,{}]});
 ok(await w.PG.jwt()==='at-u2'&&calls.some(x=>x.url.includes('refresh_token')),'過期自動 refresh')}
{const old={at:'old',rt:'rt-bad',exp:1,uid:'u3',anon:true};
 const {w}=env({'pg.auth':JSON.stringify(old)},async(u)=>{if(u.includes('refresh_token'))return[400,{error:'invalid_grant'}];if(u.endsWith('signup'))return[200,tok('u4')];return[200,{}]});
 ok(await w.PG.jwt()==='at-u4','refresh 失效就換新訪客')}
{const {w}=env({},async()=>{throw new Error('offline')});
 ok((await w.PG.jwt()).startsWith('sb_publishable_'),'斷網回公開金鑰，遊戲照常')}
// 3. 綁信箱：沒人用 → PUT user；已有帳號 → 拿合併碼、寄登入碼；驗證後合併
{const {w,ls,calls}=env({},async(u,o)=>{
  if(u.endsWith('signup'))return[200,tok('u5')];
  if(u.endsWith('/auth/v1/user')&&o.method==='PUT'){const e=JSON.parse(o.body).email;return e==='taken@x.com'?[422,{error_code:'email_exists',msg:'A user with this email address has already been registered'}]:[200,{}]}
  if(u.endsWith('/auth/v1/verify')){const b=JSON.parse(o.body);return b.type==='email_change'?[200,tok('u5',false,'new@x.com')]:[200,tok('u9',false,'taken@x.com')]}
  if(u.endsWith('/rpc/pg_merge_start'))return[200,'CODE123'];if(u.endsWith('/rpc/pg_merge'))return[200,{ok:true,moved:3}];
  if(u.endsWith('/auth/v1/otp'))return[200,{}];return[200,{ok:true}]});
 ok((await w.PG.sendBind('new@x.com')).mode==='bind','新信箱走綁定');
 await w.PG.verifyBind('new@x.com','123456');ok(w.PG.user.anon===false&&w.PG.user.uid==='u5','綁定後同一個帳號、不再是訪客');
 await w.PG.logout();await w.PG.jwt();
 ok((await w.PG.sendBind('taken@x.com')).mode==='login'&&JSON.parse(ls.getItem('pg.merge')).c==='CODE123','信箱已有帳號：拿合併碼並寄登入碼');
 const r=await w.PG.verifyLogin('taken@x.com','654321');
 ok(w.PG.user.uid==='u9'&&r&&r.moved===3&&ls.getItem('pg.merge')===null,'信箱登入後合併訪客紀錄');
 const m=calls.find(x=>x.url.endsWith('/rpc/pg_merge'));ok(m&&m.auth==='Bearer at-u9'&&m.body.p_code==='CODE123','合併用新帳號的 JWT')}
// 4. 刪帳號清本機登入；小豬鎮綁定只送一次
{const {w,ls,calls}=env({},async(u)=>{if(u.endsWith('signup'))return[200,tok('u7')];if(u.endsWith('pg_town_link'))return[200,'ok'];if(u.endsWith('pg_delete_account'))return[200,{ok:true,towns:1}];return[200,{}]});
 await w.PG.linkTown(42,'key');await w.PG.linkTown(42,'key');
 ok(calls.filter(x=>x.url.endsWith('pg_town_link')).length===1,'小豬鎮角色同帳號只綁一次');
 const r=await w.PG.del();ok(r.towns===1&&ls.getItem('pg.auth')===null&&ls.getItem('pg.tl')===null,'刪帳號後清掉本機登入')}
// 5. 排行榜一律經 pg-board.js：它自動載入 pg.js、rpc 帶 JWT；版本號全站一致
{const pb=fs.readFileSync(new URL('../../pg-board.js',import.meta.url),'utf8');
 ok(/Authorization: 'Bearer ' \+ await tok\(\)/.test(pb)&&/pg\.js\?v=' \+ PGV/.test(pb),'pg-board.js 自動載入 pg.js 並帶 JWT');
 const v=fs.readFileSync(new URL('../../index.html',import.meta.url),'utf8').match(/pg\.js\?v=(\d+)/)[1];
 const all=[['pg-board.js',(pb.match(/PGV = (\d+)/)||[])[1]],...['index.html','account.html','football/index.html','life/index.html','town/town.js'].map(f=>[f,(fs.readFileSync(new URL('../../'+f,import.meta.url),'utf8').match(/pg\.js\?v=(\d+)/)||[])[1]])];
 ok(all.every(([,x])=>x===v),'pg.js 版本號全站一致（改 pg.js 要一起加 ?v= 與 pg-board 的 PGV）：'+all.filter(([,x])=>x!==v).map(([f])=>f).join(','));
 const sq=fs.readFileSync(new URL('../supabase/pg_scores.sql',import.meta.url),'utf8');
 ok((sq.match(/p_device := pg_me\(p_device\)/g)||[]).length===3,'pg_submit／pg_board／pg_report 都認帳號（pg_me）')}
{const a=fs.readFileSync(new URL('../../privacy.html',import.meta.url),'utf8'),b=fs.readFileSync(new URL('../../town/privacy.html',import.meta.url),'utf8'),c=fs.readFileSync(new URL('../../terms.html',import.meta.url),'utf8'),d=fs.readFileSync(new URL('../../town/terms.html',import.meta.url),'utf8');
 ok(a===b&&c===d,'條款／隱私根目錄與 town 兩份相同');ok(/刪除帳號/.test(a)&&/account\.html/.test(a),'隱私頁有刪帳號說明')}
// 6. 玩家卡：頭像清單和 SQL 一致、改資料會快取 pg.me、排行榜點名字查卡
{const {w,ls,calls}=env({},async(u)=>{if(u.endsWith('signup'))return[200,tok('u8')];if(u.endsWith('pg_profile_set'))return[200,{nick:'阿明',avatar:'fox',tag:1234}];if(u.endsWith('pg_card'))return[200,{nick:'<b>x</b>',avatar:'cat'}];return[200,{}]});
 const sq=fs.readFileSync(new URL('../supabase/pg_account.sql',import.meta.url),'utf8').match(/pg_avatars\(\)[\s\S]*?array\[([^\]]+)\]/)[1].match(/'(\w+)'/g).map(x=>x.slice(1,-1));
 ok(JSON.stringify(sq)===JSON.stringify(Object.keys(w.PG.AVATARS)),'頭像清單 pg.js 與 SQL pg_avatars() 一致');
 await w.PG.setProfile({nick:'阿明',avatar:'fox'});
 ok(JSON.parse(ls.getItem('pg.me')).avatar==='fox'&&JSON.parse(ls.getItem('pg.nick'))==='阿明','改玩家卡會快取 pg.me 與 pg.nick');
 const c=await w.PG.card('metro','k1');const cc=calls.find(x=>x.url.endsWith('pg_card'));
 ok(c&&c.nick==='<b>x</b>'&&cc&&/^Bearer sb_/.test(cc.auth),'看別人玩家卡用公開金鑰，不送自己的登入');
 const pb=fs.readFileSync(new URL('../../pg-board.js',import.meta.url),'utf8');
 ok(/PG\.card\(game, r\.k\)/.test(pb)&&/el\('button', 'pgb-nm', r\.name\)/.test(pb),'排行榜名字可點開玩家卡（名字走 textContent）');
 ok(!/innerHTML/.test(src.slice(src.indexOf('function cardEl'),src.indexOf('function showCard'))),'玩家卡不用 innerHTML（防暱稱注入）')}
console.log(fails?`❌ ${fails} 項失敗`:'✅ 全部通過');process.exit(fails?1:0);
