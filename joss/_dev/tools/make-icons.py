# 產生圖示：python3 joss/_dev/tools/make-icons.py（需要 Pillow）
from PIL import Image, ImageDraw
import os
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
def make(n,name,k=1):
    N=1024;im=Image.new('RGB',(N,N),'#3a1c14');d=ImageDraw.Draw(im)
    P=lambda x,y:(512+(x-512)*k,512+(y-512)*k)
    R=lambda a,b,c,e,col:d.rectangle((*P(a,b),*P(c,e)),fill=col)
    R(250,520,774,860,'#7a2a1a');d.polygon([P(290,520),P(380,330),P(644,330),P(734,520)],fill='#8c3320')
    d.ellipse((*P(380,600),*P(644,800)),fill='#1a0805')
    for r,c in[(150,'#e0442a'),(105,'#ffb030'),(55,'#fff3b0')]:d.ellipse((*P(512-r,720-r*1.2),*P(512+r,760)),fill=c)
    d.polygon([P(600,140),P(800,190),P(740,380),P(540,330)],fill='#f2c14e')
    d.polygon([P(640,215),P(730,238),P(705,315),P(615,292)],fill='#c0392b')
    im.resize((n,n),Image.LANCZOS).save(os.path.join(out,name))
make(192,'icon-192.png');make(512,'icon-512.png');make(180,'apple-touch-icon.png');make(512,'icon-maskable.png',.78)
