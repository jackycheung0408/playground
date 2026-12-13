# 產生圖示：python3 stirfry/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#2a1410');d=ImageDraw.Draw(im);k=.72 if pad else 1
    c=lambda v:int(s/2+(v-s/2)*k)
    for i,x in enumerate([380,512,644]):d.line([c(x),c(330),c(x+40),c(170)],fill='#c9a08c',width=int(26*k))
    d.ellipse([c(170),c(380),c(854),c(820)],fill='#222');d.ellipse([c(210),c(400),c(814),c(700)],fill='#3a3a3a')
    d.ellipse([c(300),c(450),c(480),c(600)],fill='#e8452c');d.ellipse([c(520),c(440),c(700),c(590)],fill='#4cd07d');d.ellipse([c(430),c(520),c(600),c(650)],fill='#ffc93c')
    d.rounded_rectangle([c(820),c(560),c(990),c(620)],int(25*k),fill='#5a2a1c')
    return im
a=icon(False);b=icon(True)
for n,i,z in [('icon-192.png',a,192),('icon-512.png',a,512),('apple-touch-icon.png',a,180),('icon-maskable.png',b,512)]:i.resize((z,z),Image.LANCZOS).save(D+n)
