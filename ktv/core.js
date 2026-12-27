// 節奏舞王（資料夾 ktv）：純邏輯（歌曲、譜面、判定、計分）。歌名歌詞旋律全部自創。
(function (root) {
  'use strict';
  // 每句：t 歌詞、r 每字幾個八分音符、m 每字音階（1~7，8=高音 do，9=高音 re）
  const SONGS = [
    { id: 'mic', name: '包廂麥克風', bpm: 112, key: 60, prog: [1, 6, 4, 5], color: '#ff4fa3', lines: [
      ['燈一暗麥克風傳到我', '112211224', '355653212'], ['音量轉大不怕走音', '11221124', '12353216'],
      ['服務鈴按了三次', '1122224', '6656532'], ['果盤還沒來', '22228', '53211'],
      ['下一首是誰點的', '1121124', '5565321'], ['全包廂一起合唱', '1122224', '3568653'],
      ['唱到嗓子都沙啞', '1122224', '6535321'], ['明天再來續攤', '112228', '323211']] },
    { id: 'night', name: '夜市散步', bpm: 100, key: 62, prog: [1, 4, 5, 1], color: '#ffb02e', lines: [
      ['牽著手走進夜市', '1121124', '1235653'], ['香味從左邊飄來', '1121124', '3565321'],
      ['你說只吃一口', '112228', '653532'], ['結果吃了一排', '112228', '321211'],
      ['套圈圈沒套中', '112228', '556532'], ['撈魚網破了洞', '112228', '335321'],
      ['回家路上你笑', '112228', '123565'], ['今晚剛剛好', '22228', '53211']] },
    { id: 'next', name: '下一首換我', bpm: 124, key: 64, prog: [6, 4, 1, 5], color: '#3fd0ff', lines: [
      ['遙控器在誰手上', '1111228', '6656535'], ['我的歌又被插播', '1111228', '5535321'],
      ['等了一整個晚上', '1111228', '3356566'], ['下一首換我', '22228', '89865'],
      ['終於輪到我了', '112228', '665653'], ['前奏一下就忘詞', '1111228', '3535321'],
      ['大家幫我接下去', '1111228', '1235653'], ['這首算我的', '22228', '65321']] },
    { id: 'moon', name: '加班的月亮', bpm: 84, key: 62, prog: [1, 3, 4, 5], color: '#b48cff', lines: [
      ['月亮掛在辦公室', '1121124', '3532123'], ['窗外的燈一盞盞', '1121124', '5653532'],
      ['老闆還沒有下班', '1121124', '6656532'], ['我也只好陪著', '112228', '321211'],
      ['打完最後一份', '112228', '335653'], ['捷運剛好收班', '112228', '653532'],
      ['月亮陪我回家', '112228', '123532'], ['明天再見吧', '22228', '32111']] },
    { id: 'boba', name: '珍奶情歌', bpm: 108, key: 65, prog: [1, 5, 6, 4], color: '#7be08a', lines: [
      ['你是我的珍珠', '112228', '335653'], ['我是你的奶茶', '112228', '332121'],
      ['少冰半糖剛好', '112228', '556535'], ['一口就融化', '22228', '65321'],
      ['吸管插下去的', '112228', '123535'], ['那一聲啵好甜', '112228', '665653'],
      ['外帶我的心吧', '112228', '535321'], ['不用找零錢', '22228', '32111']] },
  ];
  const SCALE = [0, 2, 4, 5, 7, 9, 11];
  const midiOf = (key, d) => key + SCALE[(d - 1) % 7] + 12 * Math.floor((d - 1) / 7);
  const chordOf = (key, d) => [0, 2, 4].map(k => midiOf(key, d + k) - 12);
  // 段落（以小節計，一小節 8 個八分音符）：前奏 2、主歌 1~4 句、間奏 2（搖鈴）、5~8 句、尾奏 2（搖鈴）
  function buildChart(song) {
    const e8 = 60 / song.bpm / 2, notes = [], lines = [], sections = [];
    let bar = 2;
    const addLines = (from) => { for (let i = from; i < from + 4; i++) {
      const [t, r, m] = song.lines[i]; let pos = bar * 8; const ln = { text: t, start: pos * e8, notes: [] };
      [...t].forEach((ch, k) => { const n = { t: pos * e8, kind: 'lyric', ch, line: lines.length, k, deg: +m[k], len: +r[k] * e8 }; notes.push(n); ln.notes.push(n); pos += +r[k] });
      ln.end = (bar * 8 + 16) * e8; lines.push(ln); bar += 2 } };
    const addBells = () => { sections.push({ kind: 'bell', start: bar * 8 * e8, end: (bar + 2) * 8 * e8 });
      for (let b = 0; b < 8; b++) notes.push({ t: (bar * 8 + b * 2) * e8, kind: 'bell', ch: '鈴', len: e8 * 2 }); bar += 2 };
    addLines(0); addBells(); addLines(4); addBells();
    return { song, e8, notes, lines, sections, bars: bar, total: bar * 8 * e8 + 1 };
  }
  // 跳舞玩法：前奏 2 小節後，每 2 小節一個回合；先照順序按箭頭，再在節拍點按「拍」
  const DIRS = ['L', 'D', 'U', 'R'], PERFECT = 0.07, GREAT = 0.13, GOOD = 0.2, HIT_AT = 0.75, MIN_LV = 3, MAX_LV = 8;
  function buildTurns(chart) {
    const bar = chart.e8 * 8, n = Math.floor((chart.bars - 2) / 2);
    return Array.from({ length: n }, (_, i) => { const start = (2 + 2 * i) * bar; return { start, hit: start + 2 * bar * HIT_AT, end: start + 2 * bar } });
  }
  const arrows = (lv, rnd = Math.random) => Array.from({ length: lv }, () => DIRS[Math.floor(rnd() * 4)]);
  function judge(dt) { const a = Math.abs(dt); return a <= PERFECT ? 'perfect' : a <= GREAT ? 'great' : a <= GOOD ? 'good' : null }
  const BASE = { perfect: 100, great: 70, good: 40 };
  function scorer() {
    const s = { lv: MIN_LV, score: 0, combo: 0, maxCombo: 0, perfect: 0, great: 0, good: 0, miss: 0,
      // 成功：得分並升一級；失敗：斷連擊、降一級
      hit(g) { const add = Math.round(s.lv * BASE[g] * (1 + Math.min(s.combo, 10) / 10)); s.score += add; s.combo++; s.maxCombo = Math.max(s.maxCombo, s.combo); s[g]++; s.lv = Math.min(MAX_LV, s.lv + 1); return add },
      missed() { s.combo = 0; s.miss++; s.lv = Math.max(MIN_LV, s.lv - 1) } };
    return s;
  }
  function maxScore(chart) { const s = scorer(); buildTurns(chart).forEach(() => s.hit('perfect')); return s.score }
  function rank(score, max) { const p = score / max; return p >= .9 ? 'S' : p >= .75 ? 'A' : p >= .55 ? 'B' : p >= .3 ? 'C' : 'D' }
  const twDate = (ms = Date.now()) => new Date(ms + 8 * 3600e3).toISOString().slice(0, 10);
  function dailySong(date) { let h = 7; for (const c of date) h = (h * 31 + c.charCodeAt(0)) >>> 0; return SONGS[h % SONGS.length] }
  const validScore = s => Number.isInteger(s) && s >= 0 && s <= 20000;
  const api = { SONGS, DIRS, midiOf, chordOf, buildChart, buildTurns, arrows, judge, scorer, maxScore, rank, twDate, dailySong, validScore, PERFECT, GREAT, GOOD, MIN_LV, MAX_LV };
  if (typeof module !== 'undefined') module.exports = api; else root.KTV = api;
})(this);
