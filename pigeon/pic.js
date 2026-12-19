/* 鴿子餵食廣場：限時連解結算的成品圖（排過的圖形縮圖＋題數），給「曬成品圖」用 */
window.PigeonPic = {
  draw(sp, P) {
    const W = 720, H = 900, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#d9cbb0'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#2a2320'; x.fillRect(26, 196, W - 52, H - 292); x.fillStyle = '#a5553a'; x.fillRect(30, 200, W - 60, H - 300); x.fillStyle = '#eee5d0'; x.fillRect(42, 212, W - 84, H - 324);
    x.fillStyle = '#2b2418'; x.textAlign = 'center'; x.font = '900 46px Cubic11,system-ui,"PingFang TC",sans-serif'; x.fillText('鴿子餵食廣場', W / 2, 80);
    x.font = '900 64px Cubic11,system-ui,"PingFang TC",sans-serif'; x.fillStyle = '#b5651d'; x.fillText('5 分鐘排好 ' + sp.n + ' 個', W / 2, 160);
    const list = sp.got.slice(-12), n = Math.max(1, list.length), cols = n <= 4 ? 2 : n <= 9 ? 3 : 4, rows = Math.ceil(n / cols);
    const bw = (W - 104) / cols, bh = (H - 344) / Math.max(rows, 2);
    list.forEach((it, i) => {
      const xs = it.tgt.map(P.X), ys = it.tgt.map(P.Y), x0 = Math.min(...xs), y0 = Math.min(...ys), gw = Math.max(...xs) - x0 + 1, gh = Math.max(...ys) - y0 + 1;
      const bx = 52 + (i % cols) * bw, by = 222 + Math.floor(i / cols) * bh, cs = Math.min((bw - 24) / gw, (bh - 52) / gh, 46), gx = bx + (bw - cs * gw) / 2, gy = by + 10 + (bh - 52 - cs * gh) / 2;
      for (const cc of it.tgt) { const px = gx + (P.X(cc) - x0 + .5) * cs, py = gy + (P.Y(cc) - y0 + .5) * cs;
        const u = Math.max(2, Math.round(cs / 12)), rx = Math.round(px - cs * .4), ry = Math.round(py - cs * .35);
        x.fillStyle = '#2a2320'; x.fillRect(rx - u, ry - u, Math.round(cs * .8) + 2 * u, Math.round(cs * .7) + 2 * u);
        x.fillStyle = '#8b93a6'; x.fillRect(rx, ry + Math.round(cs * .2), Math.round(cs * .8), Math.round(cs * .5)); x.fillStyle = '#6a7287'; x.fillRect(rx + Math.round(cs * .4), ry, Math.round(cs * .4), Math.round(cs * .35)); x.fillStyle = '#e8a13a'; x.fillRect(rx + Math.round(cs * .8), ry + Math.round(cs * .12), u * 2, u); }
      x.fillStyle = '#5a4d38'; x.font = '800 22px Cubic11,system-ui,"PingFang TC",sans-serif'; x.fillText(it.name, bx + bw / 2, by + bh - 14);
    });
    if (!list.length) { x.fillStyle = '#5a4d38'; x.font = '800 34px Cubic11,system-ui,sans-serif'; x.fillText('鴿子們還在吃…', W / 2, H / 2); }
    x.fillStyle = '#2b2418'; x.font = '800 28px Cubic11,system-ui,"PingFang TC",sans-serif';
    x.fillText((sp.fr ? '省料 ' + sp.fr + ' 次 · ' : '') + 'playgroundtw.com/pigeon', W / 2, H - 40);
    return c;
  }
};
