import csv,os,sys,urllib.request,urllib.error,collections
from multiprocessing.pool import ThreadPool
B='https://s3.amazonaws.com/openneuro.org/ds004889/';R='/home/user/w/soop/s/'
def get(p,o):
    if os.path.exists(o):return 1
    for t in range(3):
        try:
            d=urllib.request.urlopen(B+p,timeout=60).read();open(o,'wb').write(d);return 1
        except urllib.error.HTTPError as e:
            if e.code in(403,404):return 0
        except Exception:pass
    return 0
def one(a):
    s,kinds=a;o=R+s[4:];os.makedirs(o,exist_ok=True)
    M=f'derivatives/lesion_masks/{s}/dwi/{s}_space-TRACE_desc-lesion'
    P={'tr':f'{s}/dwi/{s}_rec-TRACE_dwi.nii.gz','adc':f'{s}/dwi/{s}_rec-ADC_dwi.nii.gz','ac':M+'Acute_mask.nii.gz','ch':M+'Chronic_mask.nii.gz','fl':f'{s}/anat/{s}_FLAIR.nii.gz'}
    return s,[get(P[k],f'{o}/{k}.nii.gz') for k in kinds]
rows=[r for r in csv.DictReader(open('/home/user/w/soop/participants.tsv'),delimiter='\t') if r['etiology'].strip('"')[:1] in '12345']
ids=[r['participant_id'] for r in rows] if sys.argv[1]=='all' else ['sub-'+i for i in sys.argv[1].split(',')]
with ThreadPool(32) as p:R2=p.map(one,[(i,sys.argv[2].split(',')) for i in ids])
print(collections.Counter(tuple(r[1]) for r in R2))
