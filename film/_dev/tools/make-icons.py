# 產生圖示：python3 film/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#262a5c');d=ImageDraw.Draw(im)
    for i in range(0,s,128):d.line([(i,0),(i,s)],fill='#363b72',width=6);d.line([(0,i),(s,i)],fill='#363b72',width=6)
    L=Image.new('RGBA',(s,s),0);q=ImageDraw.Draw(L)
    q.rounded_rectangle([262,60,762,964],90,fill='#ff8fa8');q.rounded_rectangle([296,96,728,928],62,fill='#141730');q.ellipse([490,122,534,166],fill='#05060f')
    def bub(x,y,r):
        q.ellipse([x-r,y-r,x+r,y+r],fill='#8fa8e8',outline='#e6f0ff',width=12);q.ellipse([x-r*.55,y-r*.6,x-r*.1,y-r*.2],fill='white')
    bub(430,790,64);bub(570,740,84);bub(650,850,44);bub(380,690,36)
    M=Image.new('RGBA',(s,s),0);e=ImageDraw.Draw(M)
    e.rounded_rectangle([300,330,724,560],50,fill='#c8f04a');e.rectangle([300,520,724,570],fill='#c8f04a');e.rectangle([300,548,724,580],fill='white');e.rounded_rectangle([420,400,604,440],20,fill='#86a81c')
    L.alpha_composite(M.rotate(12,center=(512,470),resample=Image.BICUBIC))
    if pad:
        k=int(s*.74);L=L.resize((k,k),Image.LANCZOS);t=Image.new('RGBA',(s,s),0);t.paste(L,((s-k)//2,(s-k)//2));L=t
    im.paste(L,(0,0),L);return im
a=icon(False);b=icon(True)
for n,i,z in [('icon-192.png',a,192),('icon-512.png',a,512),('apple-touch-icon.png',a,180),('icon-maskable.png',b,512)]:i.resize((z,z),Image.LANCZOS).save(D+n)
