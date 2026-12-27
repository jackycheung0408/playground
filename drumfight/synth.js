/* 鑼鼓打妖 配樂：把 DrumCore.build() 的時間軸算成一段立體聲（純運算，不用音檔、不碰 DOM，node 也能跑）。
 * 樂器：主旋律（波表＋顫音）、撥弦、貝斯、和弦、大鼓小鼓鈸、銅鑼、木魚；最後加殘響和壓限。 */
(function (root) {
  'use strict';
  const TN = 2048, TAU = Math.PI * 2, hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const table = h => { const a = new Float32Array(TN + 1); let mx = 0; for (let i = 0; i <= TN; i++) { let s = 0; h.forEach((v, k) => s += v * Math.sin(TAU * (k + 1) * i / TN)); a[i] = s; mx = Math.max(mx, Math.abs(s)) } for (let i = 0; i <= TN; i++) a[i] /= mx; return a };
  const W = { flute: table([1, .32, .1, .05, .02]), brass: table([1, .8, .62, .45, .3, .2, .12, .07]), suona: table([.7, .9, 1, .75, .6, .42, .3, .2, .12]), bassoon: table([.6, 1, .75, .35, .3, .15, .1]), bright: table([1, .7, .5, .38, .28, .2, .14, .1, .07]), dull: table([1, .22, .06]), bass: table([1, .55, .3, .15, .08]), pad: table([1, .4, .22, .1, .06]) };
  function render(tl, sr = 44100) {
    const N = Math.ceil(tl.len * sr), L = new Float32Array(N), R = new Float32Array(N), X = new Float32Array(N); let sd = 12345; const rnd = () => { sd = Math.imul(sd, 1103515245) + 12345 | 0; return sd / 2147483648 };
    const put = (i, v, pl, pr, w) => { L[i] += v * pl; R[i] += v * pr; X[i] += v * w };
    // 持續音：起音、顫音、收尾
    function tone(tb, t, dur, n, v, o = {}) { const a = o.a || .012, r = o.r || .07, pl = 1 - (o.pan || 0), pr = 1 + (o.pan || 0), w = o.wet || .2, i0 = t * sr | 0, m = Math.min(N - i0, (dur + r) * sr | 0), f = hz(n), vb = o.vib || 0; let ph = 0, ph2 = .3;
      for (let k = 0; k < m; k++) { const s = k / sr, vi = vb && s > .16 ? 1 + vb * Math.sin(TAU * 5.4 * s) * Math.min(1, (s - .16) * 5) : 1, sc = o.scoop && s < .05 ? 1 - .03 * (1 - s / .05) : 1; ph += f * vi * sc * TN / sr; ph2 += f * 1.004 * vi * sc * TN / sr; ph %= TN; ph2 %= TN;
        const e = (s < a ? s / a : 1 - (o.sag || .25) * Math.min(1, (s - a) * 2.2)) * (s > dur ? Math.max(0, 1 - (s - dur) / r) : 1); put(i0 + k, (tb[ph | 0] * .65 + tb[ph2 | 0] * .35) * e * v, pl, pr, w) } }
    // 撥弦／敲擊音：先亮後暗，自然衰減
    function pluck(t, n, v, o = {}) { const d = o.d || .5, i0 = t * sr | 0, m = Math.min(N - i0, d * 4 * sr | 0), f = hz(n), pl = 1 - (o.pan || 0), pr = 1 + (o.pan || 0), w = o.wet || .22, A = o.tb || W.bright; let ph = 0, e = 1, b = 1; const de = Math.exp(-1 / (d * sr)), db = Math.exp(-1 / (d * .28 * sr)); 
      for (let k = 0; k < m; k++) { ph = (ph + f * TN / sr) % TN; const q = ph | 0; put(i0 + k, (A[q] * b + W.dull[q] * (1 - b)) * e * Math.min(1, k / 60) * v, pl, pr, w); e *= de; b *= db } }
    const noise = (t, d, v, hp, w = .06, pan = 0) => { const i0 = t * sr | 0, m = Math.min(N - i0, d * 5 * sr | 0), de = Math.exp(-1 / (d * sr)); let e = 1, l = 0; for (let k = 0; k < m; k++) { const x = rnd(); l += (x - l) * hp; put(i0 + k, (x - l) * e * v, 1 - pan, 1 + pan, w); e *= de } };
    const boom = (t, f0, f1, d, v, w = .05, click = .2) => { const i0 = t * sr | 0, m = Math.min(N - i0, d * 5 * sr | 0); let ph = 0; for (let k = 0; k < m; k++) { const s = k / sr; ph += TAU * (f1 + (f0 - f1) * Math.exp(-s * 38)) / sr; put(i0 + k, (Math.sin(ph) + (k < 90 ? rnd() * click : 0)) * Math.exp(-s / d) * v, 1, 1, w) } };
    const kick = (t, v = .62) => boom(t, 165, 48, .11, v), tom = (t, f, v) => boom(t, f * 1.7, f, .13, v, .15);
    const snare = (t, v = .3) => { noise(t, .055, v, .25, .16); boom(t, 260, 180, .045, v * .8, .1, 0) }, hat = (t, v = .07, d = .018) => noise(t, d, v, .75, .03, .25);
    const block = (t, f, v) => { pluck(t, 69 + 12 * Math.log2(f / 440), v, { d: .035, wet: .25, tb: W.dull }) };
    const gong = (t, v) => { const i0 = t * sr | 0, m = Math.min(N - i0, 2.6 * sr | 0), P = [[196, 1], [287, .7], [391, .55], [523, .4], [688, .34], [913, .22], [1290, .12]]; for (let k = 0; k < m; k++) { const s = k / sr; let x = 0; for (const [f, a] of P) x += a * Math.sin(TAU * f * s * (1 + .012 * Math.exp(-s * 5))) * Math.exp(-s * (1 + f / 420)); put(i0 + k, x * v * Math.min(1, s * 90), 1, 1, .3) } };
    const st = tl.song.st, ld = tl.song.lead;
    // 主旋律
    tl.notes.forEach((n, i) => { const d = n.beats * n.spb, v = .25, soft = n.lv === 0 ? .85 : 1;
      if (ld === 'pluck') { pluck(n.t, n.n, .34 * soft, { d: Math.max(.16, Math.min(.5, d)), pan: -.08 }); if (n.lv > 1) tone(W.flute, n.t, d * .8, n.n, .12, { vib: .004, pan: .15 }) }
      else { const lift = ld === 'bassoon' ? (n.n < 60 ? 1.35 : 1.05) : 1; tone(W[n.lv > 1 && ld === 'bassoon' ? 'brass' : ld], n.t, d * (ld === 'flute' ? .96 : .84), n.n, v * soft * lift, { a: ld === 'flute' ? .03 : .01, vib: d > .3 ? .006 : 0, scoop: ld === 'suona' || ld === 'flute', pan: -.06, wet: .28 }); if (n.lv > 1) pluck(n.t, n.n + (n.n < 80 ? 12 : 0), .09, { d: .22, pan: .3 }) }
      if (n.lv > 2) tone(W.pad, n.t, d * .8, n.n - 12, .1, { pan: .22 }) });
    // 和弦與貝斯
    for (const c of tl.chords) { const b0 = 36 + c.r + (c.r > 7 ? -12 : 0), vo = [0, c.m ? 3 : 4, 7].map(x => { let n = 60 + c.r + x; while (n > 70) n -= 12; return n }), at = b => c.t + b * c.spb, S = c.spb;
      if (st === 'soft') { tone(W.bass, c.t, c.beats * S * .9, b0 + 12, .2, { sag: .5 }); const ar = [vo[0] - 12, vo[1], vo[2], vo[0] + 12, vo[2], vo[1], vo[2], vo[0] + 12]; for (let b = 0; b < c.beats; b += .5) pluck(at(b), ar[(b * 2) % 8], .12, { d: .45, pan: b % 1 ? .35 : -.35, wet: .35 }); if (c.lv > 1) vo.forEach((n, k) => tone(W.pad, c.t, c.beats * S, n, .05, { a: .12, r: .2, pan: (k - 1) * .4 })) }
      else for (let b = 0; b < c.beats; b++) { const bb = c.b + b;
        if (st === 'march') { pluck(at(b), b0 + (bb % 2 ? 7 : 12), .36, { d: .2, tb: W.bass, wet: .05 }); if (c.lv > 0) vo.forEach((n, k) => tone(W.brass, at(b + .5), S * .22, n, .05 + c.lv * .008, { pan: (k - 1) * .4 })); if (c.lv > 1) vo.forEach((n, k) => k && tone(W.pad, at(b), S * .95, n, .035, { a: .03, pan: (k - 1.5) * .8 })) }
        else if (st === 'dance') { [.5, .75].forEach((o, k) => pluck(at(b + o), b0 + (k ? 24 : 12), .38, { d: .12, tb: W.bass, wet: .04 })); vo.forEach((n, k) => { tone(W.bright, at(b + .5), S * .32, n, .055, { pan: (k - 1) * .5, a: .02 }); if (c.lv > 2) pluck(at(b + [0, .25, .75][k]), n + 12, .07, { d: .12, pan: .4 - k * .4 }) }) }
        else { [0, .5].forEach(o => pluck(at(b + o), b0 + 12 + (c.lv > 1 && o ? 12 : 0), .3 + c.lv * .03, { d: .13, tb: W.bright, wet: .05 })); if (c.lv > 1) [0, 7, 12].forEach((x, k) => tone(W.suona, at(b), S * .42, b0 + 12 + x, .06 + c.lv * .012, { pan: (k - 1) * .5, wet: .1 })) } } }
    // 節奏組
    for (const s of tl.secs) { if (s.bar) gong(s.t, s.lv > 1 ? .16 : .08); for (let br = 0; br < s.bars; br++) for (let b = 0; b < 4; b++) { const t = s.t + (br * 4 + b) * s.spb, h = s.spb / 2, fill = br === s.bars - 1 && b === 3;
      if (st === 'soft') { if (!(b % 2)) kick(t, .3); block(t + (b % 2 ? 0 : h), b % 2 ? 900 : 1150, .1); if (s.lv > 1) { hat(t + h, .06); if (b % 2) snare(t, .13) } }
      else if (st === 'dance') { kick(t, .7); hat(t + h, .13, .035); hat(t + h / 2, .05); hat(t + h * 1.5, .05); if (b % 2) { snare(t, .3); noise(t + .012, .05, .14, .4, .2) } if (s.lv > 2 && b === 3) block(t + h, 1250, .14) }
      else { if (s.lv > 0 || !(b % 2)) { if (b % 2) snare(t, st === 'rock' ? .1 + s.lv * .09 : .13 + s.lv * .05); else kick(t, st === 'rock' ? .35 + s.lv * .12 : .42 + s.lv * .06) } if (s.lv > 0) { hat(t, .05); hat(t + h, .06 + s.lv * .012) } if (st === 'rock' && s.lv > 1) kick(t + h, .3) }
      if (fill && s.lv > 0) for (let k = 0; k < 4; k++) tom(t + k * h / 2, 190 - k * 28, .26) } }
    tl.drums.forEach(d => d.k === 'D' ? tom(d.t, 92, .42) : (noise(d.t, .09, .16, .6, .2), block(d.t, 1500, .16)));
    tl.count.forEach((t, i) => block(t, i === 0 ? 1500 : 1100, .42)); gong(tl.end, .3); kick(tl.end, .6);
    { const c = tl.chords[tl.chords.length - 1], r = 48 + tl.chords[0].r + (tl.song.seq[tl.song.seq.length - 1][1] % 12) - (tl.song.seq[0][1] % 12); [0, 7, 12, c.m ? 15 : 16, 24].forEach((x, k) => pluck(tl.end, r + x, .16, { d: .7, pan: (k - 2) * .2, wet: .35 })) }
    // 殘響：四條梳狀＋兩條全通
    const wet = (off, out) => { const cb = [1557, 1617, 1491, 1422].map(n => ({ b: new Float32Array(n + off), i: 0, l: 0 })), ap = [225, 556].map(n => ({ b: new Float32Array(n + off), i: 0 }));
      for (let i = 0; i < N; i++) { let y = 0; for (const c of cb) { const z = c.b[c.i]; c.l = z * .7 + c.l * .3; c.b[c.i] = X[i] + c.l * .8; if (++c.i >= c.b.length) c.i = 0; y += z } y *= .22; for (const a of ap) { const z = a.b[a.i], v = y + z * .5; a.b[a.i] = v; y = z - v * .5; if (++a.i >= a.b.length) a.i = 0 } out[i] += y } };
    wet(0, L); wet(23, R);
    let pk = 0; for (let i = 0; i < N; i++) { L[i] = Math.tanh(L[i] * .95); R[i] = Math.tanh(R[i] * .95); pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])) } const g = .86 / (pk || 1); for (let i = 0; i < N; i++) { L[i] *= g; R[i] *= g }
    return { sr, L, R };
  }
  // 玩家敲的聲音：咚＝大鼓、鏘＝小鑔
  function hitSound(k, sr = 44100) { const N = (k === 'D' ? .45 : .5) * sr | 0, a = new Float32Array(N); let ph = 0, l = 0, sd = 7; for (let i = 0; i < N; i++) { const s = i / sr; sd = Math.imul(sd, 1103515245) + 12345 | 0; const n = sd / 2147483648;
      if (k === 'D') { ph += TAU * (78 + 120 * Math.exp(-s * 34)) / sr; a[i] = (Math.sin(ph) + .25 * Math.sin(ph * 2.3)) * Math.exp(-s * 11) * .8 + (i < 260 ? n * .3 * (1 - i / 260) : 0) } else { l += (n - l) * .55; a[i] = ((n - l) * .55 + .16 * Math.sin(TAU * 2310 * s) + .13 * Math.sin(TAU * 3170 * s) + .1 * Math.sin(TAU * 4690 * s)) * Math.exp(-s * 13) } } return a }
  const api = { render, hitSound };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.DrumSynth = api;
})(typeof self !== 'undefined' ? self : globalThis);
