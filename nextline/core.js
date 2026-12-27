// 百萬大歌星：純邏輯（歌詞解析、出題、判分）。歌詞只存在玩家自己的瀏覽器，repo 裡不放任何真實歌詞。
(function (root) {
  'use strict';
  const ytId = s => { const m = String(s || '').trim().match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/)([\w-]{11})/) || String(s || '').trim().match(/^([\w-]{11})$/); return m ? m[1] : '' };
  // 支援 LRC（[mm:ss.xx]歌詞，[ti:] [ar:] [yt:] 標籤）與純文字（一行一句）
  function parse(text) {
    const meta = { title: '', artist: '', yt: '', year: '' }, timed = [], plain = [];
    for (const raw of String(text).replace(/^\uFEFF/, '').split(/\r?\n/)) {
      let s = raw.trim(), m, times = [];
      if ((m = s.match(/^\[(ti|ar|yt|year):(.*)\]$/i))) { meta[{ ti: 'title', ar: 'artist', yt: 'yt', year: 'year' }[m[1].toLowerCase()]] = m[2].trim(); continue }
      while ((m = s.match(/^\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/))) { times.push(+m[1] * 60 + +m[2].replace(':', '.')); s = s.slice(m[0].length).trim() }
      if (/^\[[a-z]+:.*\]$/i.test(s)) continue;
      s = s.replace(/<\d+:\d+(?:\.\d+)?>/g, '').trim();
      if (!s) continue;
      if (times.length) times.forEach(t => timed.push({ t, text: s })); else plain.push({ t: null, text: s });
    }
    meta.lines = timed.length ? timed.sort((a, b) => a.t - b.t) : plain;
    return meta;
  }
  const norm = s => String(s).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  // 相似度 0–1：最長共同子序列 ÷ 較長者
  function similar(a, b) {
    a = [...norm(a)]; b = [...norm(b)];
    if (!a.length || !b.length) return 0;
    let prev = new Array(b.length + 1).fill(0);
    for (const x of a) { const cur = [0]; b.forEach((y, j) => cur.push(x === y ? prev[j] + 1 : Math.max(prev[j + 1], cur[j]))); prev = cur }
    return prev[b.length] / Math.max(a.length, b.length);
  }
  const score = r => r >= 0.95 ? 100 : r >= 0.5 ? Math.round(r * 100) : 0;
  // 出題：略過第一句、不挑相鄰句與太短的句子
  function pickTargets(lines, n, rnd = Math.random) {
    const pool = lines.map((l, i) => i).filter(i => i > 0 && norm(lines[i].text).length >= 3), out = [];
    while (pool.length && out.length < n) {
      const i = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
      if (out.every(j => Math.abs(i - j) > 1)) out.push(i);
    }
    return out.sort((a, b) => a - b);
  }
  // 難度：easy 只挖一小段、normal 整句、hard 連兩句。回傳 { shown: 畫面上的字（含？）, answer }
  function blank(lines, i, level, rnd = Math.random) {
    const text = lines[i].text;
    if (level === 'hard') return { shown: '？？？？？', answer: text + (lines[i + 1] ? ' ' + lines[i + 1].text : ''), span: lines[i + 1] ? 2 : 1 };
    if (level !== 'easy') return { shown: '？？？？？', answer: text, span: 1 };
    const c = [...text], n = Math.min(c.length - 1, Math.max(1, Math.min(3, Math.round(c.length / 3)))), at = Math.floor(rnd() * (c.length - n + 1));
    return { shown: c.slice(0, at).join('') + '＿'.repeat(n) + c.slice(at + n).join(''), answer: c.slice(at, at + n).join(''), span: 1 };
  }
  // 練歌：錯越多次越先出，不挑相鄰句
  function practiceTargets(lines, miss, n) {
    const out = [];
    Object.keys(miss || {}).map(Number).filter(i => lines[i] && miss[i] > 0).sort((a, b) => miss[b] - miss[a])
      .forEach(i => { if (out.length < n && out.every(j => Math.abs(i - j) > 1)) out.push(i) });
    return out.sort((a, b) => a - b);
  }
  // 闖關：依歌手或年代分組；同組依年份排
  function stages(songs, by) {
    const g = new Map();
    for (const s of songs) {
      const y = parseInt(s.year, 10), k = by === 'year' ? (y ? Math.floor(y / 10) * 10 + ' 年代' : '') : s.artist;
      if (!k) continue;
      if (!g.has(k)) g.set(k, []);
      g.get(k).push(s);
    }
    for (const list of g.values()) list.sort((a, b) => (+a.year || 0) - (+b.year || 0) || a.title.localeCompare(b.title));
    return [...g].sort((a, b) => a[0].localeCompare(b[0]));
  }
  const PASS = 0.6;
  // 自相關法估基頻（Hz），太小聲或不成音回 0
  function pitch(buf, rate) {
    const n = buf.length; let e = 0;
    for (const v of buf) e += v * v;
    if (Math.sqrt(e / n) < 0.01) return 0;
    const lo = Math.floor(rate / 1000), hi = Math.min(Math.floor(rate / 70), n >> 1), c = [];
    for (let lag = lo; lag <= hi; lag++) {
      let s = 0, a = 0, b = 0;
      for (let i = 0; i < n - hi; i++) { s += buf[i] * buf[i + lag]; a += buf[i] ** 2; b += buf[i + lag] ** 2 }
      c[lag] = s / Math.sqrt(a * b || 1);
    }
    let max = 0;
    for (let lag = lo; lag <= hi; lag++) max = Math.max(max, c[lag]);
    if (max < 0.8) return 0;
    let lag = lo;
    while (lag <= hi && c[lag] < max * 0.9) lag++;
    while (lag < hi && c[lag + 1] > c[lag]) lag++;
    const y0 = c[lag - 1] ?? c[lag], y1 = c[lag], y2 = c[lag + 1] ?? c[lag], d = y0 - 2 * y1 + y2;
    return rate / (lag + (d ? (y0 - y2) / (2 * d) : 0));
  }
  // 音準穩定度 0–100：相鄰取樣的音高跳動越小越高（沒有原唱旋律可比對）
  function steadiness(hz) {
    const m = hz.filter(Boolean).map(f => 12 * Math.log2(f / 440));
    if (m.length < 8) return null;
    const d = m.slice(1).map((v, i) => Math.abs(v - m[i])).sort((a, b) => a - b);
    const kept = d.slice(0, Math.ceil(d.length * 0.8));
    return Math.max(0, Math.min(100, Math.round(100 - kept.reduce((a, b) => a + b, 0) / kept.length * 100)));
  }
  // 歌單分享檔：預設不含歌詞；朋友匯入後自己補歌詞
  function pack(songs, withLyrics) {
    return JSON.stringify({ app: 'nextline', v: 1, songs: songs.map(s => ({ title: s.title, artist: s.artist, year: s.year || '', yt: s.yt, lines: withLyrics ? s.lines : [] })) });
  }
  function unpack(text) {
    let d; try { d = JSON.parse(text) } catch (e) { return [] }
    if (!d || d.app !== 'nextline' || !Array.isArray(d.songs)) return [];
    return d.songs.filter(s => s && typeof s.title === 'string').map(s => ({
      title: s.title.slice(0, 80), artist: String(s.artist || '').slice(0, 80), year: String(s.year || '').slice(0, 4), yt: ytId(s.yt),
      lines: (Array.isArray(s.lines) ? s.lines : []).filter(l => l && typeof l.text === 'string').map(l => ({ t: typeof l.t === 'number' ? l.t : null, text: l.text.slice(0, 200) }))
    }));
  }
  // 示範歌：歌詞為本遊戲自創
  const DEMO = { id: 'demo', title: '示範：巷口的晚風', artist: '遊戲自創', yt: '', lines: ['巷口的燈剛剛點亮', '晚風把衣角吹得發燙', '你說今天不用太忙', '我們慢慢走到老地方', '一碗冰放在桌中央', '笑聲比蟬叫還要響', '明天的事明天再想', '此刻只要你在身旁'].map((text, i) => ({ t: 2 + i * 3.5, text })) };
  // 闖關：10 關獎金，第 5、8 關保底；答錯只拿已過的保底
  const PRIZES = [1000, 2000, 5000, 10000, 30000, 60000, 100000, 250000, 500000, 1000000], SAFE = [4, 7];
  const safePrize = cleared => SAFE.filter(i => i < cleared).map(i => PRIZES[i]).pop() || 0;
  const CLEAR = 0.8; // 相似度達八成算過關（語音辨識常差一兩字）
  // 出一題：略過第一句與太短的句子，出過的先不重複
  function pickLine(lines, used, rnd = Math.random) {
    const all = lines.map((l, i) => i).filter(i => i > 0 && norm(lines[i].text).length >= 3);
    const fresh = all.filter(i => !used.has(i)), pool = fresh.length ? fresh : all;
    return pool.length ? pool[Math.floor(rnd() * pool.length)] : -1;
  }
  // 三選一：正解加兩個別的句子
  function choices(answer, others, rnd = Math.random) {
    const pool = [...new Set(others)].filter(t => norm(t) && norm(t) !== norm(answer)), out = [answer];
    while (pool.length && out.length < 3) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
    return out.sort(() => rnd() - 0.5);
  }
  const demo = (id, title, texts) => ({ id, title, artist: '遊戲自創', yt: '', lines: texts.map((text, i) => ({ t: 2 + i * 3, text })) });
  const DEMOS = [DEMO,
    demo('demo2', '示範：雨後的公車站', ['雨停在傍晚六點半', '站牌下面積了一灘', '你把雨傘甩了兩甩', '水花濺到我的鞋面', '公車總是慢了一班', '我們索性走路回家', '路燈一盞接著一盞', '影子拉得又長又軟']),
    demo('demo3', '示範：週末的菜市場', ['週末早起逛菜市場', '阿姨喊著青菜便宜', '你挑番茄挑得仔細', '我提袋子跟在後頭', '轉角豆漿還是熱的', '兩個燒餅分著來吃', '回家路上太陽正好', '今天什麼都不用趕'])];
  const api = { PRIZES, SAFE, safePrize, CLEAR, pickLine, choices, DEMOS, ytId, parse, norm, similar, score, pickTargets, blank, practiceTargets, stages, PASS, pitch, steadiness, pack, unpack, DEMO };
  if (typeof module !== 'undefined') module.exports = api; else root.NL = api;
})(this);
