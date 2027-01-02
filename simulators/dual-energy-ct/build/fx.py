from PIL import Image
import os,numpy as np
D='/root/w/ex/'
def L(n):
    f=[x for x in sorted(os.listdir(D)) if x.startswith(n+'.')][0];im=Image.open(D+f)
    if im.mode=='CMYK':im=Image.fromarray(255-np.asarray(im),'CMYK')
    return im.convert('RGB')
