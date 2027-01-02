"""Build index.html and sitemap.xml from simulators.json and tools/template.html. Run: python3 tools/build.py"""
import hashlib,html,json,os,re,subprocess
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','');e=lambda s:html.escape(s,quote=True)
# the notice on top of the home page while the site is being tested. Set it to '' and build to take it away
BETA="Beta version: content is under review and may change. Please don't rely on it for teaching or patient care yet."
BETA_PHONE='Beta: content under review, not ready for use.' # where the first one does not fit on one line
D=json.load(open(R+'simulators.json',encoding='utf-8'));S=D['simulators'];L=D.get('labs',[]);N=str(len(S))
# the time for one case and for all of them: minutes up to an hour and a half, then half hours. "each" in simulators.json replaces the average where cases differ a lot
ONE={'mystery patients':'patient','syndromes':'syndrome','experiments':'experiment','exercises':'exercise','codes':'code','scans':'scan','cases':'case','patients':'patient'}
def time(s):
    m,n=s['minutes'],s['track']['total'];x=max(1,int(m/n+.5));u=ONE.get(s['track']['of']);a=s.get('each') or (f'{x-1} to {x} minutes per {u}' if m/n==x-.5 and x>1 else f'{x} minute{"" if x==1 else "s"} per {u}')
    return ('' if ' to ' in a else 'about ')+a+('' if s['track']['of']=='parts' else f', {m} minutes in all' if m<=90 else f', {round(m/30)/2:g} hours in all')
unit=lambda s:'whole' if s['slug']=='one-patient' else ONE.get(s['track']['of'],'part') # for the time filter: one long case only fits as a whole
parts=lambda s:' '.join(f'<span>{x}</span>' for x in time(s).replace(', ',',|').split('|')) # on a narrow card the line breaks after the comma between the two times
# a strip of 480 by 300 pixel frames in assets/previews/, fetched only when someone presses Preview
def preview(s):
    f=f'{R}assets/previews/{s["slug"]}.webp'
    if 'preview' not in s or not os.path.exists(f): return ''
    v=hashlib.md5(open(f,'rb').read()).hexdigest()[:8]
    return f'''<button type="button" class="pv" data-s="{s["slug"]}" data-v="{v}" data-n="{s["preview"]["frames"]}" data-d="{e(s["preview"]["drag"])}" aria-label="Preview {e(s["title"])}" hidden>Preview</button>'''
