# 產生圖示：python3 tiltmaze/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#14202e');d=ImageDraw.Draw(im)
    k=.72 if pad else 1;c=s/2
    def P(x,y):return (c+(x-c)*k,c+(y-c)*k)
    d.rectangle([*P(110,110),*P(914,914)],fill='#c9a46a')
    for r in [(110,110,914,180),(110,110,180,914),(844,110,914,914),(110,844,914,914),(330,180,400,640),(560,380,630,844),(400,330,700,400)]:
        d.rectangle([*P(r[0],r[1]),*P(r[2],r[3])],fill='#1d2b3c')
    d.ellipse([*P(700,640),*P(800,740)],fill='#000')
    d.ellipse([*P(700,220),*P(800,320)],fill='#ffd166')
    d.ellipse([*P(210,700),*P(310,800)],fill='#ff4d6d')
    d.ellipse([*P(400,520),*P(530,650)],fill='#c8d2dc',outline='#4a5a6a',width=int(14*k))
    d.ellipse([*P(425,540),*P(465,580)],fill='#fff')
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
