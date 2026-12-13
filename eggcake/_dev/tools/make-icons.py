# 產生跳房子雞蛋糕的圖示：python3 eggcake/_dev/tools/make-icons.py
from PIL import Image, ImageDraw
import os
out = os.path.join(os.path.dirname(__file__), "..", "..")
def icon(n, pad=0.0):
    S = 1024; im = Image.new("RGB", (S, S), "#2a1712"); g = ImageDraw.Draw(im)
    k = 1 - pad * 2; c = S / 2; r = S * 0.3 * k
    g.rounded_rectangle([c - S*.4*k, c - S*.12*k, c + S*.4*k, c + S*.4*k], radius=int(60*k), fill="#2b2b30")
    g.ellipse([c - r*.9, c + S*.06*k, c + r*.9, c + S*.3*k], fill="#121214")
    y = c - S*.08*k
    g.ellipse([c - r, y - r, c + r, y + r], fill="#e9a33a", outline="#a8601a", width=int(S*.015*k))
    g.ellipse([c - r*.6, y - r*.7, c - r*.1, y - r*.4], fill="#f5c879")
    e = r*.09
    for dx in (-.3, .3): g.ellipse([c + r*dx - e, y - e, c + r*dx + e, y + e], fill="#4a2410")
    g.arc([c - r*.2, y - r*.05, c + r*.2, y + r*.3], 20, 160, fill="#4a2410", width=int(S*.015*k))
    return im.resize((n, n), Image.LANCZOS)
icon(192).save(os.path.join(out, "icon-192.png"))
icon(512).save(os.path.join(out, "icon-512.png"))
icon(512, 0.1).save(os.path.join(out, "icon-maskable.png"))
icon(180, 0.04).save(os.path.join(out, "apple-touch-icon.png"))
print("ok")
