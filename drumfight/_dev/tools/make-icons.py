# 產生圖示：python3 drumfight/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#2a0d0a');d=ImageDraw.Draw(im);k=.7 if pad else 1;c=s/2
    P=lambda x,y:(c+(x-c)*k,c+(y-c)*k)
    d.rectangle([*P(250,380),*P(774,700)],fill='#c8261a')
    d.ellipse([*P(250,620),*P(774,780)],fill='#8a170c')
    d.ellipse([*P(250,300),*P(774,460)],fill='#ffe9b0',outline='#ffcf3f',width=int(18*k))
    for x in (300,420,540,660):d.ellipse([*P(x,520),*P(x+40,560)],fill='#ffcf3f')
    d.line([P(380,120),P(500,360)],fill='#ffcf3f',width=int(34*k));d.line([P(660,140),P(560,360)],fill='#ffcf3f',width=int(34*k))
    d.ellipse([*P(345,85),*P(415,155)],fill='#e8402a');d.ellipse([*P(625,105),*P(695,175)],fill='#e8402a')
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
