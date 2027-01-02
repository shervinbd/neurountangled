import json,os
A=json.load(open('./ans3.json'));D={}
for a in A:
    d={k:a[k] for k in('n','mm','T','secs','mid','ref','lesion','aif','vof','move','sex','src') }
    d['age']=int(a['age']);d['nihss']=int(a['nihss']);d['aif']=[round(v) for v in d['aif']];d['vof']=[round(v) for v in d['vof']]
    for k in('cut','full'):
        if k in a:d[k]=a[k]
    if a.get('free'):d['free']='R'
    D[a['id']]=d
V='./vol.json'
if os.path.exists(V):
    for i,v in json.load(open(V)).items():D[i]['vol']=v
open('../data.js','w').write("/* Made by build/data.py from the ISLES'24 scans. aif, vof: rise in Hounsfield units each second. move: shift of a point 80 mm from the center, in mm. vol: mL of core and slow tissue. cut: [stop, slow, core]. */\nexport const DATA = {\n"+',\n'.join(f'  {k}: {json.dumps(v,separators=(",",":"))}' for k,v in D.items())+'\n};\n')
