/* 鑼鼓打妖 純邏輯：歌曲（旋律＋和弦）、由旋律排出譜面、判定、計分。不碰 DOM。
 * 旋律寫法：每格長度 u 拍，「-」延長、「.」休止、「|」只是分小節。D/K＝沒有旋律的打鼓段（咚／鏘）。
 * 五首是作者過世超過 80 年的名曲或傳統民謠，編曲自製；〈不夜廟埕〉原創。不要加還有版權的歌。 */
(function (root) {
  'use strict';
  const ST = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = s => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); if (!m) throw new Error('音名錯 ' + s); return 12 * (+m[3] + 1) + ST[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) };
  const chord = s => { const m = /^([A-G])([#b]?)(m?)$/.exec(s); if (!m) throw new Error('和弦錯 ' + s); return { r: (ST[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? 11 : 0)) % 12, m: !!m[3] } };
  const P = { // 樂句：u 每格幾拍、m 旋律、c 每小節和弦（一小節可多個，平均分）
    joyA: { u: .5, m: 'E5 - E5 - F5 - G5 - | G5 - F5 - E5 - D5 - | C5 - C5 - D5 - E5 - | E5 - - D5 D5 - - -', c: 'C|G|C|G' },
    joyB: { u: .5, m: 'E5 - E5 - F5 - G5 - | G5 - F5 - E5 - D5 - | C5 - C5 - D5 - E5 - | D5 - - C5 C5 - - -', c: 'C|G|C|G C' },
    joyC: { u: .5, m: 'D5 - D5 - E5 - C5 - | D5 - E5 F5 E5 - C5 - | D5 - E5 F5 E5 - D5 - | C5 - D5 - G4 - - -', c: 'G C|G C|G E|Am G' },
    moA: { u: .5, m: 'E5 - E5 G5 A5 C6 C6 A5 | G5 - G5 A5 G5 - - - | E5 - E5 G5 A5 C6 C6 A5 | G5 - G5 A5 G5 - - -', c: 'C Am|C|C Am|C' },
    moB: { u: .5, m: 'G5 - G5 - G5 - E5 G5 | A5 - A5 - G5 - - - | E5 - D5 E5 G5 - E5 D5 | C5 - C5 D5 C5 - - -', c: 'C|F C|C G|C' },
    moC: { u: .5, m: 'E5 D5 C5 E5 D5 - - E5 | G5 - A5 C6 G5 - - - | D5 - E5 G5 D5 E5 C5 A4 | G4 - - - - - . . | A4 - C5 - D5 - - E5 | C5 D5 C5 A4 G4 - - -', c: 'C G|F C|G Am|C|Am G|Am C' },
    can: { u: .5, m: 'C5 - - - D5 F5 E5 D5 | G5 - G5 - G5 A5 E5 F5 | D5 - D5 - D5 F5 E5 D5 | C5 C6 B5 A5 G5 F5 E5 D5 | C5 - - - D5 F5 E5 D5 | G5 - G5 - G5 A5 E5 F5 | D5 - D5 - D5 F5 E5 D5 | C5 - G5 - C5 - - -', c: 'C G|C|G|C G|C G|C|G|C G C C' },
    canBrk: { u: .5, d: 'D . D . D D K . | D . D . D D K . | D D K . D D K . | D D D D K K K .', c: 'F|C|F|G' },
    tkA: { u: .25, m: 'B4 A4 G#4 A4 C5 - . . D5 C5 B4 C5 E5 - . . | F5 E5 D#5 E5 B5 A5 G#5 A5 B5 A5 G#5 A5 C6 - - - | A5 - C6 - B5 - A5 - G5 - A5 - B5 - A5 - | G5 - A5 - B5 - A5 - G5 - F#5 - E5 - - -', c: 'Am|Am|Am Em|Em Em B Em' },
    tkB: { u: .25, m: 'E5 - F5 - G5 - G5 - A5 G5 F5 E5 D5 - - - | E5 - F5 - G5 - G5 - A5 G5 F5 E5 D5 - - - | C5 - D5 - E5 - E5 - F5 E5 D5 C5 B4 - - - | C5 - D5 - E5 - E5 - F5 E5 D5 C5 B4 - - -', c: 'C C F G|C C F G|Am Am Dm E|Am Am Dm E' },
    tkR: { u: .25, m: 'B4 A4 G#4 A4 C5 - . . D5 C5 B4 C5 E5 - . . | F5 E5 D#5 E5 B5 A5 G#5 A5 B5 A5 G#5 A5 C6 - - - | A5 - B5 - C6 - B5 - A5 - G#5 - A5 - E5 - | F5 - D5 - C5 - - - B4 - - - A4 - - -', c: 'Am|Am|Am Am E Am|Dm Am E Am' },
    tkC: { u: .25, m: 'A5 - B5 - C#6 - - - A5 - B5 - C#6 - B5 - | A5 - G#5 - F#5 - G#5 - A5 - B5 - G#5 - E5 - | A5 - B5 - C#6 - - - A5 - B5 - C#6 - B5 - | A5 - G#5 - F#5 - B5 - G#5 - E5 - A5 - - -', c: 'A|A D D E|A|A D E A' },
    mtA: { u: .5, m: 'B3 C#4 D4 E4 F#4 D4 F#4 - | F4 C#4 F4 - E4 C4 E4 - | B3 C#4 D4 E4 F#4 D4 F#4 B4 | A4 F#4 D4 F#4 A4 - - -', c: 'Bm|C# C|Bm|D' },
    mtB: { u: .5, m: 'F#4 G#4 A#4 B4 C#5 A#4 C#5 - | D5 A#4 D5 - C#5 A#4 C#5 - | F#4 G#4 A#4 B4 C#5 A#4 C#5 - | D5 A#4 D5 - C#5 - - -', c: 'F#|F#|F#|F#' },
    mtE: { u: .5, d: 'D . . . K . . . | D . . . K . . . | D D D D K K K K | D . . . . . . .', c: 'Bm|Bm|Bm|Bm' },
    nyA: { u: .5, m: 'A4 - C5 D5 E5 - G5 E5 | D5 - E5 D5 C5 - A4 - | G4 - A4 C5 D5 - E5 D5 | C5 D5 C5 A4 A4 - - - | A5 - G5 E5 G5 - E5 D5 | E5 - D5 C5 D5 - - - | C5 C5 D5 E5 G5 - E5 D5 | C5 A4 G4 C5 A4 - - -', c: 'Am|F|C G|Am|Am Em|C G|F G|Am' },
    nyB: { u: .5, m: 'E5 . E5 G5 A5 - A5 - | G5 A5 G5 E5 D5 - - - | C5 . C5 D5 E5 - G5 - | E5 D5 C5 D5 E5 - - - | A5 . A5 C6 A5 - G5 - | E5 G5 E5 D5 C5 - D5 - | E5 E5 D5 C5 A4 C5 G4 A4 | A4 - - - - - . .', c: 'F|G|Em|Am|F|G|F G|Am' },
    nyD: { u: .5, d: 'D . D D K . K . | D D K . D D K . | D . D D K . K . | D D D D K K K .', c: 'Am|Am|F|G' }
  };
  // 段落：[樂句, 移調, 編曲厚度 0～3, 這段的速度（可省）]
  const SONGS = [
    { id: 'mo', n: '茉莉花', by: '傳統民謠', bpm: 104, lead: 'flute', st: 'soft', lvl: 1, mon: '花燈妖', seq: [['moA', 0, 1], ['moB', 0, 1], ['moC', 0, 1], ['moA', 2, 2], ['moB', 2, 2], ['moC', 2, 3]] },
    { id: 'joy', n: '歡樂頌', by: '貝多芬', bpm: 126, lead: 'brass', st: 'march', lvl: 2, mon: '銅鑼妖', seq: [['joyA', 0, 0], ['joyB', 0, 1], ['joyC', 0, 1], ['joyB', 0, 2], ['joyA', 2, 2], ['joyB', 2, 2], ['joyC', 2, 3], ['joyB', 2, 3]] },
    { id: 'ny', n: '不夜廟埕', by: '原創舞曲', bpm: 132, lead: 'suona', st: 'dance', lvl: 3, mon: '炮仔妖', seq: [['nyA', 0, 1], ['nyB', 0, 2], ['nyD', 0, 2], ['nyA', 0, 3], ['nyB', 2, 3]] },
    { id: 'can', n: '康康舞曲', by: '奧芬巴哈', bpm: 148, lead: 'brass', st: 'march', lvl: 3, mon: '裙襬妖', seq: [['can', 0, 1], ['can', 0, 2], ['canBrk', 0, 2], ['can', 2, 2], ['can', 2, 3]] },
    { id: 'tk', n: '土耳其進行曲', by: '莫札特', bpm: 126, lead: 'pluck', st: 'march', lvl: 4, mon: '算盤妖', seq: [['tkA', 0, 0], ['tkA', 0, 1], ['tkB', 0, 1], ['tkR', 0, 2], ['tkC', 0, 3], ['tkC', 0, 3], ['tkB', 0, 2], ['tkR', 0, 3], ['tkC', 0, 3]] },
    { id: 'mt', n: '山大王的宮殿', by: '葛利格', bpm: 108, lead: 'bassoon', st: 'rock', lvl: 5, mon: '萬年鼓魔', seq: [['mtA', 0, 0, 108], ['mtA', 12, 1, 116], ['mtB', 0, 1, 124], ['mtA', 12, 2, 132], ['mtA', 12, 2, 142], ['mtB', 12, 2, 150], ['mtA', 12, 3, 162], ['mtA', 24, 3, 174], ['mtE', 0, 3, 174]] }];
  function build(song) { // → 音符、和弦、拍點，全部換成秒
    const notes = [], chords = [], drums = [], beats = [], secs = []; let t = 0, bar = 0;
    const spb0 = 60 / (song.seq[0][3] || song.bpm); const count = []; for (let i = 0; i < 4; i++) { count.push(t); beats.push(t); t += spb0 }
    for (const [name, tr, lv, bpm] of song.seq) { const p = P[name], spb = 60 / (bpm || song.bpm), t0 = t, bars = p.c.split('|');
      const tk = (p.m || p.d).split(/\s+/).filter(x => x !== '|'), len = tk.length * p.u; if (len !== bars.length * 4) throw new Error(name + ' 小節數不對 ' + len);
      let cur = null; tk.forEach((x, i) => { const b = i * p.u; if (x === '-') { if (cur) cur.beats += p.u; return } cur = null; if (x === '.') return;
        if (p.d) drums.push({ t: t0 + b * spb, b, k: x, spb }); else notes.push(cur = { t: t0 + b * spb, b, n: midi(x) + tr, beats: p.u, spb, lv }) });
      bars.forEach((c, i) => { const cs = c.trim().split(/\s+/), w = 4 / cs.length; cs.forEach((x, k) => { const q = chord(x); chords.push({ t: t0 + (i * 4 + k * w) * spb, beats: w, b: k * w, r: (q.r + tr) % 12, m: q.m, spb, lv, bar: bar + i, last: i === bars.length - 1 }) }) });
      for (let i = 0; i < len; i++) beats.push(t0 + i * spb); secs.push({ t: t0, lv, spb, bars: bars.length, bar }); bar += bars.length; t = t0 + len * spb }
    return { id: song.id, song, notes, chords, drums, beats, secs, count, end: t, len: t + 2.2 };
  }
  const DIFF = [{ id: 'easy', n: '簡單', max: 10000, gap: .4, ap: 2.1 }, { id: 'mid', n: '普通', max: 15000, gap: .19, ap: 1.75 }, { id: 'hard', n: '困難', max: 20000, gap: .1, ap: 1.5 }];
  // 譜面跟著旋律走：簡單只打正拍、普通到半拍、困難全打。高音＝鏘、低音＝咚（和樂句平均比）
  function chart(tl, d) { const D = DIFF[d], src = []; let prevK = 'D';
    const on = (b, g) => Math.abs(b / g - Math.round(b / g)) < 1e-6;
    tl.notes.forEach((n, i) => { const g = [1, .5, .25][d], ph = tl.notes.slice(Math.max(0, i - 6), i + 7), avg = ph.reduce((s, x) => s + x.n, 0) / ph.length;
      if (on(n.b, g)) src.push({ t: n.t, k: d === 0 ? (n.b % 4 === 3 ? 'K' : 'D') : n.n > avg + .5 ? 'K' : 'D' });
      if (d === 2 && n.beats === 1 && n.b % 2 === 1) src.push({ t: n.t + .5 * n.spb, k: 'D' });
      if (n.beats >= 3 && d) src.push({ t: n.t + n.spb, k: 'R', end: n.t + (n.beats - .5) * n.spb });
      else if (n.beats >= 2) { src.push({ t: n.t + n.spb, k: 'D' }); if (d === 2) src.push({ t: n.t + 1.5 * n.spb, k: 'K' }) } });
    tl.drums.forEach(x => { if (d || on(x.b, 1)) src.push({ t: x.t, k: x.k }) });
    src.sort((a, b) => a.t - b.t); const out = []; let last = -9, free = -9;
    for (const n of src) { if (n.t - last < D.gap - 1e-6 || n.t < free) continue; if (n.t - last < .16 && n.k !== 'R') n.k = prevK; last = n.t; if (n.k === 'R') free = n.end + .25; else prevK = n.k; out.push({ t: n.t, k: n.k, end: n.end || 0 }) }
    return out;
  }
  const PERFECT = .055, GOOD = .12, ROLL_PT = 40, ROLL_CAP = 12, CLEAR = .65;
  const mul = c => 1 + Math.min(5, Math.floor(c / 10)) * .1;
  class Play {
    constructor(notes, d) { this.d = d; this.notes = notes.map(n => ({ ...n, st: 0, hits: 0 })); this.combo = this.maxCombo = this.perfect = this.good = this.miss = this.rolls = 0; this.raw = 0; this.i = 0;
      const n = this.total = notes.filter(x => x.k !== 'R').length; this.full = 0; for (let c = 1; c <= n; c++) this.full += mul(c); }
    get score() { return Math.round(DIFF[this.d].max * this.raw / (this.full || 1)) + this.rolls * ROLL_PT }
    get gauge() { return (this.perfect + this.good * .6) / (this.total || 1) }          // 0～1，過 CLEAR 就收服
    get won() { return this.gauge >= CLEAR }
    hit(k, t) { for (let i = this.i; i < this.notes.length; i++) { const n = this.notes[i]; if (n.t - GOOD > t) break; if (n.st) continue;
        if (n.k === 'R') { if (t >= n.t - .05 && t <= n.end) { if (n.hits < ROLL_CAP) { n.hits++; this.rolls++ } return { r: 'roll', n } } continue }
        const e = t - n.t; if (e > GOOD) continue;
        if (n.k !== k) { n.st = 3; this.miss++; this.combo = 0; return { r: 'wrong', n } }
        const p = Math.abs(e) <= PERFECT; n.st = p ? 1 : 2; this[p ? 'perfect' : 'good']++; this.combo++; this.maxCombo = Math.max(this.maxCombo, this.combo); this.raw += mul(this.combo) * (p ? 1 : .5); return { r: p ? 'perfect' : 'good', n, e } }
      return null }
    tick(t) { const out = []; while (this.i < this.notes.length) { const n = this.notes[this.i]; if (n.k === 'R') { if (t <= n.end) break; n.st = 1 } else if (!n.st) { if (t <= n.t + GOOD) break; n.st = 3; this.miss++; this.combo = 0; out.push(n) } this.i++ } return out }
    result() { return { score: this.score, perfect: this.perfect, good: this.good, miss: this.miss, maxCombo: this.maxCombo, total: this.total, won: this.won, gauge: this.gauge } }
  }
  const dailySong = day => SONGS[((Math.floor(Date.parse(day) / 864e5) * 5) % SONGS.length + SONGS.length) % SONGS.length];
  const api = { P, SONGS, DIFF, build, chart, Play, dailySong, midi, PERFECT, GOOD, CLEAR, ROLL_CAP, MAX_SCORE: 30000 };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.DrumCore = api;
})(typeof self !== 'undefined' ? self : globalThis);
