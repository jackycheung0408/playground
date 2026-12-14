// playground 已搬到 https://playgroundtw.com ：舊網址的 Service Worker 自我移除，讓搬家頁能跑
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{try{for(const k of await caches.keys())await caches.delete(k)}catch(_){}await self.registration.unregister();for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url)})()));
self.addEventListener('fetch',()=>{});
