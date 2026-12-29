// 全站離線快取（範圍＝整個網站）：首頁、人生、足球，以及共用檔（pg-board.js、pg.js、pg-install.js、封面）。
// 其他遊戲有自己的 sw.js（範圍較小，會優先），它們離線時用 caches.match 也找得到這裡存的共用檔。
// 一律網路優先，連得上就是最新版；連不上才用上次存的。改 SHELL 才把 C 加 1。
const C = 'pgroot-v14', SHELL = ['/', '/games.json', '/pwa.js', '/pg-board.js', '/pg-share.js?v=13', '/pg.js?v=7', '/pg-install.js?v=5', '/manifest.webmanifest', '/favicon.svg', '/icon-192.png'];
const FONT = /^https:\/\/cdn\.jsdelivr\.net\/gh\/ACh-K\/Cubic-11@/;
const OFF = `<!DOCTYPE html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>現在沒有網路</title><body style="margin:0;min-height:100vh;display:grid;place-content:center;gap:16px;padding:24px;box-sizing:border-box;background:#14121f;color:#eee;font:17px/1.7 system-ui,sans-serif;text-align:center"><b style="font-size:22px">這款還沒存到手機</b><span>連上網路打開一次，之後沒網路也能玩。</span><a href="/" style="color:#14121f;background:#ffd84a;padding:12px 20px;text-decoration:none;font-weight:700">看現在能玩的</a><a href="" style="color:#eee">再試一次</a></body></html>`;
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))); self.skipWaiting() });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('pgroot-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())) });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (FONT.test(r.url)) { e.respondWith(caches.match(r).then(m => m || net(r))); return }
  if (u.origin !== location.origin) return;
  e.respondWith(net(r).catch(async () => {
    const m = await caches.match(r, { ignoreSearch: true }); if (m) return m;
    return r.mode === 'navigate' ? new Response(OFF, { headers: { 'Content-Type': 'text/html;charset=utf-8' } }) : Response.error();
  }));
});
async function net(r) { const s = await fetch(r); if (s.ok || s.type === 'opaque') { const k = s.clone(); caches.open(C).then(c => c.put(r, k)).catch(() => {}) } return s }
