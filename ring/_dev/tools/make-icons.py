# 產生圖示：python3 ring/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../')
def icon(k):
    s=1024;im=Image.new('RGB',(s,s),'#1a6c7a');L=Image.new('RGBA',(s,s),0);q=ImageDraw.Draw(L);ink='#2b2430'
    ring=lambda a,b:[q.arc([182-p,540-p*.7,842+p,920+p*.7],a,b,fill=c,width=w) for c,w,p in [('#5a3a10',100,14),('#ffd23f',72,0)]]
    q.ellipse([250,780,774,960],fill=(5,50,58,130));ring(180,360)
    q.rounded_rectangle([440,70,584,420],30,fill='#f2708f',outline=ink,width=16)
    q.rounded_rectangle([352,300,672,880],120,fill='#f2708f',outline=ink,width=16)
    q.rectangle([442,280,582,420],fill='#f2708f');q.rounded_rectangle([420,60,604,140],24,fill='#fff0c2',outline=ink,width=16)
    q.rectangle([361,480,663,640],fill='#fff0c2');q.ellipse([447,495,577,625],fill='#e2462f');q.rounded_rectangle([395,370,435,470],20,fill='#ffc4d2')
    ring(0,180)
    if k:
        z=int(s*.74);t=Image.new('RGBA',(s,s),0);t.paste(L.resize((z,z),Image.LANCZOS),((s-z)//2,(s-z)//2));L=t
    im.paste(L,(0,0),L);return im
a,b=icon(0),icon(1)
for n,i,z in [('icon-192.png',a,192),('icon-512.png',a,512),('apple-touch-icon.png',a,180),('icon-maskable.png',b,512)]:i.resize((z,z),Image.LANCZOS).save(D+n)
