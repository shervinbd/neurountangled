"""Makes the small moving pictures on the pathway cards. Needs Pillow. Run after a preview strip or a pathway changes: python3 tools/beads.py
Each strip in assets/beads/ holds square cuts, 160 pixels wide, from the frames in assets/previews/. A simulator without a preview uses its picture in assets/shots/, first in gray and then in color."""
import json,os
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','');D=json.load(open(R+'simulators.json',encoding='utf-8'))
CUT={'stroke-or-mimic':(20,52,170),'code-stroke':(42,-20,190),'ich-first-day':(32,-45,230),'stroke-ct':(130,30,220),'aphasia':(100,20,270),'ct-perfusion':(258,38,212),'dual-energy-ct':(2,30,240),'stroke-mri':(252,24,226),'stroke-cause':(10,68,140),'prevention-clinic':(148,30,186),'subarachnoid-hemorrhage':(95,-15,200)} # left, top, side. The others use the middle of the frame
ONLY={'stroke-or-mimic':5} # the visual aura is in the first frames
HEAD=lambda k:(min(280,340-k*21),30,200) # the NIHSS camera moves, so its cut follows the patient
SHOT={'thrombolysis':(508,172,264)} # left, top, side in the picture
W,H,O=480,300,160
os.makedirs(R+'assets/beads',exist_ok=True)
for s in sorted({x['sim'] for p in D['paths'] for x in p['steps']}):
    if s in SHOT:
        x,y,a=SHOT[s];c=Image.open(f'{R}assets/shots/{s}.webp').convert('RGB').crop((x,y,x+a,y+a)).resize((O,O),Image.LANCZOS);o=Image.new('RGB',(2*O,O))
        o.paste(c.convert('L').point(lambda v:max(v,205)),(0,0));o.paste(c,(O,0));o.save(f'{R}assets/beads/{s}.webp',quality=50,method=6);print(s,2,os.path.getsize(f'{R}assets/beads/{s}.webp'));continue
    f=Image.open(f'{R}assets/previews/{s}.webp').convert('RGB');n=ONLY.get(s,f.width//W);o=Image.new('RGB',(n*O,O))
    for k in range(n):
        x,y,a=HEAD(k) if s=='nihss' else CUT.get(s,(90,0,300));x=max(0,x);up=max(0,-y);c=Image.new('RGB',(a,a),f.getpixel((k*W+W//2,6)))
        c.paste(f.crop((k*W+x,y+up,k*W+x+a,y+a)),(0,up));o.paste(c.resize((O,O),Image.LANCZOS),(k*O,0))
    o.save(f'{R}assets/beads/{s}.webp',quality=50,method=6);print(s,n,os.path.getsize(f'{R}assets/beads/{s}.webp'))
