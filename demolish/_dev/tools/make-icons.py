# 產生圖示：python3 demolish/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#7fb2db');d=ImageDraw.Draw(im)
    k=.72 if pad else 1;c=s/2
    def P(x,y):return (c+(x-c)*k,c+(y-c)*k)
    d.rectangle([0,*P(0,820)[1:],s,s],fill='#6b5a45')
    d.rectangle([*P(180,800),*P(840,840)],fill='#ffcd28')
    # 傾倒的樓
    d.polygon([P(330,820),P(420,820),P(640,300),P(560,270)],fill='#8e949c',outline='#333',width=8)
    d.polygon([P(520,250),P(820,380),P(800,430),P(500,300)],fill='#bdb6a6',outline='#333',width=8)
    d.polygon([P(560,180),P(760,270),P(740,310),P(540,220)],fill='#4f8fc7',outline='#333',width=8)
    d.ellipse([*P(170,600),*P(390,820)],fill='#ffb020');d.ellipse([*P(220,650),*P(340,770)],fill='#fff3a0')
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