WAVE='M-20 44C120 44 190 60 300 46S420 8 462 14 470 62 432 58 424 12 474 10 560 52 640 46 700 8 742 16 744 60 710 56 712 14 760 14 900 52 1040 44 1300 40 1460 44'
pull='';jump='';groups=''
for g in D['groups']:
    x=[s for s in S if s['group']==g['id']];n=len(x);many=f"{n} simulators" if n>1 else '1 simulator'
    pull+=f'<a href="#{g["id"]}" data-g="{g["id"]}" style="--c:var(--{g["id"]})"><b>{e(g["title"])}</b><span>{many}</span></a>'
    jump+=f'<li><a href="#{g["id"]}" style="--c:var(--{g["id"]})">{e(g["title"])}</a></li>'
    cards=''.join(f'''<li data-s="{s["slug"]}" data-k="{e(s["search"]+" "+s.get("words",""))}" data-l="{s["level"]}" data-m="{s["minutes"]}" data-n="{s["track"]["total"]}" data-u="{unit(s)}"><a href="simulators/{s["slug"]}/"><img src="assets/shots/{s["slug"]}.webp" width="800" height="500" loading="lazy" alt="{e(s["picture"])}"><h3>{e(s["title"])}</h3><p>{e(s["summary"])}</p><small>{e(s["inside"])}</small><span class="lv"><b>{s["level"]}</b> {parts(s)}</span></a>{preview(s)}</li>\n''' for s in x)
    # simulators that live in another category but that people also look for in this one
    also=''.join(f'<li><a href="simulators/{s["slug"]}/">{e(s["title"])}</a></li>' for i in g.get('also',[]) for s in S if s['slug']==i)
    if also: also=f'<div class="also"><h3>Related, in other categories</h3><ul>{also}</ul></div>'
    groups+=f'''<section class="g" id="{g["id"]}" style="--c:var(--{g["id"]})" aria-labelledby="{g["id"]}-t"><svg class="thread" viewBox="0 0 1440 74" preserveAspectRatio="none" aria-hidden="true"><path d="{WAVE}" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>
<div class="in"><div class="gh"><h2 id="{g["id"]}-t">{e(g["title"])}</h2><p>{e(g["line"])}</p></div><ul class="cards k{n}" id="{g["id"]}-l">{cards}</ul><button type="button" class="all" aria-controls="{g["id"]}-l" aria-expanded="false" hidden>Show all {n} simulators</button>{also}</div></section>
'''
# the labs, each as a wide strip after the last category
labs=''.join(f'''<section class="first lab" style="--c:var(--{s["color"]})" aria-labelledby="{s["slug"]}-t"><a class="in" href="{s["url"]}" data-s="{s["slug"]}" data-n="{s["track"]["total"]}"><img src="assets/shots/{s["slug"]}.webp" width="800" height="500" loading="lazy" alt="{e(s["picture"])}"><div><h2 id="{s["slug"]}-t">{e(s["title"])}</h2><p>{e(s["summary"])}</p><p><b>{e(s["inside"])}</b></p><span class="btn">Open the lab</span></div></a></section>
''' for s in L)
# the pathways: chosen cases in order. Each has a page in paths/, which assets/assignment.js runs like an assignment
PA=D['paths'];by={s['slug']:s for s in S};count=lambda p:sum(len(x.get('ids',[1])) for x in p['steps'])
way=lambda x:x['sim']+'*'+('.'.join(x['ids']) if 'ids' in x else f"~{x.get('n') or by[x['sim']]['track']['total']}")
# their round pictures are strips of square frames from tools/beads.py. A clock runs forward, anything else turns back and forth
CLOCK={'code-stroke','ich-first-day','stroke-or-mimic'}
def bead(i,s):
    f=f'{R}assets/beads/{s}.webp';b=open(f,'rb').read();w=int.from_bytes(b[24:27],'little')+1 if b[12:16]==b'VP8X' else int.from_bytes(b[26:28],'little')&16383;n=w//160
    return f'''<span style="--i:{i};--n:{n};--s:{0 if s in CLOCK and n>5 else n*3//5}"><img src="assets/beads/{s}.webp?v={hashlib.md5(b).hexdigest()[:8]}" width="{w}" height="160" loading="lazy" alt="" style="animation-timing-function:steps({n},jump-none)"{' class="clock"' if s in CLOCK else ''}></span>'''
ways=''.join(f'''<li><a class="path" href="paths/{p["id"]}/" data-steps="{' '.join(map(way,p["steps"]))}"><span class="beads" aria-hidden="true">{''.join(bead(i,s) for i,s in enumerate(dict.fromkeys(x["sim"] for x in p["steps"])))}</span><h3>{e(p["title"])}</h3><p>{e(p["line"])}</p><small>{count(p)} steps, about {p["minutes"]} minutes</small></a></li>\n''' for p in PA)
mark=lambda *f:hashlib.md5(b''.join(open(R+x,'rb').read() for x in f)).hexdigest()[:8]
subprocess.run(['node',R+'tools/cases.mjs'],check=True)
subprocess.run(['node',R+'tools/find.mjs'],check=True) # what the search and the menu read
t=open(R+'tools/template.html',encoding='utf-8').read()
# structured data: the site's name and what each page is, in the form search engines read (schema.org)
WEB='https://neurountangled.com/'
ME={'@type':'Person','name':'Shervin Badihian','url':'https://orcid.org/0000-0002-9140-3061'}
ld=lambda d:'<script type="application/ld+json">'+json.dumps({'@context':'https://schema.org',**d},ensure_ascii=False).replace('<','\\u003c')+'</script>'
site=ld({'@type':'WebSite','name':'Neurountangled','alternateName':['Neuro Untangled','neurountangled.com'],'url':WEB,'inLanguage':'en','description':f'Free neurology simulation platform for learning stroke, with {N} interactive simulators.','author':ME})
def lesson(s,u):
    d={'@type':'LearningResource','name':s['page_title'],'description':s['page_description'],'url':u,'learningResourceType':'Simulation','inLanguage':'en','isAccessibleForFree':True,'author':ME,'isPartOf':{'@type':'WebSite','name':'Neurountangled','url':WEB}}
    if 'level' in s: d['educationalLevel']=s['level']
    if 'minutes' in s: d['timeRequired']=f"PT{s['minutes']}M"
    if s.get('goals'): d['teaches']=s['goals']
    return ld(d)
