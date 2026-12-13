# 產生圖示：python3 scratch/_dev/tools/make-icons.py
from PIL import Image,ImageDraw,ImageFilter
import os,random
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#2b1238');d=ImageDraw.Draw(im)
    for i in range(0,s,64):d.rectangle([i,0,i+32,s],fill='#34163f')
    L=Image.new('RGBA',(s,s),0);q=ImageDraw.Draw(L)
    # 彩券
    q.rounded_rectangle([170,150,854,900],60,fill='#ffb03a');q.rounded_rectangle([200,180,824,870],44,fill='#ffd45c')
    q.rounded_rectangle([240,230,784,330],30,fill='#ff6a3d')
    # 銀漆區（左上被刮開露出金幣色）
    q.rounded_rectangle([240,380,784,820],36,fill='#c9ced6')
    random.seed(3)
    for _ in range(500):
        x=random.randint(250,774);y=random.randint(390,810);q.point((x,y),fill='#e9ecef')
    q.ellipse([270,410,560,640],fill='#fff6d8')
    q.text((0,0),'')
    # $ 符號
    q.rectangle([395,440,425,610],fill='#e0452b');q.arc([340,455,480,535],90,360,fill='#e0452b',width=30);q.arc([340,515,480,595],270,180,fill='#e0452b',width=30)
    # 碎屑
    for x,y,r in [(600,700,14),(650,760,10),(560,780,12),(700,680,9),(620,840,11)]:q.rectangle([x-r,y-r,x+r,y+r],fill='#aeb4bd')
    # 手指（指甲）
    q.rounded_rectangle([560,560,700,960],70,fill='#ffcfa8');q.rounded_rectangle([585,580,675,680],40,fill='#ff7fa3')
    for x,y,r in [(860,190,50),(150,820,36)]:
        q.polygon([(x,y-r),(x+r*.2,y-r*.2),(x+r,y),(x+r*.2,y+r*.2),(x,y+r),(x-r*.2,y+r*.2),(x-r,y),(x-r*.2,y-r*.2)],fill='white')
    if pad:
        k=int(s*.72);L=L.resize((k,k),Image.LANCZOS);t=Image.new('RGBA',(s,s),0);t.paste(L,((s-k)//2,(s-k)//2));L=t
    sh=Image.new('RGBA',(s,s),(0,0,0,0));sh.putalpha(L.getchannel('A').point(lambda v:v//3).filter(ImageFilter.GaussianBlur(14)));im.paste(sh,(8,18),sh);im.paste(L,(0,0),L);return im
a=icon(False);b=icon(True)
for n,i,z in [('icon-192.png',a,192),('icon-512.png',a,512),('apple-touch-icon.png',a,180),('icon-maskable.png',b,512)]:i.resize((z,z),Image.LANCZOS).save(D+n)
