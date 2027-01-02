import numpy as np
from scipy import ndimage as nd
from PIL import Image,ImageDraw
D=np.load('vol.npz');o=D['org'];sp=.75
t1=D['t1'];bm=D['bm']>.5
be=nd.binary_erosion(bm,iterations=6);h,e=np.histogram(t1[be],200);
wm=e[np.argmax(np.where(e[:-1]>np.percentile(t1[be],45),h,0))];V=np.clip(t1/wm*200,0,255);print('wm',wm)
s=nd.gaussian_filter(V,.8)
hh,_=np.histogram(V[be],bins=range(0,256,10));print(hh)
c=(s>95)&(s<232)&nd.binary_dilation(bm,iterations=1)&(D['mg']>np.median(D['mg'][be])*.45)
c=nd.binary_opening(c,iterations=2);l,k=nd.label(c);c=l==np.bincount(l[l>0]).argmax()
c=nd.binary_dilation(c,iterations=2)&(s>88)&(s<235)
np.savez('seg0.npz',V=V.astype('uint8'),c=c)
def ax(mm):
    i=int((mm-o[2])/sp);a=V[:,:,i].T[::-1,::-1].astype('uint8');m=c[:,:,i].T[::-1,::-1];r=np.stack([a]*3,-1);ed=m^nd.binary_erosion(m);r[ed]=[255,60,60];im=Image.fromarray(r).resize((464,548));return im
def grid(im,axu,axv):
    d=ImageDraw.Draw(im)
    for mm in range(-80,81,20):
        x=im.width-(mm-o[axu]+.4)/sp*2;y=im.height-(mm-o[axv]+.4)/sp*2;d.line([x,0,x,im.height],fill=(0,120,160) if mm else (255,255,0));d.line([0,y,im.width,y],fill=(0,120,160) if mm else (255,255,0))
    return np.asarray(im)
W=[ax(m) for m in(-40,-20,-8,4,12,22,45,65)]
Image.fromarray(np.vstack([np.hstack([np.asarray(w) for w in W[:4]]),np.hstack([np.asarray(w) for w in W[4:]])])).save('s1.jpg')
a=V[int((1-o[0])/sp)].T[::-1,::-1].astype('uint8');S=grid(Image.fromarray(np.stack([a]*3,-1)).resize((548,440)),1,2)
A=[grid(ax(m).resize((464,548)),0,1) for m in(4,14)]
h=548;Image.fromarray(np.hstack([np.pad(S,((0,h-440),(0,0),(0,0)))]+A)).save('s2.jpg')
