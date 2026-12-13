# 產生圖示：python3 snakeevo/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#101826');d=ImageDraw.Draw(im)
    k=.7 if pad else 1;c=s/2;g=128
    P=lambda x,y:(c+(x-c)*k,c+(y-c)*k)
    path=[(2,6),(3,6),(4,6),(5,6),(5,5),(5,4),(5,3),(4,3),(3,3),(3,2)]
    for i,(x,y) in enumerate(path[::-1]):
        col=['#4fdc84','#6bb8ff','#ff6b6b','#ffd84a'][i%4] if i<len(path)-1 else '#4fdc84'
        d.rounded_rectangle([*P(x*g+8,y*g+8),*P(x*g+g-8,y*g+g-8)],radius=int(36*k),fill=col)
    x,y=path[0];d.ellipse([*P(x*g-70,y*g+40),*P(x*g-20,y*g+90)],fill='#ffd84a')
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
