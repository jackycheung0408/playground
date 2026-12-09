# 產生夜市撈撈樂的圖示：python3 goldfish/_dev/tools/make-icons.py
from PIL import Image, ImageDraw
import os, math
out = os.path.join(os.path.dirname(__file__), "..", "..")
def icon(n, pad=0.0):
    S = 1024; im = Image.new("RGB", (S, S), "#1b1430"); g = ImageDraw.Draw(im)
    k = 1 - pad * 2; c = S / 2
    for i, col in enumerate(["#ff5a5f", "#ffd66b", "#7fe0ff", "#ff9ad5", "#9dff9a"]):       # 燈泡
        x = S * (0.14 + i * 0.18); y = S * (0.1 + math.sin(math.pi * (0.14 + i * 0.18)) * 0.05)
        r = S * 0.022 * k; g.ellipse([x - r, y - r, x + r, y + r], fill=col)
    r = S * 0.36 * k; cy = c + S * 0.05
    g.ellipse([c - r, cy - r, c + r, cy + r], fill="#3a9fdc")                                    # 水
    g.ellipse([c - r * .8, cy - r * .85, c + r * .3, cy - r * .35], fill="#6fc8ee")
    fx, fy, L = c - r * 0.05, cy + r * 0.05, r * 1.0                                            # 金魚
    g.polygon([(fx - L*.25, fy), (fx - L*.55, fy - L*.28), (fx - L*.45, fy), (fx - L*.55, fy + L*.28)], fill="#ff9a6c")
    g.ellipse([fx - L*.32, fy - L*.2, fx + L*.38, fy + L*.2], fill="#ff5a36")
    g.ellipse([fx + L*.18, fy - L*.12, fx + L*.26, fy - L*.04], fill="#1a1020")
    g.ellipse([fx + L*.18, fy + L*.04, fx + L*.26, fy + L*.12], fill="#1a1020")
    nr = r * 0.62; nx, ny = c + r * 0.12, cy - r * 0.05                                         # 紙網
    w = int(S * 0.035 * k)
    g.line([(nx + nr * .7, ny + nr * .7), (nx + nr * 1.45, ny + nr * 1.45)], fill="#ff5b7a", width=int(w * 1.4))
    g.ellipse([nx - nr, ny - nr, nx + nr, ny + nr], outline="#ff5b7a", width=w)
    return im.resize((n, n), Image.LANCZOS)
icon(192).save(os.path.join(out, "icon-192.png"))
icon(512).save(os.path.join(out, "icon-512.png"))
icon(512, 0.1).save(os.path.join(out, "icon-maskable.png"))
icon(180, 0.04).save(os.path.join(out, "apple-touch-icon.png"))
print("ok")
