# 產生糖果高爾夫的圖示：python3 golf/_dev/tools/make-icons.py
from PIL import Image, ImageDraw
import os
out = os.path.join(os.path.dirname(__file__), "..", "..")
def icon(n, pad=0.0):
    S = 1024; im = Image.new("RGB", (S, S), "#bfe6ff"); g = ImageDraw.Draw(im)
    k = 1 - pad * 2; c = S / 2
    def P(x, y): return (c + (x - .5) * S * k, c + (y - .5) * S * k)
    g.rounded_rectangle([*P(.12, .40), *P(.88, .90)], radius=int(S * .08 * k), fill="#ff8fb1")      # 粉色圍牆
    g.rounded_rectangle([*P(.16, .44), *P(.84, .86)], radius=int(S * .06 * k), fill="#86d993")      # 草地
    g.ellipse([*P(.56, .58), *P(.70, .66)], fill="#2b2140")                                         # 洞
    g.rectangle([*P(.625, .16), *P(.64, .62)], fill="#ffffff")                                      # 旗桿
    g.polygon([P(.64, .16), P(.84, .23), P(.64, .30)], fill="#ef476f")                              # 旗子
    g.ellipse([*P(.26, .66), *P(.38, .78)], fill="#ffffff", outline="#d9d2ea", width=int(S*.008))   # 球
    return im.resize((n, n), Image.LANCZOS)
icon(192).save(os.path.join(out, "icon-192.png"))
icon(512).save(os.path.join(out, "icon-512.png"))
icon(512, 0.1).save(os.path.join(out, "icon-maskable.png"))
icon(180, 0.04).save(os.path.join(out, "apple-touch-icon.png"))
print("ok")
