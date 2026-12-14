# 產生圖示：python3 dungeonlord/_dev/tools/make-icons.py（城牆＋魔王角）
from PIL import Image,ImageDraw
import os
D=os.path.join(os.path.dirname(__file__),'../../')
def icon(pad):
    s=1024;im=Image.new('RGB',(s,s),'#16121c');d=ImageDraw.Draw(im)
    m=230 if pad else 120
    # 城牆
    top=s*0.48;d.rectangle([m,top,s-m,s-m],fill='#3b3049')
    w=(s-2*m)/5
    for k in range(0,5,2):d.rectangle([m+k*w,top-w*0.8,m+(k+1)*w,top],fill='#3b3049')
    # 門
    cx=s/2;d.rectangle([cx-w*0.7,s-m-w*1.8,cx+w*0.7,s-m],fill='#16121c');d.ellipse([cx-w*0.7,s-m-w*2.5,cx+w*0.7,s-m-w*1.1],fill='#16121c')
    # 魔王角與眼
    hr=w*1.0;hy=top-w*1.45
    d.ellipse([cx-hr,hy-hr*0.8,cx+hr,hy+hr*0.8],fill='#e8503a')
    d.polygon([(cx-hr*0.9,hy-hr*0.3),(cx-hr*1.5,hy-hr*1.6),(cx-hr*0.3,hy-hr*0.7)],fill='#e8503a')
    d.polygon([(cx+hr*0.9,hy-hr*0.3),(cx+hr*1.5,hy-hr*1.6),(cx+hr*0.3,hy-hr*0.7)],fill='#e8503a')
    for sx in (-1,1):d.ellipse([cx+sx*hr*0.4-hr*0.16,hy-hr*0.2,cx+sx*hr*0.4+hr*0.16,hy+hr*0.12],fill='#f2c14e')
    return im
a=icon(False);b=icon(True)
a.resize((512,512)).save(D+'icon-512.png');a.resize((192,192)).save(D+'icon-192.png');a.resize((180,180)).save(D+'apple-touch-icon.png');b.resize((512,512)).save(D+'icon-maskable.png')
