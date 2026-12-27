/* 星座命盤：純計算（瀏覽器與 node 測試共用）。需要先載入 astronomy.js（全域 Astronomy）。
 * 回歸黃道、地心視黃經（當日分點）；宮位 Placidus，緯度超過 66° 改用整宮制。 */
(function (root) {
  'use strict';
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const norm = a => ((a % 360) + 360) % 360;
  const diff = (a, b) => ((a - b + 540) % 360) - 180;   // a 相對 b，-180..180
  const BODIES = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
  const NAME = { sun: 'Sun', moon: 'Moon', mercury: 'Mercury', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptune', pluto: 'Pluto' };

  /* ---------- 時區：用瀏覽器內建的 tzdata（含台灣 1945–1979 的日光節約） ---------- */
  function offsetMin(tz, ms) {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
    const p = {}; f.formatToParts(new Date(ms)).forEach(x => { p[x.type] = +x.value });
    return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - Math.floor(ms / 1000) * 1000) / 60000);
  }
  /** 當地時間 → UTC。tz 是 IANA 名稱，或數字（固定的 UTC 偏移小時） */
  function toUtc(y, m, d, h, mi, tz) {
    const local = Date.UTC(y, m - 1, d, h, mi);
    if (typeof tz === 'number') return { ms: local - tz * 36e5, offset: tz * 60 };
    let off = offsetMin(tz, local), ms = local - off * 6e4;
    off = offsetMin(tz, ms); ms = local - off * 6e4;
    return { ms, offset: offsetMin(tz, ms) };
  }

  /* ---------- 天體 ---------- */
  function longitude(body, ms) {
    const A = root.Astronomy, t = A.MakeTime(new Date(ms));
    if (body === 'sun') return norm(A.SunPosition(t).elon);
    if (body === 'moon') return norm(A.EclipticGeoMoon(t).lon);
    return norm(A.Ecliptic(A.GeoVector(A.Body[NAME[body]], t, true)).elon);
  }
  const obliquity = ms => 23.4392911 - 0.0130042 * ((ms - Date.UTC(2000, 0, 1, 12)) / (36525 * 864e5));
  const ramcOf = (ms, lon) => norm(root.Astronomy.SiderealTime(root.Astronomy.MakeTime(new Date(ms))) * 15 + lon);

  function ascMc(ramc, lat, eps) {
    const r = ramc * D2R, e = eps * D2R;
    const asc = norm(Math.atan2(Math.cos(r), -(Math.sin(r) * Math.cos(e) + Math.tan(lat * D2R) * Math.sin(e))) * R2D);
    const mc = norm(Math.atan2(Math.sin(r), Math.cos(r) * Math.cos(e)) * R2D);
    return { asc, mc };
  }
  const raToLon = (ra, eps) => norm(Math.atan2(Math.sin(ra * D2R), Math.cos(ra * D2R) * Math.cos(eps * D2R)) * R2D);
  /* Placidus：把每個黃道點的半日弧三等分，反覆逼近 */
  function placidusCusp(ramc, lat, eps, frac, below) {
    let ra = below ? ramc + 180 - frac * 90 : ramc + frac * 90;
    for (let i = 0; i < 30; i++) {
      const dec = Math.atan(Math.tan(eps * D2R) * Math.sin(ra * D2R));
      const ad = Math.asin(Math.max(-1, Math.min(1, Math.tan(lat * D2R) * Math.tan(dec)))) * R2D;
      ra = below ? ramc + 180 - frac * (90 - ad) : ramc + frac * (90 + ad);
    }
    return raToLon(ra, eps);
  }
  function houses(ramc, lat, eps) {
    const { asc, mc } = ascMc(ramc, lat, eps);
    if (Math.abs(lat) > 66) {
      const s = Math.floor(asc / 30) * 30;
      return { asc, mc, system: 'whole', cusps: Array.from({ length: 12 }, (_, i) => norm(s + i * 30)) };
    }
    const c = [];
    c[0] = asc; c[9] = mc;
    c[10] = placidusCusp(ramc, lat, eps, 1 / 3, false); c[11] = placidusCusp(ramc, lat, eps, 2 / 3, false);
    c[1] = placidusCusp(ramc, lat, eps, 2 / 3, true); c[2] = placidusCusp(ramc, lat, eps, 1 / 3, true);
    for (const i of [0, 1, 2, 9, 10, 11]) c[(i + 6) % 12] = norm(c[i] + 180);
    return { asc, mc, system: 'placidus', cusps: c };
  }
  const houseOf = (lon, cusps) => {
    for (let i = 0; i < 12; i++) if (norm(lon - cusps[i]) < norm(cusps[(i + 1) % 12] - cusps[i])) return i + 1;
    return 12;
  };
  const signOf = lon => Math.floor(norm(lon) / 30);

  const ASPECTS = [{ key: 'conj', deg: 0, orb: 8 }, { key: 'sext', deg: 60, orb: 4 }, { key: 'square', deg: 90, orb: 6 }, { key: 'trine', deg: 120, orb: 6 }, { key: 'opp', deg: 180, orb: 8 }];
  function aspects(pl, keys) {
    const out = [];
    for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
      const a = keys[i], b = keys[j], sep = Math.abs(diff(pl[a].lon, pl[b].lon));
      for (const t of ASPECTS) if (Math.abs(sep - t.deg) <= t.orb) { out.push({ a, b, type: t.key, orb: Math.abs(sep - t.deg) }); break }
    }
    return out.sort((x, y) => x.orb - y.orb);
  }

  /* ---------- 合盤：三項分數＝兩人星座的元素合不合（底分）＋實際相位加減。交換兩人結果相同 ---------- */
  const HARMONY = [[86, 56, 80, 46], [56, 86, 50, 80], [80, 50, 86, 56], [46, 80, 56, 86]];   // 火土風水
  const BONUS = { conj: 12, sext: 7, trine: 10, opp: 3, square: -8 };
  const MATCH = {
    spark: [['venus', 'mars'], ['venus', 'venus'], ['sun', 'venus'], ['mars', 'mars']],
    home: [['moon', 'moon'], ['sun', 'moon'], ['moon', 'venus']],
    talk: [['mercury', 'mercury'], ['sun', 'mercury'], ['mercury', 'moon']],
    long: [['sun', 'sun'], ['saturn', 'sun'], ['saturn', 'moon'], ['asc', 'sun']]
  };
  const pointOf = (c, k) => k === 'asc' ? (c.houses ? c.houses.asc : null) : (k === 'moon' && !c.timeKnown && c.planets.moon.maybe ? null : c.planets[k].lon);
  function aspectOf(x, y, scale) {
    const sep = Math.abs(diff(x, y));
    for (const t of ASPECTS) { const o = Math.abs(sep - t.deg), orb = t.orb * (scale || 1); if (o <= orb) return { type: t.key, orb: o, max: orb } }
    return null;
  }
  function match(a, b) {
    const scores = {}, hits = [];
    for (const [cat, pairs] of Object.entries(MATCH)) {
      let base = 0, n = 0, extra = 0;
      const seen = new Set();
      for (const [p, q] of pairs) for (const [i, j] of p === q ? [[p, q]] : [[p, q], [q, p]]) {
        const x = pointOf(a, i), y = pointOf(b, j);
        if (x == null || y == null) continue;
        base += HARMONY[signOf(x) % 4][signOf(y) % 4]; n++;
        const h = aspectOf(x, y);
        if (h) { extra += BONUS[h.type] * (1 - h.orb / h.max / 2); const id = [i, j].sort().join(); if (!seen.has(id + h.type)) { seen.add(id + h.type); hits.push({ a: i, b: j, type: h.type, orb: h.orb }) } }
      }
      // 不知道時間又剛好月亮換座時，少掉的配對用太陽元素補
      if (!n) { base = HARMONY[a.planets.sun.sign % 4][b.planets.sun.sign % 4]; n = 1 }
      scores[cat] = Math.round(Math.max(35, Math.min(98, base / n + extra)));
    }
    const total = Math.round((scores.spark + scores.home + scores.talk + scores.long) / 4);
    return { total, scores, hits: hits.sort((x, y) => x.orb - y.orb) };
  }

  /* ---------- 今日運勢：當天中午的行星對照本命盤 ---------- */
  const TRANSIT = ['moon', 'sun', 'mercury', 'venus', 'mars', 'jupiter'], NATAL = ['sun', 'moon', 'mercury', 'venus', 'mars', 'asc'];
  /** dateStr＝使用者手機上的今天 'YYYY-MM-DD'；tz 同 chart */
  function daily(natal, dateStr, tz) {
    const [y, m, d] = dateStr.split('-').map(Number), ms = toUtc(y, m, d, 12, 0, tz).ms;
    const now = {}; TRANSIT.forEach(k => { now[k] = longitude(k, ms) });
    // 月亮走到本命太陽起算的第幾個星座（0–11），約兩天半換一次
    const phase = norm(signOf(now.moon) * 30 - natal.planets.sun.sign * 30) / 30;
    let hit = null;
    for (const t of TRANSIT) for (const n of NATAL) {
      const x = pointOf(natal, n); if (x == null) continue;
      const h = aspectOf(now[t], x, t === 'moon' ? 1 : .5);
      if (h && (!hit || h.orb / h.max < hit.score)) hit = { t, n, type: h.type, good: h.type !== 'square' && h.type !== 'opp', score: h.orb / h.max };
    }
    const day = Math.round(Date.UTC(y, m - 1, d) / 864e5);
    return { phase, hit, day, moonSign: signOf(now.moon) };
  }

  /** o = { date:'YYYY-MM-DD', time:'HH:MM' | '' , lat, lon, tz }；time 空＝不知道時間，用當地中午 */
  function chart(o) {
    const [y, m, d] = o.date.split('-').map(Number), known = !!o.time;
    const [h, mi] = known ? o.time.split(':').map(Number) : [12, 0];
    const u = toUtc(y, m, d, h, mi, o.tz);
    const planets = {};
    const hs = known ? houses(ramcOf(u.ms, o.lon), o.lat, obliquity(u.ms)) : null;
    // 不知道時間：看這一天（當地 00:00–23:59）星座有沒有換
    const span = known ? null : [toUtc(y, m, d, 0, 0, o.tz).ms, toUtc(y, m, d, 23, 59, o.tz).ms];
    for (const k of BODIES) {
      const lon = longitude(k, u.ms), p = { key: k, lon, sign: signOf(lon), deg: lon % 30 };
      p.retro = k !== 'sun' && k !== 'moon' && diff(longitude(k, u.ms + 432e5), longitude(k, u.ms - 432e5)) < 0;
      if (hs) p.house = houseOf(lon, hs.cusps);
      if (span) { const s = span.map(t => signOf(longitude(k, t))); if (s[0] !== s[1]) p.maybe = s }
      planets[k] = p;
    }
    // 不知道時間時月亮一天走約 13°，相位不可靠
    const keys = known ? BODIES : BODIES.filter(k => k !== 'moon');
    const elements = [0, 0, 0, 0];
    BODIES.slice(0, 7).forEach(k => { elements[planets[k].sign % 4]++ });
    if (hs) elements[signOf(hs.asc) % 4]++;
    return { utc: u.ms, offset: u.offset, timeKnown: known, planets, houses: hs, aspects: aspects(planets, keys), elements };
  }

  root.ASTRO = { BODIES, ASPECTS, norm, diff, offsetMin, toUtc, longitude, obliquity, ramcOf, ascMc, houses, houseOf, signOf, aspects, chart, match, daily, aspectOf };
})(typeof window !== 'undefined' ? window : globalThis);
