# 產生圖示：python3 xiangqi/_dev/tools/make-icons.py
from PIL import Image,ImageDraw,ImageFont
import os
D=os.path.join(os.path.dirname(__file__),'../../')
FONT='/System/Library/Fonts/STHeiti Medium.ttc'
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#2a1a10');d=ImageDraw.Draw(im)
    r=(440 if not pad else 330);c=s/2
    d.ellipse([c-r,c-r,c+r,c+r],fill='#e8c28a',outline='#8a5d28',width=14)
    d.ellipse([c-r*.8,c-r*.8,c+r*.8,c+r*.8],outline='#b8231b',width=16)
    f=ImageFont.truetype(FONT,int(r*1.15))
    d.text((c,c),'帥',font=f,fill='#b8231b',anchor='mm')
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
