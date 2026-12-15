# 產生圖示：python3 towermaze/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#1a1430');d=ImageDraw.Draw(im);k=.72 if pad else 1;c=s/2
    P=lambda x,y:(c+(x-c)*k,c+(y-c)*k)
    def R(x0,y0,x1,y1):a=P(x0,y0);b=P(x1,y1);return [a[0],a[1],b[0],b[1]]
    # 蛇形路線
    d.line([P(512,60),P(512,250),P(850,250),P(850,520),P(170,520),P(170,780),P(512,780),P(512,980)],fill='#ffcf4a',width=int(60*k),joint='curve')
    # 塔（牆列）
    for x in range(120,820,175): d.rounded_rectangle(R(x,330,x+130,440),radius=int(24*k),fill='#3a6fd0')
    for x in range(290,960,175): d.rounded_rectangle(R(x,600,x+130,710),radius=int(24*k),fill='#c84a1a')
    d.ellipse(R(420,40,600,200),fill='#e0382a');d.rectangle(R(470,20,550,50),fill='#ffcf4a')
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
