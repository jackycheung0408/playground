# 產生圖示：python3 wire/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os,math
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../')
def icon(k):
    s=1024;L=Image.new('RGBA',(s,s),0);q=ImageDraw.Draw(L);ink='#2a2340'
    q.rounded_rectangle([110,110,914,914],130,fill='#f6efe0')
    def line(a,b,c):
        for w,f in((120,ink),(84,c)):
            q.line([a,b],fill=f,width=w)
    A=[((260,270),(760,760),'#2f7df0'),((770,260),(250,750),'#e5484d')]
    for a,b,c in A:line(a,b,c)
    for a,b,c in A:
        for x,y in(a,b):
            for r,f in((115,ink),(92,c),(48,'#ffffff'),(24,c)):q.ellipse([x-r,y-r,x+r,y+r],fill=f)
    if k:
        z=int(s*.84);t=Image.new('RGBA',(s,s),0);t.paste(L.resize((z,z),Image.LANCZOS),((s-z)//2,(s-z)//2));L=t
    im=Image.new('RGB',(s,s),'#5b3fd6');im.paste(L,(0,0),L);return im
a,b=icon(0),icon(1)
for n,i,z in [('icon-192.png',a,192),('icon-512.png',a,512),('apple-touch-icon.png',a,180),('icon-maskable.png',b,512)]:i.resize((z,z),Image.LANCZOS).save(D+n)
