# 產生圖示：python3 balloon/_dev/tools/make-icons.py（要 Pillow）
from PIL import Image, ImageDraw
import os
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
def make(size,name,k=1.0):
    n=1024; im=Image.new('RGB',(n,n),'#f1dfb4'); d=ImageDraw.Draw(im)
    for i in range(0,8,2): d.rectangle([i*128,0,i*128+127,n],fill='#e0b878')
    def p(v): return 512+(v-512)*k
    def el(x,y,a,b,f): d.ellipse([p(x)-a*k,p(y)-b*k,p(x)+a*k,p(y)+b*k],fill=f)
    d.polygon([(p(460),p(860)),(p(512),p(770)),(p(564),p(860))],fill='#b8321f')
    el(512,460,300,345,'#7a1f16'); el(512,460,276,320,'#ff5a3d'); el(400,300,55,85,'#ffc2ae')
    for r,c in ((135,'#173440'),(105,'#fff8e6'),(72,'#173440'),(36,'#ffd34e')): el(530,500,r,r,c)
    w=int(26*k)
    for x1,y1,x2,y2 in ((530,320,530,680),(350,500,710,500)): d.line([p(x1),p(y1),p(x2),p(y2)],fill='#173440',width=w)
    el(530,500,36,36,'#ffd34e')
    im.resize((size,size),Image.LANCZOS).save(os.path.join(out,name))
make(192,'icon-192.png');make(512,'icon-512.png');make(512,'icon-maskable.png',.78);make(180,'apple-touch-icon.png')
