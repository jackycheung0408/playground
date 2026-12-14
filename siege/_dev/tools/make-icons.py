# 產生圖示：python3 siege/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#141a33');d=ImageDraw.Draw(im)
    k=.72 if pad else 1;c=s/2
    def P(x,y):return (c+(x-c)*k,c+(y-c)*k)
    def R(x0,y0,x1,y1):a=P(x0,y0);b=P(x1,y1);return [a[0],a[1],b[0],b[1]]
    d.rectangle(R(0,820,1024,1024),fill='#3a3550')
    # 紙箱城
    for (x,y,col) in [(520,700,'#c8955a'),(640,700,'#a8642c'),(760,700,'#c8955a'),(580,580,'#a8642c'),(700,580,'#c8955a'),(640,460,'#9aa6b8')]:
        d.rectangle(R(x,y,x+118,y+118),fill=col,outline='#5e3a18',width=int(10*k))
    # 彈弓
    d.line([P(230,820),P(230,600),P(170,500)],fill='#6a4520',width=int(40*k));d.line([P(230,600),P(290,500)],fill='#6a4520',width=int(40*k))
    # 飛行中的雞蛋糕＋軌跡
    for i,(x,y) in enumerate([(300,420),(360,330),(430,270)]):d.ellipse(R(x-14,y-14,x+14,y+14),fill='#ffffff')
    d.ellipse(R(450,170,590,310),fill='#f2b33a');d.ellipse(R(480,210,515,245),fill='#c87a1a');d.ellipse(R(530,240,565,275),fill='#c87a1a')
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
