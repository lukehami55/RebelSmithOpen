# Age by outline, name, kind and the homes around: a softmax, tried with whole campuses left out.
import json,re,math,collections,numpy as np,sys
D=json.load(open('shapes-dated.json'));cls=lambda y:0 if y<1946 else 1 if y<1986 else 2
Y=np.array([cls(o['year']) for o in D])
# Whole campuses are left out together: a hall is never judged by its neighbours.
grp=np.array([(round(o['x']*4)*7919+round(o['y']*4)*104729)%10 for o in D])
fold=lambda s:re.sub(r'[^a-z0-9]+',' ',re.sub(r"['’]",'',(s or '').lower())).strip()
def words(o): return set(fold(o['name']).split())
# words seen on many campuses, none of them a place or person's by count over cells
def vocab(idx,least=12):
    c=collections.defaultdict(set)
    for i in idx:
        for w in words(D[i]):
            if len(w)>2 and not w.isdigit(): c[w].add((round(D[i]['x']*4),round(D[i]['y']*4)))
    return sorted(w for w,s in c.items() if len(s)>=least)
def geo(o):
    a=max(130,o['area']);L=o['lev'];f={}
    la=math.log(a/1500);f['la']=la;f['la2']=la*la;f['wid']=math.log(max(8,o['wid'])/22);f['wid2']=f['wid']**2;f['asp']=math.log(o['len']/max(4,o['wid']));f['fill']=o['fill']-.8
    c=o['corners'];f['corn']=math.log(c/10);f['cden']=math.log(c/math.sqrt(a)*4);f['twin']=o['twin']>.85;f['twinp']=o['twin']>.85 and a<3600;f['per']=math.log(o['per']/math.sqrt(a)/4)
    f['skew']=min(1,o['skew']*4);f['obt']=min(1,o['obt']/6);f['short']=min(1,o['short']/c*2);f['holes']=min(1,o['holes']);f['box']=c==4
    f['L?']=L==0;f['L1']=L==1;f['L2']=L==2;f['L3']=L==3;f['L4']=L in(4,5);f['L6']=L in (6,7);f['L8']=L>=8
    H=o['ht'];f['H']=H>0;f['fh']=(min(6,max(2.5,H/L))-4) if H and L else 0
    r=o['roof'];f['flat']=r=='flat';f['steep']=bool(re.match('gabled|hipped|gambrel|mansard',r));f['rother']=bool(r) and not f['flat'] and not f['steep']
    h=o['home'] or 1965;f['hOld']=(min(h,1990)-1960)/20;f['hPre']=h<1945;f['hNew']=h>1985
    f['glass']=bool(re.search('glass|metal',o['mat']));f['brick']='brick' in o['mat'];f['stone']=bool(re.search('stone|limestone|granite',o['mat']));f['conc']='concrete' in o['mat']
    f['noname']=not o['name']
    for u in('hall','lab','main','library','union','arts','rec','museum'):
        f['u:'+u]=o['use']==u;f['ua:'+u]=(o['use']==u)*la
    f['greek']=o['greek'];f['k:dorm']=o['kind']=='dormitory';f['k:yes']=o['kind']=='yes'
    f['hall1']='hall' in words(o)
    return {k:float(v) for k,v in f.items()}
G=[geo(o) for o in D];gk=list(G[0])
XG=np.array([[g[k] for k in gk] for g in G])
def design(idx,V):
    W=np.array([[w in s for w in V] for s in (words(D[i]) for i in idx)],float) if V else np.zeros((len(idx),0))
    return np.hstack([np.ones((len(idx),1)),XG[idx],W])
def fit(X,y,l2,ng):
    n,d=X.shape;B=np.zeros((d,3));T=np.eye(3)[y];R=np.full(d,l2[0]);R[0]=.01;R[1+ng:]=l2[1]
    lip=.5*np.linalg.norm(X,2)**2+R.max();Z=B.copy();t=1
    for it in range(500):
        P=X@Z;P=np.exp(P-P.max(1,keepdims=True));P/=P.sum(1,keepdims=True)
        g=X.T@(P-T)+R[:,None]*Z;N=Z-g/lip;t2=(1+math.sqrt(1+4*t*t))/2;Z=N+(t-1)/t2*(N-B);B=N;t=t2
    return B
prob=lambda X,B:(lambda P:P/P.sum(1,keepdims=True))(np.exp(X@B-(X@B).max(1,keepdims=True)))
def cv(l2=(3,3),least=12,use=True):
    P=np.zeros((len(D),3))
    for g in range(10):
        tr=np.where(grp!=g)[0];te=np.where(grp==g)[0]
        if not len(te): continue
        V=vocab(tr,least) if use else [];B=fit(design(tr,V),Y[tr],l2,len(gk));P[te]=prob(design(te,V),B)
    return P
def show(n,P):
    a=P.argmax(1);m=np.zeros((3,3),int);np.add.at(m,(Y,a),1)
    print(n,'right %.3f'%(a==Y).mean(),'far %.3f'%(abs(a-Y)==2).mean(),'logloss %.3f'%-np.log(P[np.arange(len(Y)),Y]+1e-9).mean(),'new: prec %.2f rec %.2f'%(m[2,2]/max(1,m[:,2].sum()),m[2,2]/m[2].sum()),m.tolist())
if __name__=='__main__':
    C=np.array([['old','mid','new'].index(o['cur']) for o in D]);show('the old rule',np.eye(3)[C]*.9+.03)
