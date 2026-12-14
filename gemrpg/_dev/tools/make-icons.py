# 產生圖示：python3 gemrpg/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
C=['#e5484d','#4c8dff','#3fbf62','#f2c94c','#a35cf0']
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#1a1626');d=ImageDraw.Draw(im)
    m=220 if pad else 110;w=(s-2*m)/3
    for r in range(3):
        for c in range(3):
            col=C[(r*2+c)%5] if (r,c)!=(1,1) else '#f2b84b'
            x,y=m+c*w,m+r*w
            d.polygon([(x+w/2,y+14),(x+w-14,y+w/2),(x+w/2,y+w-14),(x+14,y+w/2)],fill=col)
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
