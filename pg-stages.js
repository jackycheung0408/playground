/* 共用關卡地圖（闖關模式）：分章、逐關解鎖、每關 1–3 星。
 * 用法：<script src="../pg-stages.js"></script>
 *   const st = PGStages('bm', 30, { per: 10, chapters: ['第一章', …] });
 *   st.render(元素, 關卡 => 開始那一關, 關卡 => '說明文字')   畫地圖＋開始鈕
 *   st.win(關卡, 星數)   過關（只會往上記，不會降）
 *   st.stars(關卡)／st.cleared()／st.total
 * 存檔 localStorage['<前綴>.stars'] = 每關星數陣列；舊的 '<前綴>.st'（已過關數）自動轉成 1 星。 */
(function (root) {
  'use strict';
  const CSS = '.pgs-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:6px 0}' +
    '.pgs-head button{min-width:44px;min-height:44px;font:inherit;color:inherit;background:transparent;border:2px solid currentColor;cursor:pointer;padding:0 8px}' +
    '.pgs-head button:disabled{opacity:.25;cursor:default}' +
    '.pgs-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:8px 0}' +
    '.pgs-grid button{min-height:48px;font:inherit;font-size:14px;line-height:1.2;color:inherit;background:transparent;border:2px solid currentColor;padding:2px 0;cursor:pointer}' +
    '.pgs-grid small{display:block;font-size:10px;letter-spacing:1px}' +
    '.pgs-grid button.on{background:#ffc94a;color:#2a1a33;border-color:#ffc94a}' +
    '.pgs-grid button:disabled{opacity:.3;cursor:default}' +
    '.pgs-go{display:block;width:100%;min-height:48px;font:inherit;font-weight:700;background:#ffc94a;color:#2a1a33;border:0;cursor:pointer}';

  function PGStages(key, total, opt) {
    const o = opt || {}, per = o.per || 10;
    const load = () => {
      let a = null;
      try { a = JSON.parse(localStorage.getItem(key + '.stars')) } catch (e) { }
      if (!Array.isArray(a)) {
        let n = 0; try { n = +localStorage.getItem(key + '.st') || 0 } catch (e) { }
        a = Array(Math.max(0, Math.min(total, n))).fill(1);
      }
      return a.slice(0, total).map(v => Math.max(0, Math.min(3, v | 0)));
    };
    const stars = i => load()[i] || 0;
    // 已過關數＝從第 1 關連續有星的數量
    const cleared = () => { const a = load(); let n = 0; while (n < total && a[n]) n++; return n };
    const win = (i, s) => {
      const a = load(); while (a.length <= i) a.push(0);
      a[i] = Math.max(a[i], Math.max(1, Math.min(3, s | 0)));
      try { localStorage.setItem(key + '.stars', JSON.stringify(a)) } catch (e) { }
    };
    let sel = null, page = null;
    function render(el, onPlay, info) {
      if (!document.getElementById('pgs-css')) { const s = document.createElement('style'); s.id = 'pgs-css'; s.textContent = CSS; document.head.append(s) }
      const done = cleared(), cur = sel == null ? Math.min(done, total - 1) : sel;
      const pages = Math.ceil(total / per), pg = page == null ? Math.floor(cur / per) : page;
      const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (tag === 'button') e.type = 'button'; return e };
      const again = () => render(el, onPlay, info);
      const head = mk('div', 'pgs-head'), prev = mk('button', '', '◀'), next = mk('button', '', '▶');
      prev.setAttribute('aria-label', '上一章'); next.setAttribute('aria-label', '下一章');
      prev.disabled = pg === 0; next.disabled = pg === pages - 1;
      prev.onclick = () => { page = pg - 1; again() }; next.onclick = () => { page = pg + 1; again() };
      const got = load().slice(pg * per, (pg + 1) * per).reduce((a, b) => a + b, 0);
      head.append(prev, mk('span', '', ((o.chapters || [])[pg] || '第 ' + (pg + 1) + ' 章') + '　★' + got + '/' + Math.min(per, total - pg * per) * 3), next);
      const grid = mk('div', 'pgs-grid');
      for (let i = pg * per; i < Math.min(total, (pg + 1) * per); i++) {
        const b = mk('button', i === cur ? 'on' : '', i + 1), s = stars(i);
        b.append(mk('small', '', s ? '★'.repeat(s) + '☆'.repeat(3 - s) : i === done ? '挑戰' : '　'));
        b.disabled = i > done; b.onclick = () => { sel = i; again() };
        grid.append(b);
      }
      const p = mk('p', '', info ? info(cur) : ''), go = mk('button', 'pgs-go', '挑戰第 ' + (cur + 1) + ' 關');
      go.onclick = () => onPlay(cur);
      el.replaceChildren(head, grid, p, go);
    }
    return { total, stars, cleared, win, render, reset: () => { sel = page = null } };
  }
  root.PGStages = PGStages;
  if (typeof module !== 'undefined' && module.exports) module.exports = PGStages;
})(typeof window !== 'undefined' ? window : globalThis);
