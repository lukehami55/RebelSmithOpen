"""Reads parts of USGS historical topographic sheets (public domain) straight from their tiles."""
import struct,io,urllib.request,math,time
import numpy as np
from PIL import Image
from pyproj import CRS,Transformer
def get(url,a,n,tries=4):
    for k in range(tries):
        try:
            r=urllib.request.Request(url,headers={'Range':f'bytes={a}-{a+n-1}','User-Agent':'building-material-survey/1.0'})
            with urllib.request.urlopen(r,timeout=30) as f: return f.read()
        except Exception as e:
            if k==tries-1: raise
            time.sleep(1+2*k)
class Sheet:
    def __init__(s,url):
        s.url=url;s.read=0;h=s.get(0,65536);o='<' if h[:2]==b'II' else '>';s.t={}
        def at(p,n):
            return h[p:p+n] if p+n<=len(h) else s.get(p,n)
        p=struct.unpack(o+'I',h[4:8])[0];n=struct.unpack(o+'H',at(p,2))[0];d=at(p+2,12*n)
        for i in range(n):
            t,ty,c,v=struct.unpack(o+'HHII',d[i*12:i*12+12]);f={1:'B',2:'s',3:'H',4:'I',5:'II',7:'B',12:'d'}.get(ty)
            if not f: continue
            z=struct.calcsize('<'+f)*c;raw=d[i*12+8:i*12+8+z] if z<=4 else at(v,z)
            s.t[t]=raw if ty==2 else struct.unpack(o+f*c,raw)
        T=s.t;s.w,s.h=T[256][0],T[257][0]
        if 322 not in T: raise ValueError('strips')
        s.tw,s.th=T[322][0],T[323][0];s.nx=(s.w+s.tw-1)//s.tw
        k=T[34735];g={k[i]:(k[i+3] if k[i+1]==0 else T[k[i+1]][k[i+3]:k[i+3]+k[i+2]]) for i in range(4,len(k),4)};s.g=g
        num=lambda q,z=0:(g[q][0] if q in g and not isinstance(g[q],int) else z)
        ct=g.get(3075);e='+datum=NAD27' if g.get(2048) in(4267,None) or b'NAD27' in str(g).encode() else '+datum=NAD83'
        if g.get(3072) not in(None,32767): c=CRS.from_epsg(g[3072])
        elif ct in(22,1): c=CRS.from_proj4(('+proj=poly' if ct==22 else '+proj=tmerc')+f' +lat_0={num(3081)} +lon_0={num(3080) or num(3088)} +x_0={num(3082)} +y_0={num(3083)} +k={num(3092,1)} +ellps=clrk66 +units=m')
        elif ct==8: c=CRS.from_proj4(f'+proj=lcc +lat_1={num(3078)} +lat_2={num(3079)} +lat_0={num(3085) or num(3081)} +lon_0={num(3084) or num(3080)} +x_0={num(3086) or num(3082)} +y_0={num(3087) or num(3083)} +ellps=clrk66 +units=m')
        else: raise ValueError(f'projection {g.get(3072)} {ct}')
        s.crs=c;p=c.to_proj4();
        s.own=Transformer.from_crs(CRS.from_proj4('+proj=longlat +ellps=clrk66' if 'clrk66' in p or 'NAD27' in p else '+proj=longlat +ellps=GRS80'),CRS.from_proj4(p.replace('+datum=NAD27','+ellps=clrk66')),always_xy=True)
        s.shift=Transformer.from_crs(CRS.from_proj4('+proj=longlat +datum=WGS84'),CRS.from_proj4('+proj=longlat +ellps=clrk66 +towgs84=-8,160,176' if 'clrk66' in p or 'NAD27' in p else '+proj=longlat +ellps=GRS80 +towgs84=0,0,0'),always_xy=True)
        s.sx,s.sy=T[33550][:2];s.x0,s.y0=T[33922][3]-T[33922][0]*s.sx,T[33922][4]+T[33922][1]*s.sy
        s.cache={}
    def get(s,a,n): s.read+=n;return get(s.url,a,n)
    def px(s,lon,lat):
        a,b=s.shift.transform(lon,lat);x,y=s.own.transform(a,b);return (np.asarray(x)-s.x0)/s.sx,(s.y0-np.asarray(y))/s.sy
    def raw(s,lon,lat):
        x,y=s.own.transform(lon,lat);return (np.asarray(x)-s.x0)/s.sx,(s.y0-np.asarray(y))/s.sy
    def tile(s,i,j):
        if (i,j) not in s.cache:
            if not (0<=i<s.nx and 0<=j*s.th<s.h): return None
            k=j*s.nx+i;n=s.t[325][k];b=s.get(s.t[324][k],n) if n else b''
            if s.t[259][0]==7 and b:
                q=s.t.get(347);b=b[:2]+bytes(q)[2:-2]+b[2:] if q else b
                im=Image.open(io.BytesIO(b))
                if s.t[262][0]==2 and len(s.t[258])==3: im.info.pop('jfif',None);im.info['adobe_transform']=0
                im=im.convert('RGB')
            elif not b: im=Image.new('RGB',(s.tw,s.th),(255,255,255))
            elif s.t[259][0] in(8,32946,5):
                import zlib
                if s.t[259][0]==5: raise ValueError('lzw')
                a=np.frombuffer(zlib.decompress(b),np.uint8).reshape(s.th,s.tw,-1)
                if s.t.get(317,(1,))[0]==2: a=np.cumsum(a.astype(np.uint8),1,dtype=np.uint8)
                if s.t[262][0]==3:
                    m=np.array(s.t[320]).reshape(3,-1).T//256;a=m[a[...,0]].astype(np.uint8)
                im=Image.fromarray(a[...,:3] if a.shape[2]>=3 else np.repeat(a,3,2))
            else: raise ValueError(f'compression {s.t[259][0]}')
            s.cache[i,j]=im
        return s.cache[i,j]
    def crop(s,x0,y0,x1,y1):
        x0,y0,x1,y1=map(int,(math.floor(x0),math.floor(y0),math.ceil(x1),math.ceil(y1)));o=Image.new('RGB',(x1-x0,y1-y0),(255,255,255))
        for j in range(y0//s.th,(y1-1)//s.th+1):
            for i in range(x0//s.tw,(x1-1)//s.tw+1):
                t=s.tile(i,j)
                if t: o.paste(t,(i*s.tw-x0,j*s.th-y0))
        return o,x0,y0
