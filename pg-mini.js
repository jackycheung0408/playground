/* 短局模式：別的遊戲（寶島地產王夜市格）用 iframe 開 ../<遊戲>/?es=15 玩 15 秒，結束回報點數 0～40。
 * 每款只要在 <head> 放 <script src="../pg-mini.js?v=1"></script>；網址沒有 es= 就什麼都不做。
 * 短局不寫紀錄、不上榜。新增一款在 GAMES 加一筆：go 開局、live 正在玩嗎、over 提早結束了嗎、pts 換點數。 */
(function () {
  'use strict';
  const secs = +new URLSearchParams(location.search).get('es'); if (!secs) return;
  const id = location.pathname.split('/').filter(Boolean).filter(p => p !== 'index.html').pop();
  /* global game, state, start, BL, GF, paused, g, playing */
  const GAMES = {
    balloon: { go() { BL.DUR = secs; start('free') }, live: () => state === 'play', over: () => game.over, pts: () => game.pts * 2.5 },
    goldfish: { go() { GF.DUR = secs; GF.FRENZY = 0; start('free') }, live: () => state === 'play', over: () => game.over, pts: () => game.score / 4 },
    ring: { go() { start('free') }, live: () => !paused, over: () => game.over && !game.ring, pts: () => game.score },
    pachi: { go() { start('free') }, live: () => playing && !paused, over: () => g.over, pts: () => g.score / 15 },
    mosquito: { go() { start('free') }, live: () => !paused, over: () => !!game.over, pts: () => game.score / 10 },
    miner: { go() { window.__pga.start({}); window.__pga.S.t = secs }, live: () => window.__pga.run && !window.__pga.paused, over: () => window.__pga.S.phase !== 'play', pts: () => window.__pga.S.money / 12 }
  };
  const G = GAMES[id]; if (!G) return;
  Storage.prototype.setItem = function () { };   // 短局不改個人紀錄、圖鑑、設定
  window.goatcounter = { no_onload: true };
  const say = m => { try { parent.postMessage(Object.assign({ pgMini: id }, m), location.origin) } catch (e) { } };
  const css = document.createElement('style');
  css.textContent = '.pgt,#bPause,#pause{display:none!important}#pgm{position:fixed;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9999;padding:6px 16px;border-radius:99px;background:#ffd23a;color:#8a1c10;font:900 18px system-ui,sans-serif;border:3px solid #3a1a08;pointer-events:none;white-space:nowrap}' +
    '#pgm.end{inset:0;transform:none;border:0;border-radius:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:rgba(20,6,36,.88);color:#ffd23a;font-size:34px;pointer-events:auto}#pgm.end small{font-size:15px;color:#fff4d8}';
  addEventListener('load', () => setTimeout(() => {
    document.head.append(css);
    if (window.PGBoard) PGBoard.submit = PGBoard.submitDaily = () => { };
    if (window.goatcounter) goatcounter.count = () => { };
    const el = document.createElement('div'); el.id = 'pgm'; document.body.append(el);
    let left = secs, last = performance.now(), done = false;
    try { G.go() } catch (e) { return }
    say({ ready: 1 });
    (function tick(now) {
      if (done) return;
      const dt = Math.min(.1, Math.max(0, (now - last) / 1000)); last = now;
      if (G.live() && !document.hidden) left -= dt;
      el.textContent = `剩 ${Math.max(0, Math.ceil(left))} 秒`;
      if (left > 0 && !G.over()) return void requestAnimationFrame(tick);
      done = true; const n = Math.max(0, Math.min(40, Math.round(G.pts())));
      el.className = 'end'; el.innerHTML = `<b>${n ? `贏到 ${n} 點！` : '槓龜了'}</b><small>點一下回寶島地產王</small>`;
      let sent = false; const back = () => { if (!sent) { sent = true; say({ pts: n }) } };
      setTimeout(() => el.addEventListener('pointerdown', back), 500); setTimeout(back, 4000);
    })(last);
  }, 50));
})();
