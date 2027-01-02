"""List the files of each simulator with a fingerprint, so that copies saved for offline use know what changed.
tools/build.py and tools/stamp.py run this. By itself: python3 tools/offline.py"""
import hashlib,json,pathlib,subprocess
R=pathlib.Path(__file__).resolve().parent.parent
SKIP={'build','tests','checks','tools','source'}
# files that a simulator borrows from another simulator's folder. They are saved with it, so that it works offline by itself
USES={'lesion-first':[f'vascular-territories/{f}' for f in ('logic.js','facts.js','brain3d.js','volume.js','lib/three.module.min.js','mri/tree.json','mri/brain.json','mri/flair.webp','mri/t1.webp','real/')]+['stroke-cause/scans.js']}
fp=lambda b:hashlib.sha256(b).hexdigest()[:12]
def write(path,base,files):
    o={'size':sum((R/base/f).stat().st_size for f in files),'files':{f:fp((R/base/f).read_bytes()) for f in files}}
    t=json.dumps(o,ensure_ascii=False,indent=0)+'\n';p=R/path
    if not p.exists() or p.read_text(encoding='utf-8')!=t: p.write_text(t,encoding='utf-8')
    return o['size']
def run():
    D=json.loads((R/'simulators.json').read_text(encoding='utf-8'))
    have=[f for f in subprocess.run(['git','ls-files','-z','-co','--exclude-standard'],cwd=R,capture_output=True,text=True,check=True).stdout.split('\0') if f and (R/f).is_file()]
    size={}
    for slug,base in [(s['slug'],f'simulators/{s["slug"]}/') for s in D['simulators']]+[(s['slug'],s['url']) for s in D['labs']]:
        fs=sorted(f[len(base):] for f in have if f.startswith(base))
        fs+=sorted('../'+f[11:] for f in have for u in USES.get(slug,[]) if f.startswith('simulators/'+u))
        size[slug]=write(base+'offline.json',base,[f for f in fs if not SKIP&set(f.split('/')[:-1]) and not f.endswith(('.py','.md')) and f not in ('offline.json','package.json','requirements.txt')])
    # what every simulator shares, with the home page, the progress page, the daily review and the pathways. The pages for instructors stay out
    own={'index.html','offline.html','favicon.ico','manifest.webmanifest','teach/cases.json','teach/questions.json','review/index.html','install/index.html','progress/index.html','privacy/index.html','contributors/index.html'}
    no={'assets/share.jpg','assets/teach.js','assets/board.js','assets/deck.js','assets/slide.js','assets/vote.js','assets/rounds.js','assets/rounds-page.js','assets/rounds.css','assets/teach-rounds.js','assets/teach-morning.js','assets/usage.js','assets/usage.css'}
    write('install/core.json','',sorted(f for f in have if f in own or f.startswith(('assets/','lib/','paths/','contributors/pictures/')) and f not in no and not f.startswith(('assets/previews/','assets/office-','assets/mock/','assets/group/','assets/board/'))))
    return size
if __name__=='__main__': run()
