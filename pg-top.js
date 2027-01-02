/* 共用開始頁頂列：左邊返回，右邊音效、怎麼玩。只在開始畫面顯示，遊戲中不出現。
 * <script src="../pg-top.js" data-menu="#menu" data-back=".foot a" data-snd="#bMute" data-how=".pg-rules" defer></script>
 * data-menu 開始畫面；data-back 原本的返回連結；data-snd 原本的音效鈕（juice＝直接切 pg.mute；空白＝不顯示）；
 * data-how 原本的「怎麼玩」鈕（是按鈕就幫按）或規則區塊（收進抽屜）。原本那幾個會藏起來。 */
(function () {
  const C = document.currentScript.dataset, $ = s => s ? document.querySelector(s) : null;
  const st = document.createElement('style');
  st.textContent = '.pgt{position:fixed;left:0;right:0;top:0;z-index:900;display:flex;gap:8px;align-items:center;padding:calc(8px + env(safe-area-inset-top)) 10px 0;pointer-events:none}.pgt[hidden],.pgt-sheet[hidden]{display:none}' +
    '.pgt>*{pointer-events:auto}.pgt button{width:auto!important;flex:0 0 auto!important;margin:0!important}.pgt .sp{flex:1!important;pointer-events:none}.pgt button,.pgt-sheet button{appearance:none;min-width:44px;min-height:44px;padding:0 12px;border:3px solid #2a2320;border-radius:0;background:#fffaf3;color:#2a2320;box-shadow:3px 3px 0 #2a2320;font:700 15px Cubic11,"PingFang TC",sans-serif;cursor:pointer}' +
    '.pgt-off{display:none!important}.pgt-sheet{position:fixed;inset:0;z-index:950;display:flex;align-items:center;justify-content:center;padding:16px;background:#000a}' +
    '.pgt-box{box-sizing:border-box;width:100%;max-width:360px;max-height:100%;overflow:auto;padding:16px;border:3px solid #2a2320;background:#fffaf3;color:#2a2320;box-shadow:4px 4px 0 #2a2320;font:15px/1.7 Cubic11,"PingFang TC",sans-serif;text-align:left}.pgt-box h2{margin:0 0 8px;font-size:20px;text-align:center}.pgt-box button{width:100%;margin-top:12px}';
  document.head.append(st);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e };
  const bar = el('div', 'pgt'), back = el('button', '', '← 返回'), snd = el('button'), how = el('button', '', '怎麼玩'), sheet = el('div', 'pgt-sheet'), box = el('div', 'pgt-box');
  bar.hidden = sheet.hidden = true;
  for (const b of [back, snd, how]) b.type = 'button';
  bar.append(back, el('span', 'sp'), snd, how); sheet.append(box); document.body.append(bar, sheet);
  const muted = () => !!(window.PGJuice && PGJuice.muted);
  const label = () => { const t = muted() ? '🔇' : '🔊'; if (snd.textContent !== t) snd.textContent = t; snd.setAttribute('aria-label', muted() ? '音效：關' : '音效：開') };
  back.onclick = () => { const a = $(C.back); if (a) a.click(); else location.href = '../' };
  snd.onclick = () => { const o = $(C.snd); if (o) o.click(); else if (C.snd === 'juice' && window.PGJuice) PGJuice.setMuted(!muted()); label() };
  how.onclick = () => {
    const o = $(C.how); if (!o) return;
    if (o.tagName === 'BUTTON' || o.tagName === 'A') { o.click(); sync(); return }
    const body = o.cloneNode(true); body.classList.remove('pgt-off'); body.querySelectorAll('summary').forEach(s => s.remove());
    if (body.tagName === 'DETAILS') body.open = true;
    const x = el('button', '', '知道了'); x.type = 'button'; x.onclick = () => { sheet.hidden = true };
    box.replaceChildren(el('h2', '', '怎麼玩'), body, x); sheet.hidden = false;
  };
  const shown = e => !!e && e.getClientRects().length > 0;
  function sync() {
    const on = shown($(C.menu)) && !shown($('#help'));
    if (bar.hidden === on) bar.hidden = !on;
    // 原本的按鈕只在頂列出現時藏起來（有些放在開始畫面外面，遊戲中還要用）
    for (const s of [C.back, C.snd, C.how]) { const o = $(s); if (!o) continue; o.classList.toggle('pgt-off', on);
      // 藏掉後整張卡片空了，卡片也藏
      const p = o.parentElement; if (p && p.matches('.card') && p.children.length === 1) p.classList.toggle('pgt-off', on) }
    if (!on) { if (!shown($(C.menu))) sheet.hidden = true; return }
    how.hidden = !$(C.how); snd.hidden = !(C.snd === 'juice' || $(C.snd)); label();
  }
  // 頂列壓到開始畫面的內容時，把開始畫面往下推
  function clear() {
    const m = $(C.menu); if (bar.hidden || !m) return;
    const h = bar.offsetHeight + 4, top = [...m.querySelectorAll('h1,h2,button,a')].filter(shown).reduce((y, e) => Math.min(y, e.getBoundingClientRect().top), 1e9);
    if (top < h && !m.dataset.pgt) { m.dataset.pgt = 1; const cs = getComputedStyle(m); m.style.boxSizing = 'border-box'; m.style.paddingTop = (parseFloat(cs.paddingTop) + h - top) + 'px' }
  }
  sync(); setInterval(() => { sync(); clear() }, 200);
})();
