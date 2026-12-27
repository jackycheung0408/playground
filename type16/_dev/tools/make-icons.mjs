// 圖示：INTJ 圖騰。node type16/_dev/tools/make-icons.mjs
import fs from 'fs'; import vm from 'vm'; import zlib from 'zlib'; import { fileURLToPath } from 'url';
const D = fileURLToPath(new URL('../../', import.meta.url)), w = {}; w.window = w; vm.runInNewContext(fs.readFileSync(D + 'core.js', 'utf8'), w);
const BG = [246, 245, 242], FG = [52, 71, 107], segs = [], dots = [];
for (const [t, a, b, c, d, e] of w.T16.MARKS.INTJ) {   // 全部拆成線段（實心點另外記）
  if (t === 'd') dots.push([a, b, c]);
  else if (t === 'l') segs.push([a, b, c, d]);
  else if (t === 'p' || t === 'o') a.forEach((p, i) => { if (i || t === 'p') segs.push([...a.at(i - 1), ...p]) });
  else { const from = t === 'a' ? d : 0, to = t === 'a' ? e : 360; for (let i = 0; i < 48; i++) { const q = j => { const g = (from + (to - from) * j / 48) * Math.PI / 180; return [a + Math.cos(g) * c, b + Math.sin(g) * c] }; segs.push([...q(i), ...q(i + 1)]) } }
}
const near = (x, y, [a, b, c, d]) => { const dx = c - a, dy = d - b, k = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a - k * dx, y - b - k * dy) };
const crc = b => { let c, x = ~0; for (const v of b) { c = (x ^ v) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; x = c ^ (x >>> 8) } return ~x >>> 0 };
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o };
function png(size, scale) {
  const raw = Buffer.alloc(size * (size * 3 + 1)), k = size * scale / 100, off = (size - 100 * k) / 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const X = (x + .5 - off) / k, Y = (y + .5 - off) / k;
    const d = Math.min(...segs.map(s => near(X, Y, s) - 1.8), ...dots.map(([a, b, r]) => Math.hypot(X - a, Y - b) - r)), m = Math.max(0, Math.min(1, .5 - d * k));
    BG.forEach((v, n) => raw[y * (size * 3 + 1) + 1 + x * 3 + n] = Math.round(v + (FG[n] - v) * m));
  }
  const h = Buffer.alloc(13); h.writeUInt32BE(size, 0); h.writeUInt32BE(size, 4); h[8] = 8; h[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
for (const [f, s, k] of [['icon-192.png', 192, 1], ['icon-512.png', 512, 1], ['icon-maskable.png', 512, .8], ['apple-touch-icon.png', 180, 1]]) fs.writeFileSync(D + f, png(s, k));
