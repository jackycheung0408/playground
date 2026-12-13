# 產生圖示：python3 pachi/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#2a0f2e');d=ImageDraw.Draw(im);k=.72 if pad else 1;o=s*(1-k)/2
    P=lambda x,y:(o+x*k,o+y*k)
    d.rounded_rectangle([*P(150,120),*P(874,930)],90,fill='#14324a',outline='#e8b23a',width=int(30*k))
    for r in range(6):
        for c in range(6):
            x=250+c*105+(50 if r%2 else 0);y=300+r*80
            if x<800:d.ellipse([*P(x-14,y-14),*P(x+14,y+14)],fill='#e6e9ef')
    d.polygon([P(440,780),P(470,850),P(554,850),P(584,780),P(512,820)],fill='#ff4fa0')
    d.ellipse([*P(470,180),*P(554,264)],fill='#dfe3ea')
    return im
a=icon(False);b=icon(True)
for n,i,z in [('icon-192.png',a,192),('icon-512.png',a,512),('apple-touch-icon.png',a,180),('icon-maskable.png',b,512)]:i.resize((z,z),Image.LANCZOS).save(D+n)
