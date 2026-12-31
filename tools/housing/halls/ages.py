# The same with the old map sheets: how much ink stands inside today's outline on a sheet of a known year. Run alone it is the test (README.md).
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shape import *
import numpy as np
def rows(f):
    R=collections.defaultdict(list)
    for l in open(f,encoding='utf8'):
        p=l.rstrip('\n').split('|')
        if len(p)<14: continue
        n=lambda i:int(p[i]) if p[i] else 0
        R[p[0]].append(dict(scan=n(1),scale=n(2),date=n(3),field=n(4),photo=n(5),rev=n(6),imp=n(7),black=float(p[8]),purple=float(p[9]),off=float(p[10]),still=float(p[11]),ring=float(p[12]),tint=float(p[13])))
    return R
R=rows('ink.txt')
Yr=np.array([o['year'] for o in D]);E=np.array([1000,1890,1905,1915,1922,1928,1934,1940,1946,1951,1956,1960,1964,1968,1972,1976,1981,1986,1991,1996,2001,2006,2011,2016,2030]);nb=len(E)-1;bc=np.digitize(Yr,E)-1;kb=np.array([cls(e) for e in E[:-1]])
S=[0,.03,.1,.2,.35,.5,.65,.8,1.001]
ctx=lambda s,a:(0 if s['tint']<.15 else 1 if s['tint']<.4 else 2)*2+(a>1400)
def tables(tr):
    T=np.zeros((6,2,8))+.5
    for i in tr:
        for s in R.get(D[i]['id'],[]):
            t=s['field'] or s['date'];y=D[i]['year']
            if abs(y-t)<3 or s['rev'] and t<y<=s['rev']: continue
            T[ctx(s,D[i]['area']),int(y<=t),np.digitize(min(1,s['black']+s['purple']),S)-1]+=1
    # tables lean on the one of all grounds
    return T/T.sum(2,keepdims=True)
def like(i,T,soft=.8):
    l=np.zeros(nb);mid=(E[:-1]+E[1:])/2
    for s in R.get(D[i]['id'],[]):
        t=s['field'] or s['date'];b=np.digitize(min(1,s['black']+s['purple']),S)-1;c=ctx(s,D[i]['area']);inn,out=np.log(T[c,1,b]),np.log(T[c,0,b])
        w=1/(1+np.exp(np.clip((mid-t)/2,-30,30)))              # stood when the sheet was drawn
        q=w*inn+(1-w)*out
        if s['rev'] and s['rev']>t:
            u=1/(1+np.exp(np.clip((mid-s['rev'])/2,-30,30)))-w # came between the drawing and the correction from later photographs
            pp=s['purple']>.3 and s['purple']>s['black'];q+=u*((inn if pp else (inn+out)/2)-out)
            if pp: q-=1.2*w
        l+=soft*q
    return l
def post(P,soft=.8):
    A=np.zeros_like(P);yr=np.zeros(len(D));M=np.zeros((len(D),nb))
    for g in range(10):
        tr=np.where(grp!=g)[0];T=tables(tr);h=np.bincount(bc[tr],minlength=nb)+1.;w=np.array([h[k]/h[kb==kb[k]].sum() for k in range(nb)])
        for i in np.where(grp==g)[0]:
            l=np.log(P[i][kb]*w+1e-9)+like(i,T,soft);l=np.exp(l-l.max());l/=l.sum();M[i]=l;A[i]=[l[kb==k].sum() for k in range(3)]
    return A,M
if __name__=='__main__':
    P0=cv((3,5),12)
    C=np.array([['old','mid','new'].index(o['cur']) for o in D]);show('the old rule',np.eye(3)[C]*.9+.03);show('shape+name',P0)
    for soft in(.6,.8,1): show(f'sheets too {soft}',post(P0,soft)[0])
    A,M=post(P0);show('sheets, flat prior',post(np.ones_like(P0)/3)[0]);has=np.array([len(R.get(o['id'],[])) for o in D]);print('halls by sheets',np.bincount(has))
    for k in range(4): 
        m=has==k;print(k,'sheets:',m.sum(),'right %.3f'%(A.argmax(1)==Y)[m].mean())
    c=A.max(1)
    for a in(.5,.6,.7,.8,.9): m=c>a;print('surer than',a,'%.2f'%m.mean(),'right %.3f'%(A.argmax(1)==Y)[m].mean())
