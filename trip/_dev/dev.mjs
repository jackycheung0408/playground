// 本機預覽：node trip/_dev/dev.mjs → http://localhost:8794/trip/ 。資料放記憶體，不碰正式資料庫（規則照 trip.sql，正式規則由 sql.py test 測）
import http from 'http';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';import {randomBytes as rb} from 'crypto';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../..'),r=()=>rb(8).toString('hex'),G={},M={},T={},P={};let off=false;
const who=t=>M[T[t]],issue=m=>{const t=r();T[t]=m.id;return t};
const get=t=>{const m=who(t);if(!m)return{err:'auth'};const g=G[m.gid];return{g:g.id,ver:g.ver,data:g.data,me:m.name,mid:m.id,role:m.role,...(m.role==='admin'?{key_edit:g.ke,key_view:g.kv,members:Object.values(M).filter(x=>x.gid===g.id).map(x=>({id:x.id,name:x.name,role:x.role,reset:!x.pin}))}:{})}};
const add=(gid,name,pin,role)=>M[name+gid]={id:name+gid,gid,name,pin,role,f:0};
const F={tg_get:a=>get(a.p_t),
 tg_create:a=>{const w=a.p_who.trim();if(!w||!/^\d{4}$/.test(a.p_pin))return{err:'bad'};const g=r();G[g]={id:g,ke:r(),kv:r(),ver:0,data:a.p_data};const t=issue(add(g,w,a.p_pin,'admin'));return{...get(t),t}},
 tg_login:a=>{const g=G[a.p_g],w=a.p_who.trim();if(!g)return{err:'group'};const k=a.p_key===g.ke?'edit':a.p_key===g.kv?'view':null;let m=M[w+g.id];if(!m){if(!k)return{err:'pin'};if(!a.p_new)return{err:'new'};m=add(g.id,w,a.p_pin,k)}else if(!m.pin){if(!k)return{err:'invite'};m.pin=a.p_pin}else if(m.f>4)return{err:'lock'};else if(m.pin!==a.p_pin){m.f++;return{err:m.f>4?'lock':'pin'}}const t=issue(m);return{...get(t),t}},
 tg_put:a=>{const m=who(a.p_t);if(!m)return{err:'auth'};if(m.role==='view')return{err:'view'};const g=G[m.gid],ok=g.ver===a.p_ver;if(ok){g.data=a.p_data;g.ver++}return{...get(a.p_t),ok}},
 tg_admin:a=>{const m=who(a.p_t);if(!m||m.role!=='admin')return{err:'view'};const g=G[m.gid];if(a.p_op==='keys'){g.ke=r();g.kv=r();return get(a.p_t)}const x=M[a.p_id],n=Object.values(M).filter(y=>y.gid===g.id&&y.role==='admin').length;if(x.role==='admin'&&a.p_op!=='reset'&&n<2)return{err:'last'};if(a.p_op==='role')x.role=a.p_val;else{for(const t in T)if(T[t]===x.id)delete T[t];if(a.p_op==='del')delete M[x.id];else x.pin=null}return get(a.p_t)},
 tg_pass:a=>{const p=r();P[p]=T[a.p_t];return{p}},tg_use:a=>{const m=M[P[a.p_p]];delete P[a.p_p];if(!m)return{err:'auth'};const t=issue(m);return{...get(t),t}},tg_out:a=>{delete T[a.p_t];return null}};
const C={'.html':'text/html','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'};
http.createServer(async(q,s)=>{const u=new URL(q.url,'http://x');if(u.pathname==='/off'){off=u.search==='?1';return s.end()}
 if(u.pathname.startsWith('/rpc/')){const b=[];for await(const c of q)b.push(c);if(off){s.writeHead(503);return s.end()}s.writeHead(200,{'content-type':'application/json'});return s.end(JSON.stringify(F[u.pathname.slice(5)](JSON.parse(Buffer.concat(b)))))}
 let p=path.join(root,path.normalize(u.pathname));if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{s.writeHead(e?404:200,{'content-type':C[path.extname(p)]||'text/plain'});s.end(d)})}).listen(8794,'127.0.0.1');
