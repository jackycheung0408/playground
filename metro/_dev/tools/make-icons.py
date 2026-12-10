# 產生圖示：python3 metro/_dev/tools/make-icons.py
from PIL import Image, ImageDraw
import os
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
def art(full,rnd):
    N=1024;im=Image.new('RGBA',(N,N),(0,0,0,0));d=ImageDraw.Draw(im)
    if rnd:d.rounded_rectangle((0,0,N-1,N-1),220,fill='#23405a')
    else:d.rectangle((0,0,N,N),fill='#23405a')
    L=Image.new('RGBA',(N,N),(0,0,0,0));d=ImageDraw.Draw(L);ink='#1d3347'
    d.rounded_rectangle((130,130,894,894),110,fill='#ff7a3d');d.rounded_rectangle((190,220,834,834),50,fill='#f4ead6')
    for x,y,r,c in[(350,370,140,'#3f8fd0'),(665,365,150,'#f0a82c'),(345,675,150,'#2f9e78'),(670,680,145,'#e4574f'),(512,525,165,'#b98ad6')]:
        d.ellipse((x-r,y-r,x+r,y+r),fill=c,outline=ink,width=14);h=r*.72
        d.ellipse((x-h,y-h,x+h,y+h),fill='#f6cfa5');e=h*.4
        for s in(-1,1):
            d.line([(x+s*(e+22),y-32),(x+s*(e-18),y-8),(x+s*(e+22),y+16)],fill=ink,width=15,joint='curve')
        d.ellipse((x-18,y+28,x+18,y+66),fill='#8d2b2b')
    for x0,x1 in((100,212),(812,924)):d.rounded_rectangle((x0,180,x1,844),30,fill='#fff6e6',outline=ink,width=12);d.rounded_rectangle((x0+28,280,x1-28,540),20,fill='#9fd0e6')
    k=int(N*full);L=L.resize((k,k),Image.LANCZOS);im.paste(L,((N-k)//2,(N-k)//2),L);return im
for n,s,f,r in[('icon-192.png',192,.98,1),('icon-512.png',512,.98,1),('icon-maskable.png',512,.78,0),('apple-touch-icon.png',180,.95,0)]:
    i=art(f,r).resize((s,s),Image.LANCZOS);(i if r else i.convert('RGB')).save(os.path.join(D,n),optimize=True)
