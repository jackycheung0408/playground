# 產生圖示：python3 restock/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#1f6f5c');q=ImageDraw.Draw(im);m=170 if pad else 80
    for k,y in enumerate(range(m+40,s-m-150,230)):
        q.rectangle([m,y+170,s-m,y+200],fill='#e9f3ef')
        for j,x in enumerate(range(m+20,s-m-110,150)):
            q.rounded_rectangle([x,y+20,x+120,y+168],18,fill=['#7bb661','#f2d14c','#d9884a','#8cc4f0'][(j+k)%4])
            q.rectangle([x+20,y+110,x+100,y+140],fill='white')
    return im
a=icon(False);b=icon(True)
for n,i,z in [('icon-192.png',a,192),('icon-512.png',a,512),('apple-touch-icon.png',a,180),('icon-maskable.png',b,512)]:i.resize((z,z),Image.LANCZOS).save(D+n)
