# 產生圖示：python3 bomber/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#1d1530');d=ImageDraw.Draw(im)
    k=.72 if pad else 1;c=s/2
    def P(x,y):return (c+(x-c)*k,c+(y-c)*k)
    def R(x0,y0,x1,y1):a=P(x0,y0);b=P(x1,y1);return [a[0],a[1],b[0],b[1]]
    # 爆風十字
    d.rounded_rectangle(R(150,420,874,604),radius=int(90*k),fill='#ff9a1f');d.rounded_rectangle(R(420,150,604,874),radius=int(90*k),fill='#ff9a1f')
    d.rounded_rectangle(R(200,455,824,569),radius=int(57*k),fill='#ffe38a');d.rounded_rectangle(R(455,200,569,824),radius=int(57*k),fill='#ffe38a')
    # 爆米花袋
    for (x,y) in [(400,330),(512,290),(624,330),(460,380),(570,380)]:d.ellipse(R(x-75,y-75,x+75,y+75),fill='#fff6e0')
    d.polygon([P(310,400),P(714,400),P(650,760),P(374,760)],fill='#ffffff')
    for i in range(4):
        x=345+i*100;d.polygon([P(x,400),P(x+50,400),P(x+36,760),P(x+6,760)] if i<2 else [P(x,400),P(x+50,400),P(x+44,760),P(x+14,760)],fill='#e0322a')
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
