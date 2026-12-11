"""Cross-section readout: truth line crossings vs candidate paint along the normal at a point.
    python tools/kit/xsec.py <place> <cand_dir>... --at x z tx tz [--half 20]"""
import sys, json, numpy as np
RS = __import__('os').environ.get('REBELSMITH_ROOT', __import__('os').path.abspath('..'))  # the folder that holds the worktrees
TAG={'nwblvd':'nwblvd@2025','basslake-nw':'basslake-nw@2025','zachary':'zachary@2022','larch':'larch@2025'}
a=sys.argv[1:];i=a.index('--at');x,z,tx,tz=map(float,a[i+1:i+5]);place=a[0];cands=a[1:i]
half=float(a[a.index('--half')+1]) if '--half' in a else 20
n=np.array([-tz,tx]);t=np.array([tx,tz]);c=np.array([x,z])
def cross(p,q):
    p=np.array(p)-c;q=np.array(q)-c;ap=p@t;aq=q@t
    if (ap>0)==(aq>0) or ap==aq: return None
    f=ap/(ap-aq);r=p+(q-p)*f;return float(r@n)
L=json.load(open(f'{RS}/roads-t2/tools/truth/labels/v2/{TAG[place]}.json'))
out=[]
for o in L['objects']:
    segs=[]
    for r in o.get('runs',[]):
        if r.get('line'): segs+=[(r['line'][k],r['line'][k+1],r['pattern']) for k in range(len(r['line'])-1)]
        for d in r.get('dashes',[]): segs.append((d[0],d[1],r['pattern']))
    if 'line' in o: segs+=[(o['line'][k],o['line'][k+1],o['type']) for k in range(len(o['line'])-1)]
    for p,q,pat in segs:
        # extend dashes so a gap still reports the line (+-6 m along)
        u=cross(p,q)
        if u is None and pat in ('dashed','dotted'):
            p2=np.array(p);q2=np.array(q);d=(q2-p2)/max(1e-6,np.linalg.norm(q2-p2));u=cross(p2-d*6,q2+d*6)
        if u is not None and abs(u)<half: out.append((round(u,2),o['type'],o.get('colour',''),pat,o['id']))
print('truth:');[print('  ',*r) for r in sorted(set(out))]
for d in cands:
    T=np.fromfile(f'{d}/tris.bin',np.float32).reshape(-1,8)
    us=[]
    for r in T:
        P=r[:6].reshape(3,2);cl=int(r[6])
        # sample the normal line at 5 cm: inside-triangle test
        pass
    # rasterise along the normal
    S=np.arange(-half,half,0.05);pts=c+S[:,None]*n
    lab=np.zeros(len(S),int)
    A=T[:,0:2];B=T[:,2:4];C=T[:,4:6]
    for k,pp in enumerate(pts):
        v0=C-A;v1=B-A;v2=pp-A
        d00=(v0*v0).sum(1);d01=(v0*v1).sum(1);d11=(v1*v1).sum(1);d20=(v2*v0).sum(1);d21=(v2*v1).sum(1)
        den=d00*d11-d01*d01+1e-12;v=(d11*d20-d01*d21)/den;w=(d00*d21-d01*d20)/den
        m=(v>=-1e-4)&(w>=-1e-4)&(v+w<=1+1e-4)&(np.abs(d00*d11-d01*d01)>1e-8)
        if m.any(): lab[k]=int(T[m,6].max())
    runs=[];k=0
    while k<len(S):
        j=k
        while j+1<len(S) and lab[j+1]==lab[k]: j+=1
        runs.append((round(S[k],2),round(S[j],2),lab[k]));k=j+1
    print(d.split('/')[-2] if d.endswith('cand') else d.split('/')[-1],' '.join(f'[{a:.2f},{b:.2f}]{l}' for a,b,l in runs if l>=20))
