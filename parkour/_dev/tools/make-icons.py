# 產生圖示：python3 parkour/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#0d1230');d=ImageDraw.Draw(im)
    k=.72 if pad else 1;c=s/2
    def P(x,y):return (c+(x-c)*k,c+(y-c)*k)
    d.ellipse([*P(640,140),*P(800,300)],fill='#fff6d8')
    d.rectangle([*P(0,700),*P(430,1024)],fill='#05061a');d.rectangle([*P(600,620),*P(1024,1024)],fill='#05061a')
    d.rectangle([*P(0,700),*P(430,716)],fill='#3a3f8a');d.rectangle([*P(600,620),*P(1024,636)],fill='#3a3f8a')
    w=int(34*k);col='#05050c'
    for wid,cl in [(w+18,'#ff4fa3'),(w,col)]:
        d.line([P(470,430),P(540,380)],fill=cl,width=wid)   # 身體
        d.line([P(470,430),P(420,470),P(380,450)],fill=cl,width=wid)
        d.line([P(470,430),P(530,480),P(590,470)],fill=cl,width=wid)
        d.line([P(520,395),P(590,340)],fill=cl,width=wid);d.line([P(520,395),P(450,360)],fill=cl,width=wid)
        r=(48 if wid>w else 38)*k;x,y=P(565,340);d.ellipse([x-r,y-r,x+r,y+r],fill=cl)
    d.line([P(520,375),P(420,330),P(330,350)],fill='#ff4fa3',width=int(22*k))
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
