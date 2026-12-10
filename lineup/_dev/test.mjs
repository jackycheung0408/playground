import fs from"node:fs";import vm from"node:vm";import assert from"node:assert";import{fileURLToPath}from"node:url";
const D=fileURLToPath(new URL("../",import.meta.url));vm.runInThisContext(fs.readFileSync(D+"logic.js","utf8"));
const L=globalThis.LU,db=JSON.parse(fs.readFileSync(D+"players.json"));const teams=db.leagues.flatMap(l=>l.teams);
assert.equal(teams.length,96);assert.equal(new Set(teams.map(t=>t.id)).size,96);
for(const f in L.FORM){const s=L.slots(f);assert.equal(s.length,11,f);assert.equal(s[0].pos,"GK");assert(s.every(p=>p.x>=10&&p.x<=90&&p.y>=12&&p.y<=90),f);
 for(let a=0;a<11;a++)for(let b=0;b<a;b++)assert(Math.abs(s[a].x-s[b].x)>=19||Math.abs(s[a].y-s[b].y)>=12,f+" 重疊")}
for(const t of teams){assert(L.FORM[t.f],t.zh+t.f);assert(/[一-鿿]/.test(t.zh),"缺中文 "+t.en);assert(/^[0-9a-f]{6}$/i.test(t.color));
 const pl=t.p.map(p=>[...p,t.id]);for(const p of pl)assert(L.ZH[p[1]],p[0]+p[1]);
 for(const f in L.FORM){const r=L.auto(f,pl);assert.equal(new Set(r).size,11,t.zh+f);assert(!r.includes(null));assert.equal(r[0][1],"GK");assert(r.slice(1).every(p=>p[1]!="GK"),t.zh+" 門將踢前場 "+f)}}
const pl=teams[0].p.map(p=>[...p,teams[0].id]),s={t:teams[0].id,n:"<b>測試é",f:"4-3-3",p:L.auto("4-3-3",pl)};
assert.deepEqual(L.decode(L.encode(s)),s);
const e={...s,p:[...s.p.slice(0,10),null]};assert.deepEqual(L.decode(L.encode(e)),e);
for(const bad of["","xx","!!","eyJ9",L.encode({...s,f:"9-9-9"}),L.encode({...s,p:[]})])assert.equal(L.decode(bad),null);
assert.equal(L.clean({...s,p:[...s.p.slice(0,10),s.p[0]]}).p[10],null);
const r=L.place(s.p,1,s.p[5]);assert.equal(r[1],s.p[5]);assert.equal(r[5],s.p[1]);
for(const f in L.FORM){const k=L.reform(f,s.p);assert.equal(new Set(k).size,11);assert.equal(k[0],s.p[0])}
assert.equal(L.last("Virgil van Dijk"),"van Dijk");assert.equal(L.norm("Ødegaard"),"odegaard");
console.log("排陣容測試全過：96 隊 × 10 陣型");
