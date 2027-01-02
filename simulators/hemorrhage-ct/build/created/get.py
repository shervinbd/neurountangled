import sys,os,pyarrow.parquet as pq,json
from huggingface_hub import HfFileSystem
from multiprocessing.pool import ThreadPool
fs=HfFileSystem(token=False);R='datasets/hugging-science/isles24-stroke/data/train-%05d-of-00149.parquet'
def get(i,cols,d='s'):
    o=f'{d}/{i:03d}';os.makedirs(o,exist_ok=True);need=[c for c in cols if not os.path.exists(f'{o}/{c}.nii.gz')]
    for t in range(4):
        try:
            with fs.open(R%i,block_size=2**22) as f:T=pq.ParquetFile(f,pre_buffer=True).read(columns=need+['subject_id','age','sex','nihss_admission','mrs_admission','mrs_3month'])
            break
        except Exception as e:err=e
    else:print(i,err);return
    r=T.to_pylist()[0]
    for c in need:
        v=r.pop(c)
        if v and v['bytes']:open(f'{o}/{c}.nii.gz','wb').write(v['bytes']);r['path_'+c]=v['path']
        else:r['path_'+c]=None
    m=json.load(open(o+'/m.json')) if os.path.exists(o+'/m.json') else {};m.update(r);json.dump(m,open(o+'/m.json','w'))
if __name__=='__main__':
    ids=eval(sys.argv[1]);cols=sys.argv[2].split(',')
    with ThreadPool(10) as p:p.map(lambda i:get(i,cols),ids)
