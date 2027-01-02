/* 上班戰隊：把角色、雜兵、道具先畫成小圖存起來，之後直接貼，不用每格重畫幾百個漸層（手機會卡）。
 * 解析度照螢幕原生像素畫，貼的時候對齊像素，不會變糊。動作是循環的，一輪切成 20 幾張。
 * 魔王、機器人動作太雜不循環：只留一張，每秒重畫 24 次（換動作時馬上重畫）。 */
(function (root) {
  'use strict';
  const A = root.SQArt, TAU = Math.PI * 2, map = new Map(); let bytes = 0, made = 0;
  const CAP = (root.matchMedia && root.matchMedia('(pointer: coarse)').matches ? 90 : 220) * 1048576;
  // 每種姿勢的範圍 [左, 上, 右, 下]（量過 6 人全部姿勢再留 6 單位邊；改人物外形要重量）
  const BOX = { idle: [-38, -76, 57, 6], run: [-48, -84, 72, 8], jump: [-38, -104, 38, 8], dash: [-36, -70, 78, 8], hurt: [-46, -76, 42, 8], up: [-38, -117, 30, 8], cast: [-36, -72, 71, 8], spin: [-36, -72, 71, 8], dive: [-44, -104, 42, 8], poke: [-34, -70, 81, 8], atk: [-63, -111, 78, 10] };
  const FBOX = [-31, -80, 31, 9], LBOX = { boss: [-54, -124, 80, 14], robo: [-48, -142, 96, 10] }, IBOX = [-28, -28, 28, 28];
  const scale = m => Math.hypot(m.a, m.b);
  function paint(c, b, px, f) {
    const ox = Math.ceil(-b[0] * px), oy = Math.ceil(-b[1] * px), w = ox + Math.ceil(b[2] * px), h = oy + Math.ceil(b[3] * px);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h } const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(px, 0, 0, px, ox, oy);
    g.save(); A.use(g); f(); g.restore(); c.ox = ox; c.oy = oy; c.px = px; made++;
  }
  // 沒轉的圖對齊整數像素，轉過的照原本角度
  function blit(g, c, m) { const k = 1 / c.px, flat = !m.b && !m.c; g.save(); g.setTransform(m.a * k, m.b * k, m.c * k, m.d * k, flat ? Math.round(m.e) : m.e, flat ? Math.round(m.f) : m.f); g.drawImage(c, -c.ox, -c.oy); g.restore() }
  function get(g, key, box, px, f) {
    key += '@' + px.toFixed(2); let c = map.get(key); if (c) { map.delete(key); map.set(key, c); return c }
    c = document.createElement('canvas'); try { paint(c, box, px, f) } finally { A.use(g) } map.set(key, c); bytes += c.width * c.height * 4;
    for (const [k, o] of map) { if (bytes <= CAP || o === c) break; bytes -= o.width * o.height * 4; o.width = 0; map.delete(k) } return c;
  }
  const loop = (t, w, n) => ((Math.floor(t * w / TAU * n) % n) + n) % n;   // 現在是這一輪的第幾張

  const RUN = 18, IDLE = 20, SWAY = 10;
  // 回傳 [鍵, 範圍, 畫法]
  function heroAt(i, q, t, gray, fix) {
    const k = BOX[q.k] ? q.k : 'idle', id = 'h' + i + (gray ? 'g' : '') + k;
    if (k === 'atk') { const u = Math.round(Math.min(1, q.u || 0) * 6); return [id + q.i + '.' + u, BOX.atk, () => A.hero(i, { k, i: q.i, u: u / 6 }, u * .03, gray)] }
    const w = k === 'run' ? 11 : 7, n = k === 'run' ? RUN : k === 'idle' ? IDLE : SWAY, j = fix == null ? loop(t, w, n) : fix; return [id + j, BOX[k], () => A.hero(i, { k, loop: 1 }, j / n * TAU / w, gray)];
  }
  function foeAt(k, q, t, fix) {
    if (q.wind && k !== 'fly') return ['f' + k + 'w', FBOX, () => A.foe(k, q, 0)];
    const w = k === 'fly' ? 34 : q.move ? 8 : 5, n = k === 'fly' ? 6 : q.move ? 20 : 10, j = fix == null ? loop(t, w, n) : fix, m = q.move ? 1 : 0;
    return ['f' + k + (k === 'fly' ? q.wind ? 'w' : '' : m) + '.' + j, FBOX, () => A.foe(k, { move: m, wind: q.wind, loop: 1 }, j / n * TAU / w)];
  }
  const put = (g, [key, box, f]) => { const m = g.getTransform(); blit(g, get(g, key, box, scale(m), f), m) };

  const live = {};
  function keep(g, slot, key, t, f) {
    const m = g.getTransform(), px = scale(m), L = live[slot] || (live[slot] = { c: document.createElement('canvas'), key: '', t: -9 });
    if (L.key !== key || t < L.t || t - L.t >= 1 / 24 - .002) { try { paint(L.c, LBOX[slot], px, f) } finally { A.use(g) } L.key = key; L.t = t } blit(g, L.c, m);
  }

  // 有空就先畫：場上三人和雜兵的走路、站立、出拳。一格最多畫一張，這格已經畫過別的就不畫
  let jobs = [], jk = '';
  function warm(g, px, team, gray, foes) {
    const key = [px.toFixed(2), team, gray, foes].join(); if (key !== jk) {
      jk = key; jobs = []; for (const h of team) { for (let j = 0; j < RUN; j++) jobs.push(() => heroAt(h, { k: 'run' }, 0, gray, j)); for (let j = 0; j < IDLE; j++) jobs.push(() => heroAt(h, { k: 'idle' }, 0, gray, j)); for (let i = 0; i < 3; i++) for (let u = 0; u < 7; u++) jobs.push(() => heroAt(h, { k: 'atk', i, u: u / 6 }, 0, gray)) }
      const fj = []; for (const k of foes) for (let j = 0; j < (k === 'fly' ? 6 : 20); j++) fj.push(() => foeAt(k, { move: 1 }, 0, j)); jobs.splice(RUN + IDLE, 0, ...fj);
    }
    if (made) { made = 0; return } while (jobs.length) { const [k, b, f] = jobs.shift()(); if (!map.has(k + '@' + px.toFixed(2))) { get(g, k, b, px, f); break } } made = 0;
  }

  root.SQSprite = {
    hero: (g, i, q, t, gray) => put(g, heroAt(i, q, t, gray)), foe: (g, k, q, t) => put(g, foeAt(k, q, t)),
    item: (g, k) => { A.glow(0, 0, 26, '#ffe89a88'); put(g, ['i' + k, IBOX, () => A.item(k, 0, 1)]) },   // 光暈要疊在背景上才亮，另外畫
    boss: (g, k, q, t) => keep(g, 'boss', [k, q.a, q.mv, q.down, q.act].join(), t, () => A.boss(k, q, t)),
    robo: (g, q, t, gray) => keep(g, 'robo', [q.guard, q.move, gray, q.atk > 0].join(), t, () => A.robo(q, t, gray)),
    face: (g, key, box, f) => put(g, ['face' + key, box, f]), warm,
    clear() { for (const c of map.values()) c.width = 0; map.clear(); bytes = 0; jk = ''; jobs = [] },
    get info() { return { n: map.size, mb: Math.round(bytes / 1048576), jobs: jobs.length } }, BOX
  };
})(window);
