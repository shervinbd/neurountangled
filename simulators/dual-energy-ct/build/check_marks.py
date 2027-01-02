"""Checks that every label of a calculated scan sits on the material it names (circle of 4 mm). Run: python3 build/check_marks.py"""
import json,subprocess,os,sys;import numpy as np;from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');J=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import('./cases.js').then(m=>console.log(JSON.stringify(m.SCANS)))"],cwd=R));yy,xx=np.mgrid[:440,:440];bad=0
for n,v in J.items():
    if not v['marks']:continue
    b=np.array(Image.open(f'{R}/scans/{n}-b.webp').convert('L')).astype(float)-40;t=Image.open(f'{R}/scans/{n}-m.webp').convert('RGB');s=t.width//6
    for z,x,y,w in v['marks']:
        B=b[z//6*440:z//6*440+440,z%6*440:z%6*440+440];T=np.array(t.crop((z%6*s,z//6*s,z%6*s+s,z//6*s+s)).resize((440,440),2)).astype(float);q=(xx-x)**2+(yy-y)**2<=4.4**2
        base,i,c=B[q].mean(),T[...,0][q].mean()*.04,T[...,1][q].mean();W=w.lower();ok=(base>50 if 'bl' in W and 'blood' in W or 'bleed' in W else base<45) and (c>20 if 'calcium' in W else c<3) and (i>.6 if 'contrast' in W or 'nucleus' in W or 'caudate' in W else True);bad+=not ok
        print('ok ' if ok else 'BAD',n,z,w,f'base {base:.0f} HU, iodine {i:.2f}, calcium {c:.0f}')
sys.exit(bad>0)
