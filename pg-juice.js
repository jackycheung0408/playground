/* 全站共用手感：音效（Web Audio 合成，不用音檔）、震動、靜音、得分彈跳／晃動／飄字。
 * 用法：<script src="../pg-juice.js"></script>，然後
 *   PGJuice.sfx('tap'|'put'|'good'|'bad'|'win'|'coin'|'tick')   PGJuice.buzz(ms 或陣列)
 *   PGJuice.pop(el)  PGJuice.shake(el)  PGJuice.float(el, '+10', '#ffd84a')
 *   PGJuice.muteButton()  → 回傳一顆 🔊／🔇 按鈕，自己放到畫面上（已有自己靜音設定的遊戲不用）
 * 靜音全站共用 localStorage['pg.mute']；遊戲進行中不要另外跳提示。
 * iPhone 沒有 navigator.vibrate：這裡補一個（iOS 18 起點「開關」勾選框會輕震一下）。只有一種輕震，
 * 而且要在玩家點擊當下觸發才有感；計時器、碰撞這類自動事件在 iPhone 上不會震。pg-board.js 會自動載入本檔。 */
(function (root) {
  (function iosHaptic(n) {
    if (!n || typeof document === 'undefined' || typeof n.vibrate === 'function') return;
    if (!/iP(hone|ad|od)/.test(n.userAgent || '') && !(n.platform === 'MacIntel' && n.maxTouchPoints > 1)) return;
    let lb = null;
    const tick = () => { try {
      if (!lb || !lb.isConnected) { lb = document.createElement('label'); lb.setAttribute('aria-hidden', 'true'); lb.style.display = 'none';
        const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; lb.append(i); document.body.append(lb) }
      lb.click() } catch (e) {} };
    n.vibrate = p => { const a = Array.isArray(p) ? p : [p]; let t = 0;
      a.forEach((d, k) => { d = +d || 0; if (k % 2 === 0 && d > 0) { if (t) setTimeout(tick, t); else tick() } t += d }); return true };
  })(root.navigator);
  if (root.PGJuice) return;
  const K = 'pg.mute';
  let muted = false; try { muted = localStorage.getItem(K) === '1' } catch (e) {}
  let ac = null;
  const ctx = () => { if (!ac) { const A = root.AudioContext || root.webkitAudioContext; if (!A) return null; ac = new A() } if (ac.state === 'suspended') ac.resume(); return ac };
  // 瀏覽器第一次啟動聲音要 0.1～0.18 秒，若等到打中東西才啟動，畫面會停一下。改在玩家第一次點（通常是選單）就先啟動；靜音時不啟動。
  const EV = ['pointerup', 'touchend', 'click', 'keydown'], wake = () => { if (muted) return; try { const c = ctx(); if (!c || c.state === 'running') EV.forEach(e => root.removeEventListener(e, wake, true)) } catch (e) {} };
  if (typeof document !== 'undefined' && root.addEventListener) EV.forEach(e => root.addEventListener(e, wake, { capture: true, passive: true }));
  function tone(f, d = .08, type = 'triangle', v = .14, at = 0, to) {
    if (muted) return; const c = ctx(); if (!c) return;
    try { const o = c.createOscillator(), g = c.createGain(), s = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d);
      g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + d); o.connect(g).connect(c.destination); o.start(s); o.stop(s + d + .02) } catch (e) {}
  }
  const buzz = p => { if (!muted) try { navigator.vibrate && navigator.vibrate(p) } catch (e) {} };
  const T3 = [20, 40, 20, 40, 20]; // 失敗、過關：連震三下（iPhone 是三聲「喀」，比較有感）
  const S = {
    tap: () => { tone(660, .05, 'triangle', .1); buzz(8) },
    put: () => { tone(523, .07); tone(784, .09, 'triangle', .12, .06); buzz(15) },
    good: () => { tone(660, .08); tone(990, .12, 'triangle', .13, .07); buzz(20) },
    coin: () => { tone(988, .06, 'square', .06); tone(1319, .14, 'square', .06, .06); buzz(12) },
    tick: () => tone(1200, .03, 'square', .04),
    bad: () => { tone(220, .2, 'sawtooth', .07, 0, 110); buzz(T3) },
    win: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, 'triangle', .13, i * .1)); buzz(T3) }
  };
  function anim(el, frames, ms) { try { el && el.animate && el.animate(frames, { duration: ms, easing: 'cubic-bezier(.3,1.5,.5,1)' }) } catch (e) {} }
  const J = {
    sfx: n => (S[n] || S.tap)(), tone, buzz, ctx,
    get muted() { return muted },
    setMuted(m) { muted = !!m; try { localStorage.setItem(K, muted ? '1' : '0') } catch (e) {} document.querySelectorAll('.pgj-mute').forEach(b => { b.textContent = muted ? '🔇' : '🔊'; b.setAttribute('aria-pressed', muted) }) },
    pop: el => anim(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], 260),
    shake: el => anim(el, [0, -8, 7, -5, 3, 0].map(x => ({ transform: `translateX(${x}px)` })), 320),
    float(el, text, color = '#ffd84a') {
      if (!el || !document.body) return; const r = el.getBoundingClientRect(), d = document.createElement('div');
      d.textContent = text; d.setAttribute('aria-hidden', 'true');
      d.style.cssText = `position:fixed;left:${r.left + r.width / 2}px;top:${r.top}px;transform:translate(-50%,0);font:900 22px system-ui,sans-serif;color:${color};text-shadow:0 2px 0 #0008;pointer-events:none;z-index:9999`;
      document.body.append(d); try { d.animate([{ transform: 'translate(-50%,0)', opacity: 1 }, { transform: 'translate(-50%,-48px)', opacity: 0 }], { duration: 750, easing: 'ease-out' }).onfinish = () => d.remove() } catch (e) { setTimeout(() => d.remove(), 750) }
    },
    muteButton() { if (!document.getElementById('pgj-css')) { const st = document.createElement('style'); st.id = 'pgj-css'; st.textContent = '.pgj-mute{appearance:none;border:2px solid #2a2320;border-radius:0;background:#fffaf3;box-shadow:2px 2px 0 #2a2320;min-width:44px;min-height:44px;font-size:18px;line-height:1;cursor:pointer}.pgj-mute:active{transform:translate(2px,2px);box-shadow:none}'; document.head.append(st) } const b = document.createElement('button'); b.type = 'button'; b.className = 'pgj-mute'; b.setAttribute('aria-label', '音效'); b.textContent = muted ? '🔇' : '🔊'; b.setAttribute('aria-pressed', muted); b.onclick = () => { J.setMuted(!muted); if (!muted) S.tap() }; return b }
  };
  root.PGJuice = J;
})(typeof window !== 'undefined' ? window : globalThis);
