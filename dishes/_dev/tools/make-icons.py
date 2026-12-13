# 產生洗碗槽大作戰的圖示：python3 dishes/_dev/tools/make-icons.py
from PIL import Image, ImageDraw
import os
out = os.path.join(os.path.dirname(__file__), "..", "..")
def icon(n, pad=0.0):
    S = 1024; im = Image.new("RGB", (S, S), "#16303d"); g = ImageDraw.Draw(im)
    k = 1 - pad * 2; c = S / 2
    r = S * 0.34 * k
    g.ellipse([c - r + 20, c - r + 30, c + r + 20, c + r + 30], fill="#0c1f28")
    g.ellipse([c - r, c - r, c + r, c + r], fill="#f4f7f9")
    g.ellipse([c - r * .93, c - r * .93, c + r * .93, c + r * .93], outline="#4f8fd8", width=int(S * .02 * k))
    g.ellipse([c - r * .5, c - r * .45, c - r * .05, c - r * .05], fill="#d6af46")
    for i, (bx, by, br) in enumerate([(.35, .3, .22), (.6, .05, .14), (.15, .55, .12)]):
        x, y, rr = c + r * bx, c + r * by, r * br
        g.ellipse([x - rr, y - rr, x + rr, y + rr], outline="#5ec8ff", width=int(S * .012 * k))
    return im.resize((n, n), Image.LANCZOS)
icon(192).save(os.path.join(out, "icon-192.png"))
icon(512).save(os.path.join(out, "icon-512.png"))
icon(512, 0.1).save(os.path.join(out, "icon-maskable.png"))
icon(180, 0.04).save(os.path.join(out, "apple-touch-icon.png"))
print("ok")
