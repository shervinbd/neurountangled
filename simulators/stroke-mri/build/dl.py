import csv,os,sys,urllib.request
from multiprocessing.pool import ThreadPool
B='https://s3.amazonaws.com/openneuro.org/ds004889/'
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
    s,kinds=a;n=s[4:];o=f's/{n}';os.makedirs(o,exist_ok=True)
    M=f'derivatives/lesion_masks/{s}/dwi/{s}_space-TRACE_desc-lesion'
    P={'tr':f'{s}/dwi/{s}_rec-TRACE_dwi.nii.gz','adc':f'{s}/dwi/{s}_rec-ADC_dwi.nii.gz','ac':M+'Acute_mask.nii.gz','ch':M+'Chronic_mask.nii.gz','fl':f'{s}/anat/{s}_FLAIR.nii.gz','flj':f'{s}/anat/{s}_FLAIR.json','trj':f'{s}/dwi/{s}_rec-TRACE_dwi.json','t1':f'{s}/anat/{s}_T1w.nii.gz'}
    return s,[get(P[k],f'{o}/{k}'+('.json' if k[-1]=='j' else '.nii.gz')) for k in kinds]
if __name__=='__main__':
    ids=sys.argv[1].split(',') if sys.argv[1]!='all' else [r['participant_id'] for r in csv.DictReader(open('/tmp/d/soop.tsv'),delimiter='\t')]
    with ThreadPool(24) as p:R=p.map(one,[(i,sys.argv[2].split(',')) for i in ids])
    import collections;print(collections.Counter(tuple(r[1]) for r in R))
