# 產生圖示：python3 battleship/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#0f2a44');d=ImageDraw.Draw(im)
    k=.72 if pad else 1;c=s/2
    def P(x,y):return (c+(x-c)*k,c+(y-c)*k)
    d.rounded_rectangle([*P(90,90),*P(934,934)],radius=int(60*k),fill='#17476e')
    for i in range(1,8):
        v=90+i*105.5
        d.line([P(v,90),P(v,934)],fill='#0b2036',width=int(8*k));d.line([P(90,v),P(934,v)],fill='#0b2036',width=int(8*k))
    for x in range(3):d.rectangle([*P(207+x*105.5,407),*P(296+x*105.5,496)],fill='#9fb3c8')
    d.rectangle([*P(523,407),*P(612,496)],fill='#a33a2e')
    d.ellipse([*P(640,640),*P(820,820)],fill='#ff5a4a');d.ellipse([*P(690,690),*P(770,770)],fill='#ffd166')
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
