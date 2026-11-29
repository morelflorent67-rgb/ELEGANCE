from PIL import Image
import numpy as np, json
im=np.array(Image.open('src/6.webp').convert('RGB')).astype(float)
H,W,_=im.shape
L=im.mean(2)
# windows (x range, y band function) per curve
curves={
 'top':   (range(260,850,5), lambda x:(110,470)),
 'left':  (range(0,280,4),   lambda x:(540,900)),
 'bottom':(range(0,700,5),   lambda x:(1250,1620)),
 'right': (range(560,850,5), lambda x:(780,1130)),
 'lowright':(range(700,850,5), lambda x:(1100,1300)),
}
out={}
for name,(xs,band) in curves.items():
    pts=[]
    for x in xs:
        a,b=band(x)
        col=L[a:b,x]
        y=int(np.argmax(col))+a
        pts.append((x,y,int(col.max()),[int(v) for v in im[y,x]]))
    out[name]=pts
    print(name,[(p[0],p[1],p[2]) for p in pts[::3]])
json.dump(out,open('work/trace.json','w'))
