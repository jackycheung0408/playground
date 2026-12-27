# 圖示（朱印「名」）：python3 xingming/_dev/tools/make-icons.py
from PIL import Image, ImageDraw, ImageFont
import os
out = os.path.join(os.path.dirname(__file__), '..', '..')
FONTS = ['/System/Library/Fonts/Supplemental/Songti.ttc', '/System/Library/Fonts/STHeiti Medium.ttc']
def icon(size, pad):
    n = 1024
    im = Image.new('RGB', (n, n), '#1c1a17'); d = ImageDraw.Draw(im); m = int(n * pad)
    d.rectangle([m, m, n - m, n - m], fill='#a8382a')
    d.rectangle([m + 36, m + 36, n - m - 36, n - m - 36], outline='#f6efdd', width=18)
    path = next(f for f in FONTS if os.path.exists(f))
    f = ImageFont.truetype(path, int((n - 2 * m) * .66), index=1 if 'Songti' in path else 0)
    d.text((n / 2, n / 2), '名', font=f, fill='#f6efdd', anchor='mm', stroke_width=6, stroke_fill='#f6efdd')
    return im.resize((size, size), Image.LANCZOS)
for name, size, pad in [('icon-192.png', 192, .06), ('icon-512.png', 512, .06), ('apple-touch-icon.png', 180, .08), ('icon-maskable.png', 512, .16)]:
    icon(size, pad).save(os.path.join(out, name))
