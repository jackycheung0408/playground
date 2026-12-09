# 產生跳跳殭屍攻菜園的圖示（像素跳屍＋醬菜甕）：python3 zombie/_dev/tools/make-icons.py
from PIL import Image, ImageDraw
import os, re
here = os.path.dirname(__file__); out = os.path.join(here, "..", "..")
html = open(os.path.join(out, "index.html"), encoding="utf8").read()
PAL = dict(re.findall(r"(\w):'(#[0-9a-f]{6})'", re.search(r"const PAL=\{(.*?)\};", html).group(1)))
def sprite(name):
    m = re.search(name + r":\[(.*?)\]", html); return re.findall(r"'([^']{16})'", m.group(1))
def icon(n, pad=0.0):
    S = 32; im = Image.new("RGB", (S, S), "#191526"); g = ImageDraw.Draw(im)
    g.rectangle([0, 22, S, S], fill="#5e4128")
    g.ellipse([22, 2, 29, 9], fill="#fff3c4"); g.ellipse([24, 1, 30, 7], fill="#191526")
    def put(name, ox, oy):
        for j, row in enumerate(sprite(name)):
            for i, ch in enumerate(row):
                if ch != ".": g.point((ox + i, oy + j), fill=PAL[ch])
    put("hop", 8, 8); put("jar", 18, 17); put("C", -2, 17)
    k = int(n * (1 - pad * 2)); big = im.resize((k, k), Image.NEAREST)
    bg = Image.new("RGB", (n, n), "#191526"); bg.paste(big, ((n - k) // 2, (n - k) // 2)); return bg
icon(192).save(os.path.join(out, "icon-192.png"))
icon(512).save(os.path.join(out, "icon-512.png"))
icon(512, 0.1).save(os.path.join(out, "icon-maskable.png"))
icon(180, 0.04).save(os.path.join(out, "apple-touch-icon.png"))
print("ok")
