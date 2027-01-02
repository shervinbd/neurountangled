"""Cuts single panels out of the published figures. name: (image, box). Kept with the reader as a record of where each panel comes from."""
import sys;sys.path.insert(0,'/root/w')
from fx import L,D
from PIL import Image,ImageDraw
import os,numpy as np
def strips(a):ims=[L(f'PMC12523876-{i:03d}') for i in a];T=Image.new('RGB',(1277,sum(i.height for i in ims)));y=0
def stack(a):
    ims=[L(f'PMC12523876-{i:03d}') for i in a];T=Image.new('RGB',(1277,sum(i.height for i in ims)));y=0
    for i in ims:T.paste(i,(0,y));y+=i.height
    return T
def fig3():return Image.open('/root/w/m3.png').convert('RGB')
C={}
def rows(pre,im,**b):
    for k,v in b.items():C[f'{pre}-{k}']=(im,v)
G='PMC10014653-00';rows('grk2',G+'1',mix=(0,0,347,426),vnc=(350,0,688,426),iod=(691,0,1029,426),fu=(1032,0,1370,426));rows('grk3',G+'2',mix=(0,0,343,465),vnc=(347,0,685,465),iod=(688,0,1026,465),fu=(1030,0,1370,465))
G='PMC7575741-00';rows('liu1',G+'1',mix=(3,3,492,541),iod=(494,3,951,541),vnc=(954,3,1419,541),fu=(3,545,492,1087),fuiod=(494,545,951,1087),fuvnc=(954,545,1419,1087));rows('liu2',G+'2',mix=(3,2,288,338),iod=(291,2,590,338),vnc=(594,2,886,338),fuvnc=(594,352,886,706),fuiod=(291,352,590,706),fu=(910,2,1419,706))
G='PMC7693760-0';rows('zao3',G+'20',mix=(0,0,556,590),iod=(560,0,1158,565),vnc=(0,596,556,1193),fu=(560,596,1158,1193));rows('zao4',G+'19',mix=(0,0,560,620),iod=(650,0,1198,620),vnc=(0,640,560,1281),fu=(650,640,1198,1281))
G='PMC10666817-00'
for n in(1,2,3):rows(f'cal{n}',G+str(n),mix=(0,0,330,408),vnca=(412,0,740,408),cal=(0,410,330,816),fu=(412,410,740,816) if n<3 else (412,820,740,1228))
rows('cie','PMC12523876-000',mix=(20,20,635,631),vnc=(20,645,635,1258))
G='PMC4964665-00';rows('sed',G+'5',mix=(0,0,505,566),vnc=(522,0,1012,566),iod=(1026,0,1512,566));rows('met',G+'6',mix=(0,0,500,606),cta=(510,0,1005,606),iod=(1018,0,1512,606),fu=(1018,622,1512,1229))
rows('sul','PMC8248007-005',mix=(0,0,327,362),iod=(333,0,684,362),vnc=(168,372,487,732));rows('sul','PMC8248007-004',fu=(0,0,635,732))
rows('svi','PMC12778491-000',mix=(161,691,681,1293),vnc=(707,691,1210,1293),iod=(1235,691,1738,1293))
rows('iv','PMC7249255-002',mix=(730,0,1310,790),vnc=(0,797,585,1580),iod=(735,797,1310,1580),early=(0,0,725,790))
rows('erb','PMC8128835-001',mix=(4,714,600,1412),vnc=(603,714,1192,1412),iod=(1197,714,1775,1412))
rows('kev','PMC12778491-001',mix=(0,58,482,609),kev=(503,58,965,609),dwi=(987,58,1450,609))
rows('ede','PMC12384788-006',mix=(16,8,350,395),vnc=(363,8,718,395),iod=(727,8,1093,395),edema=(366,395,718,785))
rows('clot','PMC8128835-004',dsa=(0,0,556,804),mix=(560,0,1154,804),vnc=(1159,0,1775,804))
def get(k):
    im,b=C[k];return L(im).crop(b)
if __name__=='__main__':
    ks=list(C);T=Image.new('RGB',(8*220,((len(ks)+9)//8)*235))
    x=0
    A={'cie-iod':stack(range(1,7)).crop((0,0,640,640)),'cie-fu':stack(range(7,10)).crop((0,0,640,639))}
    for i,k in enumerate(ks+list(A)):
        m=A[k] if k in A else get(k);m.thumbnail((216,216));T.paste(m,(i%8*220,i//8*235+14));ImageDraw.Draw(T).text((i%8*220+2,i//8*235),k,fill=(255,200,0))
    T.save('/root/w/crops.png');print(len(ks))