opts=''.join(f'<option data-s="{s["slug"]}">{e(s["title"])}</option>' for s in S+L)
for k,v in dict(PATHS=ways,COUNT=N,PULL=pull,JUMP=jump,GROUPS=groups,LABS=labs,OPTIONS=opts,LD=site).items(): t=t.replace('{{'+k+'}}',v)
# a fingerprint on each file, so browsers never mix an old copy with a new page
t=t.replace('[[site.js]]',mark('assets/site.js','assets/find.js','assets/find.json','assets/find-more.json','assets/offline.js','assets/daily.js','teach/cases.json')) # it loads the others
for f in ('brain-threads.js','site.css'): t=t.replace('[['+f+']]',hashlib.md5(open(R+'assets/'+f,'rb').read()).hexdigest()[:8])
if BETA: t=t.replace('<header id="top">',f'<p class="beta"><span>{e(BETA)}</span><span>{e(BETA_PHONE)}</span></p><header id="top">',1)
open(R+'index.html','w',encoding='utf-8').write(t)
# the progress page
p=open(R+'tools/progress.html',encoding='utf-8').read()
data=dict(first='one-patient',groups=[dict(id=g['id'],title=g['title']) for g in D['groups']]+[dict(id=s['color'],title=s['tab']) for s in L],sims=[dict(slug=s['slug'],title=s['title'],group=s['group'],summary=s['summary'],**s['track']) for s in S]+[dict(slug=s['slug'],title=s['title'],group=s['color'],summary=s['summary'],url=s['url'],**s['track']) for s in L])
p=p.replace('{{DATA}}',json.dumps(data,ensure_ascii=False).replace('<','\\u003c'))
for f in ('site.css','progress.css','debrief.js','progress.js','badges.js'): p=p.replace('[['+f+']]',hashlib.md5(open(R+'assets/'+f,'rb').read()).hexdigest()[:8])
p=p.replace('[[transfer.js]]',mark('assets/transfer.js','assets/badges.js')) # it loads the other
p=p.replace('[[saved.js]]',mark('assets/saved.js','assets/find.js','assets/find.json','assets/find-more.json','teach/cases.json')) # it loads the others
open(R+'progress/index.html','w',encoding='utf-8').write(p)
B='https://neurountangled.com/'
# the pages for instructors and their learners. teach/cases.json lists every case that can be assigned, teach/questions.json every question for a poll
subprocess.run(['node',R+'tools/questions.mjs'],check=True)
subprocess.run(['node',R+'tools/check-next.mjs'],check=True)
subprocess.run(['node',R+'tools/check-badges.mjs'],check=True)
subprocess.run(['node',R+'tools/check-transfer.mjs'],check=True)
subprocess.run(['node',R+'tools/check-daily.mjs'],check=True)
subprocess.run(['node',R+'tools/facts.mjs'],check=True) # stops when two pages disagree on a key clinical fact
shared=mark(*[f'assets/{f}' for f in ('assign.js','report.js','board.js','deck.js','slide.js','live.js','rounds-page.js','rounds.css','find.js','find.json','teach-rounds.js','quiz.js','missed.js','teach.js','teach-morning.js','lecture/morning-reports.js','assignment.js','vote.js','teach.css','site.css')],'lib/qrcode.mjs','teach/cases.json','teach/questions.json','teach/sets.json')
few=json.dumps(dict(groups=[dict(id=g['id'],title=g['title']) for g in D['groups']],sims=[dict(slug=s['slug'],title=s['title'],group=s['group'],**({'rounds':False} if s.get('rounds') is False else {}),**s['track']) for s in S],paths=PA),ensure_ascii=False).replace('<','\\u003c')
full=json.loads(few)
for a in full['sims']: a.update(goals=by[a['slug']].get('goals',[]),time=time(by[a['slug']]))
full=json.dumps(full,ensure_ascii=False).replace('<','\\u003c')
for page in ('teach','assignment','vote','slide','rounds','privacy'):
    h=open(R+f'tools/{page}.html',encoding='utf-8').read().replace('{{DATA}}',full if page=='teach' else few).replace('[[v]]',shared);os.makedirs(R+page,exist_ok=True)
    open(R+f'{page}/index.html','w',encoding='utf-8').write(h)
