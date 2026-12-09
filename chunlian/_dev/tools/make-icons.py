# 產生春聯小舖的圖示：python3 chunlian/_dev/tools/make-icons.py
# 圖案：深紅底上一張灑金斗方，中間「春」字用字形資料（Arphic Public License）畫，不用外部字型
from PIL import Image, ImageDraw
import os, json, math, random, re
here = os.path.dirname(__file__); out = os.path.join(here, "..", "..")
hz = json.load(open(os.path.join(out, "hanzi.json"), encoding="utf8"))
def path_polys(d, tf):
    # 簡易 SVG path → 折線（M L Q C Z），曲線切 8 段
    toks = re.findall(r"[MLQCZ]|-?\d+(?:\.\d+)?", d); i = 0; polys = []; cur = []; p = (0, 0); cmd = None
    def num():
        nonlocal i; v = float(toks[i]); i += 1; return v
    while i < len(toks):
        if toks[i] in "MLQCZ": cmd = toks[i]; i += 1
        if cmd == "M":
            if cur: polys.append(cur)
            p = (num(), num()); cur = [tf(p)]; cmd = "L"
        elif cmd == "L": p = (num(), num()); cur.append(tf(p))
        elif cmd == "Q":
            c1 = (num(), num()); e = (num(), num())
            for k in range(1, 9):
                t = k / 8; x = (1-t)**2*p[0] + 2*(1-t)*t*c1[0] + t*t*e[0]; y = (1-t)**2*p[1] + 2*(1-t)*t*c1[1] + t*t*e[1]; cur.append(tf((x, y)))
            p = e
        elif cmd == "C":
            c1 = (num(), num()); c2 = (num(), num()); e = (num(), num())
            for k in range(1, 9):
                t = k / 8; x = (1-t)**3*p[0]+3*(1-t)**2*t*c1[0]+3*(1-t)*t*t*c2[0]+t**3*e[0]; y = (1-t)**3*p[1]+3*(1-t)**2*t*c1[1]+3*(1-t)*t*t*c2[1]+t**3*e[1]; cur.append(tf((x, y)))
            p = e
        elif cmd == "Z":
            if cur: polys.append(cur); cur = []
    if cur: polys.append(cur)
    return polys
def icon(n, pad=0.0):
    S = 1024; im = Image.new("RGB", (S, S), "#6e0b10"); g = ImageDraw.Draw(im); c = S / 2; k = 1 - pad * 2
    r = S * 0.42 * k
    g.polygon([(c, c - r), (c + r, c), (c, c + r), (c - r, c)], fill="#d81c23", outline="#f0c24a", width=int(S * 0.018))
    random.seed(3)
    for _ in range(140):
        x = c + (random.random() - .5) * r * 1.4; y = c + (random.random() - .5) * r * 1.4
        if abs(x - c) + abs(y - c) < r * 0.92:
            s = random.random() * 9 + 3; g.polygon([(x, y - s), (x + s * .8, y + s * .3), (x - s * .6, y + s * .7)], fill="#f2c54d")
    sc = r * 1.05 / 1024; ox = c - 512 * sc; oy = c - 512 * sc + 900 * sc - 40 * sc
    tf = lambda p: (ox + p[0] * sc, oy - p[1] * sc)
    for d in hz["春"]["s"]:
        for poly in path_polys(d, tf):
            if len(poly) > 2: g.polygon(poly, fill="#15100c")
    return im.resize((n, n), Image.LANCZOS)
icon(192).save(os.path.join(out, "icon-192.png"))
icon(512).save(os.path.join(out, "icon-512.png"))
icon(512, 0.1).save(os.path.join(out, "icon-maskable.png"))
icon(180, 0.04).save(os.path.join(out, "apple-touch-icon.png"))
print("ok")
