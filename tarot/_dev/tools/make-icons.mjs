// 圖示：深底金色彎月與星。node tarot/_dev/tools/make-icons.mjs
import fs from 'fs'; import zlib from 'zlib'; import { fileURLToPath } from 'url';
const D = fileURLToPath(new URL('../../', import.meta.url));
const crc = b => { let c, x = ~0; for (const v of b) { c = (x ^ v) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; x = c ^ (x >>> 8) } return ~x >>> 0 };
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o };
const BG = [22, 19, 42], GOLD = [217, 189, 124];
function hit(x, y) {   // x,y 在 -1..1
  if (Math.hypot(x + .08, y) < .55 && Math.hypot(x - .2, y + .12) > .48) return true;
  return Math.abs(x - .36) ** .55 + Math.abs(y + .3) ** .55 < .22 ** .55;
}
function png(size, k) {
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let n = 0; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) n += hit(((x + (a + .5) / 3) / size * 2 - 1) / k, ((y + (b + .5) / 3) / size * 2 - 1) / k);
    BG.forEach((v, i) => raw[y * (size * 3 + 1) + 1 + x * 3 + i] = Math.round(v + (GOLD[i] - v) * n / 9));
  }
  const h = Buffer.alloc(13); h.writeUInt32BE(size, 0); h.writeUInt32BE(size, 4); h[8] = 8; h[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
for (const [f, s, k] of [['icon-192.png', 192, 1], ['icon-512.png', 512, 1], ['icon-maskable.png', 512, .8], ['apple-touch-icon.png', 180, 1]]) fs.writeFileSync(D + f, png(s, k));
