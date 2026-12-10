# 產生圖示：python3 mosquito/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../')
def icon(k):
    s=1024;L=Image.new('RGBA',(s,s),0);q=ImageDraw.Draw(L);ink='#15131f'
    q.ellipse([170,170,854,854],fill='#ffd46b')
    for sg in(-1,1):
        w=Image.new('RGBA',(s,s),0);ImageDraw.Draw(w).ellipse([432,150,592,520],fill='#e6eeff',outline=ink,width=14)
        w=w.rotate(-sg*52,center=(512,500),resample=Image.BICUBIC);L.alpha_composite(w)
        for i in range(3):q.line([(512,470+i*40),(512+sg*190,420+i*110),(512+sg*250,560+i*110)],fill=ink,width=20,joint='curve')
    q.line([(512,370),(512,120)],fill=ink,width=26)
    q.ellipse([440,450,584,860],fill='#2d2740')
    for y in(590,670,750):q.rectangle([448,y,576,y+34],fill='#f0ecdf')
    q.ellipse([382,270,642,530],fill='#2d2740')
    for x in(402,516):q.ellipse([x,320,x+106,432],fill='#fff');q.ellipse([x+34,352,x+74,396],fill='#d4342c')
    if k:
        z=int(s*.78);t=Image.new('RGBA',(s,s),0);t.paste(L.resize((z,z),Image.LANCZOS),((s-z)//2,(s-z)//2));L=t
    im=Image.new('RGB',(s,s),'#1b2044');im.paste(L,(0,0),L);return im
a,b=icon(0),icon(1)
for n,i,z in [('icon-192.png',a,192),('icon-512.png',a,512),('apple-touch-icon.png',a,180),('icon-maskable.png',b,512)]:i.resize((z,z),Image.LANCZOS).save(D+n)
