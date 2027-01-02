import spekpy as sp,xraylib as xl,numpy as np
# basis: iodine and calcium (hydroxyapatite) in water, after a 20 cm water-equivalent head; energy-integrating detector
def spec(kv,sn):
    s=sp.Spek(kvp=kv,th=7,dk=1.0).filter('Al',3).filter('C',1)
    if sn:s.filter('Sn',sn)
    return s.get_spectrum(edges=False)
rho=lambda f,E:np.array([xl.CS_Total_CP(f,e) for e in E]);W=lambda E:rho('H2O',E)
def eff(kv,sn,d=18):
    E,n=spec(kv,sn);m=E>15;E,n=E[m],n[m];w=n*E*np.exp(-W(E)*d);w/=w.sum();return E,w
def hu(E,w,f,c):  # c mg/mL of f added to water, displacement ignored
    return 1000*(w*rho(f,E)*c/1000).sum()/(w*W(E)).sum()
for sn in(.4,.0):
    L,H=eff(80,0),eff(140,sn);
    for f,c in(('I',1),('Ca',10),('Ca5P3O13H',25)):a,b=hu(*L,f,c),hu(*H,f,c);print(sn,f,c,'mg/mL',round(a,1),round(b,1),'ratio',round(a/b,2),'mixed .4',round(.4*a+.6*b,1))
    print('mean keV',[round((e*w).sum(),1) for e,w in(L,H)])
# blood: hemoglobin-like protein 34 g/dL in clot vs water, as density change
prot='C738H1166N812O203S2Fe'
for n,(rp,frac) in {'clot 340 g/L':(1.35,340)}.items():
    for lab,(E,w) in(('80',eff(80,0)),('Sn140',eff(140,.4))):
        v=frac/1000/1.35;mu=rho('H2O',E)*(1-v)+rho('C53H70N16O22S1',E)*frac/1000+rho('Fe',E)*frac/1000*.0034;print(n,lab,round(1000*((w*mu).sum()/(w*W(E)).sum()-1),1))
print('VMI per mg/mL iodine');print({k:round(1000*xl.CS_Total_CP('I',k)*1e-3/xl.CS_Total_CP('H2O',k),1) for k in(40,50,60,70,80,100,120,140,160,190)})
