# 產生圖示：python3 price/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os,math
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../')
def icon(k):
    s=1024;im=Image.new('RGB',(s,s),'#ffd91a');q=ImageDraw.Draw(im)
    z=.74 if k else .94;R=s/2*z;n=14
    q.polygon([(512+(R if i%2==0 else R*.84)*math.cos(math.pi*i/n),512+(R if i%2==0 else R*.84)*math.sin(math.pi*i/n)) for i in range(2*n)],fill='#e0142b')
    f=lambda v:int(512+v*z)
    w=int(62*z)
    # 大大的 $ 號
    for a in [(-150,-250,150,20,90,360),(-150,-20,150,250,-90,180)]:
        q.arc([f(a[0]),f(a[1]),f(a[2]),f(a[3])],a[4],a[5],fill='#fff',width=w)
    q.rectangle([f(-31),f(-320),f(31),f(320)],fill='#fff')
    return im
a,b=icon(0),icon(1)
for n,i,z in [('icon-192.png',a,192),('icon-512.png',a,512),('apple-touch-icon.png',a,180),('icon-maskable.png',b,512)]:i.resize((z,z),Image.LANCZOS).save(D+n)
