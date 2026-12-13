# 產生圖示：python3 yuelao/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#3a0f0f');d=ImageDraw.Draw(im)
    k=.72 if pad else 1;c=s/2
    def P(x,y):return (c+(x-c)*k,c+(y-c)*k)
    for dx,flip in((-150,0),(150,1)):
        cx=c+dx
        box=[P(cx-200,250),P(cx+200,650)]
        d.chord([box[0][0],box[0][1],box[1][0],box[1][1]],200,340,fill='#e8584a' if flip else '#9a1f16',outline='#2a0505',width=10)
    d.line([P(120,780),P(c,720),P(904,780)],fill='#ff5060',width=int(18*k))
    d.ellipse([*P(c-40,740),*P(c+40,820)],fill='#ffc93c')
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
