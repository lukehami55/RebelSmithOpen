// Small shops often have no parking polygon. Use the door and the
// service drives to delimit the search, then measure repeated dividers.
// A wall, road offset or long stretch of asphalt alone cannot create bays.
import {straightRuns} from './aisles.js';
import {rectangle} from './storefront.js';
import {overlaps} from '../../../data/geography.js';
import {comesNear} from './stalls.js';

// Compare each stripe with both adjacent bays, clipping the vote of a
// bright bumper. Keep the same phase through worn paint or a parked car.
function dividers(photo,at,lo,hi,depths) {
  const step=.2,cols=[];
  for (let u=lo;u<=hi;u+=step) {
    let sum=0;
    for (const v of depths) for (let d=-2;d<=2;d++) {
      const a=photo(...at(u,v+d)),b=photo(...at(u-.75,v+d)),c=photo(...at(u+.75,v+d));
      if (!a || !b || !c || a.L<92 || a.ndvi>.14 || Math.abs(b.L-c.L)>32) continue;
      sum+=Math.max(0,Math.min(16,a.L-Math.max(b.L,c.L)-2));
    }
    cols.push(sum/(5*depths.length));
  }
  let best;
  for (let pitch=2.54;pitch<=3.02;pitch+=.02) for (let phase=lo;phase<lo+pitch;phase+=step) {
    const peaks=[];
    for (let t=phase;t<=hi;t+=pitch) {
      const i=Math.round((t-lo)/step);
      peaks.push(Math.max(cols[i] ?? 0,.85*(cols[i-1] ?? 0),.85*(cols[i+1] ?? 0)));
    }
    let first=-1,last=-1,n=0,score=0;
    for (let i=0;i<=peaks.length;i++) {
      if (i===peaks.length || first>=0 && i-last>3) {
        const value=score/(1+Math.abs(pitch-2.75)*.6);
        if (n>=6 && last-first>=5 && n>.65*(last-first) && (!best || value>best.value))
          best={value,pitch,start:phase+first*pitch,count:last-first};
        first=-1;n=score=0;
      }
      if (peaks[i]>=1.95) {
        if (first<0) first=i;
        last=i;n++;score+=Math.min(8,peaks[i]);
      }
    }
  }
  return best;
}

