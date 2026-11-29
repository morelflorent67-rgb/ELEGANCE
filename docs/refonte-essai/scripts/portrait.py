import numpy as np, cv2
from scipy.interpolate import splprep, splev
src=cv2.imread('src/6.webp',cv2.IMREAD_COLOR)[:, :, ::-1].astype(np.float32)/255  # RGB
H,W,_=src.shape
OW=1290; s=OW/W; OH=int(round(H*s))
# 1. Leaf mask at source scale: brighter / greener than the smooth field, only in leaf zones
L=src.mean(2)
field=cv2.GaussianBlur(src,(0,0),25)
diff=np.abs(src-field).sum(2)
zone=np.zeros((H,W),np.float32)
cv2.rectangle(zone,(0,0),(480,445),1,-1)
cv2.rectangle(zone,(310,1265),(849,1740),1,-1)
leaf=((diff>0.10)&(zone>0)).astype(np.uint8)
leaf=cv2.morphologyEx(leaf,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
leaf=cv2.dilate(leaf,np.ones((5,5),np.uint8)).astype(np.float32)
# 2. Smooth field (kills compression blocks), edge-aware so leaf silhouettes stay put
up_d=cv2.resize(src,(OW,OH),interpolation=cv2.INTER_LANCZOS4)
up_s=cv2.bilateralFilter(up_d,11,0.035,5)
b2=cv2.GaussianBlur(up_s,(0,0),2.0)
up_s=np.clip(up_s+0.6*(up_s-b2),0,1)  # keeps the sheet edges crisp
# sharpen detail layer (leaves)
bl=cv2.GaussianBlur(up_d,(0,0),1.4)
up_d=np.clip(up_d+0.8*(up_d-bl),0,1)
m=cv2.resize(leaf,(OW,OH),interpolation=cv2.INTER_LINEAR)
m=cv2.GaussianBlur(m,(0,0),2.5)[...,None]
out=up_s*(1-m)+up_d*m
# 3. Crisp light lines redrawn over the smoothed glows
curves={
 'top':[(270,440),(330,395),(400,352),(440,325),(500,284),(560,249),(620,219),(680,196),(740,178),(800,164),(850,157)],
 'left':[(0,875),(12,830),(24,798),(48,749),(72,710),(96,666),(120,644),(156,618),(204,587),(252,561),(285,540)],
 'bottom':[(0,1602),(30,1573),(60,1547),(90,1527),(120,1509),(150,1493),(180,1480),(210,1467),(240,1456),(270,1445),(300,1434),(360,1417),(420,1398),(470,1383)],
 'lowright':[(760,1251),(790,1206),(820,1155),(850,1105)],
 'right':[(605,1070),(650,1010),(695,948),(740,895),(785,853),(830,821),(850,810)],
}
lines=np.zeros((OH,OW,3),np.float32)
for name,pts in curves.items():
    p=np.array(pts,float).T
    tck,_=splprep(p,s=len(pts)*2,k=3)
    u=np.linspace(0,1,1500)
    xs,ys=splev(u,tck)
    # brightness of the original along the curve drives the line intensity and its colour
    xi=np.clip(np.round(xs).astype(int),0,W-1); yi=np.clip(np.round(ys).astype(int),0,H-1)
    loc=cv2.GaussianBlur(src,(0,0),2)[yi,xi]
    lum=loc.mean(1)
    a=np.clip((lum-0.12)/0.55,0,1)**1.3
    if name=='right': a*=0.35
    col=np.array([1.0,0.80,0.42])  # warm gold core
    layer=np.zeros((OH,OW),np.float32)
    P=np.stack([xs*s,ys*s],1)
    for i in range(len(P)-1):
        if a[i]<0.02: continue
        cv2.line(layer,tuple(np.round(P[i]*16).astype(int)),tuple(np.round(P[i+1]*16).astype(int)),float(a[i]),thickness=2,lineType=cv2.LINE_AA,shift=4)
    core=cv2.GaussianBlur(layer,(0,0),0.6)
    halo=cv2.GaussianBlur(layer,(0,0),3.0)*0.6
    lines+=core[...,None]*col*0.9+halo[...,None]*np.array([1.0,0.72,0.30])*0.5
out=1-(1-out)*(1-np.clip(lines,0,1)*(1-m))  # screen blend, never over leaves
# leaves stay on top of the redrawn lines where they overlap
out=out*(1-m)+np.maximum(out,up_d)*m*0+up_d*m if False else out
# 4. Fine grain against banding
rng=np.random.default_rng(7)
out=out+rng.normal(0,0.6/255,out.shape).astype(np.float32)
o=np.clip(out*255+0.5,0,255).astype(np.uint8)[:,:,::-1]
cv2.imwrite('out/fond-portrait.png',o)
cv2.imwrite('out/leafmask.png',(m[...,0]*255).astype(np.uint8))
print(OW,OH)
