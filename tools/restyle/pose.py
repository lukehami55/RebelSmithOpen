# From the viewer's own reconstruction: focal length, lens bend, pitch, roll and heading of each photograph; writes the straightened 16:9 picture and pose.json.
import json,sys,numpy as np,cv2,os
D=os.path.dirname(os.path.abspath(__file__))+'/../ref/'
S=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/sites.json'))
out={}
def find(o,i):
    if isinstance(o,dict):
        if str(o.get('id'))==i and 'computed_rotation' in o: return o
        for v in o.values():
            r=find(v,i)
            if r: return r
    if isinstance(o,list):
        for v in o:
            r=find(v,i)
            if r: return r
for k,s in S.items():
    m=json.load(open(D+f'photos/{k}.meta.json'));im=cv2.imread(D+f'photos/{k}.jpg');h,w=im.shape[:2];node=None;by=m['by']
    for t in m['meta']:
        try: node=find(json.loads(t),m['id'])
        except Exception: pass
        if node: break
    e=json.load(open(D+f'photos/{k}.json'))
    r=node and node.get('computed_rotation');cp=(node or {}).get('camera_parameters') or [];ct=(node or {}).get('camera_type')
    f=cp[0] if cp else .8;k1,k2=(cp+[0,0,0])[1:3]
    if 'f' in s: f,k1,k2=s['f'],0,0
    lat,lon=e['lat'],e['lon'];head=e['h'];pitch=roll=0
    if r:
        R=cv2.Rodrigues(np.array(r,float))[0] # world (east,north,up) to camera (right,down,forward)
        F=R.T@np.array([0,0,1.]);RT=R.T@np.array([1.,0,0]);DN=R.T@np.array([0,1.,0])
        head=np.degrees(np.arctan2(F[0],F[1]))%360;pitch=np.degrees(np.arcsin(F[2]))
        roll=np.degrees(np.arctan2(-RT[2],-DN[2])) # clockwise lean of the camera
        if abs(roll)>90: roll-=np.sign(roll)*180
        g=node.get('computed_geometry')
        if g: lon,lat=g['coordinates']
    M=max(w,h);K=np.array([[f*M,0,w/2],[0,f*M,h/2],[0,0,1.]])
    if ct=='fisheye': 
        f2=f*.8;K2=np.array([[f2*M,0,w/2],[0,f2*M,h/2],[0,0,1.]]);im=cv2.fisheye.undistortImage(im,K,np.array([k1,k2,0,0.]),Knew=K2);f=f2
    else:
        im=cv2.undistort(im,K,np.array([k1,k2,0,0.]),None,K)
    # 16:9 window, zoomed past the bent corners, its height placed by hand (away from bonnets)
    z=s.get('zoom',1.);cw=int(w/z);ch=int(round(cw*9/16));
    if ch>h: ch=h;cw=int(round(h*16/9))
    x0=(w-cw)//2;y0=int((h-ch)*s.get('top',.5))
    crop=im[y0:y0+ch,x0:x0+cw];q=1600/cw
    cv2.imwrite(D+f'{k}.png',cv2.resize(crop,(1600,900),interpolation=cv2.INTER_AREA if q<1 else cv2.INTER_CUBIC))
    full=[w*q,h*q,x0*q,y0*q];t=s.get('t',e['t'])
    import datetime
    d=datetime.datetime.fromtimestamp(t/1000,datetime.UTC);doy=d.timetuple().tm_yday+d.hour/24
    out[k]=dict(lat=lat,lon=lon,heading=round(float(s.get('h',head)),2),pitch=round(float(pitch),2),roll=round(float(roll),2),vfov=round(float(np.degrees(2*np.arctan(h/2/(f*M)))),2),full=[round(float(v),1) for v in full],season=round(doy/365,3),hour=round((d.hour+d.minute/60+lon/15)%24,2),sky=s['sky'],side=s.get('side',0),by=(node or {}).get('creator',{}).get('username') or by,date=str(d.date()))
    print(k,out[k],ct,(w,h),[round(c,3) for c in cp])
json.dump(out,open(D+'pose.json','w'),indent=1)
