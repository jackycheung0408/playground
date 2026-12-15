# 產生圖示：python3 autochess/_dev/tools/make-icons.py（棋盤格＋一顆金星）
from PIL import Image,ImageDraw
import os,math
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#1d1a33');d=ImageDraw.Draw(im);k=.68 if pad else .9;c=s/2
    def P(x,y):return (c+(x-c)*k,c+(y-c)*k)
    for i in range(4):
        for j in range(4):
            col='#3d84d0' if j>=2 else '#c0405a'
            if (i+j)%2: col='#2a2a50'
            x=192+i*160;y=192+j*160
            d.rounded_rectangle([*P(x+8,y+8),*P(x+152,y+152)],radius=int(24*k),fill=col)
    pts=[P(512+260*math.cos(math.pi/2+a*math.pi/5)*(1 if a%2==0 else .42),512-260*math.sin(math.pi/2+a*math.pi/5)*(1 if a%2==0 else .42)) for a in range(10)]
    d.polygon(pts,fill='#ffc94a',outline='#8a5410',width=int(14*k))
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
