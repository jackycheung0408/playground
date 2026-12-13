# 產生圖示：python3 breakfast/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os,math
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../')
def icon(k):
    s=1024;im=Image.new('RGB',(s,s),'#c8402a');L=Image.new('RGBA',(s,s),0);q=ImageDraw.Draw(L);c=512
    q.ellipse([150,190,900,940],fill=(90,20,10,110))
    pts=[(c+(330+40*math.sin(5*t*math.pi/180)+25*math.sin(3*t*math.pi/180+1))*math.cos(t*math.pi/180),c-20+(330+40*math.sin(5*t*math.pi/180)+25*math.sin(3*t*math.pi/180+1))*math.sin(t*math.pi/180)) for t in range(360)]
    q.polygon(pts,fill='#fffaf0');q.line(pts+[pts[0]],fill='#e8d3a0',width=14)
    q.ellipse([c-150,c-170,c+150,c+130],fill='#ffa31a');q.ellipse([c-90,c-120,c-20,c-50],fill='#ffd27a')
    if k:
        z=int(s*.78);t=Image.new('RGBA',(s,s),0);t.paste(L.resize((z,z),Image.LANCZOS),((s-z)//2,(s-z)//2));L=t
    im.paste(L,(0,0),L);return im
a,b=icon(0),icon(1)
for n,i,z in [('icon-192.png',a,192),('icon-512.png',a,512),('apple-touch-icon.png',a,180),('icon-maskable.png',b,512)]:i.resize((z,z),Image.LANCZOS).save(D+n)
