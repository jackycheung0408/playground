# 產生圖示：python3 scrape/_dev/tools/make-icons.py
from PIL import Image,ImageDraw,ImageFilter
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#b7dcd9');d=ImageDraw.Draw(im)
    for y in range(2):
        for x in range(2):
            d.rectangle([x*512+8,y*512+8,x*512+504,y*512+504],fill='#d8efec')
    g=Image.new('RGBA',(s,s),0);q=ImageDraw.Draw(g)
    q.polygon([(0,420),(420,0),(600,0),(0,600)],fill=(255,255,255,150))
    q.polygon([(0,690),(690,0),(740,0),(0,740)],fill=(255,255,255,150))
    im.paste(g,(0,0),g)
    L=Image.new('RGBA',(s,s),0);q=ImageDraw.Draw(L)
    # 口香糖（下半被刮掉）
    for cx,cy,r in [(400,330,190),(590,300,170),(520,400,190),(660,400,130),(330,420,120)]:q.ellipse([cx-r,cy-r,cx+r,cy+r],fill='#f27fa6')
    q.ellipse([350,200,500,260],fill='#ffc4d8');q.rectangle([0,480,s,s],fill=(0,0,0,0))
    # 刮刀
    q.polygon([(250,480),(774,480),(680,680),(344,680)],fill='#f7fbfb');q.polygon([(512,480),(774,480),(680,680),(512,680)],fill='#c3d2d4')
    q.rectangle([250,470,774,505],fill='#5d7376');q.rectangle([450,670,574,760],fill='#42575b');q.rounded_rectangle([412,740,612,1000],70,fill='#ff7048')
    q.rectangle([412,830,612,860],fill='#c94a26')
    for x,y,r in [(820,690,70),(170,700,46),(850,860,36)]:
        q.polygon([(x,y-r),(x+r*.2,y-r*.2),(x+r,y),(x+r*.2,y+r*.2),(x,y+r),(x-r*.2,y+r*.2),(x-r,y),(x-r*.2,y-r*.2)],fill='white')
    if pad:
        k=int(s*.72);L=L.resize((k,k),Image.LANCZOS);t=Image.new('RGBA',(s,s),0);t.paste(L,((s-k)//2,(s-k)//2));L=t
    sh=Image.new('RGBA',(s,s),(20,60,60,0));sh.putalpha(L.getchannel('A').point(lambda v:v//3).filter(ImageFilter.GaussianBlur(14)));im.paste(sh,(8,18),sh);im.paste(L,(0,0),L);return im
a=icon(False);b=icon(True)
for n,i,z in [('icon-192.png',a,192),('icon-512.png',a,512),('apple-touch-icon.png',a,180),('icon-maskable.png',b,512)]:i.resize((z,z),Image.LANCZOS).save(D+n)
