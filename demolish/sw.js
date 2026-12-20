// 物理拆樓：自己的檔案網路優先（離線用上次的）；字型先用快取；排行榜不快取
const C="demolish-v7",SHELL=["./","../pg-juice.js","../pg-font.js?v=1","../pg-pixel.css","../pg-pixel-icons.js","pixel-icons.js","index.html","core.js","app.js","manifest.webmanifest","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("demolish-")&&k!=C).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);if(r.method!="GET")return;
 if(u.origin==location.origin){e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match("./"))));return}
 if(/fonts\.(googleapis|gstatic)\.com/.test(u.hostname))e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok||res.type=="opaque"){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res})));
});
