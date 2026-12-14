# 產生圖示：python3 gomoku/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#dcb36a');d=ImageDraw.Draw(im)
    k=.72 if pad else 1;c=s/2
    def P(x,y):return (c+(x-c)*k,c+(y-c)*k)
    for i in range(9):
        v=192+i*80;d.line([P(192,v),P(832,v)],fill='#5a3d14',width=int(14*k));d.line([P(v,192),P(v,832)],fill='#5a3d14',width=int(14*k))
    for (x,y,col) in [(352,352,'#111'),(432,432,'#111'),(512,512,'#111'),(592,592,'#111'),(672,672,'#111'),(512,352,'#f4f0e8'),(672,432,'#f4f0e8'),(352,592,'#f4f0e8')]:
        d.ellipse([*P(x-62,y-62),*P(x+62,y+62)],fill=col)
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
