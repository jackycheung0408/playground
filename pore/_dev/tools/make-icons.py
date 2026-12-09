# 產生毛孔小診所的圖示：python3 pore/_dev/tools/make-icons.py
from PIL import Image, ImageDraw
import os
out = os.path.join(os.path.dirname(__file__), "..", "..")
def icon(n, pad=0.0):
    S = 1024; im = Image.new("RGB", (S, S), "#cdeee2"); g = ImageDraw.Draw(im)
    k = 1 - pad * 2; c = S / 2; r = S * 0.36 * k
    g.ellipse([c - r, c - r * 0.92 + S*0.04, c + r, c + r * 0.92 + S*0.04], fill="#f2c6a6")           # 鼻頭
    g.ellipse([c - r*0.55, c - r*0.55, c + r*0.15, c - r*0.05], fill="#f7dcc6")                    # 高光
    for dx, dy in [(-.45,.25),(-.15,.45),(.2,.3),(.45,.05),(-.05,.05),(.3,.55),(-.4,-.1)]:
        x, y, rr = c + dx*r, c + dy*r + S*0.04, r*0.045
        g.ellipse([x-rr, y-rr, x+rr, y+rr], fill="#5b4636")                                        # 毛孔
    x, y = c + r*0.08, c - r*0.2                                                                     # 被拔出來的那根
    g.rounded_rectangle([x - r*0.07, y - r*0.62, x + r*0.07, y], radius=int(r*0.07), fill="#f4e8b8")
    g.ellipse([x - r*0.09, y - r*0.74, x + r*0.09, y - r*0.56], fill="#4a3a2c")
    g.ellipse([x - r*0.12, y - r*0.06, x + r*0.12, y + r*0.08], fill="#8a5a44")
    tx = c + r*0.55; ty = c - r*0.95                                                                 # 夾子
    g.line([(tx, ty), (x + r*0.1, y - r*0.62)], fill="#ff6b57", width=int(S*0.03))
    return im.resize((n, n), Image.LANCZOS)
icon(192).save(os.path.join(out, "icon-192.png"))
icon(512).save(os.path.join(out, "icon-512.png"))
icon(512, 0.1).save(os.path.join(out, "icon-maskable.png"))
icon(180, 0.04).save(os.path.join(out, "apple-touch-icon.png"))
print("ok")
