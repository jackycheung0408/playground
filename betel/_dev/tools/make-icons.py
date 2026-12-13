# 產生圖示：python3 betel/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#14241a');d=ImageDraw.Draw(im)
    k=.72 if pad else 1;c=s/2
    def P(x,y):return (c+(x-c)*k,c+(y-c)*k)
    d.rounded_rectangle([*P(140,620),*P(884,880)],radius=int(40*k),fill='#e8d8b8')
    for x in (330,512,694):
        d.ellipse([*P(x-75,380),*P(x+75,640)],fill='#3f8a3a',outline='#1f5a1f',width=int(12*k))
        d.ellipse([*P(x-30,470),*P(x+30,540)],fill='#e05a5a')
    d.rounded_rectangle([*P(200,130),*P(824,280)],radius=int(30*k),outline='#ff4fa3',width=int(22*k))
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
