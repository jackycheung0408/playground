# 產生圖示：python3 undercover/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../')
def icon(k):
    s=1024;L=Image.new('RGBA',(s,s),0);q=ImageDraw.Draw(L);ink='#1d2233'
    q.rounded_rectangle([110,110,914,914],130,fill='#f6f1e6')
    # 紅帽子
    q.rounded_rectangle([300,250,724,470],90,fill='#e8564a')
    q.rounded_rectangle([200,430,824,500],35,fill='#a8332a')
    # 墨鏡
    for x in (330,694):q.ellipse([x-130,540,x+130,720],fill=ink)
    q.rectangle([450,585,574,615],fill=ink)
    for x in (300,664):q.ellipse([x-40,570,x+10,610],fill='#ffffff')
    # 嘴
    q.rounded_rectangle([430,780,594,812],16,fill=ink)
    if k:
        z=int(s*.84);t=Image.new('RGBA',(s,s),0);t.paste(L.resize((z,z),Image.LANCZOS),((s-z)//2,(s-z)//2));L=t
    im=Image.new('RGB',(s,s),'#1d2233');im.paste(L,(0,0),L);return im
a,b=icon(0),icon(1)
for n,i,z in [('icon-192.png',a,192),('icon-512.png',a,512),('apple-touch-icon.png',a,180),('icon-maskable.png',b,512)]:i.resize((z,z),Image.LANCZOS).save(D+n)
