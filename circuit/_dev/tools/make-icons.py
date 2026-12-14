# 產生圖示：python3 circuit/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#1b1f2c');d=ImageDraw.Draw(im)
    k=.72 if pad else 1;c=s/2
    P=lambda x,y:(c+(x-c)*k,c+(y-c)*k);W=int(70*k)
    d.line([P(250,300),P(512,300),P(512,724),P(774,724)],fill='#ff5a4f',width=W,joint='curve')
    d.line([P(250,724),P(400,724)],fill='#4fa3ff',width=W);d.line([P(774,300),P(640,300)],fill='#4fa3ff',width=W)
    d.rounded_rectangle([*P(150,200),*P(350,400)],radius=int(30*k),fill='#ff5a4f')
    for (x,y,col) in [(774,724,'#ff5a4f'),(250,724,'#4fa3ff'),(774,300,'#4fa3ff')]:
        d.ellipse([*P(x-95,y-95),*P(x+95,y+95)],fill=col,outline='#ffffff',width=int(14*k))
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
