import cv2, numpy as np
im=cv2.imread('src/1.webp').astype(np.float32)/255
# erase the original bars (and their coloured fringe) before anything else
iv=((im>0.55).all(2)).astype(np.uint8)
iv[:380]=0; iv[800:]=0; iv[:,:400]=0; iv[:,850:]=0
bars_hole=cv2.dilate(iv,np.ones((13,13),np.uint8))
im=cv2.inpaint((im*255).astype(np.uint8),bars_hole,15,cv2.INPAINT_TELEA).astype(np.float32)/255
IVORY=np.array([0.957,0.973,0.980],np.float32)  # BGR of the original bars' ivory
# inner square, trimmed inside the glass border
x0,y0,x1,y1=147+12,131+12,1104-12,1092-12
c=im[y0:y1,x0:x1]
h,w,_=c.shape
L=c.mean(2)
# corners: black outside the rounded square + the light rim along it
out=(L<0.03).astype(np.uint8)
out[200:h-200,:]=0; out[:,200:w-200]=0   # only in the 4 corners
hole=cv2.dilate(out,np.ones((41,41),np.uint8))
hole[220:h-220,:]=0; hole[:,220:w-220]=0
fill=cv2.inpaint((c*255).astype(np.uint8),hole,40,cv2.INPAINT_TELEA).astype(np.float32)/255
fill=cv2.GaussianBlur(fill,(0,0),4)
a=cv2.GaussianBlur(hole.astype(np.float32),(0,0),4)[...,None]
c=c*(1-a)+fill*a
N=1024
s=N/w
c=cv2.resize(c,(N,int(round(h*s))),interpolation=cv2.INTER_LANCZOS4)[:N]
c=cv2.resize(c,(N,N),interpolation=cv2.INTER_CUBIC)
# bars redrawn crisp: same place and size as the original (x 432-820, rows 403-478 / 550-625 / 701-776)
ivory=IVORY
o=c.copy()
layer=np.zeros((N*4,N*4),np.uint8)
for (ya,yb) in [(403,479),(552,628),(701,777)]:
    X0=(432-x0)*s; X1=(821-x0)*s; Y0=(ya-y0)*s; Y1=(yb-y0)*s
    r=3*s
    pts=lambda v:int(round(v*4))
    cv2.rectangle(layer,(pts(X0+r),pts(Y0)),(pts(X1-r),pts(Y1)),255,-1)
    cv2.rectangle(layer,(pts(X0),pts(Y0+r)),(pts(X1),pts(Y1-r)),255,-1)
    for (cx,cy) in [(X0+r,Y0+r),(X1-r,Y0+r),(X0+r,Y1-r),(X1-r,Y1-r)]:
        cv2.circle(layer,(pts(cx),pts(cy)),pts(r),255,-1)
m=cv2.resize(layer,(N,N),interpolation=cv2.INTER_AREA).astype(np.float32)[...,None]/255
# soft shadow under the bars, as in the original
sh=cv2.GaussianBlur(m,(0,0),10)
if sh.ndim==2: sh=sh[...,None]
o=o*(1-0.35*sh)
o=o*(1-m)+ivory*m
cv2.imwrite('out/icon.png',np.clip(o*255+0.5,0,255).astype(np.uint8))
# preview with the iOS rounded mask, next to the original
pv=(o*255).astype(np.uint8)
mask=np.zeros((N,N),np.uint8); R=int(N*0.2237)
cv2.rectangle(mask,(R,0),(N-R,N),255,-1); cv2.rectangle(mask,(0,R),(N,N-R),255,-1)
for (cx,cy) in [(R,R),(N-R,R),(R,N-R),(N-R,N-R)]: cv2.circle(mask,(cx,cy),R,255,-1,cv2.LINE_AA)
pv=(pv*(mask[...,None]/255)).astype(np.uint8)
org=cv2.resize(im[131:1092,147:1104],(N,N))
org=(org*255).astype(np.uint8)
both=np.hstack([org,np.zeros((N,30,3),np.uint8),pv,np.zeros((N,30,3),np.uint8),(o*255).astype(np.uint8)])
cv2.imwrite('out/icon-compare.png',cv2.resize(both,None,fx=0.5,fy=0.5))
