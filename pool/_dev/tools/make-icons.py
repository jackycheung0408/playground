# 產生撞球間的圖示：python3 pool/_dev/tools/make-icons.py
from PIL import Image, ImageDraw
import os
out = os.path.join(os.path.dirname(__file__), "..", "..")
def icon(n, pad=0.0):
    S = 1024; im = Image.new("RGB", (S, S), "#10261c"); g = ImageDraw.Draw(im)
    k = 1 - pad * 2; c = S / 2
    m = S * (0.5 - 0.42 * k)
    g.rectangle([m, m, S - m, S - m], fill="#8a4d27")                      # 木框
    f = m + S * 0.05 * k
    g.rectangle([f, f, S - f, S - f], fill="#1d7a47")                      # 檯面
    pr = S * 0.06 * k
    for (x, y) in [(f, f), (S - f, f), (f, S - f), (S - f, S - f)]:
        g.ellipse([x - pr, y - pr, x + pr, y + pr], fill="#0a0a0a")        # 袋口
    r = S * 0.2 * k
    g.ellipse([c - r + S*.02, c - r + S*.03, c + r + S*.02, c + r + S*.03], fill="#0b3a22")
    g.ellipse([c - r, c - r, c + r, c + r], fill="#161616")                # 8 號球
    r2 = r * 0.5
    g.ellipse([c - r2, c - r2, c + r2, c + r2], fill="#fffbe9")
    s = r * 0.13; w = int(S * 0.028 * k)                                    # 像素「8」
    for (x0, y0, x1, y1) in [(-1,-2,1,-2),(-1,0,1,0),(-1,2,1,2),(-1,-2,-1,2),(1,-2,1,2)]:
        g.rectangle([c + x0*s - w/2, c + y0*s*.9 - w/2, c + x1*s + w/2, c + y1*s*.9 + w/2], fill="#111")
    h = r * 0.22
    g.rectangle([c - r*.62, c - r*.68, c - r*.62 + h, c - r*.68 + h], fill="#ffffff")
    return im.resize((n, n), Image.LANCZOS)
icon(192).save(os.path.join(out, "icon-192.png"))
icon(512).save(os.path.join(out, "icon-512.png"))
icon(512, 0.1).save(os.path.join(out, "icon-maskable.png"))
icon(180, 0.04).save(os.path.join(out, "apple-touch-icon.png"))
print("ok")
