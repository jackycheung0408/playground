# 產生圖示：python3 scooter/_dev/tools/make-icons.py
from PIL import Image, ImageDraw
import os
out=os.path.join(os.path.dirname(__file__),"..","..")
def make(sc):
    N=1024;im=Image.new("RGB",(N,N),"#f7a072");d=ImageDraw.Draw(im)
    d.polygon([(380,0),(644,0),(1100,N),(-76,N)],fill="#6a6474")
    for y,h,w in((40,90,8),(230,150,14),(520,220,22),(860,200,32)):d.rectangle((512-w,y,512+w,y+h),fill="#ffc93c")
    k=780*sc;X=lambda v:512+v*k;Y=lambda v:512+(v+.57)*k
    R=lambda x,y,w,h,r,f:d.rounded_rectangle((X(x),Y(y),X(x+w),Y(y+h)),r*k,fill=f)
    d.ellipse((X(-.25),Y(-.08),X(.25),Y(.06)),fill="#4b4658")
    R(-.055,-.24,.11,.25,.04,"#211a30");R(-.18,-.44,.36,.28,.09,"#ef6a4c");R(-.1,-.36,.2,.06,.03,"#b3211c");R(-.07,-.27,.14,.08,.01,"#fff")
    R(-.3,-.6,.6,.035,.01,"#2b2340")
    for s in(-1,1):
        d.line((X(s*.27),Y(-.58),X(s*.27),Y(-.74)),fill="#2b2340",width=int(.03*k));d.ellipse((X(s*.27-.07),Y(-.8),X(s*.27+.07),Y(-.7)),fill="#dfe7ea")
        d.line((X(s*.14),Y(-.7),X(s*.25),Y(-.59)),fill="#f0b018",width=int(.09*k))
    R(-.17,-.78,.34,.4,.11,"#ffc93c")
    d.ellipse((X(-.2),Y(-1.14),X(.2),Y(-.74)),fill="#7cc35a")
    for a in(.06,.13):d.arc((X(-a),Y(-1.14),X(a),Y(-.74)),0,360,fill="#245c35",width=int(.035*k))
    return im
for n,s,f in((192,.82,"icon-192"),(512,.82,"icon-512"),(512,.62,"icon-maskable"),(180,.82,"apple-touch-icon")):make(s).resize((n,n),Image.LANCZOS).save(os.path.join(out,f+".png"))
