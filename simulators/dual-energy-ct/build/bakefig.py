import sys;sys.path.insert(0,'/root/w')
from crop import C,get,stack,fig3
from fx import L
from PIL import Image,ImageDraw
import os
O=sys.argv[1];os.makedirs(O,exist_ok=True)
A={k:get(k) for k in C if k not in('iv-early','clot-dsa','liu1-fuiod','liu2-fuiod','kev-mix')}
A['kev-mix']=get('kev-mix')
for k in('grk2-mix','grk2-vnc','grk2-iod','grk3-mix','grk3-vnc','grk3-iod'):A[k]=A[k].crop((0,0,A[k].width-9,A[k].height))
A['grk2-vnc']=A['grk2-vnc'].crop((0,0,A['grk2-vnc'].width,A['grk2-vnc'].height))
A['cie-iod']=stack(range(1,7)).crop((8,6,632,628));A['cie-fu']=stack(range(7,10)).crop((8,6,632,628))
m=fig3()
for k,b in dict(mix=(8,6,248,245),vnc=(250,6,488,245),iod=(491,6,728,245),fu=(8,248,248,485),fuvnc=(250,248,488,485),fuiod=(491,248,728,485)).items():A['del-'+k]=m.crop(b)
m=L('PMC4964665-011');print(m.size);A['clip-e50']=m.crop((0,0,374,378));A['clip-e130']=m.crop((1138,384,1512,761))
s=0
for k,i in A.items():
    if max(i.size)>720:i.thumbnail((720,720),1)
    i.save(f'{O}/{k}.webp',quality=86,method=6);s+=os.path.getsize(f'{O}/{k}.webp')
print(len(A),s//1024,'KB')
T=Image.new('RGB',(1600,460))
for j,k in enumerate(['del-mix','del-vnc','del-iod','del-fuvnc','clip-e50','clip-e130','cie-iod','cie-fu','grk2-mix','grk3-iod']):i=A[k].copy();i.thumbnail((310,225));T.paste(i,(j%5*320,j//5*230))
T.save('/root/w/c2.png')
