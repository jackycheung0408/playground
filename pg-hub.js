/* 合輯店的入口頁：列出 games.json 裡 "in":"<這款 id>" 的遊戲，點了直接進原本的遊戲。用法見 relax/index.html（body 的 data-hub）。
 * 新遊戲併進來只要在 games.json 標 in，這裡會自動出現。 */
(function () {
  'use strict';
  var box = document.getElementById('list'), id = document.body.dataset.hub;
  function el(t, c, s) { var e = document.createElement(t); if (c) e.className = c; if (s) e.textContent = s; return e }
  fetch('../games.json').then(function (r) { if (!r.ok) throw 0; return r.json() }).then(function (all) {
    var gs = all.filter(function (g) { return g.in === id }), last = null;
    try { last = localStorage.getItem('pg.hub.' + id) } catch (e) { }
    gs.sort(function (a, b) { return (b.id === last) - (a.id === last) });   // 上次玩的排第一
    box.textContent = '';
    gs.forEach(function (g) {
      var a = el('a', 'g'); a.href = '../' + g.href; a.dataset.id = g.id;
      var i = el('img'); i.src = '../' + g.image; i.alt = ''; i.width = i.height = 360; var p = el('div'); p.style.cssText = 'position:relative;line-height:0'; p.append(i); a.append(p);
      var t = el('div', 't'); t.append(el('b', '', g.name), el('span', '', g.line)); a.append(t);
      if (g.id === last) p.append(el('i', 'tag', '上次玩')); else if (g.daily) p.append(el('i', 'tag', '今日挑戰'));
      a.addEventListener('click', function () { try { localStorage.setItem('pg.hub.' + id, g.id) } catch (e) { } });
      box.append(a);
    });
  }).catch(function () { box.textContent = ''; box.append(el('p', 'err', '清單載入失敗，請檢查網路後重新整理。')) });
})();
