# 產生圖示：python3 notes/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#1f3d2e');d=ImageDraw.Draw(im);k=.72 if pad else 1;c=s/2
    P=lambda x,y:(c+(x-c)*k,c+(y-c)*k)
    d.rectangle([*P(120,140),*P(904,560)],fill='#2f5a44',outline='#7a5434',width=int(30*k))
    for i,y in enumerate((250,340,430)):d.line([P(200,y),P(200+[560,420,500][i],y)],fill='#f4f1e4',width=int(28*k))
    d.rectangle([*P(220,620),*P(804,920)],fill='#fffdf4')
    for y in (700,780,860):d.line([P(250,y),P(774,y)],fill='#b9d3ee',width=int(8*k))
    d.line([P(270,690),P(560,690)],fill='#1d3a8a',width=int(22*k))
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
