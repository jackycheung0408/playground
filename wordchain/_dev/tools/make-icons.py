# 產生圖示：python3 wordchain/_dev/tools/make-icons.py（用系統黑體畫兩張字卡）
from PIL import Image,ImageDraw,ImageFont
import os
D=os.path.join(os.path.dirname(__file__),'../../')
F='/System/Library/Fonts/STHeiti Medium.ttc'
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#3a1f14');d=ImageDraw.Draw(im)
    k=.72 if pad else 1;c=s/2
    def P(x,y):return (c+(x-c)*k,c+(y-c)*k)
    f=ImageFont.truetype(F,int(300*k),index=0)
    d.rounded_rectangle([*P(110,150),*P(520,560)],radius=int(50*k),fill='#f6ead2')
    d.rounded_rectangle([*P(504,464),*P(914,874)],radius=int(50*k),fill='#c8342a')
    d.text(P(315,345),'接',font=f,fill='#2a1a10',anchor='mm')
    d.text(P(709,659),'龍',font=f,fill='#ffffff',anchor='mm')
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
