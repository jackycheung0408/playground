# 產生圖示：python3 redpacket/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#7a0f14');d=ImageDraw.Draw(im)
    k=pad;x0,y0,x1,y1=312+k*.3,180+k*.3,712-k*.3,844-k*.3
    d.rounded_rectangle([x0,y0,x1,y1],50,fill='#e0262f',outline='#ffd25a',width=18)
    d.polygon([(x0+10,y0+10),(512,y0+230),(x1-10,y0+10)],fill='#b81820')
    d.ellipse([432,y0+150,592,y0+310],fill='#ffd25a')
    d.rectangle([380,620,644,650],fill='#ffd25a');d.rectangle([380,700,644,730],fill='#ffd25a')
    return im
for n,sz,p in [('icon-192.png',192,0),('icon-512.png',512,0),('apple-touch-icon.png',180,0),('icon-maskable.png',512,160)]:
    icon(p).resize((sz,sz),Image.LANCZOS).save(D+n)
