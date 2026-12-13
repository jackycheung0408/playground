# 產生圖示：python3 dice/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
PIP={1:[(0,0)],4:[(-1,-1),(1,-1),(-1,1),(1,1)],6:[(-1,-1),(1,-1),(-1,0),(1,0),(-1,1),(1,1)],5:[(-1,-1),(1,-1),(0,0),(-1,1),(1,1)]}
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#1c120c');d=ImageDraw.Draw(im);k=.72 if pad else 1;c=s/2
    P=lambda x,y:(c+(x-c)*k,c+(y-c)*k)
    d.ellipse([*P(90,90),*P(934,934)],fill='#2d5fa8');d.ellipse([*P(140,140),*P(884,884)],fill='#efe8da')
    for (x,y,f) in ((300,300,4),(560,330,4),(330,560,6),(590,590,5)):
        d.rounded_rectangle([*P(x,y+30),*P(x+180,y+210)],radius=int(36*k),fill='#c9b9a0')
        d.rounded_rectangle([*P(x,y),*P(x+180,y+180)],radius=int(36*k),fill='#fffdf6')
        for px,py in PIP[f]:
            cx,cy=x+90+px*46,y+90+py*46;r=17
            d.ellipse([*P(cx-r,cy-r),*P(cx+r,cy+r)],fill='#d3261a' if f in (1,4) else '#1a1a1a')
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
