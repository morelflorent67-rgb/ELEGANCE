from PIL import Image
import numpy as np
im=np.array(Image.open('src/6.webp').convert('RGB')).astype(float)
H,W,_=im.shape
L=im.mean(2)
# per column, find local maxima of luminance (bright edges) outside leaf boxes
def leaf(x,y):
    return (x<480 and y<440) or (x>310 and y>1270 and y<1730)
for x in range(0,W,50):
    col=L[:,x]
    pts=[]
    for y in range(2,H-2):
        if leaf(x,y): continue
        if col[y]>45 and col[y]==col[max(0,y-15):y+16].max():
            pts.append((y,int(col[y]),tuple(int(v) for v in im[y,x])))
    print(x,pts)
