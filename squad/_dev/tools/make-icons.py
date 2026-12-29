# 產生圖示：python3 squad/_dev/tools/make-icons.py（三個灰色頭盔）
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#ffcf4a');d=ImageDraw.Draw(im);k=.74 if pad else .95;c=512
    P=lambda x,y:(c+(x-c)*k,c+(y-c)*k)
    for i in range(12):
        import math;a=i*math.pi/6;b=a+math.pi/12;d.polygon([(c,c+60),(c+1200*math.cos(a),c+60+1200*math.sin(a)),(c+1200*math.cos(b),c+60+1200*math.sin(b))],fill='#ffe08a')
    def head(x,y,r,col,lt):
        O='#1c1826';d.ellipse([*P(x-r-20,y-r-20),*P(x+r+20,y+r+20)],fill=O);d.ellipse([*P(x-r,y-r),*P(x+r,y+r)],fill=col);d.ellipse([*P(x-r*.75,y-r*.9),*P(x+r*.1,y-r*.25)],fill=lt)
        d.rounded_rectangle([*P(x-r*.72,y-r*.38),*P(x+r*.72,y+r*.5)],radius=int(r*.4*k),fill='#2b2838',outline=O,width=8)
        for q in(-.3,.3):d.ellipse([*P(x+q*r-r*.1,y-r*.08),*P(x+q*r+r*.1,y+r*.12)],fill='#fff')
        d.rounded_rectangle([*P(x-r*.18,y+r*.26),*P(x+r*.18,y+r*.33)],radius=4,fill='#fff')
    head(255,430,170,'#aaa79f','#f1efe8');head(769,430,170,'#8d99a3','#e4ebf0');head(512,610,250,'#9aa0ad','#e9ebf0');return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
