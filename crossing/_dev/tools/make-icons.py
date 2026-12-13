# 產生圖示：python3 crossing/_dev/tools/make-icons.py
from PIL import Image,ImageDraw,ImageFilter
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#1d2a24');d=ImageDraw.Draw(im)
    for i in range(80,s,150):d.rectangle([0,i,s,i+70],fill='#26362e')
    L=Image.new('RGBA',(s,s),0);q=ImageDraw.Draw(L)
    q.rounded_rectangle([262,110,762,914],70,fill='#111');q.rounded_rectangle([292,140,732,884],50,fill='#1b1b1b')
    q.rounded_rectangle([322,170,702,500],40,fill='#2a1010')
    g='#3ee07a'
    q.ellipse([472,540,552,620],fill=g)
    q.line([512,630,512,740],fill=g,width=46);q.line([512,740,440,840],fill=g,width=42);q.line([512,740,590,830],fill=g,width=42)
    q.line([512,650,430,720],fill=g,width=36);q.line([512,650,600,700],fill=g,width=36)
    for i,y in enumerate([215,290,365,440]):q.rectangle([360,y-18,664,y+18],fill='#ff4b4b' if False else '#3a1a1a')
    q.text((0,0),'')
    if pad:
        k=int(s*.72);L=L.resize((k,k),Image.LANCZOS);t=Image.new('RGBA',(s,s),0);t.paste(L,((s-k)//2,(s-k)//2));L=t
    sh=Image.new('RGBA',(s,s),(0,0,0,0));sh.putalpha(L.getchannel('A').point(lambda v:v//3).filter(ImageFilter.GaussianBlur(14)));im.paste(sh,(8,18),sh);im.paste(L,(0,0),L);return im
a=icon(False);b=icon(True)
for n,i,z in [('icon-192.png',a,192),('icon-512.png',a,512),('apple-touch-icon.png',a,180),('icon-maskable.png',b,512)]:i.resize((z,z),Image.LANCZOS).save(D+n)
