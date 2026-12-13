# 產生一筆畫台灣的圖示：python3 onestroke/_dev/tools/make-icons.py
from PIL import Image, ImageDraw
import os
out = os.path.join(os.path.dirname(__file__), "..", "..")
TW=[(.62,0),(.85,.04),(.97,.12),(.86,.25),(.82,.4),(.74,.6),(.62,.8),(.52,.95),(.42,1),(.36,.86),(.2,.7),(.06,.54),(.03,.4),(.13,.25),(.28,.12),(.44,.03)]
PATH=[(.55,.1),(.75,.12),(.7,.3),(.45,.25),(.25,.35),(.25,.5),(.5,.5),(.65,.6),(.45,.7),(.48,.88)]
def icon(n, pad=0.0):
    S=1024; im=Image.new("RGB",(S,S),"#0f2a3a"); g=ImageDraw.Draw(im)
    k=1-pad*2; h=S*.8*k; w=h*.5; x0=(S-w)/2; y0=(S-h)/2
    P=lambda p:(x0+p[0]*w,y0+p[1]*h)
    g.polygon([P(p) for p in TW],fill="#2f7a4f")
    pts=[P(p) for p in PATH]
    g.line(pts,fill="#ff8a3d",width=int(S*.05*k),joint="curve")
    for x,y in pts:
        r=S*.025*k; g.ellipse([x-r,y-r,x+r,y+r],fill="#fff3d6")
    x,y=pts[0]; r=S*.045*k; g.ellipse([x-r,y-r,x+r,y+r],fill="#ffd45e")
    return im.resize((n,n),Image.LANCZOS)
icon(192).save(os.path.join(out,"icon-192.png"))
icon(512).save(os.path.join(out,"icon-512.png"))
icon(512,0.1).save(os.path.join(out,"icon-maskable.png"))
icon(180,0.04).save(os.path.join(out,"apple-touch-icon.png"))
print("ok")
