# 產生圖示：python3 trash/_dev/tools/make-icons.py
from PIL import Image, ImageDraw
import os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..")
def make(k):
    S=1024;im=Image.new("RGB",(S,S),"#9fd6bd");d=ImageDraw.Draw(im)
    X=lambda v:S/2+v*k
    def R(a,b,c,e,r,f):d.rounded_rectangle([X(a),X(b),X(c),X(e)],radius=r*k,fill=f)
    d.polygon([(X(-250),S),(X(250),S),(X(170),0),(X(-170),0)],fill="#e9dfc8")
    R(-330,-370,330,-30,50,"#ffdb57");R(-330,-120,330,250,50,"#f2b61c")
    R(-260,-60,260,170,30,"#24405c")
    for i,c in enumerate(("#3f7fd0","#3aa76d","#ee7a3b")):R(-235+i*163,-30,-95+i*163,140,22,c)
    for a in(-300,220):R(a,190,a+80,232,20,"#e2493b")
    for a in(-290,190):R(a,240,a+100,320,25,"#24405c")
    R(-45,-320,45,-250,30,"#ff8a1f")
    d.ellipse([X(-115),X(225),X(115),X(440)],fill="#fff7e6")
    d.polygon([(X(-45),X(250)),(X(45),X(250)),(X(75),X(165)),(X(0),X(205)),(X(-75),X(165))],fill="#fff7e6")
    R(-55,228,55,262,16,"#e2493b")
    for a in(-40,40):d.ellipse([X(a-13),X(318),X(a+13),X(344)],fill="#24405c")
    d.arc([X(-32),X(335),X(32),X(385)],10,170,fill="#24405c",width=int(13*k))
    return im
a=make(1.2);m=make(.9)
for n,s in(("icon-192",192),("icon-512",512),("apple-touch-icon",180)):a.resize((s,s),Image.LANCZOS).save(f"{OUT}/{n}.png")
m.resize((512,512),Image.LANCZOS).save(f"{OUT}/icon-maskable.png")
