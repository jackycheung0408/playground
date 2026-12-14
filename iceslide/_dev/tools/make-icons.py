# 產生圖示：python3 iceslide/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#16324a');d=ImageDraw.Draw(im)
    k=.72 if pad else 1;c=s/2
    def P(x,y):return (c+(x-c)*k,c+(y-c)*k)
    d.rounded_rectangle([*P(90,90),*P(934,934)],radius=int(70*k),fill='#c4eafa')
    d.rounded_rectangle([*P(700,180),*P(860,340)],radius=int(40*k),fill='#5c6f80')
    for y in (420,520,620): d.line([P(180,y),P(420,y)],fill='#ffffff',width=int(18*k))
    d.ellipse([*P(440,360),*P(720,700)],fill='#1f2a3a');d.ellipse([*P(490,420),*P(670,690)],fill='#ffffff')
    for x in (540,620): d.ellipse([*P(x-16,450),*P(x+16,482)],fill='#1f2a3a')
    d.polygon([P(555,500),P(605,500),P(580,535)],fill='#f29a1f')
    d.rectangle([*P(470,590),*P(690,620)],fill='#ff5a5a')
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