# the mock code for a team. It uses the patients, the engine and the scans of the Code stroke simulator
os.makedirs(R+'mock',exist_ok=True);open(R+'mock/index.html','w',encoding='utf-8').write(open(R+'tools/mock.html',encoding='utf-8').read().replace('[[v]]',mark('assets/mock/page.js','assets/mock/team.js','assets/mock/yours.js','assets/mock/edit.js','assets/mock/mock.css','assets/site.css','assets/teach.css','assets/live.js','assets/board.js','assets/lecture/scan.js','lib/qrcode.mjs','simulators/code-stroke/engine.js','simulators/code-stroke/cases.js')))
# the group activities. Their pictures and answers are made by tools/group-bake.py, from the simulators. Spot the error uses the documents of its simulator
open(R+'group/index.html','w',encoding='utf-8').write(open(R+'tools/group.html',encoding='utf-8').read().replace('[[v]]',mark(*[f'assets/group/{f}' for f in ('page.js','text.js','brain.js','score.js','group.css')],'simulators/spot-the-error/cases.js','simulators/spot-the-error/logic.js','assets/site.css','assets/teach.css','assets/live.js','assets/board.js','lib/qrcode.mjs','group/place.json','group/scans.json')))
# Brain Board, the quiz game for teams. tools/board-sets.mjs chooses its questions from teach/questions.json
subprocess.run(['node',R+'tools/board-sets.mjs'],check=True)
open(R+'board/index.html','w',encoding='utf-8').write(open(R+'tools/board.html',encoding='utf-8').read().replace('[[v]]',mark('assets/board/page.js','assets/board/draw.js','assets/board/board.css','assets/group/group.css','assets/site.css','assets/teach.css','assets/live.js','assets/board.js','lib/qrcode.mjs','board/questions.json')))
# the owner's page with the use of each simulator, and the names that the server counts
h=open(R+'tools/usage.html',encoding='utf-8').read().replace('{{DATA}}',json.dumps([dict(slug=s['slug'],title=s['title']) for s in S+L],ensure_ascii=False).replace('<','\\u003c')).replace('[[v]]',mark('assets/usage.js','assets/usage.css','assets/live.js','assets/site.css','assets/teach.css'))
os.makedirs(R+'usage',exist_ok=True);open(R+'usage/index.html','w',encoding='utf-8').write(h)
open(R+'polls/src/sims.js','w',encoding='utf-8').write('/* The simulators that can be counted. tools/build.py writes this file from simulators.json */\nexport const SIMS = '+json.dumps([s['slug'] for s in S+L])+';\n')
# the live lectures for the classroom. more: files that only this lecture needs, by the name it imports them under
LEC=[('sudden-weakness','Sudden onset weakness','A 45-minute stroke lecture for medical students, run as one live simulation with polls.',{}),
 ('lead-a-code-stroke','Lead a code stroke','A 45-minute course for residents starting stroke call. The class runs a live code twice and compares the two.',{'parts':'assets/lecture/parts.js','code':'assets/lecture/code.js','code-engine':'simulators/code-stroke/engine.js','code-cases':'simulators/code-stroke/cases.js','code-delay':'simulators/code-stroke/delay.js'}),
 ('brain-hemorrhage','The first hours of a brain hemorrhage','A 45-minute course for residents. The class runs the first hour of a hemorrhage twice, and decides what to reverse and whom to call.',{'parts':'assets/lecture/parts.js','code':'assets/lecture/code.js','bleed':'assets/lecture/bleed.js','code-engine':'simulators/code-stroke/engine.js','code-cases':'simulators/code-stroke/cases.js','ich-engine':'simulators/ich-first-day/engine.js','ich-cases':'simulators/ich-first-day/cases.js'}),
 ('unclear-reperfusion','Reperfusion when the picture is unclear','A 45-minute course for senior residents and fellows. The scans and the patient disagree, and the class has to decide and defend it.',{'parts':'assets/lecture/parts.js','perf':'assets/lecture/perf.js','perf-data':'simulators/ct-perfusion/data.js','perf-logic':'simulators/ct-perfusion/logic.js','code':'assets/lecture/code.js','code-engine':'simulators/code-stroke/engine.js','code-cases':'simulators/code-stroke/cases.js'}),
 ('when-the-patient-changes','When the patient changes','A 45-minute course for nurses and the stroke team. The class works two shifts, finds the hidden change, acts and hands off.',{'parts':'assets/lecture/parts.js','shift':'assets/lecture/shift.js'})]
