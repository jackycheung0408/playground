# 圖示：python3 palm/_dev/tools/make-icons.py
from PIL import Image, ImageDraw
import os
out = os.path.join(os.path.dirname(__file__), '..', '..')
def icon(size, pad):
    n = 1024
    im = Image.new('RGB', (n, n), '#152321'); d = ImageDraw.Draw(im)
    k = n * (1 - pad * 2) / 2.1
    P = lambda x, y: (n / 2 + (x - .13) * k, n / 2 - (y - .82) * k)
    def bar(a, b, w, c):
        d.line([P(*a), P(*b)], fill=c, width=int(w * k))
        for q in (a, b):
            x, y = P(*q); r = w * k / 2; d.ellipse([x - r, y - r, x + r, y + r], fill=c)
    for a, b, w in [((.29,.88),(.33,1.6),.2), ((.07,.9),(.07,1.74),.21), ((-.15,.88),(-.17,1.63),.2), ((-.34,.8),(-.42,1.36),.17), ((.27,.22),(.72,.74),.25)]:
        bar(a, b, w, '#e9d9c6')
    d.polygon([P(*q) for q in [(-.3,0),(-.44,.3),(-.43,.88),(.38,.92),(.45,.55),(.45,.2),(.3,0)]], fill='#e9d9c6')
    for pts, c in [([(.40,.66),(.22,.58),(.10,.43),(.07,.27),(.10,.09)], '#c4452c'), ([(.40,.66),(.21,.61),(.03,.55),(-.14,.48),(-.28,.40)], '#1f7f74'), ([(-.42,.69),(-.27,.72),(-.11,.74),(.05,.79),(.17,.88)], '#a8761a')]:
        d.line([P(*q) for q in pts], fill=c, width=int(.055 * k), joint='curve')
    return im.resize((size, size), Image.LANCZOS)
for name, size, pad in [('icon-192.png', 192, .07), ('icon-512.png', 512, .07), ('apple-touch-icon.png', 180, .09), ('icon-maskable.png', 512, .18)]:
    icon(size, pad).save(os.path.join(out, name))
