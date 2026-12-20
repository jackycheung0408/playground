/* 全站共用離線核心。每款遊戲的 sw.js 只寫：
     const C="<game>-v<版號>",SHELL=[要預載的檔案…];
     importScripts("../pg-sw-core.js");
   （C、SHELL 要用 const／var 宣告在頂層，核心直接讀。要多快取別的網域，在 importScripts 之前加
     const PGSW_HOSTS=/網域正規式/;）
   規則：同網域＝網路優先、斷線退回快取；字型／像素字型 CDN＝快取優先；Supabase 一律不碰。
   改這份檔就是改全站離線行為，改完跑 node _dev/tests/sw.test.mjs */
(function () {
  var P = C.replace(/v\d+$/, ''), H = /fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/;
  if (typeof PGSW_HOSTS !== 'undefined') H = new RegExp(H.source + '|' + PGSW_HOSTS.source);
  var put = function (r, res) { var cp = res.clone(); caches.open(C).then(function (c) { c.put(r, cp) }) };
  self.addEventListener('install', function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(SHELL) })); self.skipWaiting() });
  self.addEventListener('activate', function (e) {
    e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf(P) == 0 && k != C }).map(function (k) { return caches.delete(k) })) }));
    self.clients.claim();
  });
  self.addEventListener('fetch', function (e) {
    var r = e.request, u = new URL(r.url);
    if (r.method != 'GET' || /supabase\.co$/.test(u.hostname)) return;
    if (u.origin == location.origin) {
      e.respondWith(fetch(r).then(function (res) { if (res.ok) put(r, res); return res })
        .catch(function () { return caches.match(r, { ignoreSearch: true }).then(function (m) { return m || caches.match('./') }) }));
      return;
    }
    if (H.test(u.hostname)) e.respondWith(caches.match(r).then(function (m) {
      return m || fetch(r).then(function (res) { if (res.ok || res.type == 'opaque') put(r, res); return res });
    }));
  });
})();
