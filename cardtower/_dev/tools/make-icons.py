# 產生圖示：python3 cardtower/_dev/tools/make-icons.py（三張疊起來的牌＋一座塔尖）
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#2a1622');d=ImageDraw.Draw(im);k=.7 if pad else .9;c=s/2
    def P(x,y):return (c+(x-c)*k,c+(y-c)*k)
    for i,(col,edge) in enumerate([('#c4dff4','#5a8fc0'),('#dfc8f4','#9a6ac8'),('#ffe3d6','#d0705a')]):
        ox=(i-1)*150;oy=abs(i-1)*40
        d.rounded_rectangle([*P(330+ox,300+oy),*P(694+ox,860+oy)],radius=int(50*k),fill=col,outline=edge,width=int(22*k))
    d.polygon([P(512,140),P(612,330),P(412,330)],fill='#ffc94a')
    d.ellipse([*P(452,520),*P(572,640)],fill='#3a2230')
    d.ellipse([*P(472,660),*P(552,740)],fill='#3a2230')
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
