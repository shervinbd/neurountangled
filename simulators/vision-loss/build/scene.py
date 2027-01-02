# Builds the picture of the patient's view: a cafe (Poly Haven "Comfy Cafe", CC0) with a computer-drawn person across the table.
# Run: python3 scene.py <cafe crop 1536x1152> <face on black> <face on white> <output webp>
# The crop covers 96 x 72 degrees. The face is the ICT FaceKit model drawn by face.js on two backgrounds, which gives its transparency.
import sys,numpy as np,cv2
bg,k,w,out=sys.argv[1:5];bg=cv2.imread(bg).astype('float32');K=cv2.imread(k).astype('float32');Wh=cv2.imread(w).astype('float32')
a=1-np.clip((Wh-K).mean(2)/max(1,(Wh-K)[5,5].mean()),0,1);a[a<.03]=0;fg=K
H,W=bg.shape[:2];s=.60;cx,cy=768,590 # head size and middle of the face
M=np.float32([[s,0,cx-450*s],[0,s,cy-470*s]]);F=cv2.warpAffine(fg,M,(W,H),flags=cv2.INTER_AREA);A=cv2.warpAffine(a,M,(W,H),flags=cv2.INTER_AREA)
yy,xx=np.mgrid[:H,:W].astype('float32');u=(xx-cx)/s/1.;v=(yy-cy)/s+470 # u, v: pixels of the face picture
# a hint of a smile: lift the corners of the mouth
my=yy.copy()
for mx in (725,811): my+=6*np.exp(-((xx-mx)/17)**2-((yy-703)/15)**2)
F=cv2.remap(F,xx,my,cv2.INTER_LINEAR)
A[(v>880)&(np.abs(u)>150)]=0 # stray hair and cut arms are covered by the shirt
# shirt outline: neckline, shoulders, sleeves
au=np.abs(u);top=np.interp(au,[0,60,110,150,175,230,300,370,420,460,500,560],[952,944,918,872,850,868,892,925,965,1030,1120,1420]);top=cv2.GaussianBlur(top.astype('float32'),(0,0),9);d=v-top
S=1/(1+np.exp(np.clip(-d/1.6,-60,60)))
rng=np.random.default_rng(2);n=lambda sx,sy:cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype('float32'),(0,0),sigmaX=sx,sigmaY=sy)
def nz(sx,sy):
    q=n(sx,sy);return q/q.std()
fold=np.zeros((H,W),'float32')
for x0,y0,x1,y1,wd,amp in [(-330,960,-210,1180,26,-.16),(330,960,215,1190,26,-.16),(-300,940,-120,1080,20,-.07),(290,950,120,1090,20,-.08),(-60,1000,-90,1450,34,.05),(70,1010,120,1450,36,-.05),(-400,1100,-360,1450,18,-.12),(395,1100,350,1450,18,-.14)]:
    L=np.hypot(x1-x0,y1-y0);t=np.clip(((u-x0)*(x1-x0)+(v-y0)*(y1-y0))/L**2,0,1);q=np.hypot(u-(x0+t*(x1-x0)),v-(y0+t*(y1-y0)));fold+=amp*np.exp(-(q/wd)**2)*np.sin(np.pi*np.clip(t,.03,.97))**.6
body=.86-.26*(au/520)**2.2-.10*(u/520)-.12*np.clip((v-1000)/450,0,1)+fold+.02*nz(16,30)+.018*nz(1,1)
neck=np.exp(-np.clip(d,0,None)/16)*(au<175);body-=.05*np.exp(-((d-22)/2.2)**2)*(au<172);edge=np.exp(-np.clip(d,0,None)/9)*(au>172)*.12;body-=edge
col=np.float32([128,84,44]);shirt=np.clip(col[None,None]*body[...,None]*1.25,0,255)
sh=np.clip(1-(top-v)/26,0,1)*(v<top)*.28 # the collar shades the neck
F=F*(1-sh[...,None])
B=cv2.GaussianBlur(bg,(0,0),1.6);B=B*(1-.10*cv2.GaussianBlur(np.maximum(A,S),(0,0),26)[...,None])
C=B*(1-A[...,None])+F;C=C*(1-S[...,None])+shirt*S[...,None]
C=C*np.float32([.97,1,1.02]);cv2.imwrite(out,np.clip(C,0,255).astype('uint8'),[cv2.IMWRITE_WEBP_QUALITY,86])
