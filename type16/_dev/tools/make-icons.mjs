// 圖示：用貓頭鷹像素圖放大。node type16/_dev/tools/make-icons.mjs
import fs from 'fs'; import vm from 'vm'; import zlib from 'zlib'; import { fileURLToPath } from 'url';
const D = fileURLToPath(new URL('../../', import.meta.url)), w = {}; w.window = w; vm.runInNewContext(fs.readFileSync(D + 'core.js', 'utf8'), w);
const T = w.T16, g = T.sprite('INTJ'), bg = T.byCode('INTJ').col, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const crc = b => { let c, x = ~0; for (const v of b) { c = (x ^ v) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; x = c ^ (x >>> 8) } return ~x >>> 0 };
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o };
function png(size, scale) {   // scale：角色佔畫面比例
  const raw = Buffer.alloc(size * (size * 3 + 1)), k = size * scale / T.N, off = (size - T.N * k) / 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = Math.floor((x - off) / k), j = Math.floor((y - off) / k); const c = i >= 0 && j >= 0 && i < T.N && j < T.N && g[j * T.N + i]; rgb(c || bg).forEach((v, n) => raw[y * (size * 3 + 1) + 1 + x * 3 + n] = v) }
  const h = Buffer.alloc(13); h.writeUInt32BE(size, 0); h.writeUInt32BE(size, 4); h[8] = 8; h[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
for (const [f, s, k] of [['icon-192.png', 192, 1], ['icon-512.png', 512, 1], ['icon-maskable.png', 512, .8], ['apple-touch-icon.png', 180, 1]]) fs.writeFileSync(D + f, png(s, k));
