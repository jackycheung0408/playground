# python3 unbox/_dev/tools/make-icons.py：產生圖示
from PIL import Image, ImageDraw
from pathlib import Path
out=Path(__file__).resolve().parents[2]
def icon(size,scale,name):
    S=1024; im=Image.new('RGB',(S,S),'#17564f'); d=ImageDraw.Draw(im)
    for k in range(0,S,64): d.line((k,0,k,S),fill='#23655d',width=3); d.line((0,k,S,k),fill='#23655d',width=3)
    h=lambda v:int(512+(v-512)*scale)
    def rr(a,b,c,e,r,f): d.rounded_rectangle((h(a),h(b),h(c),h(e)),int(r*scale),fill=f)
    rr(196,206,868,878,40,'#0f3f3a'); rr(176,170,848,842,36,'#9a6e3f'); rr(186,180,508,832,24,'#d6a76f'); rr(516,180,838,832,24,'#cf9e64')
    rr(446,170,578,842,0,'#e8533f'); rr(508,170,516,842,0,'#9c2c1d'); rr(600,610,790,770,14,'#fff8e9')
    for i,w in enumerate([10,22,8,16,10]): rr(624+i*32,690,624+i*32+w,745,0,'#3a2a26')
    for x,y,r in [(300,330,100),(250,560,72),(720,320,78)]:
        d.ellipse((h(x-r),h(y-r),h(x+r),h(y+r)),fill='#cdeef8',outline='#ffffff',width=int(10*scale)); d.arc((h(x-r*.6),h(y-r*.6),h(x+r*.6),h(y+r*.6)),190,260,fill='#ffffff',width=int(20*scale))
    im.resize((size,size),Image.LANCZOS).save(out/name)
icon(192,1.15,'icon-192.png'); icon(512,1.15,'icon-512.png'); icon(180,1.1,'apple-touch-icon.png'); icon(512,.85,'icon-maskable.png')
