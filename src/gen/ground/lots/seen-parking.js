// A detection has an axis, but no front. Keep its centre and both possible
// directions until the pavement, other parked cars and the kerb are known.
import {Bins} from './stalls.js';
import {hashPoint,rng} from '../../../core/rng.js';
import {fixedOf} from '../../../core/fixed.js';

// Half extents including the longer bodies the fleet can substitute. Truck
// cargo extends aft of its origin, so centre its envelope between the bumpers.
const HALF=[2.49,2.11,2.68,3.1,2.93,3.78],WIDTH=[.98,.92,1.01,1.02,1.03,1.23];
const paved=k=>k==='parking'||k==='hard'||k==='driveway';

function separates(p,q) {
  const x=q.x-p.x,z=q.z-p.z;
  const a=Math.abs(q.fx*p.fx+q.fz*p.fz),b=Math.abs(q.fx*p.fz-q.fz*p.fx);
  return Math.abs(x*p.fx+z*p.fz)>p.h+q.h*a+q.w*b+.13 ||
    Math.abs(z*p.fx-x*p.fz)>p.w+q.h*b+q.w*a+.13;
}

function overlaps(p,q) {
  return !separates(p,q)&&!separates(q,p);
}

// Sample the roof and bonnet. Use the lighter half for paint, since the
// windscreen and cast shadow can account for most of a dark car's pixels.
function finish(photo,x,z,fx,fz,random) {
  const patch=[],tap=(f,r)=>photo.color(x+f*fx-r*fz,z+f*fz+r*fx);
  for(const f of [-1.45,-.75,0,.75,1.45])for(const r of [-.42,0,.42]){
    const c=tap(f,r);
    if(c)patch.push(c);
  }
  if(patch.length<10)return null;
  const light=c=>(c[0]+c[1]+c[2])/3;
  patch.sort((a,b)=>light(a)-light(b));
  const [r,g,b]=[0,1,2].map(i=>patch.slice(5,-1).reduce((s,c)=>s+c[i],0)/(patch.length-6));
  const l=(r+g+b)/3;
  // Palette indices in parking.js. Reject blue-grey shadow as a colour.
  const paint=r>g*1.26&&r>b+18?12+(r<125?1:0):
    b>r+29&&b>g+15?10+(l<88?1:0):
    Math.max(r,g,b)-Math.min(r,g,b)>36?g>r?14:15:
    l>171?(l>198?0:1):l<89?(l<69?3:4):l<119?7:l<147?6:8;
  // Long continuous bright panels can support a van or box truck. Require
  // both ends and a break beyond them. Length alone cannot identify a make.
  const panel=f=>{
    const c=tap(f,0);
    return c&&Math.abs(light(c)-l)<32;
  };
  const long=panel(-2.4)&&panel(2.4)&&!panel(-4.2)&&!panel(4.2);
  const body=long&&l>186&&panel(-3)&&panel(3)?5:long?(l>170?4:3):
    random()<.43?2:random()<.23?1:0;
  return {paint,body};
}

function clear(tile,p,ground,display) {
  const {x,z,fx,fz,h,w}=p;
  for(let i=-Math.ceil(h);i<=Math.ceil(h);i++){
    const f=i*h/Math.ceil(h);
    for(const r of [-w,0,w]){
      const X=x+fx*f-fz*r,Z=z+fz*f+fx*r,k=tile.surfaceAt(X,Z);
      if(ground==='road'?k!=='road':ground==='driveway'?k!=='driveway':!paved(k)&&!(display&&k==='ground'))return false;
      if(tile.buildingDistance?.(X,Z)<.6)return false;
    }
  }
  return true;
}

function candidate(tile,q,kerbs,obstacles) {
  const {x,z,angle,score}=q,ground=tile.surfaceAt(x,z);
  if(ground!=='road'&&!paved(ground)&&!(q.display&&ground==='ground'))return null;
  const photo=tile.imagery,block=photo.blockAt(Math.floor(x/512),Math.floor(z/512));
  if(!block?.source?.startsWith('naip')||photo.ndvi(x,z)>.23)return null;
  const random=rng(hashPoint(...fixedOf(x,z,tile.origin),315));
  let fx=Math.cos(angle),fz=Math.sin(angle);
  if(ground==='road'){
    // Only a legal bay, with the same axis. Along a kerb follow traffic.
    const bay=kerbs.near(x,z,4).find(k=>{
      const dx=x-k.x,dz=z-k.z;
      return Math.abs(fx*k.fx+fz*k.fz)>.94&&Math.abs(dx*k.fx+dz*k.fz)<(k.curb?3.3:1.2)&&
        Math.abs(dx*k.fz-dz*k.fx)<(k.curb?.32:.62);
    });
    if(!bay)return null;
    fx=bay.fx;fz=bay.fz;
  }else{
    const end=f=>paved(tile.surfaceAt(x+fx*f,z+fz*f));
    const front=end(3.5),back=end(-3.5);
    const nose=front===back?.5:front?.19:.81;
    if(random()>nose){fx=-fx;fz=-fz;}
  }
  const look=finish(photo,x,z,fx,fz,random);
  if(!look)return null;
  const p={x,z,fx,fz,score,ground,...look};
  for(const body of [look.body,1]){
    p.body=body;p.h=HALF[body];p.w=WIDTH[body];
    if(!clear(tile,p,ground,q.display))continue;
    if(obstacles.some(x,z,17,k=>overlaps(p,k)))continue;
    return p;
  }
  return null;
}

