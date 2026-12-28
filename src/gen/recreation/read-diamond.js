// Read: where home plate is, how big the infield is and whether it is skinned.
import {centroid,makeFrame,insideRing,insideShape,rectFrame} from './geometry.js';
import {patch,ridge} from './evidence.js';
import {decide} from '../../world/feature-evidence.js';
import {infieldTemplate} from './plan-diamond.js';
import {choosePlate,plateCandidates} from './locate-plate.js';
import {outfieldArc,outfieldLine} from './outfield.js';
import {oncePerPicture} from '../ground/pixels.js';

const unit=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1;return [(b[0]-a[0])/l,(b[1]-a[1])/l,l];};

/** Drop vertices that hardly bend, so long foul lines are single edges. */
function simplify(ring,tolerance=.09) {
  let out=ring.slice();
  for (let pass=0;pass<4;pass++) {
    const next=out.filter((p,i)=>{
      const a=out[(i+out.length-1)%out.length],b=out[(i+1)%out.length],u=unit(a,p),v=unit(p,b);
      return Math.abs(u[0]*v[1]-u[1]*v[0])>tolerance || u[0]*v[0]+u[1]*v[1]<0;
    });
    if (next.length<3 || next.length===out.length) break;
    out=next;
  }
  return out;
}

/** Square corners between two long edges: {x,z, bx,bz (bisector into the field), square, reach}. */
export function homeCorners(outer) {
  const ring=simplify(outer),n=ring.length,out=[];
  const centre=ring.reduce((s,p)=>[s[0]+p[0]/n,s[1]+p[1]/n],[0,0]);
  for (let i=0;i<n;i++) for (let gap=0;gap<=2;gap++) {
    const tail=(i+gap)%n,before=ring[(i+n-1)%n],after=ring[(tail+1)%n],p=ring[i],q=ring[tail];
    let chamfer=0;
    for (let k=0;k<gap;k++) chamfer+=unit(ring[(i+k)%n],ring[(i+k+1)%n])[2];
    if (gap && (chamfer>24 || n<gap+3)) continue;
    const u=unit(p,before),v=unit(q,after);
    if (Math.min(u[2],v[2])<16) continue;
    const dot=u[0]*v[0]+u[1]*v[1];
    if (Math.abs(dot)>.3) continue;
    // Where the two edges, carried on, would meet.
    const cross=u[0]*v[1]-u[1]*v[0],t=((q[0]-p[0])*v[1]-(q[1]-p[1])*v[0])/cross,x=p[0]+u[0]*t,z=p[1]+u[1]*t;
    if (Math.hypot(x-p[0],z-p[1])>20) continue;
    let bx=u[0]+v[0],bz=u[1]+v[1];
    const l=Math.hypot(bx,bz);
    bx/=l;bz/=l;
    if (!insideRing(x+bx*18,z+bz*18,outer) && !insideRing(x+bx*30,z+bz*30,outer)) continue;
    out.push({x,z,bx,bz,square:1-Math.abs(dot),reach:Math.min(u[2],v[2]),far:Math.hypot(centre[0]-x,centre[1]-z)});
  }
  if (!out.length) {
    const f=rectFrame(outer);
    for (const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      const [x,z]=f.at(a*f.hu,b*f.hv),dx=-(f.ux*a-f.uz*b)/Math.SQRT2,dz=-(f.uz*a+f.ux*b)/Math.SQRT2;
      out.push({x,z,bx:dx,bz:dz,square:.5,reach:f.hv*2,far:0});
    }
  }
  // The sharpest square corner, and the one farthest from the middle of the outfield arc.
  return out.sort((a,b)=>(b.square*30+b.reach*.3+b.far*.2)-(a.square*30+a.reach*.3+a.far*.2)).slice(0,2);
}

/** -> {home:[x,z], bx,bz, base, arc, foul, grass, score, sure} */
export function readDiamond(tile,pitch) {
  const {outer}=pitch,xs=outer.map(p=>p[0]),zs=outer.map(p=>p[1]),box=[Math.min(...xs)-150,Math.min(...zs)-150,Math.max(...xs)+150,Math.max(...zs)+150];
  if (!tile.imagery) return null;
  // Only the photo search is shared. A neighbouring tile can have a
  // different laser survey or a more complete set of nearby diamonds.
  const key=`diamond ${pitch.id} ${pitch.sport} ${outer.length} ${outer[0]} ${outer[outer.length>>1]} ${outer.at(-1)}`;
  const fits=oncePerPicture(tile.imagery,key,box,()=>plateCandidates(tile.imagery,pitch));
  const read=choosePlate(tile,pitch,fits);
  if (!read) return null;
  const {home,bx,bz,base,arc,grass,disc}=read;
  decide(tile,'diamond',pitch.id ?? 'x',[home[0].toFixed(2),home[1].toFixed(2),base,arc.toFixed(2),grass].join());
  if (read.worn) return {...read};
  const centre=centroid(outer),shared=tile.vectors?.grounds?.some(g=>/^(school|schoolyard|park|recreation_ground)$/.test(g.kind) && insideShape(...centre,g));
  const frame=makeFrame(home[0]+bx*disc,home[1]+bz*disc,bx,bz);
  const field=patch(tile,frame,arc,arc,1);
  const tone=field?.tone((u,v)=>u+disc>4 && infieldTemplate(u+disc,v,read)===1) ?? null;
  const reach=rectFrame(outer).hu*2;
  return {...read,shared,sure:true,tone,reach,outfield:readOutfield(tile,pitch,home,{bx,bz},Math.max(base*2.55,disc+arc+9)),
    lanes:[-1,1].map(s=>readLane(tile,home,bx,bz,s,base,shared))};
}

