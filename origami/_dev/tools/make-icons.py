# 產生圖示：python3 origami/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#1f2a3d');d=ImageDraw.Draw(im)
    k=.7 if pad else 1;c=s/2
    def P(x,y):return (c+(x-c)*k,c+(y-c)*k)
    cols=['#e5484d','#f3c21b','#3d7be0','#38a858']
    for i in range(3):
        for j in range(3):
            if i==2: continue
            x=200+j*210;y=200+i*210
            d.rounded_rectangle([*P(x,y),*P(x+200,y+200)],radius=int(24*k),fill=cols[(i+j)%4])
    # 下排翻起來（白背面的三角）
    d.polygon([P(200,620),P(830,620),P(830,830)],fill='#f4efe4')
    d.polygon([P(200,620),P(200,830),P(830,830)],fill='#c9c2b4')
    d.line([P(170,620),P(860,620)],fill='#6fe0d2',width=int(16*k))
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
