/* 有新版時給一顆小按鈕（不擋畫面、不自動重載）：按了重新整理，接回原本那一局。 */
(function () {
  'use strict';
  const vers = html => (html.match(/[\w.-]+\.js\?v=\d+/g) || []).sort().join();
  const mine = vers([...document.scripts].map(s => s.getAttribute('src') || '').join(' '));
  const b = document.createElement('button'); b.id = 'upd'; b.hidden = true; b.textContent = '🔄 有新版，點我更新';
  b.style.cssText = 'position:fixed;left:8px;top:calc(env(safe-area-inset-top) + 190px);z-index:30;min-height:40px;padding:6px 12px;border:3px solid #5a3010;border-radius:20px;background:#ffd23a;color:#3a1a08;font:900 14px/1.2 inherit;font-family:inherit';
  document.body.append(b);
  async function check() {
    if (!b.hidden || document.hidden) return;
    try { const r = await fetch('./?u=' + Date.now(), { cache: 'no-store' }); if (r.ok) { const v = vers(await r.text()); if (v && v !== mine) b.hidden = false } } catch (e) { }
  }
  b.onclick = () => {
    const s = window.__pga && __pga.run && __pga.S;   // 正在玩才要接回去
    if (s && s.pl) try { sessionStorage.setItem('es.resume', s.online ? '#rejoin' : '#cont') } catch (e) { }
    location.reload();
  };
  setInterval(check, 5 * 60e3); document.addEventListener('visibilitychange', check); setTimeout(check, 20e3);
  // 更新完自己接回去
  addEventListener('load', () => {
    let go; try { go = sessionStorage.getItem('es.resume'); sessionStorage.removeItem('es.resume') } catch (e) { }
    const el = go && document.querySelector(go); if (el && !el.hidden) setTimeout(() => el.click(), 300);
  });
  window.ESUpdate = { check, vers };
})();
