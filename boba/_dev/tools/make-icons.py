# 產生手搖大亨的圖示：python3 boba/_dev/tools/make-icons.py
from PIL import Image, ImageDraw
import os
out = os.path.join(os.path.dirname(__file__), "..", "..")
def icon(n, pad=0.0):
    S = 1024; im = Image.new("RGB", (S, S), "#ff9a6b"); g = ImageDraw.Draw(im)
    g.ellipse([-S*.2, S*.55, S*1.2, S*1.5], fill="#ffb98f")                                   # 底下的暖色弧
    k = 1 - pad * 2; c = S / 2
    def P(x, y): return (c + (x - .5) * S * k, c + (y - .5) * S * k)
    cup = [P(.28, .26), P(.72, .26), P(.66, .86), P(.34, .86)]
    g.polygon(cup, fill="#fff7ef")                                                              # 杯子
    g.polygon([P(.30, .40), P(.70, .40), P(.66, .85), P(.34, .85)], fill="#d9955f")             # 奶茶
    for x, y in [(.40, .78), (.48, .80), (.56, .78), (.44, .72), (.53, .72), (.61, .74), (.38, .70), (.49, .65)]:
        a, b = P(x - .03, y - .03); d, e = P(x + .03, y + .03); g.ellipse([a, b, d, e], fill="#3b2418")  # 珍珠
    a, b = P(.25, .22); d, e = P(.75, .28); g.rounded_rectangle([a, b, d, e], radius=int(S*.02*k), fill="#ff6b8a")  # 封膜
    g.line([P(.56, .06), P(.50, .60)], fill="#8a3b2a", width=int(S*.05*k))                       # 吸管
    return im.resize((n, n), Image.LANCZOS)
icon(192).save(os.path.join(out, "icon-192.png"))
icon(512).save(os.path.join(out, "icon-512.png"))
icon(512, 0.1).save(os.path.join(out, "icon-maskable.png"))
icon(180, 0.04).save(os.path.join(out, "apple-touch-icon.png"))
print("ok")
