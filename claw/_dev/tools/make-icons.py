# 產生夾娃娃機台主的圖示：python3 claw/_dev/tools/make-icons.py
from PIL import Image, ImageDraw
import os
out = os.path.join(os.path.dirname(__file__), "..", "..")
def icon(n, pad=0.0):
    S = 1024; im = Image.new("RGB", (S, S), "#2a1740"); g = ImageDraw.Draw(im)
    k = 1 - pad * 2; c = S / 2
    def R(x0, y0, x1, y1): return [c + (x0 - .5) * S * k, c + (y0 - .5) * S * k, c + (x1 - .5) * S * k, c + (y1 - .5) * S * k]
    g.rounded_rectangle(R(.18, .1, .82, .92), radius=int(60 * k), fill="#ff6fa5")          # 機台
    g.rounded_rectangle(R(.24, .2, .76, .66), radius=int(30 * k), fill="#dff4ff")          # 玻璃
    g.rectangle(R(.26, .55, .38, .66), fill="#ffffff")                                    # 出口
    g.line([tuple(R(.5, .22, .5, .4)[:2]), tuple(R(.5, .4, .5, .4)[:2])], fill="#888", width=int(14 * k))
    for d in (-1, 1):                                                                       # 爪子
        g.line([tuple(R(.5, .4, .5, .4)[:2]), tuple(R(.5 + d * .08, .47, .5, .5)[:2])], fill="#ddd", width=int(22 * k))
    g.ellipse(R(.46, .37, .54, .44), fill="#bbb")
    g.ellipse(R(.42, .5, .66, .66), fill="#c68a52")                                      # 熊
    g.ellipse(R(.42, .47, .5, .55), fill="#c68a52"); g.ellipse(R(.58, .47, .66, .55), fill="#c68a52")
    g.ellipse(R(.5, .57, .58, .63), fill="#f5dcb8")
    g.ellipse(R(.49, .54, .51, .56), fill="#221"); g.ellipse(R(.57, .54, .59, .56), fill="#221")
    g.rounded_rectangle(R(.3, .74, .7, .84), radius=int(20 * k), fill="#c02a62")
    return im.resize((n, n), Image.LANCZOS)
icon(192).save(os.path.join(out, "icon-192.png"))
icon(512).save(os.path.join(out, "icon-512.png"))
icon(512, 0.1).save(os.path.join(out, "icon-maskable.png"))
icon(180, 0.04).save(os.path.join(out, "apple-touch-icon.png"))
print("ok")
