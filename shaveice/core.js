// 剉冰堆山 純邏輯（瀏覽器 window.SI；node require）
(function (root) {
  const N = 60, REPOSE = 2, ICE_SEC = 40, TOP_SEC = 15;
  function newBowl() { return { h: new Array(N).fill(0), lost: 0, falls: 0, tops: [], milk: new Array(N).fill(false) }; }
  // 冰落在 col（可在碗外：<0 或 >=N 就掉地上）
  function drop(b, col) {
    col = Math.round(col);
    if (col < 0 || col >= N) { b.lost++; return; }
    b.h[col]++; relax(b);
  }
  function relax(b) {
    const h = b.h; let moved = true, guard = 0;
    while (moved && guard++ < 500) {
      moved = false;
      for (let i = 0; i < N; i++) {
        const l = i > 0 ? h[i - 1] : -1, r = i < N - 1 ? h[i + 1] : -1; // 碗邊外是空的
        if (h[i] - l > REPOSE + (i > 0 ? 0 : 1) && (l <= r || h[i] - r <= REPOSE)) {
          h[i]--; if (i > 0) h[i - 1]++; else b.lost++; moved = true;
        } else if (h[i] - r > REPOSE + (i < N - 1 ? 0 : 1)) {
          h[i]--; if (i < N - 1) h[i + 1]++; else b.lost++; moved = true;
        }
      }
    }
  }
  function stats(b) {
    let m = 0, mx = 0, H = 0, peak = 0;
    for (let i = 0; i < N; i++) { m += b.h[i]; mx += b.h[i] * (i + .5); if (b.h[i] > H) { H = b.h[i]; peak = i; } }
    const com = m ? mx / m : N / 2, off = (com - N / 2) / (N / 2);
    // 越高越不能歪：risk ≥ 1 就塌
    const risk = Math.abs(off) * 5 * H / 30 + Math.max(0, H - 48) / 10;
    return { mass: m, H, com, off, risk, peak };
  }
  // 塌：往歪的那邊滑掉一半
  function collapse(b) {
    const s = stats(b), dir = s.off >= 0 ? 1 : -1;
    for (let i = 0; i < N; i++) { const k = Math.floor(b.h[i] * .5); b.h[i] -= k; b.lost += k; }
    // 再往歪的方向推一點
    for (let i = 0; i < N; i++) { const j = dir > 0 ? i : N - 1 - i, t = j + dir; const k = Math.floor(b.h[j] * .2); if (t >= 0 && t < N) { b.h[j] -= k; b.h[t] += k; } }
    relax(b); b.falls++; b.tops = []; b.milk.fill(false);
  }
  const TOPS = { mango: '芒果', bean: '紅豆', ball: '粉圓', taro: '芋圓' };
  function addTop(b, kind, col) {
    col = Math.round(col); if (!TOPS[kind] || col < 0 || col >= N || b.h[col] < 3 || b.tops.length >= 16) return false;
    b.tops.push({ kind, col, y: b.h[col] }); return true;
  }
  function pourMilk(b, col) { col = Math.round(col); for (let i = col - 1; i <= col + 1; i++) if (i >= 0 && i < N && b.h[i] > 0) b.milk[i] = true; }
  function score(b) {
    const s = stats(b), sym = Math.max(0, 1 - Math.abs(s.off) * 4);
    const height = s.H * 10, shape = Math.round(s.H * 6 * sym);
    const kinds = new Set(b.tops.map(t => t.kind)).size;
    const tops = b.tops.length * 15 + (kinds >= 3 ? 60 : 0) + (kinds === 4 ? 40 : 0);
    const covered = b.h.filter(x => x > 0).length, milk = covered ? Math.round(b.milk.filter((m, i) => m && b.h[i] > 0).length / covered * 120) : 0;
    const total = Math.max(0, height + shape + tops + milk - b.falls * 40);
    return { height, shape, tops, milk, fall: b.falls * 40, total, cm: (s.H * .5).toFixed(1) };
  }
  // 成品圖的名字、星星、奧客評論（同一碗永遠同一句）
  function verdict(b) {
    const s = stats(b), n = b.tops.length, kinds = new Set(b.tops.map(t => t.kind)), o = Math.abs(s.off), milk = b.milk.some(Boolean);
    const V = b.falls >= 3 ? ['土石流冰', 1, '我點的是冰，不是災難現場', '桌上的比碗裡的多', '老闆說這是擺盤']
      : s.H < 8 ? ['試吃冰', 1, '請問這是試吃嗎', '碗很乾淨，因為沒什麼冰']
      : o > .1 ? ['比薩斜塔冰', 2, '我用手扶著吃完的', '請坐對面的人小心', '歪著頭看就正了']
      : b.falls ? ['災後重建冰', 2, '看得出來有努力過', '聽到「啊」一聲，然後冰就來了']
      : !n && !milk ? ['什麼都沒有冰', 2, '我付錢吃結凍的水', '配料是要自己帶嗎']
      : s.H >= 44 ? ['玉山冰', 5, '吃到一半需要氧氣瓶', '對面坐誰我看不到']
      : n >= 8 && kinds.size === 1 ? [TOPS[b.tops[0].kind] + '開會冰', 3, '老闆是不是手滑', '冰呢？我看不到冰']
      : n >= 14 ? ['配料超載冰', 4, '老闆不想賺錢了', '料多到我忘記在吃冰']
      : !n ? ['只有煉乳冰', 3, '很甜，也很空虛', '配料是不是還在路上']
      : ['阿嬤認證冰', 4, '阿嬤說可以出師了', '太正常了，沒什麼好客訴的'];
    const q = V.slice(2); return { name: V[0], star: V[1], say: q[(s.mass + b.lost + n) % q.length] };
  }
  const SI = { verdict, N, REPOSE, ICE_SEC, TOP_SEC, TOPS, newBowl, drop, relax, stats, collapse, addTop, pourMilk, score };
  if (typeof module !== 'undefined') module.exports = SI; else root.SI = SI;
})(this);
