# 產生圖示：python3 fryer/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#2a1608');d=ImageDraw.Draw(im)
    k=.72 if pad else 1;c=s/2
    def P(x,y):return (c+(x-c)*k,c+(y-c)*k)
    d.ellipse([*P(120,380),*P(904,900)],fill='#555')
    d.ellipse([*P(160,410),*P(864,860)],fill='#c8861e')
    for x,y in((330,560),(520,520),(700,590),(440,700),(620,720)):
        d.ellipse([*P(x-85,y-60),*P(x+85,y+60)],fill='#e2a43a',outline='#8a4a18',width=int(10*k))
    d.line([P(700,380),P(900,140)],fill='#bbb',width=int(30*k))
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
