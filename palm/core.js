// 手相：純計算。座標：手腕中點＝(0,0)、中指根＝(0,1)，x 正向＝拇指那一側。所有判讀只看使用者描的點。
(function (root) {
  const KEYS = ['life', 'head', 'heart', 'fate'];
  // 示意位置（手掌座標），只拿來畫示意圖和「放示意線」，不是辨識結果
  const TEMPLATE = {
    life: [[.40, .66], [.22, .58], [.10, .43], [.07, .27], [.10, .09]],
    head: [[.40, .66], [.21, .61], [.03, .55], [-.14, .48], [-.28, .40]],
    heart: [[-.42, .69], [-.27, .72], [-.11, .74], [.05, .79], [.17, .88]],
    fate: [[.00, .10], [-.01, .27], [-.01, .44], [-.02, .60], [-.03, .76]]
  };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const length = p => p.slice(1).reduce((s, q, i) => s + dist(p[i], q), 0);
  // Catmull-Rom 平滑曲線
  function smooth(p, n = 8) {
    if (p.length < 3) return p.slice();
    const out = [];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c;
      for (let k = 0; k < n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
      }
    }
    out.push(p[p.length - 1]); return out;
  }
  // 手指畫的軌跡 → 等距取 n 個可拖曳的點
  function resample(p, n = 5) {
    const L = length(p), out = [p[0]]; let i = 1, done = 0;
    for (let k = 1; k < n - 1; k++) {
      const want = L * k / (n - 1);
      while (i < p.length - 1 && done + dist(p[i - 1], p[i]) < want) { done += dist(p[i - 1], p[i]); i++ }
      const s = dist(p[i - 1], p[i]) || 1, t = (want - done) / s;
      out.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]);
    }
    out.push(p[p.length - 1]); return out;
  }
  // 圖片座標 ↔ 手掌座標。W 手腕中點、M 中指根、s＝拇指側（+1：手指朝上時拇指在右邊）
  function frame(W, M, s) {
    const L = dist(W, M) || 1, u = [(M[0] - W[0]) / L, (M[1] - W[1]) / L], v = [-u[1] * s, u[0] * s];
    return {
      L,
      to: p => { const d = [p[0] - W[0], p[1] - W[1]]; return [(d[0] * v[0] + d[1] * v[1]) / L, (d[0] * u[0] + d[1] * u[1]) / L] },
      from: q => [W[0] + (q[0] * v[0] + q[1] * u[0]) * L, W[1] + (q[0] * v[1] + q[1] * u[1]) * L]
    };
  }
  // 拇指在哪一側：看生命線偏哪邊（選錯左右手也不會算反）；沒描生命線才用使用者選的手
  function thumbSide(W, M, life, hand) {
    if (life) {
      const f = frame(W, M, 1), x = life.reduce((a, p) => a + f.to(p)[0], 0) / life.length;
      if (Math.abs(x) > .03) return x > 0 ? 1 : -1;
    }
    return hand === 'left' ? -1 : 1;
  }
  const turn = (p, ok) => ok(p[0], p[p.length - 1]) ? p : p.slice().reverse();
  const pct = v => Math.round(v * 100);
  // lines：{life:[[x,y]…]（圖片座標）, …}；沒描的不給
  function analyze(W, M, lines, hand) {
    const s = thumbSide(W, M, lines.life, hand), f = frame(W, M, s), P = {}, out = {};
    for (const k of KEYS) if (lines[k]) P[k] = smooth(lines[k].map(f.to));
    if (P.life) {
      const p = turn(P.life, (a, b) => a[1] >= b[1]), len = length(p), minX = Math.min(...p.map(q => q[0]));
      out.life = { len: len < .55 ? 'short' : len > .8 ? 'long' : 'mid', arc: minX < .04 ? 'wide' : minX > .17 ? 'narrow' : 'mid', pct: pct(len), pts: p };
    }
    if (P.head) {
      const p = turn(P.head, (a, b) => a[0] >= b[0]), a = p[0], b = p[p.length - 1], drop = (a[1] - b[1]) / Math.max(.05, a[0] - b[0]);
      out.head = { len: b[0] < -.3 ? 'long' : b[0] > -.1 ? 'short' : 'mid', slope: drop > .55 ? 'down' : drop < .2 ? 'flat' : 'soft', pct: pct(length(p)), pts: p };
      if (P.life) out.head.start = Math.min(...P.life.map(q => dist(q, a))) < .07 ? 'joined' : 'apart';
    }
    if (P.heart) {
      const p = turn(P.heart, (a, b) => a[0] <= b[0]), a = p[0], b = p[p.length - 1];
      out.heart = { end: b[0] > .15 ? 'index' : b[0] > .01 ? 'between' : 'middle', curve: b[1] - a[1] > .13 ? 'up' : 'flat', pct: pct(length(p)), pts: p };
    }
    if (P.fate) {
      const p = turn(P.fate, (a, b) => a[1] <= b[1]), len = length(p);
      out.fate = { len: len > .45 ? 'long' : 'short', pct: pct(len), pts: p };
    }
    return { side: s, lines: out };
  }
  root.PALM = { KEYS, TEMPLATE, dist, length, smooth, resample, frame, thumbSide, analyze };
})(typeof window !== 'undefined' ? window : globalThis);
