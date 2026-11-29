from PIL import Image
import numpy as np
im=np.array(Image.open('src/6.webp').convert('RGB')).astype(int)
print(im.shape)
for (x,y) in [(400,900),(425,1000),(300,1200),(600,600),(100,1600),(800,1800),(425,30),(700,400),(200,1000),(600,1100),(425,1500),(50,50),(820,1000)]:
    print((x,y),im[y,x])
