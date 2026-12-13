# 產生圖示：python3 parking/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def bike(q,x,y,c,s=1):
    q.rounded_rectangle([x+40*s,y,x+100*s,y+70*s],20,fill='#222');q.rounded_rectangle([x+40*s,y+330*s,x+100*s,y+400*s],20,fill='#222')
    q.rounded_rectangle([x,y+40*s,x+140*s,y+360*s],60,fill=c);q.rounded_rectangle([x+30*s,y+170*s,x+110*s,y+300*s],30,fill=(0,0,0,90))
    q.line([x-15,y+90*s,x+155*s,y+90*s],fill='#333',width=22)
def icon(pad):
    s=1024;im=Image.new('RGBA',(s,s),'#3a2f28');q=ImageDraw.Draw(im)
    m=150 if pad else 60
    for yy in range(m,s-m,170):
        for xx in range(m,s-m,170):q.rectangle([xx,yy,xx+160,yy+160],fill='#d8c4a8' if (xx+yy)//170%2 else '#cdb898')
    q.rectangle([430,m+10,600,m+430],outline='white',width=14)
    bike(q,250,m+40,'#4a90d9');bike(q,650,m+120,'#f2c94c');bike(q,445,m+400,'#ff5a4a')
    return im.convert('RGB')
a=icon(False);b=icon(True)
for n,i,z in [('icon-192.png',a,192),('icon-512.png',a,512),('apple-touch-icon.png',a,180),('icon-maskable.png',b,512)]:i.resize((z,z),Image.LANCZOS).save(D+n)
