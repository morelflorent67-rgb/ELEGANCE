import cv2, numpy as np, sys
a=cv2.imread('src/6.webp'); b=cv2.imread(sys.argv[1])
s=b.shape[1]/a.shape[1]
au=cv2.resize(a,(b.shape[1],b.shape[0]),interpolation=cv2.INTER_LANCZOS4)
rows=[]
for (x,y,w,h) in [(380,150,300,200),(0,560,280,330),(0,1380,520,260),(560,1280,290,300)]:
    X,Y,Wc,Hc=[int(v*s) for v in (x,y,w,h)]
    ca=au[Y:Y+Hc,X:X+Wc]; cb=b[Y:Y+Hc,X:X+Wc]
    sc=600/Wc
    ca=cv2.resize(ca,None,fx=sc,fy=sc); cb=cv2.resize(cb,None,fx=sc,fy=sc)
    rows.append(np.hstack([ca,np.zeros((ca.shape[0],10,3),np.uint8),cb]))
cv2.imwrite(sys.argv[2],np.vstack([np.vstack([r,np.zeros((10,r.shape[1],3),np.uint8)]) for r in rows]))
