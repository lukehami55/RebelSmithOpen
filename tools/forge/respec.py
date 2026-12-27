# respec.py specs.js class ... : the numbers worked out by spec.py put into the game's table of types.
import sys,json,re
f=sys.argv[1];s=open(f,encoding='utf8',newline='').read();crlf='\r\n' in s;s=s.replace('\r\n','\n')
def end(t,i):  # end of the value that starts at i
    d=0;q=None
    while True:
        c=t[i]
        if q: q=None if c==q else q
        elif c in "'\"": q=c
        elif c in '[{(': d+=1
        elif c in ']})':
            if d==0: return i
            d-=1
        elif c==',' and d==0: return i
        i+=1
def num(v):
    if isinstance(v,list): return '['+','.join(num(q) for q in v)+']'
    if v is None: return 'null'
    if isinstance(v,str): return f"'{v}'"
    t=f'{v:.3f}'.rstrip('0').rstrip('.');return re.sub(r'^(-?)0\.',r'\1.',t) if t not in('-0','') else '0'
def put(t,k,v,add=True):
    d=0
    for m in re.finditer(r'(?<![\w.])'+k+':',t):
        h=t[:m.start()]
        if h.count('{')+h.count('[')-h.count('}')-h.count(']')!=1: continue
        j=end(t,m.end());return t[:m.end()]+v+t[j:] if v is not None else t[:m.start()]+t[j+1:]
    return t if v is None or not add else t.rstrip()[:-1]+f',{k}:{v}}}'
for n in sys.argv[2:]:
    o=json.load(open(f'out/{n}.json'));a=s.index(f'\n  {n}:D(')+len(f'\n  {n}:D(');b=s.index('}),\n',a)+1;t=s[a:b]
    for k in ('lamp','tails'):
        m=re.search(k+r':\{',t);i=m.end()-1;j=end(t,i);u=t[i:j]
        for q,v in o[k].items(): u=put(u,q,num(v))
        t=t[:i]+u+t[j:]
    for k,v in o.items():
        if k in ('lamp','tails','forged'): continue
        t=put(t,k,num(v))
    t=put(t,'wing',None);t=put(t,'crown',num(o['crown']));s=s[:a]+t+s[b:]
open(f,'w',encoding='utf8',newline='').write(s.replace('\n','\r\n') if crlf else s)
