# 產生圖示：python3 lots/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../')
def icon(pad):
    n=32 if not pad else 42;o=(n-32)//2;im=Image.new('RGB',(n,n),'#1f4a40');d=ImageDraw.Draw(im)
    def B(x,y,w,h,c):
        d.rectangle([o+x-1,o+y-1,o+x+w,o+y+h],fill='#2a2320');d.rectangle([o+x,o+y,o+x+w-1,o+y+h-1],fill=c)
    def R(x,y,w,h,c):d.rectangle([o+x,o+y,o+x+w-1,o+y+h-1],fill=c)
    for i,(x,y) in enumerate([(9,7),(13,3),(17,6),(21,8)]):B(x,y,2,10,'#e9c48a');R(x,y,2,2,'#d8432f')
    B(8,14,16,15,'#b8322a');R(8,14,2,15,'#d8584a');R(22,14,2,15,'#8a211c');R(8,16,16,2,'#ffd34a');R(8,25,16,2,'#ffd34a')
    return im
a,b=icon(False),icon(True);N=Image.NEAREST
a.resize((512,512),N).save(D+'icon-512.png');a.resize((192,192),N).save(D+'icon-192.png');a.resize((180,180),N).save(D+'apple-touch-icon.png');b.resize((512,512),N).save(D+'icon-maskable.png')
