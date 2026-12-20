/* 全站共用：像素字體＋台灣日期。<script src="../pg-font.js"></script> 放在遊戲主程式之前。
   PGFont.family            字體清單（Cubic11 優先，找不到就退回系統字）
   PGFont.css(px, 粗細)      畫布用：ctx.font = PGFont.css(20, 700)
   畫布 ctx.font 若寫了 system-ui／sans-serif 卻沒寫 Cubic11，會自動補上；
   刻意用別的字體（書法 LXGW、等寬 monospace、已含 Cubic11）一律不動。
   PGTime.twDate(ms?)       台灣日期 'YYYY-MM-DD'（UTC+8，ms 預設現在）
   PGTime.twDay(ms?)        台灣日期的第幾天（整數，同一天同值） */
(function () {
  var F = 'Cubic11,"PingFang TC","Noto Sans TC",sans-serif';
  window.PGFont = { family: F, css: function (px, w) { return (w || 400) + ' ' + px + 'px ' + F } };
  var P = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype, d = P && Object.getOwnPropertyDescriptor(P, 'font');
  if (d && d.set && !d.set.pgFont) {
    var set = function (v) {
      if (typeof v === 'string' && !/Cubic11|LXGW|monospace/i.test(v)) v = v.replace(/(system-ui|-apple-system|sans-serif)/i, 'Cubic11,$1');
      d.set.call(this, v);
    };
    set.pgFont = true;
    Object.defineProperty(P, 'font', { configurable: true, enumerable: d.enumerable, get: d.get, set: set });
  }
  var H = 8 * 3600e3, D = 864e5;
  window.PGTime = {
    twDate: function (ms) { return new Date((ms == null ? Date.now() : ms) + H).toISOString().slice(0, 10) },
    twDay: function (ms) { return Math.floor(((ms == null ? Date.now() : ms) + H) / D) }
  };
})();
