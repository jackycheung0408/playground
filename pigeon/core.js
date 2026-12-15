// 鴿子餵食廣場 純邏輯（瀏覽器 window.PG_PIGEON；node require）
(function (root) {
  const W = 9, H = 11, R = 4; // 鴿子只看得到 R 格內（曼哈頓距離）的飼料
  const SHAPES = {
    plus: { n: '十字', a: ['.X.', 'XXX', '.X.'] },
    L: { n: '字母 L', a: ['X..', 'X..', 'X..', 'XXX'] },
    T: { n: '字母 T', a: ['XXX', '.X.', '.X.', '.X.'] },
    O: { n: '圓圈', a: ['.XX.', 'X..X', 'X..X', '.XX.'] },
    arrow: { n: '箭頭', a: ['..X..', '.XXX.', 'X.X.X', '..X..', '..X..'] },
    Z: { n: '字母 Z', a: ['XXXX', '..X.', '.X..', 'XXXX'] },
    H: { n: '字母 H', a: ['X.X', 'X.X', 'XXX', 'X.X', 'X.X'] },
    smile: { n: '笑臉', a: ['X...X', '.....', 'X...X', '.XXX.'] },
    star: { n: '星星', a: ['..X..', 'XXXXX', '.XXX.', '.X.X.'] },
    heart: { n: '愛心', a: ['.X...X.', 'X.X.X.X', 'X..X..X', '.X...X.', '..X.X..', '...X...'] }
  };
  // 關卡：圖形、倒推步數（＝參考解步數）
  const LEVELS = [['plus', 4], ['L', 6], ['T', 7], ['O', 9], ['arrow', 10], ['smile', 10], ['Z', 12], ['H', 13], ['star', 14], ['heart', 16], ['O', 14], ['heart', 20]];
  const SLACK = 2;
  const idx = (x, y) => y * W + x, X = i => i % W, Y = i => (i / W) | 0;
  const dist = (a, b) => Math.abs(X(a) - X(b)) + Math.abs(Y(a) - Y(b));
  function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hash(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
  function targetCells(key) {
    const a = SHAPES[key].a, h = a.length, w = a[0].length, ox = (W - w) >> 1, oy = (H - h) >> 1, out = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[y][x] === 'X') out.push(idx(ox + x, oy + y));
    return out;
  }
  // 丟飼料：回傳 {ok, kind:'eat'|'none'|'fight'|'bad', p, from, to}
  // 只有還餓（hun>0）的鴿子會來吃，吃一口 hun-1
  function feed(pos, hun, cell) {
    if (cell < 0 || cell >= W * H || pos.includes(cell)) return { ok: false, kind: 'bad' };
    let best = Infinity, who = [];
    pos.forEach((p, i) => { if (hun[i] <= 0) return; const d = dist(p, cell); if (d > R) return; if (d < best) { best = d; who = [i]; } else if (d === best) who.push(i); });
    if (!who.length) return { ok: true, kind: 'none' };
    if (who.length > 1) return { ok: true, kind: 'fight', who };
    const p = who[0], from = pos[p]; pos[p] = cell; hun[p]--;
    return { ok: true, kind: 'eat', p, from, to: cell };
  }
  const solved = (pos, tgt) => tgt.every(t => pos.includes(t));
  // 從目標圖形倒推 k 步打散，保證照倒序丟飼料必定有解
  function generate(key, k, seed) {
    const tgt = targetCells(key);
    for (let tries = 0; tries < 200; tries++) {
      const r = rng(seed + tries * 7919), pos = tgt.slice(), sol = [], moved = new Set(), hun = pos.map(() => 0);
      let fail = 0;
      while (sol.length < k && fail < 400) {
        // 優先動還沒動過的鴿子
        const fresh = pos.map((_, i) => i).filter(i => !moved.has(i));
        const p = fresh.length && r() < .7 ? fresh[(r() * fresh.length) | 0] : (r() * pos.length) | 0;
        const a = pos[p], c = [];
        for (let b = 0; b < W * H; b++) {
          const d = dist(a, b); if (d < 1 || d > R || pos.includes(b)) continue;
          // 換位後 p 要是離 a 唯一最近的
          // 那一刻還餓的＝之後（已倒推）還會吃的鴿子
          if (pos.every((q, i) => i === p || hun[i] === 0 || dist(q, a) > d)) c.push(b);
        }
        if (!c.length) { fail++; continue; }
        // 偏好遠離圖形中心
        c.sort((u, v) => dist(v, idx(4, 5)) - dist(u, idx(4, 5)) + (r() - .5) * 4);
        const b = c[(r() * Math.min(4, c.length)) | 0];
        pos[p] = b; sol.push(a); moved.add(p); hun[p]++;
      }
      if (sol.length < k || solved(pos, tgt) || moved.size < Math.min(pos.length, k)) continue;
      const start = pos.slice();
      return { key, name: SHAPES[key].n, tgt, start, hun, sol: sol.reverse(), limit: k + SLACK };
    }
    throw new Error('generate failed ' + key);
  }
  const level = n => { const [k, s] = LEVELS[n]; return generate(k, s, 1000 + n * 31); };
  function daily(date) {
    const keys = Object.keys(SHAPES).filter(k => k !== 'plus'), h = hash('pigeon' + date), key = keys[h % keys.length];
    const g = generate(key, 12 + (h >> 8) % 6, h); g.limit = g.sol.length + 3; return g;
  }
  // 限時連解：第 n 題（從 0），圖形越來越大、倒推步數越來越多；生成後照參考解模擬驗證
  const SPRINT_SHAPES = [['plus', 'L', 'T'], ['L', 'T', 'O', 'arrow', 'smile'], ['O', 'arrow', 'smile', 'Z', 'H', 'star'], ['Z', 'H', 'star', 'heart']];
  const SPRINT_TIME = 300, SPRINT_SKIP = 20, SPRINT_BONUS = 10;
  function verify(g) {
    const pos = g.start.slice(), hun = g.hun.slice();
    if (solved(pos, g.tgt) || new Set(pos).size !== pos.length) return false;
    for (const c of g.sol) if (feed(pos, hun, c).kind !== 'eat') return false;
    return solved(pos, g.tgt) && g.sol.length <= g.limit;
  }
  function sprint(n, seed) {
    const tier = SPRINT_SHAPES[Math.min(SPRINT_SHAPES.length - 1, n >> 2)], k = Math.min(20, 4 + n);
    for (let t = 0; t < 50; t++) {
      const r = rng(seed + t * 104729), key = tier[(r() * tier.length) | 0];
      try { const g = generate(key, k, (r() * 4294967296) >>> 0); if (verify(g)) return g; } catch (e) { }
    }
    return sprint(Math.max(0, n - 1), seed + 1);
  }
  const P = { W, H, R, SHAPES, LEVELS, idx, X, Y, dist, targetCells, feed, solved, generate, level, daily, verify, sprint, SPRINT_TIME, SPRINT_SKIP, SPRINT_BONUS };
  if (typeof module !== 'undefined') module.exports = P; else root.PG_PIGEON = P;
})(this);
