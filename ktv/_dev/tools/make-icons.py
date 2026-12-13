# 產生圖示：python3 ktv/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#1a0b2e');d=ImageDraw.Draw(im);k=.7 if pad else 1;c=s/2
    P=lambda x,y:(c+(x-c)*k,c+(y-c)*k)
    d.ellipse([*P(330,170),*P(690,530)],fill='#ff4fa3',outline='#ffe0f0',width=int(16*k))
    for y in range(230,480,50):d.line([P(360,y),P(660,y)],fill='#c02a78',width=int(10*k))
    d.polygon([P(440,520),P(580,520),P(545,880),P(475,880)],fill='#3fd0ff')
    d.ellipse([*P(150,640),*P(290,780)],fill='#ffd23f');d.ellipse([*P(740,600),*P(880,740)],fill='#ffd23f')
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
