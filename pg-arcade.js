/* 小型 canvas 遊戲的共用外殼（復古四款起用）：畫布縮放、迴圈、開始／暫停／結算畫面、模式按鈕、回選單。
 * 頁面 DOM 由 _dev/tools/new_game.py 產生（#cv #title #modes #pz #over #slot #pause #mT #home）。
 * PGArcade({
 *   start(opt) → 狀態物件 S,  tick(dt, S),  draw(g, W, H, S 或 null, T, safe)（單位＝CSS px）,
 *   over(S) → { t 標題, d 大字, p 小字, score 數字或 null, submit(score, el) },
 *   down(x, y, id) move(x, y, id) up(id) key(code, 按下?)  modal(S) → true 時停住 tick })
 * 回傳 api：S、run、end(秒後結算)、restart()、W、H、safe */
(function () {
  'use strict';
  const $ = q => document.querySelector(q), J = window.PGJuice;
  window.PGArcade = function (o) {
    const cv = $('#cv'), g = cv.getContext('2d'), api = { S: null, run: false, paused: false, W: 0, H: 0, safe: 0, T: 0 }; let last = 0, endT = 0, opt = {}, dpr = 1;
    const pr = document.createElement('div'); pr.style.cssText = 'position:fixed;top:0;height:env(safe-area-inset-top);visibility:hidden'; document.body.append(pr);
    function size() { dpr = Math.min(2.5, devicePixelRatio || 1); api.W = innerWidth; api.H = innerHeight; api.safe = pr.offsetHeight; cv.width = Math.round(api.W * dpr); cv.height = Math.round(api.H * dpr); if (o.resize) o.resize(api.W, api.H, api.safe) }
    function ui(n) { for (const k of ['title', 'over', 'pz']) $('#' + k).hidden = k !== n; $('#pause').hidden = n !== 'play'; $('#home').hidden = n === 'play' || n === 'pz'; document.body.classList.toggle('playing', n === 'play') }
    function start(q) { opt = q || {}; api.S = o.start(opt); api.S.opt = opt; api.run = true; api.paused = false; endT = 0; ui('play'); try { goatcounter.count({ path: o.id + '-start', event: true }) } catch (e) { } }
    function pause(v) { if (!api.run || endT) return; api.paused = v; if (o.lift) o.lift(); ui(v ? 'pz' : 'play') }
    function finish() { api.run = false; endT = 0; if (o.lift) o.lift(); const r = o.over(api.S), el = $('#slot'); $('#ot').textContent = r.t; $('#od').textContent = r.d; $('#op').textContent = r.p || ''; el.innerHTML = ''; ui('over'); $('#over').scrollTop = 0; if (window.PGBoard && r.submit) try { r.submit(r.score, el) } catch (e) { } }
    const menu = () => { api.run = false; api.paused = false; if (o.menu) o.menu(); ui('title') };
    function frame(now) {
      requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (document.hidden) return; if (!api.paused) api.T += dt;
      if (api.run && !api.paused) { if (!(o.modal && o.modal(api.S))) o.tick(dt, api.S); if (endT && (endT -= dt) <= 0) { finish() } }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; o.draw(g, api.W, api.H, $('#title').hidden ? api.S : null, api.T, api.safe);
    }
    cv.addEventListener('pointerdown', e => { if (!api.run || api.paused || endT) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId) } catch (x) { } if (o.down) o.down(e.clientX, e.clientY, e.pointerId) });
    cv.addEventListener('pointermove', e => { if (api.run && o.move) o.move(e.clientX, e.clientY, e.pointerId) });
    for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (o.up) o.up(e.pointerId) });
    addEventListener('keydown', e => { if (!api.run) return; if (e.code === 'Escape' || e.code === 'KeyP') { pause(!api.paused); return } if (api.paused || endT) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (!e.repeat && o.key) o.key(e.code, true) });
    addEventListener('keyup', e => { if (o.key) o.key(e.code, false) });
    addEventListener('blur', () => o.lift && o.lift()); addEventListener('contextmenu', e => { if (api.run) e.preventDefault() }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true) });
    $('#modes').onclick = e => { const b = e.target.closest('button[data-o]'); if (b) start(JSON.parse(b.dataset.o)) };
    $('#again').onclick = () => start(opt); $('#menu').onclick = $('#quit').onclick = menu; $('#resume').onclick = () => pause(false); $('#pause').onclick = () => pause(true); $('#rank').onclick = () => { if (window.PGBoard) PGBoard.open(o.id) };
    $('#mT').append(J.muteButton()); addEventListener('resize', size); size(); ui('title'); requestAnimationFrame(frame);
    Object.assign(api, { start, end: s => { if (!endT) endT = s || .01 }, finish, menu, pause }); window.__pga = api; return api;
  };
  const ls = window.PGArcade.ls = { get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
  // 記個人最佳：回傳 [最佳, 是不是新紀錄]
  window.PGArcade.best = (id, v) => { const b = ls.get(id + '.best', 0); if (v > b) ls.set(id + '.best', v); return [Math.max(b, v), v > b] };
  window.PGArcade.rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
})();
