# 產生圖示：python3 apple/_dev/tools/make-icons.py（需要 Pillow）
from PIL import Image, ImageDraw
import math, os
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
def make(n,name,k=1):
    N=1024;im=Image.new('RGB',(N,N),'#bfe3d8');d=ImageDraw.Draw(im);u=k
    P=lambda x,y:(512+(x-512)*u,512+(y-512)*u)
    def line(p,w,c):
        p=[P(*q) for q in p];w*=u;d.line(p,fill=c,width=int(w))
        for x,y in p:d.ellipse((x-w/2,y-w/2,x+w/2,y+w/2),fill=c)
    def el(x,y,r,c,ry=None):
        ry=ry or r;d.ellipse((*P(x-r,y-ry),*P(x+r,y+ry)),fill=c)
    line([(500,230),(520,150),(580,100)],38,'#5d3a1c')
    el(500,520,335,'#94161d',325);el(500,520,315,'#d9352c',305)
    sp=[(500+math.sin(a)*q,520-math.cos(a)*q) for i in range(150) for a,q in [(i/150*8.6,262-i*.75)]]
    line(sp,74,'#94161d');line(sp,60,'#fff0bd')
    for s in(-1,1):
        el(500+s*52,505,36,'#fff',42);el(508+s*52,512,19,'#2a1a20')
    line([(470,568),(500,584),(530,568)],16,'#2a1a20')
    pe=[(770+math.sin(i/7)*70,430+i*6.2) for i in range(80)]
    line(pe,80,'#94161d');line(pe,58,'#d9352c')
    for i in range(8,80):
        if math.cos(i/7)>.25: x,y=P(*pe[i]);d.ellipse((x-27*u,y-27*u,x+27*u,y+27*u),fill='#fff0bd')
    im.resize((n,n),Image.LANCZOS).save(os.path.join(out,name))
make(192,'icon-192.png');make(512,'icon-512.png');make(180,'apple-touch-icon.png');make(512,'icon-maskable.png',.78)
