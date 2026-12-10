# 產生圖示：python3 wash/_dev/tools/make-icons.py（需要 Pillow）
from PIL import Image,ImageDraw
import os,math,random
out=os.path.join(os.path.dirname(__file__),'../..');random.seed(3)
m=Image.new('RGB',(32,32),'#f4ead2');d=ImageDraw.Draw(m)
for cx in(5,16,27):
  for cy in(5,16,27):
    for a,b in((3,0),(-3,0),(0,3),(0,-3)):d.ellipse((cx+a-2,cy+b-2,cx+a+2,cy+b+2),fill='#d8566a')
    d.ellipse((cx-1,cy-1,cx+1,cy+1),fill='#ffd02e')
im=Image.new('RGB',(1024,1024),'#cfc8b8');d=ImageDraw.Draw(im)
for y in range(32):
  for x in range(32):
    p=m.getpixel((x,y));j=.94+random.random()*.12;d.rectangle((x*32+2,y*32+2,x*32+29,y*32+29),fill=tuple(min(255,int(v*j))for v in p))
# 泥：對角線以外
mud=Image.new('RGB',im.size,'#7a6248');md=ImageDraw.Draw(mud)
for _ in range(500):
  x,y,r=random.random()*1024,random.random()*1024,random.random()*30;md.ellipse((x-r,y-r,x+r,y+r),fill=random.choice(['#6d563e','#846a4e']))
k=Image.new('L',im.size,255);kd=ImageDraw.Draw(k)
for i in range(120):
  q=i/119;x=-80+q*700;y=620-q*330+math.sin(q*6)*50;r=195+random.random()*25;kd.ellipse((x-r,y-r,x+r,y+r),fill=0)
im.paste(mud,(0,0),k);d=ImageDraw.Draw(im,'RGBA')
d.polygon([(800,800),(840,760),(720,180),(440,400)],fill=(225,244,255,170))
for _ in range(60):
  x,y,r=580+random.gauss(0,110),300+random.gauss(0,90),5+random.random()*14;d.ellipse((x-r,y-r,x+r,y+r),fill=(255,255,255,235))
d.line([(800,760),(900,910)],fill='#2a3038',width=50);d.line([(850,836),(960,1000)],fill='#ffd02e',width=120)
for n,s in(('icon-512',512),('icon-192',192),('apple-touch-icon',180),('icon-maskable',512)):im.resize((s,s),Image.LANCZOS).save(f'{out}/{n}.png')
