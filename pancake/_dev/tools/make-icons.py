# 產生圖示：python3 pancake/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os,math
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../')
def icon(k):
    s=1024;im=Image.new('RGB',(s,s),'#1f5c46');L=Image.new('RGBA',(s,s),0);q=ImageDraw.Draw(L);c=512
    blob=lambda r,f,n,a:q.polygon([(c+(r+a*math.sin(n*t/180*math.pi))*math.cos(t*math.pi/180),c+(r+a*math.sin(n*t/180*math.pi))*math.sin(t*math.pi/180)) for t in range(360)],fill=f)
    q.ellipse([90,120,934,964],fill=(10,30,22,120));blob(400,'#7a4216',11,14);blob(380,'#dc9735',11,14);blob(330,'#efbd5e',9,12)
    for r,w in [(290,26),(220,26),(150,24),(80,22)]:q.arc([c-r,c-r,c+r,c+r],r,r+285,fill='#b56f22',width=w)
    for i,(a,r) in enumerate([(20,250),(75,300),(130,190),(170,310),(215,240),(265,310),(310,200),(340,300),(100,110),(280,100)]):
        x,y=c+r*math.cos(a*math.pi/180),c+r*math.sin(a*math.pi/180);q.rounded_rectangle([x-36,y-16,x+36,y+16] if i%2 else [x-16,y-36,x+16,y+36],14,fill='#3f9d52')
    if k:
        z=int(s*.78);t=Image.new('RGBA',(s,s),0);t.paste(L.resize((z,z),Image.LANCZOS),((s-z)//2,(s-z)//2));L=t
    im.paste(L,(0,0),L);return im
a,b=icon(0),icon(1)
for n,i,z in [('icon-192.png',a,192),('icon-512.png',a,512),('apple-touch-icon.png',a,180),('icon-maskable.png',b,512)]:i.resize((z,z),Image.LANCZOS).save(D+n)
