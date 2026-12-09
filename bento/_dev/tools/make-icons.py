# 產生今日便當的圖示：python3 bento/_dev/tools/make-icons.py
from PIL import Image, ImageDraw
import os
out = os.path.join(os.path.dirname(__file__), "..", "..")
def icon(n, pad=0.0):
    S = 1024; im = Image.new("RGB", (S, S), "#fbe9cf"); g = ImageDraw.Draw(im)
    k = 1 - pad * 2; m = S * (1 - 0.78 * k) / 2; x0, y0, x1, y1 = m, m + S*0.03, S - m, S - m + S*0.03
    g.rounded_rectangle([x0, y0 + S*0.03, x1, y1 + S*0.03], radius=int(S*0.11*k), fill="#c9a77f")      # 影子
    g.rounded_rectangle([x0, y0, x1, y1], radius=int(S*0.11*k), fill="#5a2c22")                        # 漆盒
    p = S*0.05*k; ix0, iy0, ix1, iy1 = x0+p, y0+p, x1-p, y1-p; W, H = ix1-ix0, iy1-iy0; gap = S*0.018*k
    def cell(a, b, c, d, col, r=0.06):
        g.rounded_rectangle([ix0+W*a+gap, iy0+H*b+gap, ix0+W*c-gap, iy0+H*d-gap], radius=int(S*r*k), fill=col)
    cell(0, 0, .55, 1, "#f7eedb")                                       # 白飯
    rr = S*0.075*k; cx, cy = ix0+W*.275, iy0+H*.5
    g.ellipse([cx-rr, cy-rr, cx+rr, cy+rr], fill="#d8344a")             # 梅子
    cell(.55, 0, 1, .45, "#ffd84d")                                     # 玉子燒
    cell(.55, .45, .78, 1, "#7cc46a")                                   # 花椰菜
    cell(.78, .45, 1, 1, "#ff6b63")                                     # 小番茄
    return im.resize((n, n), Image.LANCZOS)
icon(192).save(os.path.join(out, "icon-192.png"))
icon(512).save(os.path.join(out, "icon-512.png"))
icon(512, 0.1).save(os.path.join(out, "icon-maskable.png"))
icon(180, 0.04).save(os.path.join(out, "apple-touch-icon.png"))
print("ok")
