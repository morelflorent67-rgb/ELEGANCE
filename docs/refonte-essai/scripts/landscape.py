import numpy as np, cv2
P=cv2.imread('out/fond-portrait.png').astype(np.float32)/255  # BGR
PH,PW,_=P.shape
OW,OH=2560,1600
# base field: the portrait's own empty-area colours, as a soft vertical gradient
def col(y): return cv2.GaussianBlur(P,(0,0),40)[int(y),int(PW*0.55)]
yy=np.linspace(0,1,OH)[:,None,None]
top,mid,bot=P[int(PH*0.36),int(PW*0.7)],P[int(PH*0.5),int(PW*0.5)],P[int(PH*0.97),int(PW*0.3)]
base=np.where(yy<0.5,top+(mid-top)*(yy/0.5),mid+(bot-mid)*((yy-0.5)/0.5))*np.ones((1,OW,1),np.float32)
def ramp(n,lo,hi):
    t=np.clip((np.arange(n)-lo)/(hi-lo),0,1); return t*t*(3-2*t)
def place(dst,crop,X,Y,scale,fade):
    c=cv2.resize(crop,None,fx=scale,fy=scale,interpolation=cv2.INTER_AREA if scale<1 else cv2.INTER_CUBIC)
    h,w,_=c.shape
    ax=np.ones(w,np.float32); ay=np.ones(h,np.float32)
    if 'r' in fade: ax*=1-ramp(w,w-fade['r'],w)
    if 'l' in fade: ax*=ramp(w,0,fade['l'])
    if 'b' in fade: ay*=1-ramp(h,h-fade['b'],h)
    if 't' in fade: ay*=ramp(h,0,fade['t'])
    a=(ay[:,None]*ax[None,:])[...,None]
    reg=dst[Y:Y+h,X:X+w]
    dst[Y:Y+h,X:X+w]=reg*(1-a)+c*a
sc=0.82
A=P[0:int(PH*0.52)]          # top: leaves, top sweep, left sweep
B=P[int(PH*0.40):]           # bottom: right sweep, bottom sweep, leaves
place(base,A,0,0,sc,{'r':380,'b':330})
_c=cv2.resize(B,None,fx=sc,fy=sc,interpolation=cv2.INTER_AREA); hB,wB=_c.shape[:2]
place(base,B,OW-wB,OH-hB,sc,{'l':380,'t':330})
rng=np.random.default_rng(3)
base=base+rng.normal(0,0.6/255,base.shape).astype(np.float32)
o=np.clip(base*255+0.5,0,255).astype(np.uint8)
cv2.imwrite('out/fond-paysage.png',o)
cv2.imwrite('out/paysage-preview.png',cv2.resize(o,(1280,800),interpolation=cv2.INTER_AREA))
