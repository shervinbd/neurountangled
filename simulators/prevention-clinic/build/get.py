# Downloads the diffusion scans and lesion masks used by bake.py from the SOOP dataset (OpenNeuro ds004889, CC0) into ./s
import os,urllib.request
B='https://s3.amazonaws.com/openneuro.org/ds004889/'
for n in(653,270,527,461,892,34,1290,198,677,253,662,639,456,870):
    s=f'sub-{n}';os.makedirs(f's/{s}',exist_ok=True)
    for k,u in(('tr',f'{s}/dwi/{s}_rec-TRACE_dwi.nii.gz'),('ac',f'derivatives/lesion_masks/{s}/dwi/{s}_space-TRACE_desc-lesionAcute_mask.nii.gz')):
        urllib.request.urlretrieve(B+u,f's/{s}/{k}.nii.gz')
