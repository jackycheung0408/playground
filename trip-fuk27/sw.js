// 福岡旅帖離線用（只管 /trip-fuk27/）。有網路用最新版；沒網路，或地鐵裡訊號差超過 3 秒，就先給上次存的。
const C = 'fuk27-1', HOME = '/trip-fuk27/', KEEP = [HOME, 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-192.png?v=3', '/pwa.js'];
const FONT = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(KEEP.map(u => new Request(u, { cache: 'reload' }))))); self.skipWaiting() });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fuk27-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (FONT.test(r.url)) { e.respondWith(caches.match(r).then(m => m || net(r, r))); return }
  if (u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  if (r.mode !== 'navigate') { if (r.cache !== 'no-store') e.respondWith(net(r, r).catch(() => caches.match(r).then(m => m || Response.error()))); return }
  const live = net(r, HOME); e.waitUntil(live.catch(() => {}));
  e.respondWith((async () => {
    const old = await caches.match(HOME, { cacheName: C }); if (!old) return live;
    return Promise.race([live.then(s => s.ok ? s : old, () => old), new Promise(ok => setTimeout(() => ok(old), 3000))]);
  })());
});
async function net(r, key) { const s = await fetch(r); if (s.ok || s.type === 'opaque') { const k = s.clone(); caches.open(C).then(c => c.put(key, k)).catch(() => {}) } return s }