LISTED=['sudden-weakness'] # only these are linked from the instructors' page and shown to search engines
for i,t,line,more in LEC:
    lec=mark(*[f'assets/{f}' for f in ('site.css','live.js','board.js','missed.js','lecture/lecture.css','lecture/lecture.js','lecture/scan.js','lecture/mine.js','lecture/room.js',f'lecture/{i}.js')],'lib/qrcode.mjs','simulators/stroke-cause/draw.js','simulators/one-patient/rhythm.js','lecture/room.html','lecture/onset.html',*more.values())
    h=open(R+'tools/lecture.html',encoding='utf-8').read()
    for a,b in dict(TITLE=t,LINE=line,ID=i,FIND=f'<link rel="canonical" href="{B}lecture/{i}/">' if i in LISTED else '<meta name="robots" content="noindex">',MORE=''.join(f',"{k}":"../../{v}?v=[[v]]"' for k,v in more.items())).items(): h=h.replace('{{'+a+'}}',b)
    os.makedirs(R+'lecture/'+i,exist_ok=True);open(R+f'lecture/{i}/index.html','w',encoding='utf-8').write(h.replace('[[v]]',lec))
# lecture/ itself has nothing to show, so it leads to the list of lectures on the instructors' page
open(R+'lecture/index.html','w',encoding='utf-8').write(f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lectures | Neurountangled</title><link rel="canonical" href="{B}teach/"><meta http-equiv="refresh" content="0;url=../teach/#lectures"><link rel="icon" href="../assets/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="../assets/site.css?v={mark('assets/site.css')}"></head>
<body><main class="in" style="padding-block:15vh"><h1>Lectures</h1><p><a href="../teach/#lectures">Go to the lectures</a></p></main></body></html>
''')
# the morning reports: one page for all of them
subprocess.run(['node',R+'tools/check-morning.mjs'],check=True)
MR={'live':'assets/live.js','board':'assets/board.js','qr':'lib/qrcode.mjs','missed':'assets/missed.js','lecture':'assets/lecture/lecture.js','mine':'assets/lecture/mine.js','scan':'assets/lecture/scan.js','reports':'assets/lecture/morning-reports.js'}
os.makedirs(R+'lecture/morning',exist_ok=True);open(R+'lecture/morning/index.html','w',encoding='utf-8').write(open(R+'tools/morning.html',encoding='utf-8').read().replace('{{MAP}}','{'+','.join(f'"{k}":"../../{v}?v=[[v]]"' for k,v in MR.items())+'}').replace('[[v]]',mark('assets/site.css','assets/lecture/lecture.css','assets/lecture/morning.js','teach/questions.json',*MR.values())))
# the lecture builder. "lecture" leads to a file that only collects the parts of the lectures above; "live-lecture" is the one that runs them
MAP={'board':'assets/board.js','missed':'assets/missed.js','qr':'lib/qrcode.mjs','live':'assets/live.js','find':'assets/find.js','mine':'assets/lecture/mine.js','live-lecture':'assets/lecture/lecture.js','lecture':'assets/lecture/collect.js','scan':'assets/lecture/scan.js','draw':'simulators/stroke-cause/draw.js','rhythm':'simulators/one-patient/rhythm.js','pieces':'assets/lecture/pieces.js','course':'assets/lecture/course.js','handout':'assets/lecture/handout.js'}
for i,t,line,more in LEC: MAP.update(more);MAP['from-'+i]=f'assets/lecture/{i}.js'
own=mark('assets/site.css','assets/teach.css','assets/lecture/build.css','assets/lecture/build.js','assets/lecture/lecture.css','assets/find.json','teach/questions.json','assets/lecture/polls.json','lecture/room.html','lecture/onset.html',*MAP.values())
if json.load(open(R+'assets/lecture/polls.json',encoding='utf-8'))['of']!=hashlib.md5(b''.join(open(R+f'assets/lecture/{i}.js','rb').read() for i in ('sudden-weakness','lead-a-code-stroke','unclear-reperfusion','brain-hemorrhage','when-the-patient-changes'))).hexdigest()[:8]: print('The questions in the lecture handout may be old. Run tools/lecture-questions.cjs')
os.makedirs(R+'lecture/build',exist_ok=True);open(R+'lecture/build/index.html','w',encoding='utf-8').write(open(R+'tools/build-lecture.html',encoding='utf-8').read().replace('{{MAP}}',','.join(f'"{k}":"../../{v}?v=[[v]]"' for k,v in MAP.items())).replace('[[v]]',own))
# the daily review
h=open(R+'tools/review.html',encoding='utf-8').read().replace('{{DATA}}',json.dumps({s['slug']:dict(title=s['title'],group=s['group'],level=s['level']) for s in S},ensure_ascii=False).replace('<','\\u003c')).replace('[[v]]',mark('assets/daily.js','assets/review.js','assets/review.css','assets/site.css','teach/questions.json'))
os.makedirs(R+'review',exist_ok=True);open(R+'review/index.html','w',encoding='utf-8').write(h)
# the contributors page, from contributors.json. "sims" names the simulators that a person worked on
name=lambda i:next(f'<a href="../{s.get("url") or "simulators/"+i+"/"}">{e(s["title"])}</a>' for s in S+L if s['slug']==i)
def person(p):
    n=f'<a href="{e(p["link"])}">{e(p["name"])}</a>' if p.get('link') else e(p['name'])
    f=f'pictures/{p.get("picture")}.webp' # a picture, or nothing in its place
    pic=f'<img class="pic" src="{f}?v={mark("contributors/"+f)}" width="480" height="480" alt="{e(p["name"])}">' if 'picture' in p else ''
    did=''.join(f'<p class="did">{e(d["what"])}{": " if d.get("sims") else ""}{", ".join(map(name,d.get("sims",[])))}</p>' for d in p['did'])
    return f'<li{"" if pic else " class=\"nopic\""}>{pic}<div><h2>{n}{", "+e(p["degrees"]) if p.get("degrees") else ""}</h2>'+(f'<p>{e(p["place"])}</p>' if p.get('place') else '')+did+'</div></li>'
h=open(R+'tools/contributors.html',encoding='utf-8').read().replace('{{PEOPLE}}',''.join(map(person,json.load(open(R+'contributors.json',encoding='utf-8'))['people'])))
for f in ('site.css','teach.css','together.js'): h=h.replace('[['+f+']]',mark('assets/'+f))
os.makedirs(R+'contributors',exist_ok=True);open(R+'contributors/index.html','w',encoding='utf-8').write(h)
# the page where educators offer a case
h=open(R+'tools/library.html',encoding='utf-8').read().replace('{{TOPICS}}',''.join(f'<option>{e(g["title"])}</option>' for g in D['groups']))
for f in ('site.css','teach.css','library.css','library.js'): h=h.replace('[['+f+']]',mark('assets/'+f))
os.makedirs(R+'library',exist_ok=True);open(R+'library/index.html','w',encoding='utf-8').write(h)
cases=json.load(open(R+'teach/cases.json',encoding='utf-8'))
for p in PA:
    steps=''
    for x in p['steps']: # stop here if a pathway names a case that is gone
        k=cases[x['sim']];names=dict((c[0],c[1]) for c in k.get('cases',[]));assert all(i in names for i in x.get('ids',[])) and ('ids' in x or k['kind']!='cases'),(p['id'],x)
        steps+=f'<h2>{e(by[x["sim"]]["title"])}</h2><p>{e(x["why"])}</p>'
    d=json.loads(few);d['path']=p;h=open(R+'tools/path.html',encoding='utf-8').read()
    for a,b in dict(TITLE=e(p['title']),LINE=e(p['line']),ID=p['id'],STEPS=steps,DATA=json.dumps(d,ensure_ascii=False).replace('<','\\u003c')).items(): h=h.replace('{{'+a+'}}',b)
    os.makedirs(R+'paths/'+p['id'],exist_ok=True);open(R+f'paths/{p["id"]}/index.html','w',encoding='utf-8').write(h.replace('[[v]]',shared))
open(R+'sitemap.xml','w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'<url><loc>{B}{p}</loc></url>\n' for p in ['','review/','teach/','install/','contributors/','library/','privacy/']+[f'lecture/{i}/' for i in LISTED]+[f'paths/{p["id"]}/' for p in PA]+[f'simulators/{s["slug"]}/' for s in S]+[s['url'] for s in L])+'</urlset>\n')
# the title, description and address that search engines and shared links show for each simulator
for s in S+L: # labs have their own folder and a tab in the bar on top
    W=s.get('url') or f'simulators/{s["slug"]}/';up='../'*W.count('/')
    f=R+W+'index.html';h=open(f,encoding='utf-8',newline='').read();T,Q,U=e(s['page_title']),e(s['page_description']),B+W
    h=re.sub(r'<!-- search -->.*?<!-- /search -->','',h,flags=re.S)
    h,a=re.subn(r'<title>[^<]*</title>',lambda m:f'<title>{T} | Neurountangled</title>',h,count=1)
    h,b=re.subn(r'<meta name="description" content="[^"]*">',lambda m:f'<meta name="description" content="{Q}"><!-- search --><link rel="canonical" href="{U}"><meta property="og:type" content="website"><meta property="og:site_name" content="Neurountangled"><meta property="og:title" content="{T}"><meta property="og:description" content="{Q}"><meta property="og:url" content="{U}"><meta property="og:image" content="{B}assets/share.jpg"><meta name="twitter:card" content="summary_large_image">{lesson(s,U)}<!-- /search -->',h,count=1)
    assert a==b==1,s['slug']
    h=re.sub(r'<!-- goals -->.*?<!-- /goals -->','',h,flags=re.S)
    if s.get('goals'): # what the learner practices, first thing under "About this simulator"
        g='<!-- goals --><div style="margin:14px 0 24px;max-width:68ch"><p style="margin:0"><b>What you practice here</b></p><ul style="margin:6px 0;padding-left:1.2em;list-style:disc">'+''.join(f'<li style="margin:4px 0">{e(x)}</li>' for x in s['goals'])+f'</ul><p style="margin:0">Takes {time(s)}.</p></div><!-- /goals -->'
        h,k=re.subn(r'(About this simulator</(?:h2|summary)>)',lambda m:m[1]+g,h);assert k==1,s['slug']
    h=h.replace('<link rel="icon" href="data:,">',f'<link rel="icon" href="{up}assets/icon.svg" type="image/svg+xml">')
    # the shared bar, with the next simulator of the same topic
    more='';off=' data-rounds="off"' if s.get('rounds') is False else '' # a simulator against the clock is not for teaching together
    if 'group' in s:
        G=[x for x in S if x['group']==s['group']];nx=G[(G.index(s)+1)%len(G)];gt=next(g['title'] for g in D['groups'] if g['id']==s['group'])
        more=f' data-group="{e(gt)}" data-next="{nx["slug"]}" data-next-title="{e(nx["title"])}"'
    if s.get('sound'): more+=' data-sound' # the mute button in the bar
    v=mark('assets/bar.js','assets/badges.js','assets/rounds.js','assets/report.js','assets/open-case.js','assets/open-place.js','assets/case-list.js','assets/count.js','assets/live.js','assets/save.js','assets/saved.js','assets/menu.js','assets/find.js','assets/find.json','assets/find-more.json','assets/offline.js','teach/cases.json')
    h,c=re.subn(r'<script src="(?:\.\./)+assets/bar.js[^>]*></script>',lambda m:f'<script src="{up}assets/bar.js?v={v}" data-sim="{s["slug"]}"{more}{off}></script>',h,count=1)
    assert c==1,s['slug']
    h=re.sub(r'assets/debrief.js\?v=\w+',f'assets/debrief.js?v={mark("assets/debrief.js")}',h)
    open(f,'w',encoding='utf-8',newline='').write(h)
# the page install/, with the size of each simulator, and the lists of files for offline use
import offline
size=offline.run();v=mark('assets/install.js','assets/install.css','assets/offline.js','assets/site.css');h=open(R+'tools/install.html',encoding='utf-8').read().replace('[[v]]',v)
row=lambda s,w:f'<li data-id="{s["slug"]}" data-mb="{max(.1,round(size[s["slug"]]/1e6,1)):g}"><a href="../{w}">{e(s["title"])}</a><button type="button">Save</button><small></small></li>'
h=h.replace('{{LIST}}',''.join(f'<h3 style="--c:var(--{g["id"]})">{e(g["title"])}</h3><ul>'+''.join(row(s,f'simulators/{s["slug"]}/') for s in S if s['group']==g['id'])+'</ul>' for g in D['groups'])+''.join(f'<h3 style="--c:var(--{s["color"]})">{e(s["tab"])}</h3><ul>{row(s,s["url"])}</ul>' for s in L))
os.makedirs(R+'install',exist_ok=True);open(R+'install/index.html','w',encoding='utf-8').write(h);offline.run()
print(N,'simulators')
