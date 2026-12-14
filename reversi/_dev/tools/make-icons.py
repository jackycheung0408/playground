# 產生圖示：python3 reversi/_dev/tools/make-icons.py
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#1f7a45');d=ImageDraw.Draw(im)
    k=.72 if pad else 1;c=s/2
    def P(x,y):return (c+(x-c)*k,c+(y-c)*k)
    for i in range(5):
        v=112+i*200;d.line([P(112,v),P(912,v)],fill='#0c3a20',width=int(16*k));d.line([P(v,112),P(v,912)],fill='#0c3a20',width=int(16*k))
    for (x,y,col) in [(412,412,'#f4f0e8'),(612,612,'#f4f0e8'),(612,412,'#111'),(412,612,'#111'),(212,412,'#111')]:
        d.ellipse([*P(x-84,y-84),*P(x+84,y+84)],fill=col)
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
