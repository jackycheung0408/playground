# 圖示：python3 astro/_dev/tools/make-icons.py
from PIL import Image, ImageDraw
import math, os
out = os.path.join(os.path.dirname(__file__), '..', '..')
def icon(size, pad):
    n = 1024
    im = Image.new('RGB', (n, n), '#171a3a'); d = ImageDraw.Draw(im); c = n / 2; R = n * (0.5 - pad)
    cols = ['#ff8a6a', '#c9d86a', '#8fd4ff', '#b9a0ff']
    for i in range(12):
        d.pieslice([c - R, c - R, c + R, c + R], i * 30 - 90, i * 30 - 60, fill=cols[i % 4], outline='#0c0e22', width=12)
    r = R * 0.72
    d.ellipse([c - r, c - r, c + r, c + r], fill='#252a58', outline='#0c0e22', width=16)
    r = R * 0.4
    d.ellipse([c - r, c - r, c + r, c + r], fill='#ffd84a')
    d.ellipse([c - r * 0.45, c - r * 1.15, c + r * 1.35, c + r * 0.65], fill='#252a58')
    for a in (130, 190, 320):
        x, y = c + R * 0.56 * math.cos(math.radians(a)), c + R * 0.56 * math.sin(math.radians(a))
        d.rectangle([x - 20, y - 20, x + 20, y + 20], fill='#f1eefb')
    return im.resize((size, size), Image.LANCZOS)
for name, size, pad in [('icon-192.png', 192, .05), ('icon-512.png', 512, .05), ('apple-touch-icon.png', 180, .08), ('icon-maskable.png', 512, .16)]:
    icon(size, pad).save(os.path.join(out, name))
