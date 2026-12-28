// 開發用：在網頁上用真的觸控事件自動打。botNight() 打完目前這一晚，回傳每種步驟做了幾次
window.botNight = (max = 6000) => { const cv = document.getElementById('cv'), n = {}; let t = 1e6, id = 7; const b = () => cv.getBoundingClientRect(), pe = (k, x, y, dt = 16) => { t += dt; const r = b(), e = new PointerEvent(k, { pointerId: id, clientX: r.left + x * __st.PX, clientY: r.top + y * __st.PX, bubbles: true }); Object.defineProperty(e, 'timeStamp', { value: t }); cv.dispatchEvent(e) }, f = (k = 1) => run(k);
  for (let g = 0; g < max && __st.S && !__st.S.over; g++) { const it = __st.active(); if (!it) { f(); continue } const L = __st.lay(), s = ST.cur(it), cx = L.cx, cy = L.by + 50, key = it.kind + it.i, i = it.i; n[key] = (n[key] || 0) + 1;
    if (s.t === 'stop') { if (it.v > .8) { pe('pointerdown', cx, cy); pe('pointerup', cx, cy) } f() }
    else if (s.t === 'hold') { pe('pointerdown', cx, cy); let k = 0; while (it.i === i && it.v < .79 && k++ < 90) f(); pe('pointerup', cx, cy); f() }
    else if (s.t === 'swipe') { const d = s.dirs[it.v], dx = d === 'r' ? 24 : d === 'l' ? -24 : 0, dy = d === 'd' ? 24 : d === 'u' ? -24 : 0; pe('pointerdown', cx, cy); pe('pointermove', cx + dx, cy + dy); pe('pointerup', cx + dx, cy + dy); f(3) }
    else if (s.t === 'shake') { pe('pointerdown', cx, cy); for (let k = 0; k < 90 && it.i === i; k++) { pe('pointermove', cx + (k % 2 ? 14 : -14), cy); f() } pe('pointerup', cx, cy) }
    else if (s.t === 'circle') { pe('pointerdown', cx + 34, cy); for (let k = 1; k < 300 && it.i === i; k++) { pe('pointermove', cx + Math.cos(k * .22) * 34, cy + Math.sin(k * .22) * 34); if (k % 2) f() } pe('pointerup', cx, cy) }
    else { __st.draw(); const w = it.need[it.i].find(x => !it.got.includes(x)), q = __st.tiles.find(a => a.n === w); if (!q) { f(); continue } pe('pointerdown', q.x + q.w / 2, q.y + q.h / 2); pe('pointerup', q.x + q.w / 2, q.y + q.h / 2); f(6) } }
  return n };
