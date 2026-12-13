# 產生綁粽子的圖示：python3 zongzi/_dev/tools/make-icons.py
from PIL import Image, ImageDraw
import os
out = os.path.join(os.path.dirname(__file__), "..", "..")
def icon(n, pad=0.0):
    S = 1024; im = Image.new("RGB", (S, S), "#24442a"); g = ImageDraw.Draw(im)
    k = 1 - pad * 2; c = S / 2
    P = lambda x, y: (c + (x - .5) * S * k, c + (y - .5) * S * k)
    g.line([P(.5, .06), P(.5, .26)], fill="#f3ecd8", width=int(14 * k))
    g.polygon([P(.2, .26), P(.8, .26), P(.5, .88)], fill="#4f9a3f", outline="#2c5e25")
    g.polygon([P(.2, .26), P(.8, .26), P(.5, .52)], fill="#62b14e")
    for y in (.4, .56):
        w = .3 * (1 - (y - .26) / .62) + .02
        g.line([P(.5 - w, y), P(.5 + w, y)], fill="#ffffff", width=int(16 * k))
    return im.resize((n, n), Image.LANCZOS)
icon(192).save(os.path.join(out, "icon-192.png"))
icon(512).save(os.path.join(out, "icon-512.png"))
icon(512, 0.1).save(os.path.join(out, "icon-maskable.png"))
icon(180, 0.04).save(os.path.join(out, "apple-touch-icon.png"))
print("ok")
