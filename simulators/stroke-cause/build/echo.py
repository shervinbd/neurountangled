# Makes the heart ultrasound sprite sheets: crops each clip to the picture, blanks everything outside the fan (names, dates, machine text), saves frames in a grid.
import subprocess,sys,json,math
from PIL import Image,ImageDraw,ImageFilter,ImageChops
V='/tmp/cm/v/';OUT='/home/user/w/site/scans/'
def fan(ax,ay,l,r,R): # apex, a point on the left edge, one on the right edge, depth
  def m(size):
    a=Image.new('L',size,0);d=ImageDraw.Draw(a);k=6
    d.polygon([(ax,ay-4),(ax+(l[0]-ax)*k,ay+(l[1]-ay)*k),(ax+(r[0]-ax)*k,ay+(r[1]-ay)*k)],fill=255)
    b=Image.new('L',size,0);ImageDraw.Draw(b).ellipse([ax-R,ay-R,ax+R,ay+R],fill=255);return ImageChops.multiply(a,b)
  return m
def poly(p):
  def m(size): a=Image.new('L',size,0);ImageDraw.Draw(a).polygon(p,fill=255);return a.filter(ImageFilter.GaussianBlur(3))
  return m
C={'norm':('g13064488_0.mp4',20,1.75,(0,0,568,470),480,fan(333,6,(18,325),(568,238),457),0),
'apex':('g16622254_0.mp4',10,4,(200,30,1200,930),480,fan(700,38,(290,830),(1105,830),888),0),
'lv':('g21696608_0.avi',18,2.15,(100,50,700,565),480,fan(400,62,(118,385),(678,461),496),0),
'veg':('ie2.ogv',20,1.28,(110,0,730,480),480,fan(461,6,(119,420),(722,262),545),0),
'pfo':('f25017518_0.mp4',8,8.4,(0,0,474,360),440,poly([(196,0),(262,0),(474,318),(474,360),(40,360),(66,262)]),48)}
info={}
for k,(f,fps,dur,box,w,mask,black) in C.items():
  W,H=map(int,subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height','-of','csv=p=0',V+f],text=True).split()[0].strip(',').split(',')[:2])
  raw=subprocess.check_output(['ffmpeg','-v','error','-i',V+f,'-t',str(dur),'-vf',f'fps={fps}','-f','rawvideo','-pix_fmt','gray','-'])
  n=len(raw)//(W*H);h=round((box[3]-box[1])*w/(box[2]-box[0]));m=mask((W,H));S=Image.new('L',(w*6,h*math.ceil(n/6)))
  lut=[max(0,min(255,round((x-black)*255/(245-black)))) for x in range(256)] if black else None
  for i in range(n):
    im=Image.frombytes('L',(W,H),raw[i*W*H:(i+1)*W*H]);im=im.point(lut) if lut else im
    S.paste(ImageChops.multiply(im,m).crop(box).resize((w,h),Image.LANCZOS),(i%6*w,i//6*h))
  S.convert('RGB').save(OUT+f'echo-{k}.webp',quality=58,method=5);info[k]=[w,h,n,fps]
print(json.dumps(info))
