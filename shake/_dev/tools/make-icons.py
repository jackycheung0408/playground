# 產生圖示：python3 shake/_dev/tools/make-icons.py
from PIL import Image, ImageDraw
import os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..")
INK="#3b2430"
def make(scale):
    S=1024;im=Image.new("RGB",(S,S),"#ffcf8a");d=ImageDraw.Draw(im)
    P=lambda x,y:(S/2+x*scale,S/2+y*scale)
    R=lambda x,y,r:[*P(x-r,y-r),*P(x+r,y+r)]
    d.polygon([P(-250,-240),P(250,-240),P(195,370),P(-195,370)],fill="#fff6e4")
    d.polygon([P(-236,-90),P(236,-90),P(195,370),P(-195,370)],fill="#c98350")
    d.polygon([P(-236,-90),P(236,-90),P(228,0),P(80,30),P(-60,-5),P(-228,40)],fill="#f6dfba")
    for x,y in[(-130,310),(-45,320),(45,312),(130,318),(-90,240),(0,245),(92,238)]:
        d.ellipse(R(x,y,38),fill="#321a1c");d.ellipse(R(x-13,y-13,8),fill="#ffd9b8")
    w=int(26*scale);pts=[P(-250,-240),P(250,-240),P(195,370),P(-195,370),P(-250,-240)]
    d.line(pts,fill=INK,width=w,joint="curve")
    for k in(-1,1):d.ellipse(R(k*85,75,24),fill=INK)
    d.arc([*P(-38,75),*P(38,145)],10,170,fill=INK,width=int(18*scale))
    for a,b in[((-130,-370),(130,-290)),((-285,-300),(285,-215))]:
        d.rounded_rectangle([*P(*a),*P(*b)],radius=28*scale,fill="#e8563f",outline=INK,width=int(22*scale))
    for k in(-1,1):
        for i in(0,1):d.arc([*P(k*(370+i*60)-70,-130),*P(k*(370+i*60)+70,170)] if False else [*P(k*300-90-i*50,-120-i*40),*P(k*300+90+i*50,160+i*40)],-50 if k>0 else 130,50 if k>0 else 230,fill="#e8563f",width=int(24*scale))
    return im
a=make(1.15);m=make(.82)
for n,s in(("icon-192",192),("icon-512",512),("apple-touch-icon",180)):a.resize((s,s),Image.LANCZOS).save(f"{OUT}/{n}.png")
m.resize((512,512),Image.LANCZOS).save(f"{OUT}/icon-maskable.png")
