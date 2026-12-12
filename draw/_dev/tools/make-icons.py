# 產生圖示：python3 draw/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../')
def icon(k):
    s=1024;L=Image.new('RGBA',(s,s),0);q=ImageDraw.Draw(L);ink='#23262f'
    q.rounded_rectangle([150,170,874,854],90,fill='#fffaf0',outline=ink,width=36)
    # 一條塗鴉曲線
    pts=[(270,640),(330,520),(420,470),(500,560),(560,650),(650,620),(720,470),(760,380)]
    q.line(pts,fill='#e8475b',width=70,joint='curve')
    for x,y in(pts[0],pts[-1]):q.ellipse([x-35,y-35,x+35,y+35],fill='#e8475b')
    # 鉛筆
    q.polygon([(640,300),(760,180),(850,270),(730,390)],fill='#ffc93c',outline=ink)
    q.polygon([(640,300),(730,390),(600,430)],fill='#f3d9b1',outline=ink)
    q.polygon([(612,392),(638,418),(600,430)],fill=ink)
    if k:
        z=int(s*.8);t=Image.new('RGBA',(s,s),0);t.paste(L.resize((z,z),Image.LANCZOS),((s-z)//2,(s-z)//2));L=t
    im=Image.new('RGB',(s,s),'#24406b');im.paste(L,(0,0),L);return im
a,b=icon(0),icon(1)
for n,i,z in [('icon-192.png',a,192),('icon-512.png',a,512),('apple-touch-icon.png',a,180),('icon-maskable.png',b,512)]:i.resize((z,z),Image.LANCZOS).save(D+n)
