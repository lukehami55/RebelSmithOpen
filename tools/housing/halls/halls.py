# Labelled halls: every university building of the country with its year from the open map or Wikidata.
import json,re,csv,math,collections
def yr(s):
    s=str(s or '').strip().lower()
    m=re.search(r'(1[6-9]\d\d|20[0-2]\d)',s)
    if not m or re.match(r'^(after|before|>|<)',s): return None
    y=int(m.group(1))
    if re.match(r'^c?~?\d{4}s$',s): y+=5
    return y
camps=[]
def rings(e):
    if e['type']=='way': return [[(p['lon'],p['lat']) for p in e.get('geometry',[]) if p]]
    out=[]
    segs=[[(p['lon'],p['lat']) for p in m['geometry'] if p] for m in e.get('members',[]) if m.get('role') in('outer','') and m.get('geometry')]
    while segs:
        r=segs.pop(0);go=True
        while go and r[0]!=r[-1]:
            go=False
            for i,s in enumerate(segs):
                if s[0]==r[-1]: r+=s[1:]
                elif s[-1]==r[-1]: r+=s[::-1][1:]
                else: continue
                segs.pop(i);go=True;break
        out.append(r)
    return out
def inner(e): return sum(1 for m in e.get('members',[]) if m.get('role')=='inner')
for e in json.load(open('camp.json'))['elements']:
    for r in rings(e):
        if len(r)>3: camps.append((min(p[0] for p in r),min(p[1] for p in r),max(p[0] for p in r),max(p[1] for p in r),r,e['tags'].get('name','')))
grid=collections.defaultdict(list)
for i,c in enumerate(camps):
    if c[2]-c[0]>.3 or c[3]-c[1]>.3: continue
    for a in range(int(c[0]*50)-1,int(c[2]*50)+1):
        for b in range(int(c[1]*50),int(c[3]*50)+1): grid[a,b].append(i)
def inring(x,y,r):
    w=False
    for i in range(len(r)-1):
        (a,b),(c,d)=r[i],r[i+1]
        if (b>y)!=(d>y) and x<(c-a)*(y-b)/(d-b)+a: w=not w
    return w
def campus(x,y):
    for i in grid.get((int(x*50)-(x<0 and x*50!=int(x*50)),int(y*50)),[]):
        c=camps[i]
        if c[0]<=x<=c[2] and c[1]<=y<=c[3] and inring(x,y,c[4]): return i
    return None
seen=set();out=[]
for k in range(1,6):
    for e in json.load(open(f'all{k}.json'))['elements']:
        key=e['type'][0]+str(e['id'])
        if key in seen: continue
        seen.add(key);t=e['tags'];rr=rings(e)
        if not rr or len(rr[0])<4: continue
        r=max(rr,key=len);n=len(r)-1;x=sum(p[0] for p in r[:n])/n;y=sum(p[1] for p in r[:n])/n
        c=campus(x,y);uni=re.match('university|college|dormitory',t.get('building',''))
        if not uni and c is None: continue
        out.append(dict(id=key,x=x,y=y,camp=c,name=t.get('name',''),b=t.get('building'),lev=t.get('building:levels'),h=t.get('height'),roof=t.get('roof:shape'),mat=t.get('building:material') or t.get('building:facade:material'),year=yr(t.get('start_date') or t.get('year_built') or t.get('construction_date')),sd=t.get('start_date'),holes=inner(e),ring=[[round(p[0],7),round(p[1],7)] for p in r]))
print(len(camps),'campuses',len(out),'halls',sum(1 for o in out if o['year']),'dated',sum(1 for o in out if o['name']),'named')
# Wikidata by name and place
fold=lambda s:re.sub(r'[^a-z0-9]+',' ',s.lower().replace("'",'')).strip()
wd={}
for f in('wd1.csv','wd2.csv'):
    for q in csv.DictReader(open(f,encoding='utf8')):
        m=re.match(r'Point\((\S+) (\S+)\)',q['c'])
        if m and re.match(r'\d{4}',q['y']): wd.setdefault(q['i'],[q['iLabel'],float(m[1]),float(m[2]),set()])[3].add(int(q['y'][:4]))
g=collections.defaultdict(list)
for o in out: g[round(o['x']*200),round(o['y']*200)].append(o)
STOP=set('the of and hall building center centre library university college house school for at'.split())
hit=new=agree=0;diff=[]
for i,(n,x,y,ys) in wd.items():
    a=set(fold(n).split())-STOP;best=None
    for dx in(-1,0,1):
        for dy in(-1,0,1):
            for o in g.get((round(x*200)+dx,round(y*200)+dy),[]):
                b=set(fold(o['name']).split())-STOP
                if not o['name']: continue
                d=math.hypot((o['x']-x)*88000*math.cos(math.radians(y))/.8,(o['y']-y)*111000)
                s=len(a&b)/max(1,min(len(a),len(b))) if a and b else 0
                if fold(n)==fold(o['name']): s=2
                elif not a or not b or len(a&b)<1 or len(a&b)/len(a|b)<.5: s=0
                if s and d<250 and (best is None or (s,-d)>best[0]): best=((s,-d),o)
    if best:
        hit+=1;o=best[1];o['wd']=min(ys)
        if o['year']: agree+=abs(o['year']-min(ys))<6;diff.append(o['year']-min(ys))
        else: new+=1
print(len(wd),'wikidata',hit,'met',new,'new; of',len(diff),'with both',agree,'agree within 5 y')
json.dump(out,open('halls.json','w'))
