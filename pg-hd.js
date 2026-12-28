/* 共用高解析繪圖：跟 pg-pxart.js 同一套寫法（PXA.spr／pick／on），但用裝置原生解析度算圖，色階平滑、邊緣反鋸齒。遊戲畫面用這個，不要用像素版。
 * 座標仍是「美術單位」：HD.q＝一個單位等於幾個實體像素，換尺寸先設 HD.q 再重建圖。spr 回傳的 canvas.width／height 是美術單位，
 * 畫的時候用 HD.on(ctx) 處理過的畫筆（drawImage 會自動照單位大小畫）。f(x,y) 可回傳 '#rrggbb'、[r,g,b]、[r,g,b,a(0~1)] 或 null。 */
(function (root) {
  'use strict';
  const RGB = {}, rgb = h => typeof h !== 'string' ? h : RGB[h] || (RGB[h] = h.length === 4 ? [1, 2, 3].map(i => parseInt(h[i] + h[i], 16)) : [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 };
  const mix = (a, b, t) => { a = rgb(a); b = rgb(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] };
  const pick = (pal, v) => { const q = Math.max(0, Math.min(.9999, v)) * (pal.length - 1), i = Math.floor(q); return mix(pal[i], pal[i + 1] || pal[i], q - i) };
  // 平滑雜訊 0~1（木紋、石頭、雲）
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = hash; return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b };
  const css = c => typeof c === 'string' ? c : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${c[3] == null ? 1 : c[3]})`;
  const HD = { q: 2, rgb, hash, mix, pick, noise, css };
  HD.canvas = (w, h) => { const c = document.createElement('canvas'), q = HD.q; c.width = Math.max(1, Math.ceil(w * q)); c.height = Math.max(1, Math.ceil(h * q)); const real = [c.width, c.height]; Object.defineProperty(c, 'width', { value: w }); Object.defineProperty(c, 'height', { value: h }); c.hd = real; return c };
  HD.spr = (w, h, f) => {
    const c = HD.canvas(w, h), q = HD.q, [cw, ch] = c.hd, x = c.getContext('2d'), im = x.createImageData(cw, ch), d = im.data;
    const put = (o, p, a) => { d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = 255 * a };
    for (let j = 0, o = 0; j < ch; j++) for (let i = 0; i < cw; i++, o += 4) { const p = rgb(f((i + .5) / q - .5, (j + .5) / q - .5)); if (p) put(o, p, p[3] == null ? 1 : p[3]) }
    // 邊緣（跟鄰居差很多的點）再取 4 個子樣本平均
    const src = d.slice(), far = (a, b) => b >= 0 && b < src.length && Math.abs(src[a] - src[b]) + Math.abs(src[a + 1] - src[b + 1]) + Math.abs(src[a + 2] - src[b + 2]) + Math.abs(src[a + 3] - src[b + 3]) > 36;
    for (let j = 0, o = 0; j < ch; j++) for (let i = 0; i < cw; i++, o += 4) {
      if (!((i && far(o, o - 4)) || (i < cw - 1 && far(o, o + 4)) || far(o, o - cw * 4) || far(o, o + cw * 4))) continue;
      let r = 0, g = 0, b = 0, a = 0; for (let k = 0; k < 4; k++) { const p = rgb(f((i + (k & 1 ? .75 : .25)) / q - .5, (j + (k & 2 ? .75 : .25)) / q - .5)); if (p) { const w = p[3] == null ? 1 : p[3]; r += p[0] * w; g += p[1] * w; b += p[2] * w; a += w } }
      if (a) put(o, [r / a, g / a, b / a], a / 4); else d[o + 3] = 0;
    }
    x.putImageData(im, 0, 0); return c;
  };
  HD.patch = g => { if (g.hdOn) return g; const di = g.drawImage; g.drawImage = function (im, ...a) { return im.hd && a.length === 2 ? di.call(g, im, a[0], a[1], im.width, im.height) : di.call(g, im, ...a) }; g.hdOn = 1; return g };
  HD.on = g => {
    HD.patch(g);
    const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, Math.max(0, w), Math.max(0, h), Math.max(0, Math.min(r, w / 2, h / 2))) };
    const box = (x, y, w, h, c, r) => { if (w <= 0 || h <= 0) return; g.fillStyle = css(c); if (r) { rr(x, y, w, h, r); g.fill() } else g.fillRect(x, y, w, h) };
    // 有厚度的圓角方塊：深色細邊、上亮下暗
    const obox = (x, y, w, h, c, hi, o = '#2a1410', r = 2) => { box(x - .6, y - .6, w + 1.2, h + 1.2, o, r + .6); const G = g.createLinearGradient(0, y, 0, y + h); G.addColorStop(0, css(hi ? mix(c, hi, .75) : mix(c, '#ffffff', .15))); G.addColorStop(Math.min(.4, 3 / h), css(c)); G.addColorStop(1, css(mix(c, o, .22))); g.fillStyle = G; rr(x, y, w, h, r); g.fill() };
    const disc = (x, y, r, c) => { if (r <= 0) return; g.fillStyle = css(c); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() };
    const ball = (x, y, r, c, o) => { if (r <= 0) return; if (o) disc(x, y, r + .6, o); const G = g.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r); G.addColorStop(0, css(mix(c, '#ffffff', .75))); G.addColorStop(.35, css(mix(c, '#ffffff', .15))); G.addColorStop(1, css(mix(c, '#000000', .28))); g.fillStyle = G; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() };
    return { g, box, obox, disc, ball, rr };
  };
  root.HD = HD;
})(window);
