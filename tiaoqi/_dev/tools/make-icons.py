# 產生圖示：python3 tiaoqi/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os,math
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#1d2340');d=ImageDraw.Draw(im);k=.7 if pad else .92;c=s/2
    R=s*.46*k
    for a0 in (0,math.pi):
        d.polygon([(c+R*math.sin(a0+i*2*math.pi/3),c-R*math.cos(a0+i*2*math.pi/3)) for i in range(3)],fill='#e9dcc0')
    cols=['#ff5a5a','#4aa3ff','#4cd07a','#ffd23f','#b67cff','#ff9a3c']
    for j in range(6):
        a=j*math.pi/3;x=c+R*.72*math.sin(a);y=c-R*.72*math.cos(a);r=R*.13
        d.ellipse([x-r,y-r,x+r,y+r],fill=cols[j])
    r=R*.13;d.ellipse([c-r,c-r,c+r,c+r],fill='#b9a47a')
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
