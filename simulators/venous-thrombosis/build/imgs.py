import glob
from PIL import Image
P='/tmp/pmc/PMC'
J=[ # out, article, figure key, crop fractions (x0,y0,x1,y1)
('sss-dense','9410175','g017',None),('sss-ctv3d','9410175','g018',None),('sss-inf','9410175','g016',None),('delta-mr','8864687','g05',None),
('tsr-dense','9410175','g015',None),('tsr-mr','8864687','g04',None),('tsl-ct','10142318','i01',None),('tsl-mr','10142318','i02',None),
('cord','8864687','g02',None),('dwi-veins','8864687','g03',None),('cort-t1','8864687','g12',None),('sah','8864687','g06',None),
('deep-swi','8864687','g07',None),('deep-ct','9410175','g019',None),('thal','9410175','g021a',None),
('cav','11373369','i01',None),('hypo','9410175','g022',None),('gran','9410175','g023',None),('dsa','9410175','g003',None),('iih','9410175','g013',None),('mast','8864687','g09',None),
('c1a','9595228','i01',None),('c1b','9595228','i02',None),('c1c','9595228','i04',None),
('c3a','9082262','g001',(0,0,.5,.5)),('c3b','9082262','g001',(.5,0,1,.5)),('c3c','9082262','g001',(0,.5,1,1)),('c3d','9082262','g002',(0,0,1,.5)),
('c4a','5613462','Fig1',(0,0,1,.345)),('c4b','5613462','Fig1',(0,.345,1,.675)),('c4c','5613462','Fig2',None),
('c5a','10150183','i01',(0,0,.235,.46)),('c5b','10150183','i01',(0,.46,.49,1)),('c5c','10150183','i01',(.48,0,.735,1)),('c5d','10150183','i02',None),
('c6a','12925640','i01',None),('c6b','12925640','i02',None),('c6c','12925640','i03',None),
('c7a','8005946','g001',None),('c7b','8005946','g002',None),
('c8a','13301025','g001',None),('c8b','13301025','g002',None),('c8c','13301025','g003',None),
('c9a','11491104','i02',None),('c9b','11491104','i07',(.512,0,1,1)),
('c10a','12975444','g001',(0,.04,.995,.526)),('c10b','12975444','g001',(.003,.62,.337,.994)),('c10c','12975444','g003',(.004,.744,.993,.998))]
D={}
for o,p,k,c in J:
    f=sorted(glob.glob(f'{P}{p}/*{k}*.jpg'))[0];im=Image.open(f).convert('RGB')
    if c:W,H=im.size;im=im.crop((round(c[0]*W),round(c[1]*H),round(c[2]*W),round(c[3]*H)))
    im.save(f'/tmp/app/img/{o}.webp',quality=88,method=6);D[o]=[im.width,im.height]
import json;print(json.dumps(D))
T=[]
for o in('c3a','c3b','c3c','c3d','c4a','c4b','c5a','c5b','c5c'):T.append(Image.open(f'/tmp/app/img/{o}.webp'))
S=Image.new('RGB',(1500,1000));x=y=h=0
for t in T:
    if x+t.width>1500:x=0;y+=h+6;h=0
    S.paste(t,(x,y));x+=t.width+6;h=max(h,t.height)
S.crop((0,0,1500,y+h)).save('/tmp/b/crops.png')
