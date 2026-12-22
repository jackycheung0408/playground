/* 抽籤機純邏輯：不碰 DOM、不碰 Math.random（亂數由外面傳進來），測試直接載入 */
(function (root) {
  const MAX = 100, LEN = 30;
  /** 貼上的文字 → 名單。一行一個，逗號／頓號／分號／Tab 也會分開；行首的「1. 」「2)」編號會去掉；重複的保留（等於多一支籤） */
  function parse(text) {
    const out = [];
    String(text || '').split(/\r?\n/).forEach(l => {
      l = l.replace(/^\s*[(（]?\d{1,3}\s*[.．、)）]\s*(?=[^\d\s])/, '');
      l.split(/[,，、;；\t]/).forEach(s => { s = s.trim(); if (s) out.push([...s].slice(0, LEN).join('')) });
    });
    return { items: out.slice(0, MAX), over: Math.max(0, out.length - MAX) };
  }
  /** 0..n-1 均勻亂數。u32() 回傳 0..2^32-1；丟掉尾巴，避免前面的選項機率偏高 */
  function rnd(n, u32) { const lim = 4294967296 - 4294967296 % n; let v; do v = u32(); while (v >= lim); return v % n }
  /** 還能抽的索引 */
  const pool = (n, drawn, norep) => { const a = []; for (let i = 0; i < n; i++) if (!norep || !drawn.includes(i)) a.push(i); return a };
  /** 轉盤：第 k 格（共 n 格，從正上方順時針排）要停在正上方指針，轉盤該轉到的角度；j 是格內偏移 -0.4..0.4 */
  const wheelTo = (k, n, turns, j) => Math.PI * 2 * (turns - (k + .5 + (j || 0)) / n);
  /** 反過來：轉了 rot 之後，指針指著第幾格 */
  const wheelAt = (rot, n) => { const u = ((-rot / (Math.PI * 2)) % 1 + 1) % 1; return Math.min(n - 1, Math.floor(u * n)) };
  /** 沒取名字的名單，用前兩個選項當名字 */
  const autoName = items => { const s = items.slice(0, 2).join('、'), c = [...s]; return (c.length > 10 ? c.slice(0, 10).join('') : s) + (items.length > 2 || c.length > 10 ? '…' : '') };
  /** 依最大寬度斷行（m 是量寬度的函式） */
  function wrap(t, w, m) { const r = []; let l = ''; for (const c of t) { if (l && m(l + c) > w) { r.push(l); l = c } else l += c } if (l) r.push(l); return r }
  root.LOTS = { MAX, LEN, parse, rnd, pool, wheelTo, wheelAt, autoName, wrap };
})(typeof window !== 'undefined' ? window : globalThis);
