# 產生圖示：python3 wordblock/_dev/tools/make-icons.py（系統黑體畫 2×2 字卡：拼字／方塊）
from PIL import Image,ImageDraw,ImageFont
import os
D=os.path.join(os.path.dirname(__file__),'../../')
F='/System/Library/Fonts/STHeiti Medium.ttc'
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#14303a');d=ImageDraw.Draw(im)
    k=.7 if pad else .92;c=s/2
    def P(x,y):return (c+(x-c)*k,c+(y-c)*k)
    f=ImageFont.truetype(F,int(250*k),index=0)
    for (x,y,ch,col,ink) in [(100,100,'拼','#f4ecd8','#23180e'),(524,100,'字','#f4ecd8','#23180e'),(100,524,'方','#ffd36a','#5a3500'),(524,524,'塊','#ffd36a','#5a3500')]:
        d.rounded_rectangle([*P(x,y+30),*P(x+400,y+430)],radius=int(70*k),fill='#0a1a20')
        d.rounded_rectangle([*P(x,y),*P(x+400,y+400)],radius=int(70*k),fill=col)
        d.text(P(x+200,y+205),ch,font=f,fill=ink,anchor='mm')
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
