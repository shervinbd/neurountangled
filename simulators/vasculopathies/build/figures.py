"""Crops the published figures used in the page. Usage: python3 figures.py <folder of downloaded figures> <output folder>
Fractions are left, top, right, bottom of each original figure."""
import sys,glob
from PIL import Image
src,out=sys.argv[1:3]
F=dict(
 rcvs_sah=('PMC13142216','g004',(0,0,.328,.505)),
 rcvs_dsa=('PMC13142216','g007',(0,0,.665,.535)),
 rcvs_rev=('PMC13142216','g007',(0,.545,1,1)),
 pacns_mra=('PMC12575130','g004',(0,0,1,1)),
 pacns_histo=('PMC12575130','g005',(0,0,1,1)),
 moya=('PMC12413554','i03',(0,0,1,1)),
 cervical=('PMC10710747','i01',(0,0,1,1)),
 vert=('PMC12112535','g002',(0,0,1,1)),
 icad=('PMC11646649','i01',(0,0,1,1)),
 sah_ct=('PMC12703391','i01',(0,0,1,1)),
 spasm=('PMC12703391','i04',(0,0,1,1)),
 vzv=('PMC12434419','i02',(0,0,1,1)),
 gca=('PMC8157185','g001',(0,0,1,1)),
 fmd=('PMC9221591','g002',(0,0,1,1)),
 radiation=('PMC10505072','i03',(0,0,1,1)),
 sickle=('PMC6349744','g0001',(0,0,1,1)),
 fca=('PMC11586082','i03',(0,0,1,1)),
 infect_mra=('PMC8435575','g0002',(.135,.07,.868,.825)),
 infect_wall=('PMC8435575','g0003',(.004,.01,.996,.9)))
for k,(p,f,b) in F.items():
    m=Image.open(sorted(glob.glob(f'{src}/{p}/*{f}.*'))[0]).convert('RGB');w,h=m.size
    m=m.crop([round(b[0]*w),round(b[1]*h),round(b[2]*w),round(b[3]*h)]);m.save(f'{out}/{k}.webp',quality=84,method=6);print(k,m.size)