// A local winner, independent of which tile owns its neighbours. Do not
// greedily cascade rejections down a row beyond the shared picture margin.
export function seenParking(tile,stalls,kerbBays) {
  const calls=tile.readCars(tile,kerbBays);
  if(!calls.length)return {stalls,rows:[],seen:[]};
  const kerbs=new Bins(),obstacles=new Bins(),all=new Bins(),winners=new Bins();
  for(const p of kerbBays)kerbs.add(p);
  for(const p of stalls)if(p.occupancy===0||['rig','tow','corral','hatch'].includes(p.kind))
    obstacles.add({...p,h:(p.depth??6)/2,w:(p.pitch??2.6)/2});
  for(const c of tile.buildingPlan?.covers??[])for(const [x,z] of c.posts??[])
    obstacles.add({x,z,fx:1,fz:0,h:.23,w:.23});
  for(const p of tile.parking.lamps??[])obstacles.add({x:p.x,z:p.z,fx:1,fz:0,h:.25,w:.25});
  // Half-open ownership comes from the common, subpixel centre, before
  // the road snap, body fit and truck's offset from its axle midpoint.
  // Keep a conservative reservation across the boundary even when this
  // tile has drawn a different lamp or island there. Only the owner fits.
  const candidates=[],reservations=new Bins(),bounds=tile.bounds;
  const wins=(q,p)=>q.score>p.score||q.score===p.score&&(q.x<p.x||q.x===p.x&&q.z<p.z);
  for(const q of calls){
    const {x,z,score,angle}=q;
    if(bounds&&(x<bounds[0]||z<bounds[1]||x>=bounds[2]||z>=bounds[3])){
      // Longest half length plus the maximum turn onto a legal kerb.
      if(x>=bounds[0]-8&&z>=bounds[1]-8&&x<bounds[2]+8&&z<bounds[3]+8)
        reservations.add({x,z,score,fx:Math.cos(angle),fz:Math.sin(angle),h:4,w:2.48});
      continue;
    }
    const p=candidate(tile,q,kerbs,obstacles);
    if(p){all.add(p);candidates.push(p);}
  }
  const seen=candidates.filter(p=>!all.some(p.x,p.z,9,q=>wins(q,p)&&overlaps(p,q))&&
    !reservations.some(p.x,p.z,9,q=>wins(q,p)&&overlaps(p,q)));
  for(const p of seen)winners.add(p);
  // A repeated crosswise row is stronger evidence than a guessed comb of
  // white lines. Leave reserved markings and isolated bad parking alone.
  const wrong=new Set();
  for(const bay of tile.parking.stalls){
    if(bay.kind||!bay.row)continue;
    const nearby=winners.near(bay.x,bay.z,7).filter(p=>p.ground!=='road'&&p.ground!=='driveway'&&
      Math.hypot(p.x-bay.x,p.z-bay.z)<7&&Math.abs(p.fx*bay.fx+p.fz*bay.fz)<.87);
    if(nearby.some(p=>Math.hypot(p.x-bay.x,p.z-bay.z)<3.6&&nearby.some(q=>q!==p&&
      Math.abs(p.fx*q.fx+p.fz*q.fz)>.95&&Math.abs((q.x-p.x)*p.fx+(q.z-p.z)*p.fz)<1.45)))wrong.add(bay);
  }
  // Leave legal empty stalls for the old demand draw. Include the worst
  // possible jitter and body in its clearance, even across a tile boundary.
  const kept=stalls.filter(p=>{
    if(wrong.has(p))return false;
    if(p.kind==='rig'||p.kind==='tow')return true;
    const envelope={...p,h:p.curb?3.3:3.5,w:p.curb?1.18:1.4};
    return !winners.some(p.x,p.z,9,q=>overlaps(envelope,q))&&
      !reservations.some(p.x,p.z,9,q=>overlaps(envelope,q));
  });
  // Two neighbours at a plausible bay interval establish a row without
  // paint. Record the occupied bays only. Never draw invented stripes.
  const rows=[],mapped=new Bins();
  for(const p of tile.parking.stalls)if(!wrong.has(p))mapped.add(p);
  for(const p of seen){
    if(p.ground==='driveway'||p.ground==='road'||p.ground==='ground')continue;
    if(mapped.some(p.x,p.z,3,q=>Math.hypot(q.x-p.x,q.z-p.z)<2.25))continue;
    const pitches=[];
    for(const q of winners.near(p.x,p.z,8)){
      const x=q.x-p.x,z=q.z-p.z,d=Math.abs(x*p.fz-z*p.fx);
      if(d>2.15&&d<7.5&&Math.abs(x*p.fx+z*p.fz)<1.4&&Math.abs(q.fx*p.fx+q.fz*p.fz)>.95)
        pitches.push(d/Math.max(1,Math.round(d/2.85)));
    }
    if(pitches.length>=2)rows.push({x:p.x,z:p.z,fx:p.fx,fz:p.fz,ux:-p.fz,uz:p.fx,
      pitch:Math.max(2.35,Math.min(3.65,Math.min(...pitches))),depth:Math.max(5.4,p.h*2+.25)});
  }
  // Test the actual dividers, including a shared end stripe. A single car
  // parked across two bays removes the offending line, not the whole row.
  const crosses=(x,z,fx,fz,h,w)=>{
    const line={x,z,fx,fz,h,w};
    return reservations.some(x,z,h+5,p=>overlaps(line,p))||winners.some(x,z,h+5,p=>p.ground!=='road'&&p.ground!=='driveway'&&
      overlaps(line,{...p,h:p.h-.42,w:p.w-.25}));
  };
  return {stalls:kept,rows,seen,wrong,crosses};
}
