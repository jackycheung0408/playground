# 產生圖示：python3 shaveice/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#7fd3e8');d=ImageDraw.Draw(im);k=.72 if pad else 1;c=s/2
    P=lambda x,y:(c+(x-c)*k,c+(y-c)*k)
    d.polygon([P(190,700),P(512,230),P(834,700)],fill='#f4fbff')
    d.chord([*P(150,600),*P(874,880)],0,180,fill='#ffffff',outline='#4aa3d8',width=12)
    d.line([P(330,520),P(450,420),P(560,470),P(690,560)],fill='#fff3c8',width=int(30*k))
    for x,y,col in((420,560,'#ffb020'),(560,400,'#ffb020'),(500,620,'#7a2a2a'),(620,600,'#2a1a14'),(380,640,'#b79be0')):
        d.ellipse([*P(x-34,y-34),*P(x+34,y+34)],fill=col)
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
