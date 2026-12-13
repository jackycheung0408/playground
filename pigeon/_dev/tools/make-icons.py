# 產生圖示：python3 pigeon/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#d9cbb0');d=ImageDraw.Draw(im);k=.72 if pad else 1;c=s/2
    P=lambda x,y:(c+(x-c)*k,c+(y-c)*k)
    for x,y in((300,360),(724,360),(220,520),(804,520),(360,700),(664,700),(512,840),(512,470)):
        d.ellipse([*P(x-70,y-50),*P(x+70,y+60)],fill='#8b93a6');d.ellipse([*P(x+10,y-90),*P(x+80,y-20)],fill='#6a7287')
        d.polygon([P(x+78,y-62),P(x+115,y-52),P(x+78,y-40)],fill='#e8a13a')
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