export function shopFrontages(tile,service,photo,open) {
  const banks=[],aprons=[],buildings=tile.buildingPlan?.buildings;
  if (!photo || !buildings?.length) return {banks,aprons};
  const byId=new Map(buildings.map(b=>[b.id,b]));
  for (const {door,id,kind} of tile.buildingPlan.frontage ?? []) {
    const b=byId.get(id);
    if (!door || !b?.reg?.ring || !/^(pad|retail|strip)$/.test(kind) || b.f?.area>1800) continue;
    const {x,z,dirX:nx,dirZ:nz}=door,ux=-nz,uz=nx;
    const at=(u,v)=>[x+u*ux+v*nx,z+u*uz+v*nz];
    const along=([a,c])=>(a-x)*ux+(c-z)*uz,across=([a,c])=>(a-x)*nx+(c-z)*nz;
    const wall=b.reg.ring.filter(q=>Math.abs(across(q))<.6).map(along);
    const left=Math.min(...wall),right=Math.max(...wall);
    if (!(left<=0 && right>=0 && right-left>=10 && right-left<=85)) continue;
    const box=[x-50,z-50,x+50,z+50],ways=tile.vectors.roads.filter(r=>!r.bridge && !r.tunnel && overlaps(r.box,box));
    const fuel=service.forecourts.find(c=>c.canopy.some(q=>Math.abs(along(q))<18 && across(q)>0 && across(q)<12));
    const free=(u,v)=>{
      const [a,c]=at(u,v);
      return open(a,c) && !ways.some(r=>comesNear(r.points,a,c,r.cls==='service'?(fuel?1.65:2.5):5));
    };
    const strip=(u0,u1,d,front=false)=>{
      const [a,c]=at((u0+u1)/2,d/2);
      aprons.push({...rectangle(a,c,nx,nz,d,u1-u0),door,front});
    };
    if (fuel) {
      // Keep the entrance walk behind the cross-drive, including two
      // protected corners outside the clear door opening.
      const d=1.6;
      let a=0,c=0;
      if (!free(0,d)) continue;
      while (a-1>=left && free(a-1,d)) a--;
      while (c+1<=right && free(c+1,d)) c++;
      if (c-a>=6) strip(a,c,d,true);
      continue;
    }
    const drives=[];
    for (const r of ways) {
      if (r.cls!=='service' || r.service && r.service!=='parking_aisle') continue;
      for (const q of straightRuns(r.points,17)) {
        if (Math.abs(q.dx*ux+q.dz*uz)<.996) continue;
        const a=[q.ax,q.az],c=[q.ax+q.dx*q.length,q.az+q.dz*q.length];
        const lo=Math.min(along(a),along(c)),hi=Math.max(along(a),along(c)),d=(across(a)+across(c))/2;
        if (lo<-5 && hi>5 && d>10 && d<38) drives.push({lo,hi,d});
      }
    }
    drives.sort((a,b)=>a.d-b.d);
    const first=drives[0];
    if (!first || first.d>15.8) continue;
    const depth=5.35,mid=first.d-6.85,walk=mid-depth/2;
    if (walk<1.65 || !free(0,walk)) continue;
    const fit=dividers(photo,at,Math.max(left-5,first.lo+3),Math.min(right+8,first.hi-3),[mid]);
    if (!fit || fit.start>0 || fit.start+fit.count*fit.pitch<0) continue;
    const make=(fit,centres,front=false)=>{
      const rows=centres.map(([v,head])=>{
        const stalls=[];
        for (let k=0;k<fit.count;k++) {
          const [a,c]=at(fit.start+(k+.5)*fit.pitch,v);
          stalls.push({x:a,z:c,ux,uz,fx:nx*head,fz:nz*head,k,pitch:fit.pitch,depth,
            support:true,frontage:front?door:null,paired:!front});
        }
        return {head,stalls,score:1,wall:front};
      });
      banks.push({key:'shop:'+id+(front?'|front':'|pair'),rows});
    };
    const start=fit.start,end=start+fit.pitch*fit.count;
    // Require a continuous landing across the whole run. Extend to the
    // corner only with enough unobstructed space for a return.
    let clear=true;
    for (let u=start+.5;u<end;u++) if (!free(u,walk-.25)) clear=false;
    if (!clear) continue;
    make(fit,[[mid,-1]],true);
    strip(Math.min(start,left),Math.max(end,right),walk);
    for (const [u,side] of [[left,-1],[right,1]]) {
      const extra=side<0?left-start:end-right;
      if (extra<2 || extra>9) continue;
      const w=Math.min(5,extra),d=Math.min(4,w);
      if (![.5,d].every(v=>free(u+side*(w-.3),-v))) continue;
      const [a,c]=at(u+side*w/2,-d/2);
      aprons.push({...rectangle(a,c,nx,nz,d,w),door});
      // A return to the rear wall sometimes serves a short side row.
      // A parallel lane and a separate set of dividers must both exist.
      const back=-Math.min(...b.reg.ring.map(across));
      if (back<10 || back>32) continue;
      const turn=(s,v)=>at(u+side*v,-s);
      const way=ways.find(r=>r.cls==='service' && [d,back].every(s=>
        comesNear(r.points,...turn(s,12),1.8)));
      if (!way) continue;
      const offset=5.95;
      const sideFit=dividers(photo,turn,d-.35,back+4,[offset]);
      if (!sideFit || sideFit.count<4) continue;
      const stalls=[];
      for (let k=0;k<sideFit.count;k++) {
        const s=sideFit.start+(k+.5)*sideFit.pitch;
        const [x,z]=turn(s,offset);
        stalls.push({x,z,ux:-nx,uz:-nz,fx:-ux*side,fz:-uz*side,k,pitch:sideFit.pitch,depth,support:true});
      }
      const length=sideFit.start+sideFit.pitch*sideFit.count-d;
      const width=offset-depth/2;
      if (![d,d+length/2,d+length].every(s=>free(u+side*width,-s))) continue;
      const [cx,cz]=turn(d+length/2,width/2);
      aprons.push({...rectangle(cx,cz,-nx,-nz,length,width),door});
      banks.push({key:'shop:'+id+'|return'+side,rows:[{head:side,stalls,score:1,wall:true}]});
    }
    const second=drives.find(q=>q.d-first.d>=16.6 && q.d-first.d<=20.6);
    if (!second) continue;
    const spine=(second.d+first.d)/2,centres=[spine-depth/2,spine+depth/2];
    const pair=dividers(photo,at,Math.max(first.lo,second.lo,left-14)+3.3,
      Math.min(first.hi,second.hi,right+14)-3.3,centres);
    if (pair) {
      make(pair,[[centres[0],1],[centres[1],-1]]);
      // At a through end, reserve the turning area between the two
      // parallel aisles. Faint transverse marks here are often shadows.
      const ends=[pair.start,pair.start+pair.pitch*pair.count];
      const turns=ends.flatMap((u,i)=>{
        const sign=i?1:-1;
        if (!ways.some(r=>r.cls==='service' && [first.d,spine,second.d].every(v=>
          [6,9,12,15].some(t=>comesNear(r.points,...at(u+sign*t,v),1.9))))) return [];
        return [rectangle(...at(u+sign*3.4,spine),ux,uz,6.7,2*depth)];
      });
      banks.at(-1).turns=turns;
    }
  }
  return {banks,aprons};
}
