/* 離線用：註冊全站 sw.js，並把這一頁已經載入的同站檔案存起來（第一次打開時 sw 還沒接手，不補存的話下次離線會缺檔）。
 * 首頁、人生、足球直接載入；接排行榜的遊戲由 pg-board.js 帶進來。 */
(function () {
  if (window.__pgPwa || !('serviceWorker' in navigator) || !window.isSecureContext) return; window.__pgPwa = 1;
  async function warm() {
    try {
      await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      const c = await caches.open('pgroot-v15'), o = location.origin, page = o + location.pathname;
      const id = (location.pathname.match(/^\/([a-z0-9]+)\//) || [])[1];   // 順便存這款的封面，離線首頁才有圖
      const urls = [page, ...(id ? [o + '/covers/' + id + '.webp'] : []), ...performance.getEntriesByType('resource').map(x => x.name)].filter(u => u.startsWith(o + '/') && !/\/sw\.js/.test(u));
      for (const u of new Set(urls)) if (!await c.match(u)) { try { const r = await fetch(u); if (r.ok) await c.put(u, r) } catch (e) {} }
    } catch (e) {}
  }
  const go = () => setTimeout(warm, 1500);
  document.readyState === 'complete' ? go() : addEventListener('load', go);
})();
