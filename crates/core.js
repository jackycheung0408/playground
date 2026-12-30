/* 廟口搬供品：規則（不碰畫面、可重現）。推箱子玩法：只能推不能拉、一次推一個，全部推到紅墊上就過關。
 * 關卡字串：# 牆、空白 地板、. 紅墊（目標）、$ 供品、* 供品在墊上、@ 人、+ 人在墊上、- 牆外。
 * 關卡全是自己產生：從「全部擺好」的狀態往回拉（反向 BFS），拉得越遠＝要推越多次，距離就是最少推動次數。 */
(function (root) {
  'use strict';
  const DX = [0, -1, 0, 1], DY = [-1, 0, 1, 0];               // 0 上 1 左 2 下 3 右
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
  // ---- 關卡解析與遊玩 ----
  function parse(rows) {
    const H = rows.length, W = Math.max(...rows.map(r => r.length)), wall = [], goal = [], boxes = []; let p = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = rows[y][x] || '-', i = y * W + x; wall[i] = c === '#' || c === '-'; goal[i] = '.*+'.includes(c); if ('$*'.includes(c)) boxes.push(i); if ('@+'.includes(c)) p = i }
    return { W, H, wall, goal, out: rows.map(r => r.padEnd(W, '-')), boxes, p };
  }
  function newGame(rows, o = {}) { const L = parse(rows); return { L, p: L.p, box: new Set(L.boxes), moves: 0, pushes: 0, hist: [], face: 2, won: false, ev: [], opt: o.opt || 0 } }
  const solved = s => [...s.box].every(b => s.L.goal[b]);
  // 走一步（d＝方向）；回傳 false 表示撞牆或推不動
  function move(s, d) {
    s.ev = []; if (s.won) return false; const L = s.L, n = s.p + DY[d] * L.W + DX[d]; s.face = d; if (L.wall[n]) return false;
    if (s.box.has(n)) { const m = n + DY[d] * L.W + DX[d]; if (L.wall[m] || s.box.has(m)) return false; s.box.delete(n); s.box.add(m); s.hist.push([s.p, n, m]); s.pushes++; s.ev.push({ k: 'push', to: m, goal: L.goal[m] }) }
    else { s.hist.push([s.p]); s.ev.push({ k: 'step' }) }
    s.p = n; s.moves++; if (solved(s)) { s.won = true; s.ev.push({ k: 'win' }) } return true;
  }
  function undo(s) { const h = s.hist.pop(); if (!h) return false; s.won = false; s.p = h[0]; s.moves--; if (h[1] != null) { s.box.delete(h[2]); s.box.add(h[1]); s.pushes-- } s.ev = [{ k: 'undo' }]; return true }
  function restart(s) { s.p = s.L.p; s.box = new Set(s.L.boxes); s.moves = s.pushes = 0; s.hist = []; s.won = false; s.ev = [{ k: 'restart' }] }
  // 推到牆角（不在墊上）＝推不出來了
  function stuck(s) { const L = s.L; for (const b of s.box) { if (L.goal[b]) continue; const w = d => L.wall[b + DY[d] * L.W + DX[d]]; if ((w(0) || w(2)) && (w(1) || w(3))) return true } return false }
  // 不推箱子地走到 t：回傳方向序列（走不到就 null）
  function path(s, t) {
    const L = s.L; if (L.wall[t] || s.box.has(t)) return null; const prev = new Map([[s.p, -1]]), q = [s.p];
    for (let h = 0; h < q.length; h++) { const c = q[h]; if (c === t) break; for (let d = 0; d < 4; d++) { const n = c + DY[d] * L.W + DX[d]; if (L.wall[n] || s.box.has(n) || prev.has(n)) continue; prev.set(n, [c, d]); q.push(n) } }
    if (!prev.has(t)) return null; const out = []; for (let c = t; c !== s.p; c = prev.get(c)[0]) out.unshift(prev.get(c)[1]); return out;
  }
  // ---- 求解（最少推動次數）：狀態＝箱子位置＋人能走到的區域 ----
  function region(W, wall, bx, p) { const seen = new Uint8Array(wall.length), q = [p]; seen[p] = 1; let mn = p; for (let h = 0; h < q.length; h++) { const c = q[h]; if (c < mn) mn = c; for (let d = 0; d < 4; d++) { const n = c + DY[d] * W + DX[d]; if (!wall[n] && !seen[n] && !bx.has(n)) { seen[n] = 1; q.push(n) } } } return [seen, mn] }
  function deadCells(L) {   // 箱子放了就永遠到不了墊子的格子（從每個墊子往回「拉」到不了的地方）
    const ok = new Uint8Array(L.wall.length); for (let g = 0; g < L.wall.length; g++) { if (!L.goal[g]) continue; const q = [g]; ok[g] = 1; for (let h = 0; h < q.length; h++) { const c = q[h]; for (let d = 0; d < 4; d++) { const n = c + DY[d] * L.W + DX[d], m = n + DY[d] * L.W + DX[d]; if (!L.wall[n] && !L.wall[m] && !ok[n]) { ok[n] = 1; q.push(n) } } } }
    return ok;
  }
  function solve(rows, cap = 400000) {
    const L = parse(rows), ok = deadCells(L), key = (b, m) => b.join(',') + '|' + m, start = [...L.boxes].sort((a, b) => a - b), [, m0] = region(L.W, L.wall, new Set(start), L.p);
    const seen = new Map([[key(start, m0), null]]); let cur = [[start, L.p]], depth = 0;
    if (start.every(b => L.goal[b])) return { pushes: 0 };
    while (cur.length && seen.size < cap) {
      const nxt = []; depth++;
      for (const [bs, p] of cur) { const set = new Set(bs), [reach] = region(L.W, L.wall, set, p);
        for (const b of bs) for (let d = 0; d < 4; d++) { const from = b - DY[d] * L.W - DX[d], to = b + DY[d] * L.W + DX[d]; if (!reach[from] || L.wall[to] || set.has(to) || !ok[to]) continue;
          const nb = bs.map(x => x === b ? to : x).sort((a, c) => a - c), ns = new Set(nb), [, mn] = region(L.W, L.wall, ns, b), k = key(nb, mn); if (seen.has(k)) continue; seen.set(k, 1);
          if (nb.every(x => L.goal[x])) return { pushes: depth, nodes: seen.size }; nxt.push([nb, b]) } }
      cur = nxt;
    }
    return null;
  }
  // 最少步數（只給小關卡用：教學關檢查 3～8 步）
  function minMoves(rows, cap = 200000) {
    const L = parse(rows), k = (p, b) => p + '|' + [...b].sort((a, c) => a - c).join(','); let cur = [[L.p, L.boxes]], seen = new Set([k(L.p, L.boxes)]), depth = 0;
    while (cur.length && seen.size < cap) { depth++; const nxt = []; for (const [p, bs] of cur) for (let d = 0; d < 4; d++) { const n = p + DY[d] * L.W + DX[d]; if (L.wall[n]) continue; let nb = bs; if (bs.includes(n)) { const m = n + DY[d] * L.W + DX[d]; if (L.wall[m] || bs.includes(m)) continue; nb = bs.map(x => x === n ? m : x) } const kk = k(n, nb); if (seen.has(kk)) continue; seen.add(kk); if (nb.every(x => L.goal[x])) return depth; nxt.push([n, nb]) } cur = nxt }
    return null;
  }
  // ---- 產生器：做房間 → 放墊子（供品先擺好）→ 反向 BFS 往回拉 → 取最遠的那一層。寫成 generator，可以分段跑不卡手機 ----
  function* gen(seed, o = {}) {
    const R = rng(seed), w = o.w || 6, h = o.h || 6, n = o.n || 2, W = w + 2, H = h + 2;
    for (let tries = 0; tries < 200; tries++) {
      // 房間：內部全地板，再放幾塊牆（1 格或 2 格長），保持連通、沒有死路
      const wall = Array(W * H).fill(true); for (let y = 1; y <= h; y++) for (let x = 1; x <= w; x++) wall[y * W + x] = false;
      const blocks = Math.round(w * h * (o.walls || .18)); for (let k = 0; k < blocks; k++) { const x = 1 + Math.floor(R() * w), y = 1 + Math.floor(R() * h), i = y * W + x, j = R() < .5 ? i + 1 : i + W; const bak = [wall[i], wall[j]]; wall[i] = true; if (x < w && y < h && R() < .5) wall[j] = true; if (!connected(W, wall)) { wall[i] = bak[0]; wall[j] = bak[1] } }
      for (let i = 0; i < W * H; i++) if (!wall[i]) { let c = 0; for (let d = 0; d < 4; d++) if (!wall[i + DY[d] * W + DX[d]]) c++; if (c <= 0) wall[i] = true }
      const floor = []; for (let i = 0; i < W * H; i++) if (!wall[i]) floor.push(i); if (floor.length < n * 3 + 4) continue;
      const goal = Array(W * H).fill(false), gs = []; while (gs.length < n) { const c = floor[Math.floor(R() * floor.length)]; if (goal[c]) continue; let open = 0; for (let d = 0; d < 4; d++) if (!wall[c + DY[d] * W + DX[d]]) open++; if (open < 2) continue; goal[c] = true; gs.push(c) }
      const L = { W, H, wall, goal }, start = gs.slice().sort((a, b) => a - b);
      // 反向 BFS：起點＝箱子都在墊上、人在任一區
      const seen = new Map(), layers = [[]]; const bset = new Set(start);
      for (const f of floor) { if (bset.has(f)) continue; const [, mn] = region(W, wall, bset, f), kk = start.join(',') + '|' + mn; if (!seen.has(kk)) { seen.set(kk, 0); layers[0].push([start, f]) } }
      let nodes = 0, cut = false;
      while (layers[layers.length - 1].length) {
        const nxt = []; for (const [bs, p] of layers[layers.length - 1]) { const set = new Set(bs), [reach] = region(W, wall, set, p);
          for (const b of bs) for (let d = 0; d < 4; d++) { const pp = b + DY[d] * W + DX[d], back = pp + DY[d] * W + DX[d]; if (!reach[pp] || wall[back] || set.has(back)) continue;   // 人站 pp、往 back 退一步把箱子拉到 pp
            const nb = bs.map(x => x === b ? pp : x).sort((a, c) => a - c), [, mn] = region(W, wall, new Set(nb), back), kk = nb.join(',') + '|' + mn; if (seen.has(kk)) continue; seen.set(kk, layers.length); nxt.push([nb, back]); if (nxt.length % 400 === 0) yield 0 } }
        nodes += nxt.length; if (nodes > (o.cap || 60000)) { cut = true; break } layers.push(nxt); yield 0;
      }
      // 取最深一層裡，最多箱子不在墊上的狀態
      let best = null; for (let lv = o.exact && o.exact < layers.length ? o.exact : layers.length - 1; lv >= 1 && !best; lv--) { const c = layers[lv].filter(([bs]) => bs.filter(b => goal[b]).length === 0); const pool = c.length ? c : layers[lv]; if (pool.length) best = [pool[Math.floor(R() * pool.length)], lv] }
      if (!best || best[1] < Math.max(1, (o.min || 1) - Math.floor(tries / 10) * 2)) continue;
      const [[bs, p0], lv] = best, bset2 = new Set(bs), [reach] = region(W, wall, bset2, p0), cand = []; for (let i = 0; i < W * H; i++) if (reach[i]) cand.push(i); const p = cand[Math.floor(R() * cand.length)], rows = draw(L, bset2, p);
      return { rows, pushes: lv, boxes: n, w, h };
    }
    return null;
  }
  function connected(W, wall) { const f = wall.findIndex(x => !x); if (f < 0) return false; const seen = new Uint8Array(wall.length), q = [f]; seen[f] = 1; let n = 1; for (let h = 0; h < q.length; h++) for (let d = 0; d < 4; d++) { const c = q[h] + DY[d] * W + DX[d]; if (!wall[c] && !seen[c]) { seen[c] = 1; n++; q.push(c) } } return n === wall.filter(x => !x).length }
  // 輸出字串，並把碰不到地板的牆變成「牆外」
  function draw(L, bs, p) {
    const { W, H, wall, goal } = L, rows = [];
    for (let y = 0; y < H; y++) { let r = ''; for (let x = 0; x < W; x++) { const i = y * W + x; if (wall[i]) { let near = false; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < W && Y < H && !wall[Y * W + X]) near = true } r += near ? '#' : '-' } else r += bs.has(i) ? (goal[i] ? '*' : '$') : i === p ? (goal[i] ? '+' : '@') : goal[i] ? '.' : ' ' } rows.push(r) }
    return rows;
  }
  const run = it => { let r; do r = it.next(); while (!r.done); return r.value };
  // 自由模式第 t 關的參數：越後面房間越大、供品越多、要推越多次
  const tier = t => ({ w: Math.min(8, 5 + Math.floor(t / 5)), h: Math.min(7, 5 + Math.floor(t / 7)), n: Math.min(4, 2 + Math.floor(t / 6)), min: Math.min(26, 4 + Math.floor(t * 1.5)), walls: .16 + Math.min(.08, t * .005), cap: Math.min(90000, 30000 + t * 3000) });
  // 計分：基本分＝最少推動×10＋供品×50；推動次數＝最佳解 +50%、多 2 次內 +20%；連解加成每關 +10%（最多 2 倍）
  function points(pushes, opt, boxes, streak) { const base = opt * 10 + boxes * 50, bonus = pushes <= opt ? .5 : pushes <= opt + 2 ? .2 : 0; return Math.round(base * (1 + bonus) * Math.min(2, 1 + streak * .1)) }
  const stars = (pushes, opt) => pushes <= opt ? 3 : pushes <= Math.ceil(opt * 1.5) ? 2 : 1;
  root.CR = { DX, DY, parse, newGame, move, undo, restart, stuck, path, solve, minMoves, gen, run, tier, points, stars, solved, rng };
  /*LEVELS*/
  root.CR.LEVELS = [
    { p: 1, b: 1, r: ["######","#  # #","# @  #","# $. #","######"] },
    { p: 3, b: 1, r: ["#####-","#.  ##","#  $@#","#    #","######"] },
    { p: 3, b: 2, r: ["#######","#  $ .#","#     #","# @ $##","##  . #","-######"] },
    { p: 2, b: 2, r: ["#######","#   # #","#   $.#","#  $  #","#@ .# #","#######"] },
    { p: 2, b: 1, r: ["####--","#  ###","#  $@#","# .  #","######"] },
    { p: 4, b: 2, r: ["######-","#  # ##","# ##. #","# $.  #","# #$  #","#    @#","#######"] },
    { p: 7, b: 2, r: ["#######","# . # #","#  .#@#","#   $ #","# $ ###","#    #-","######-"] },
    { p: 8, b: 2, r: ["#######","#.  $ #","#   # #","##    #","###$# #","# @.# #","#######"] },
    { p: 8, b: 2, r: ["#######","#  ## #","#   $ #","#.    #","##+#$ #","#  #  #","#######"] },
    { p: 8, b: 2, r: ["#######","#@ .# #","###$# #","# .   #","#   $ #","##    #","-######"] },
    { p: 9, b: 2, r: ["#######","#. .# #","#     #","# $   #","#@$## #","#  #  #","#######"] },
    { p: 10, b: 2, r: ["#######","# .   #","#    .#","#  ####","##$ $ #","#@    #","#######"] },
    { p: 10, b: 2, r: ["#######","#.    #","# . ###","#  $  #","##  $ #","-# #@##","-#####-"] },
    { p: 11, b: 2, r: ["########","#.     #","# .@  ##","#  $$###","###    #","#      #","########"] },
    { p: 13, b: 2, r: ["########","# ## . #","# $ @$##","# #    #","# #   ##","#.    #-","#######-"] },
    { p: 14, b: 3, r: ["#######-","#  ## ##","#.  $. #","#  @$  #","#$#  # #","#  . ###","######--"] },
    { p: 14, b: 3, r: ["-#######","##     #","#      #","# .$## #","##. ####","##$*## #","# @    #","########"] },
    { p: 15, b: 3, r: ["########","#  .   #","#  # # #","#. ### #","#    ###","#  $ $@#","#.  $ ##","#######-"] },
    { p: 16, b: 3, r: ["########","#@#. # #","#$#    #","#   #$ #","#. .#  #","# $ ## #","#    # #","########"] },
    { p: 17, b: 3, r: ["########","#.     #","# .###$#","##     #","#  ##  #","#@  $$ #","#   # .#","########"] },
    { p: 18, b: 3, r: ["#########","#  #    #","#  ##   #","# @ #   #","#  $. . #","### $$ ##","# .  #  #","#########"] },
    { p: 19, b: 3, r: ["########","# #.   #","#@$   $#","# ## #.#","#### # #","# $    #","#.    ##","#######-"] },
    { p: 20, b: 3, r: ["#######-","# .. .##","#      #","# #  ###","#   $ ##","# $  $@#","##  #  #","-#######"] },
    { p: 22, b: 3, r: ["########-","#  #  @##","#    ## #","#   ### #","##  $ * #","#  $  . #","#   ## .#","#########"] },
    { p: 20, b: 4, r: ["########-","#.   $ #-","#   $ .##","#  .$   #","#   $## #","# ## ## #","#.@   # #","#########"] },
    { p: 22, b: 4, r: ["#########","#  +    #","# ##*$$ #","## ## ###","#  *   ##","#   .   #","#    ## #","#########"] },
    { p: 24, b: 4, r: ["######---","#    ####","#*$#   .#","## @  #.#","##$     #","#    ## #","# $  .  #","#########"] },
    { p: 25, b: 4, r: ["#########","# . #   #","#  $  $ #","##  $  ##","#  $# ..#","# #@#  .#","####    #","---######"] },
    { p: 25, b: 4, r: ["##########","#        #","#   $$$###","#      $@#","#.#     ##","# ##.#   #","#   .   ##","#.    ###-","#######---"] },
    { p: 26, b: 4, r: ["##########","# .  . . #","#  #    ##","#  ##    #","##  #   ##","#@$.  $  #","## $$ #  #","#  #  # ##","#########-"] },
    { p: 26, b: 4, r: ["-#########","-#  ##@  #","-#  $ ## #","-#     $ #","-#  #. # #","##*$  . ##","# # .    #","#        #","##########"] },
    { p: 26, b: 4, r: ["########--","# ..   ###","### .    #","-# @   $##","-## ##   #","-##    $ #","##  . $$ #","#  #    ##","#########-"] },
    { p: 26, b: 4, r: ["-#########","-# #   # #","## #  #  #","# .  .#  #","#  ##$  ##","##     . #","##$$$  . #","# @#     #","##########"] },
    { p: 26, b: 4, r: ["##########","#  #     #","#.##  #  #","# ##.$####","# #  *   #","#     $  #","# ## ##$##","#     #+ #","##########"] },
    { p: 26, b: 4, r: ["----######","#####  # #","#     #  #","# $ #$ . #","#    . $$#","# ## ##  #","# ####  .#","#  ## . @#","##########"] },
    { p: 27, b: 4, r: ["#########","#   #   #","##  $   #","-##  #$##","##  . @*#","#   #   #","# #  .$.#","#########"] },
    { p: 27, b: 4, r: ["-#########","-#  ##   #","## *#    #","# #@$ $###","#. #  $ #-","# #     ##","#       .#","#  .     #","##########"] },
    { p: 27, b: 4, r: ["##########","# ..     #","##$# # # #","## # $$$ #","#      ###","##    #  #","# @  .# ##","#      .#-","#########-"] },
    { p: 27, b: 4, r: ["##########","# .  $ # #","#  $$   .#","### $ @  #","# # .## ##","#  #  #. #","# #   ## #","#      ###","########--"] },
    { p: 27, b: 4, r: ["#########-","#   ##  ##","##   # $+#","#   ## $$#","#  .   $ #","#  .##   #","#  .# #  #","#     ## #","##########"] },
    { p: 28, b: 4, r: ["##########","# # $   .#","#    # . #","###  #. ##","#  # #   #","#  #$$   #","#     $. #","##  ##@###","-#######--"] },
    { p: 28, b: 4, r: ["##########","#     ##@#","# $    # #","##*##  $ #","#   #$#..#","# ##     #","## # #  .#","#        #","##########"] },
    { p: 28, b: 4, r: ["##########","# #      #","#   .# ###","#    #   #","#...  ## #","#  # $$  #","#  #$$   #","###@ ##  #","--########"] },
    { p: 28, b: 4, r: ["##########","# .   ## #","#$ ## #  #","#   ##  ##","#.       #","# $ #   ##","#$$ ###.##","#+ #     #","##########"] },
    { p: 29, b: 4, r: ["#####-####","#   ###  #","#  # .   #","#  #     #","## * # # #","## ### # #","# $ #  $ #","#@$ . .  #","##########"] },
    { p: 29, b: 4, r: ["##########","#    ## @#","# #### $*#","#.   ##  #","# #  # $ #","### .  $ #","##.      #","#    ##  #","##########"] },
    { p: 29, b: 4, r: ["##########","# ##@ .  #","# #####$ #","#  $ $ $ #","#     .  #","#   # ## #","# #.# ## #","#    .#  #","##########"] },
    { p: 29, b: 4, r: ["########--","#  .   ###","# #.     #","#.       #","#  . #   #","## #$##$ #","# #@$ $  #","#      # #","##########"] },
    { p: 29, b: 4, r: ["##########","#. .   # #","#. $$##  #","#  #  #  #","# ##  $ ##","# #   #  #","#      #@#","# $  .#  #","##########"] },
    { p: 30, b: 4, r: ["-#########","## .   # #","#  $   $ #","###.###$ #","#   # .$@#","#   .  ###","# #      #","# #      #","##########"] },
    { p: 31, b: 4, r: ["##########","#   #    #","#$#     .#","#    .#  #","# $  #   #","#.    #  #","##$$#### #","# @ ##  .#","##########"] },
    { p: 31, b: 4, r: ["##########","#  ##.   #","##.    ###","####     #","# $   $# #","#@ $# .###","### # $  #","#      . #","##########"] },
    { p: 31, b: 4, r: ["####-#####","#. ###   #","#$   $.  #","#  $##   #","###  #@  #","###$ # . #","#      . #","###      #","--########"] },
    { p: 32, b: 4, r: ["##########","#        #","#  $$  #.#","#   #. # #","## $#    #","-#. #    #","-#$  ##.##","-#@#  #  #","-#########"] },
    { p: 33, b: 4, r: ["-########-","-#..  # ##","-#  #$#  #","##       #","#     ## #","#     #@##","#  # $$$ #","#     .. #","##########"] },
    { p: 34, b: 4, r: ["##########","#    # @.#","##   $ $ #","#. ## ## #","#  #  .#$#","#$ #    .#","#      ###","# #    #--","########--"] },
    { p: 36, b: 4, r: ["########--","#      ###","#      # #","# ##  ## #","##   #@  #","#  $$#$$ #","##.  ...##","#   # #  #","##########"] },
    { p: 38, b: 4, r: ["#####-###-","#   ###@##","#$  #   .#","#   #    #","#.*$###  #","#     $ ##","##.###   #","-# ##    #","-#########"] },
    { p: 39, b: 4, r: ["##########","# .$  .  #","#    . ###","###    . #","# $ #  # #","#   ###@##","# $   $ #-","##   ## #-","-########-"] },
    { p: 46, b: 4, r: ["########--","#   ## ###","#    $ $ #","### $  $ #","-#   ##@.#","##  #  ###","#     . .#","####    .#","---#######"] }
  ];
  /*END*/
})(typeof window === 'undefined' ? globalThis : window);
