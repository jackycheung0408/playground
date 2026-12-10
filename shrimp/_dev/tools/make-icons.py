# 產生圖示：python3 shrimp/_dev/tools/make-icons.py
from PIL import Image, ImageDraw
import math, os
OUT=os.path.join(os.path.dirname(__file__),'..','..');N=1024;INK='#4a1d14'
def make(f):
    im=Image.new('RGB',(N,N),'#0d4f55');d=ImageDraw.Draw(im)
    def P(x,y):return(N/2+(x-512)*f,N/2+(y-512)*f)
    def C(x,y,r,c):
        x,y=P(x,y);r*=f;d.ellipse((x-r,y-r,x+r,y+r),fill=c)
    C(512,512,430,'#f7fbf7');C(512,512,400,'#3b7dbd');C(512,512,375,'#e9f3ef')
    pts=[(530+235*math.cos(a),540+235*math.sin(a),110-62*i/60) for i in range(61) for a in[math.radians(-75-i*4.1)]]
    x,y,_=pts[-1]
    for grow,c in((16,INK),(0,'#d95b39')):
        for a in(-50,-10,30):
            for k in range(0,90,5):C(x+k*math.cos(math.radians(a)),y+k*math.sin(math.radians(a)),26+k*.25+grow,c)
    for q in pts:C(q[0],q[1],q[2]+16,INK)
    for q in pts:C(*q,'#ffe1cf')
    for s in range(5):
        seg=pts[20+s*8:20+s*8+8]
        for q in seg[-2:]:C(q[0],q[1],q[2]+9,INK)
        for q in seg[:-1]:C(*q,'#f4845f')
    for q in pts[:20:6]:C(q[0]+10,q[1]-30,26,'#f9b79b')
    im=im.resize((512,512),Image.LANCZOS);return im
a=make(1);a.save(f'{OUT}/icon-512.png');a.resize((192,192),1).save(f'{OUT}/icon-192.png');a.resize((180,180),1).save(f'{OUT}/apple-touch-icon.png');make(.78).save(f'{OUT}/icon-maskable.png')
