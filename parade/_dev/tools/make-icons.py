# 產生圖示：python3 parade/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#2a0d0d');d=ImageDraw.Draw(im)
    k=.72 if pad else 1;c=s/2
    def P(x,y):return (c+(x-c)*k,c+(y-c)*k)
    d.rectangle([*P(150,250),*P(874,330)],fill='#c8302a');d.rectangle([*P(110,200),*P(914,250)],fill='#e04a30')
    d.rectangle([*P(240,330),*P(310,880)],fill='#c8302a');d.rectangle([*P(714,330),*P(784,880)],fill='#c8302a')
    d.ellipse([*P(392,480),*P(632,720)],fill='#d8432a',outline='#ffd060',width=int(24*k))
    d.ellipse([*P(462,550),*P(562,650)],fill='#ffd060')
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
