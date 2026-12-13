# 產生圖示：python3 drawline/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#2b2f3a');d=ImageDraw.Draw(im)
    k=.72 if pad else 1;c=s/2
    def P(x,y):return (c+(x-c)*k,c+(y-c)*k)
    d.rounded_rectangle([*P(90,90),*P(934,934)],radius=int(60*k),fill='#f5efdf')
    for y in range(150,934,70): d.line([P(90,y),P(934,y)],fill='#c9d6e6',width=int(4*k))
    d.line([P(170,420),P(700,640)],fill='#2f5fc4',width=int(44*k))
    d.ellipse([*P(170,230),*P(290,350)],fill='#ff7a2f',outline='#7a2e08',width=int(10*k))
    for r in [(660,700,680,880),(860,700,880,880),(660,860,880,880)]: d.rectangle([*P(r[0],r[1]),*P(r[2],r[3])],fill='#5a4632')
    d.ellipse([*P(400,780),*P(430,810)],fill='#c9952a')
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
