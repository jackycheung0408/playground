# 產生圖示：python3 sudoku/_dev/tools/make-icons.py
from PIL import Image,ImageDraw,ImageFont
import os
D=os.path.join(os.path.dirname(__file__),'../../')
F='/System/Library/Fonts/Supplemental/Arial Bold.ttf'
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#f6f1e7');d=ImageDraw.Draw(im)
    m=200 if pad else 90;w=(s-2*m)/3
    for i in range(4):
        t=14 if i in(0,3) else 6
        d.line([(m+i*w,m),(m+i*w,s-m)],fill='#24303f',width=t);d.line([(m,m+i*w),(s-m,m+i*w)],fill='#24303f',width=t)
    f=ImageFont.truetype(F,int(w*.7))
    for (r,c,n,col) in [(0,0,'5','#24303f'),(1,1,'9','#3a6ed8'),(2,2,'3','#24303f'),(0,2,'7','#3a6ed8')]:
        d.text((m+c*w+w/2,m+r*w+w/2),n,font=f,fill=col,anchor='mm')
    d.ellipse([m+w*1+30,m+w*2+30,m+w*2-30,m+w*3-30],outline='#d9413a',width=12)
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
