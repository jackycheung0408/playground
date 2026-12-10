# 產生圖示：python3 ear/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../')
def icon(k):
    s=1024;im=Image.new('RGB',(s,s),'#7fc4b8');L=Image.new('RGBA',(s,s),0);q=ImageDraw.Draw(L);ink='#2c2233'
    for e,c in[(22,ink),(0,'#ffc2a1')]:
        q.ellipse([150-e,90-e,760+e,700+e],fill=c);q.ellipse([250-e,420-e,640+e,930+e],fill=c)
    q.ellipse([250,190,660,600],fill='#ee8f7c');q.ellipse([330,470,560,790],fill='#ee8f7c');q.ellipse([320,270,560,620],fill='#4a2238')
    q.line([960,960,470,450],fill=ink,width=76);q.line([960,960,470,450],fill='#f2cf7a',width=44)
    q.ellipse([385,365,535,515],fill=ink);q.ellipse([405,385,515,495],fill='#ffd84d');q.ellipse([430,405,465,440],fill='#fff6c8')
    if k:
        z=int(s*.72);t=Image.new('RGBA',(s,s),0);t.paste(L.resize((z,z),Image.LANCZOS),((s-z)//2,(s-z)//2));L=t
    im.paste(L,(0,0),L);return im
a,b=icon(0),icon(1)
for n,i,z in [('icon-192.png',a,192),('icon-512.png',a,512),('apple-touch-icon.png',a,180),('icon-maskable.png',b,512)]:i.resize((z,z),Image.LANCZOS).save(D+n)