/** How far out from a foul line its fence runs: a thin line parallel to it between the plate and first or third base, or null. */
function readLane(tile,home,bx,bz,s,base,shared) {
  if (!tile.imagery) return null;
  const dx=(bx-bz*s)/Math.SQRT2,dz=(bz+bx*s)/Math.SQRT2,nx=-dz*s,nz=dx*s;
  let best=null;
  for (let d=3;d<=15;d+=.5) {
    const a=[home[0]+dx*base*.35+nx*d,home[1]+dz*base*.35+nz*d],b=[home[0]+dx*(base+2)+nx*d,home[1]+dz*(base+2)+nz*d];
    const v=Math.abs(ridge(tile,a,b,{side:.8,step:.6}));
    if (v<=2.6 || best && v<=best.v) continue;
    // A path crossing the foul side can give one strong response.
    // A line of mesh should keep the same sign all along the lane.
    if (shared) {
      const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
      const thirds=[0,1,2].map(k=>ridge(tile,at(k/3),at((k+1)/3),{side:.8,step:.6}));
      if (!thirds.every(q=>q>1.6) && !thirds.every(q=>q< -1.6)) continue;
    }
    best={d,v};
  }
  return best && best.v>2.6?best.d:null;
}

/** A fence shows as one thin line at a steady distance: along the mapped edge, or on an arc about home. */
function readOutfield(tile,pitch,home,{bx,bz},nearest) {
  if (!tile.imagery) return null;
  const base=Math.atan2(bz,bx),span=Math.PI/4-.06;
  const edge=angle=>{
    let far=0;
    for (let r=24;r<140;r+=1) {if (!insideRing(home[0]+Math.cos(angle)*r,home[1]+Math.sin(angle)*r,pitch.outer)) break;far=r;}
    return far;
  };
  const response=radius=>{
    const n=18;
    let sum=0,hits=0,count=0;
    for (let k=0;k<n;k++) {
      const a0=base-span+2*span*k/n,a1=base-span+2*span*(k+1)/n,r0=radius(a0),r1=radius(a1);
      if (!r0 || !r1) continue;
      const v=ridge(tile,[home[0]+Math.cos(a0)*r0,home[1]+Math.sin(a0)*r0],[home[0]+Math.cos(a1)*r1,home[1]+Math.sin(a1)*r1],{side:1.4});
      sum+=v;hits+=Math.abs(v)>1.6?Math.sign(v):0;count++;
    }
    return count>n*.6?{mean:sum/count,steady:Math.abs(hits)/count}:null;
  };
  let best=null;
  const consider=(kind,value,radius)=>{
    const r=response(radius);
    if (!r) return;
    const strength=Math.abs(r.mean)*r.steady;
    if (!best || strength>best.strength) best={kind,value,strength,mean:r.mean,steady:r.steady};
  };
  // The infield's own edge is also a line at a steady distance: fences start well beyond it.
  const mid=edge(base);
  if (mid>nearest) for (let d=-4;d<=3;d+=1) consider('edge',d,a=>{const r=edge(a);return r>nearest*.8?r+d:0;});
  for (let r=Math.max(45,Math.ceil(nearest));r<Math.min(128,mid+4);r+=1) consider('arc',r,()=>r);
  if (!best) return null;
  const line=best.kind==='arc'?outfieldArc(home,base,best.value):outfieldLine(home,base,pitch.outer,-best.value);
  const fence=best.strength>3 && best.steady>.6;
  return line && {...best,kind:line.kind,points:line.points,fence,track:fence?trackWidth(tile.imagery,home,line.points):0};
}

// A warning track is a continuous strip of bare ground inside a fence,
// with live grass farther in. Reject the narrow shadow of the fence itself.
export function trackWidth(image,home,points) {
  const widths=[];
  for (let k=1;k<=15;k++) {
    const [x,z]=points[Math.round((points.length-1)*k/16)];
    const dx=home[0]-x,dz=home[1]-z,length=Math.hypot(dx,dz);
    if (length<32) continue;
    const green=image.ndvi(x+dx*9/length,z+dz*9/length);
    if (green==null || green<.23) continue;
    let width=0;
    for (let d=1;d<=7;d++) {
      const a=x+dx*d/length,b=z+dz*d/length,v=image.ndvi(a,b),rgb=image.color(a,b);
      if (v==null || v>Math.min(.17,green-.14) || !rgb || rgb[0]<rgb[2]+10 || rgb[0]<rgb[1] || rgb[0]<82) break;
      width=d;
    }
    if (width>=3 && width<=6) widths.push(width);
  }
  return widths.length>=11?widths.sort((a,b)=>a-b)[widths.length>>1]+.5:0;
}
